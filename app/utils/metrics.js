const client = require('prom-client');

// =========================================================================
// 1. KHỞI TẠO PROMETHEUS REGISTRY & DEFAULT METRICS
// Dùng Registry riêng giúp cô lập metrics, tránh xung đột khi chạy test (Jest)
// =========================================================================
const register = new client.Registry();

// Gắn nhãn mặc định cho toàn bộ metrics của ứng dụng (hữu ích khi có nhiều service)
register.setDefaultLabels({
    service: 'aksfilm-api'
});

// Tự động thu thập các chỉ số hệ thống Node.js (CPU, Heap RAM, Event Loop Lag, GC...)
client.collectDefaultMetrics({
    register,
    prefix: 'aksfilm_'
});

// =========================================================================
// 2. CHỐNG HIGH CARDINALITY: ĐỊNH NGHĨA ENUM & WHITELIST CỐ ĐỊNH
// Nguyên tắc vàng của Prometheus:
// Mỗi tổ hợp giá trị label sẽ tạo ra 1 Time Series mới trong RAM của Prometheus.
// Nếu số lượng giá trị label tăng không kiểm soát (High Cardinality),
// Prometheus sẽ bị tràn RAM (OOMKilled) và truy vấn Grafana sẽ cực chậm.
// =========================================================================

// (A) Whitelist HTTP methods hợp lệ — tránh bị attacker gửi method rác (VD: "HACK", "FOO123")
const ALLOWED_HTTP_METHODS = new Set([
    'GET',
    'POST',
    'PUT',
    'PATCH',
    'DELETE',
    'HEAD',
    'OPTIONS'
]);

// (B) Enum mã lỗi cố định — TUYỆT ĐỐI KHÔNG dùng err.message hay err.stack làm label
// vì err.message chứa ID động, URL động hoặc dữ liệu người dùng -> gây High Cardinality!
const ERROR_TYPES = Object.freeze({
    VALIDATION_ERROR: 'VALIDATION_ERROR',
    INVALID_ID_ERROR: 'INVALID_ID_ERROR',
    DUPLICATE_KEY_ERROR: 'DUPLICATE_KEY_ERROR',
    DATABASE_ERROR: 'DATABASE_ERROR',
    NOT_FOUND_ERROR: 'NOT_FOUND_ERROR',
    AUTH_ERROR: 'AUTH_ERROR',
    BAD_REQUEST_ERROR: 'BAD_REQUEST_ERROR',
    RATE_LIMIT_ERROR: 'RATE_LIMIT_ERROR',
    INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR',
    UNKNOWN_ERROR: 'UNKNOWN_ERROR'
});

// =========================================================================
// 3. CÁC HÀM HELPER LÀM SẠCH & CHUẨN HÓA LABEL
// =========================================================================

/**
 * Xử lý an toàn giá trị undefined / null / chuỗi rỗng trước khi gán vào label Prometheus.
 * Nếu truyền undefined hoặc null vào label sẽ tạo ra series rác ("undefined", "")
 * hoặc gây lỗi khi serialize metrics.
 */
function sanitizeLabel(value, fallback = 'unknown') {
    if (value === undefined || value === null) {
        return fallback;
    }
    const normalized = String(value).trim();
    return normalized.length > 0 ? normalized : fallback;
}

/**
 * Chuẩn hóa HTTP Method theo whitelist cố định.
 */
function normalizeMethod(method) {
    const upper = sanitizeLabel(method, 'OTHER').toUpperCase();
    return ALLOWED_HTTP_METHODS.has(upper) ? upper : 'OTHER';
}

/**
 * Chuẩn hóa Status Code thành chuỗi số an toàn (VD: "200", "404", "500").
 */
function normalizeStatusCode(statusCode) {
    const num = Number(statusCode);
    if (!Number.isInteger(num) || num < 100 || num > 599) {
        return '0';
    }
    return String(num);
}

/**
 * CHUẨN HÓA ROUTE (Cực kỳ quan trọng để chặn High Cardinality):
 * - KHÔNG BAO GIỜ dùng req.originalUrl hoặc req.url (VD: /api/v1/movies/65f123... -> vô hạn series).
 * - Thay vào đó dùng pattern đã định nghĩa trong Express (req.baseUrl + req.route.path)
 *   để mọi ID khác nhau đều gom về 1 mẫu duy nhất: "/api/v1/movies/:id".
 * - Mọi URL không khớp (404 do bot quét /wp-admin, /abc123...) đều gom về "UNMATCHED_ROUTE".
 */
function normalizeRoute(req) {
    if (!req) {
        return 'UNKNOWN_ROUTE';
    }

    // Trường hợp request đã khớp với 1 route của Express
    if (req.route && req.route.path !== undefined && req.route.path !== null) {
        const routePath = Array.isArray(req.route.path)
            ? req.route.path[0]
            : String(req.route.path);

        // Chặn route catch-all 404 trong Express 5 (app.all('*splat', ...))
        // Nếu không chặn, mọi URL 404 vẫn có req.route.path = '*splat'
        if (routePath === '*' || routePath.includes('*splat')) {
            return 'UNMATCHED_ROUTE';
        }

        const baseUrl = sanitizeLabel(req.baseUrl, '');
        const fullRoute = `${baseUrl}${routePath}`.replace(/\/+/g, '/');

        // Bỏ dấu "/" thừa ở cuối (trừ route gốc "/") để "/health" và "/health/" không tách thành 2 series
        if (fullRoute.length > 1 && fullRoute.endsWith('/')) {
            return fullRoute.slice(0, -1);
        }
        return fullRoute || 'UNKNOWN_ROUTE';
    }

    // Trường hợp không có req.route (VD: file tĩnh trong public/ hoặc bị chặn sớm ở middleware)
    return 'UNMATCHED_ROUTE';
}

/**
 * GOM NHÓM LỖI THÀNH MÃ CỐ ĐỊNH (ENUM):
 * Chuyển mọi đối tượng Error đa dạng (Mongoose, JSON parse, AppError, lỗi hệ thống...)
 * về đúng 1 trong các hằng số của ERROR_TYPES.
 */
function classifyError(error, statusCode) {
    const code = Number(statusCode || (error && error.statusCode) || 500);
    const errName = error && error.name ? String(error.name) : '';
    const errCode = error && error.code !== undefined ? error.code : null;

    if (errName === 'ValidationError') {
        return ERROR_TYPES.VALIDATION_ERROR;
    }
    if (errName === 'CastError') {
        return ERROR_TYPES.INVALID_ID_ERROR;
    }
    if (errCode === 11000) {
        return ERROR_TYPES.DUPLICATE_KEY_ERROR;
    }
    if (
        errName === 'MongoServerError' ||
        errName === 'MongoNetworkError' ||
        errName === 'MongooseError'
    ) {
        return ERROR_TYPES.DATABASE_ERROR;
    }
    if (errName === 'JsonWebTokenError' || errName === 'TokenExpiredError' || code === 401 || code === 403) {
        return ERROR_TYPES.AUTH_ERROR;
    }
    if (code === 404) {
        return ERROR_TYPES.NOT_FOUND_ERROR;
    }
    if (code === 429) {
        return ERROR_TYPES.RATE_LIMIT_ERROR;
    }
    if (code === 400 || errName === 'SyntaxError') {
        return ERROR_TYPES.BAD_REQUEST_ERROR;
    }
    if (code >= 500) {
        return ERROR_TYPES.INTERNAL_SERVER_ERROR;
    }

    return ERROR_TYPES.UNKNOWN_ERROR;
}

// =========================================================================
// 4. ĐỊNH NGHĨA CÁC CUSTOM METRICS (THEO CHUẨN RED METHOD: RATE, ERRORS, DURATION)
// =========================================================================

// (R) Rate: Tổng số HTTP request nhận được
const httpRequestsTotal = new client.Counter({
    name: 'aksfilm_http_requests_total',
    help: 'Tổng số HTTP request theo method, route đã chuẩn hóa và mã trạng thái',
    labelNames: ['method', 'route', 'status_code'],
    registers: [register]
});

// (D) Duration: Phân bố thời gian xử lý request (tính bằng giây) để tính p50, p95, p99
const httpRequestDurationSeconds = new client.Histogram({
    name: 'aksfilm_http_request_duration_seconds',
    help: 'Thời gian xử lý HTTP request (giây) theo method, route đã chuẩn hóa và mã trạng thái',
    labelNames: ['method', 'route', 'status_code'],
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
    registers: [register]
});

// Số request đang được xử lý đồng thời (Concurrency / Saturation)
const httpRequestsInFlight = new client.Gauge({
    name: 'aksfilm_http_requests_in_flight',
    help: 'Số lượng HTTP request hiện đang được xử lý song song',
    labelNames: ['method'],
    registers: [register]
});

// (E) Errors: Tổng số lỗi ứng dụng được gom nhóm theo Enum cố định (ERROR_TYPES)
const appErrorsTotal = new client.Counter({
    name: 'aksfilm_app_errors_total',
    help: 'Tổng số lỗi ứng dụng được gom nhóm theo mã lỗi cố định (Enum)',
    labelNames: ['error_type', 'route', 'status_code'],
    registers: [register]
});

// =========================================================================
// 5. EXPRESS MIDDLEWARE & HÀM GHI NHẬN LỖI
// =========================================================================

/**
 * Middleware tự động đo Rate, Duration và In-Flight cho mọi HTTP request.
 * Đặt middleware này ở đầu chuỗi middleware (trước các API routes).
 */
function metricsMiddleware(req, res, next) {
    // Bỏ qua chính endpoint /metrics để tránh Prometheus scrape định kỳ làm nhiễu số liệu traffic thật
    if (req.path === '/metrics') {
        return next();
    }

    const method = normalizeMethod(req.method);
    const startTime = process.hrtime.bigint();

    httpRequestsInFlight.inc({ method });

    // Đảm bảo chỉ ghi nhận metric đúng 1 lần dù 'finish' hay 'close' xảy ra
    let recorded = false;
    const recordRequest = () => {
        if (recorded) return;
        recorded = true;

        httpRequestsInFlight.dec({ method });

        // Thời điểm 'finish', Express đã hoàn tất route matching -> req.route đã có giá trị chính xác
        const route = sanitizeLabel(normalizeRoute(req), 'UNKNOWN_ROUTE');
        const statusCode = normalizeStatusCode(res.statusCode);
        const durationSeconds = Number(process.hrtime.bigint() - startTime) / 1e9;

        const labels = {
            method,
            route,
            status_code: statusCode
        };

        httpRequestsTotal.inc(labels);
        httpRequestDurationSeconds.observe(labels, durationSeconds);
    };

    res.on('finish', recordRequest);
    res.on('close', recordRequest);

    next();
}

/**
 * Ghi nhận lỗi vào metric app_errors_total.
 * Gọi hàm này bên trong errorController để mọi lỗi đều được gom nhóm an toàn theo Enum.
 */
function recordErrorMetric(error, req) {
    const statusCode = normalizeStatusCode(error && error.statusCode ? error.statusCode : 500);
    const errorType = sanitizeLabel(classifyError(error, statusCode), ERROR_TYPES.UNKNOWN_ERROR);
    const route = sanitizeLabel(normalizeRoute(req), 'UNKNOWN_ROUTE');

    appErrorsTotal.inc({
        error_type: errorType,
        route,
        status_code: statusCode
    });
}

module.exports = {
    register,
    ERROR_TYPES,
    sanitizeLabel,
    normalizeRoute,
    classifyError,
    metricsMiddleware,
    recordErrorMetric
};
