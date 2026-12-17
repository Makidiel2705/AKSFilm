const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../index');
const {
    ERROR_TYPES,
    sanitizeLabel,
    normalizeRoute,
    classifyError
} = require('../../utils/metrics');

describe('Integration & Unit Test: Prometheus /metrics & Anti High Cardinality', () => {
    const originalReadyState = mongoose.connection.readyState;

    afterEach(() => {
        mongoose.connection.readyState = originalReadyState;
    });

    test('sanitizeLabel xử lý an toàn undefined, null và chuỗi rỗng', () => {
        expect(sanitizeLabel(undefined, 'unknown')).toBe('unknown');
        expect(sanitizeLabel(null, 'unknown')).toBe('unknown');
        expect(sanitizeLabel('   ', 'fallback')).toBe('fallback');
        expect(sanitizeLabel('  /health  ', 'unknown')).toBe('/health');
    });

    test('normalizeRoute gom route động và catch-all 404 về mẫu cố định', () => {
        expect(normalizeRoute(null)).toBe('UNKNOWN_ROUTE');
        expect(normalizeRoute({ baseUrl: '/api/v1/movies', route: { path: '/:id' } })).toBe('/api/v1/movies/:id');
        expect(normalizeRoute({ baseUrl: '/health', route: { path: '/' } })).toBe('/health');
        expect(normalizeRoute({ baseUrl: '', route: { path: '*splat' } })).toBe('UNMATCHED_ROUTE');
        expect(normalizeRoute({ baseUrl: '', route: null })).toBe('UNMATCHED_ROUTE');
    });

    test('classifyError luôn trả về mã lỗi nằm trong Enum ERROR_TYPES', () => {
        expect(classifyError({ name: 'ValidationError' }, 400)).toBe(ERROR_TYPES.VALIDATION_ERROR);
        expect(classifyError({ name: 'CastError' }, 400)).toBe(ERROR_TYPES.INVALID_ID_ERROR);
        expect(classifyError({ code: 11000 }, 400)).toBe(ERROR_TYPES.DUPLICATE_KEY_ERROR);
        expect(classifyError({ statusCode: 404 }, 404)).toBe(ERROR_TYPES.NOT_FOUND_ERROR);
        expect(classifyError(null, 500)).toBe(ERROR_TYPES.INTERNAL_SERVER_ERROR);
    });

    test('GET /metrics trả về 200 với format Prometheus, chuẩn hóa route và gom nhóm lỗi 404', async () => {
        mongoose.connection.readyState = 1;

        // Gửi các request hợp lệ và các URL 404 ngẫu nhiên (mô phỏng bot quét gây High Cardinality)
        await request(app).get('/health');
        await request(app).get('/random-bot-scan-12345');
        await request(app).get('/wp-admin-secret-99999');

        const res = await request(app).get('/metrics');

        expect(res.status).toBe(200);
        expect(res.headers['content-type']).toMatch(/text\/plain/);
        expect(res.text).toContain('aksfilm_http_requests_total');
        expect(res.text).toContain('aksfilm_http_request_duration_seconds');
        expect(res.text).toContain('route="/health"');
        expect(res.text).toContain('route="UNMATCHED_ROUTE"');
        expect(res.text).toContain('error_type="NOT_FOUND_ERROR"');

        // Đảm bảo tuyệt đối KHÔNG lọt URL rác hay giá trị undefined/null vào labels
        expect(res.text).not.toContain('random-bot-scan-12345');
        expect(res.text).not.toContain('wp-admin-secret-99999');
        expect(res.text).not.toContain('="undefined"');
        expect(res.text).not.toContain('="null"');
    });
});
