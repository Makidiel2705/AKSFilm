const express = require('express');
const cors = require('cors');
const { errorController } = require(`${__dirname}/controller/errorController.js`);
const { appError } = require(`${__dirname}/utils/appError.js`);
const { metricsMiddleware } = require(`${__dirname}/utils/metrics.js`);

const app = express(); // tạo ra 1 instance (thực thể) của express

// MIDDLEWARE: Cho phép Cross-Origin Resource Sharing (CORS) cho tất cả các domain
app.use(cors());

const tourRouter = require('./routes/tourRoute');
// Import các Router mới cho các collection trong MongoDB sample_mflix và DevOps healthcheck
const userRouter = require('./routes/userRoute');
const movieRouter = require('./routes/movieRoute');
const embeddedMovieRouter = require('./routes/embeddedMovieRoute');
const commentRouter = require('./routes/commentRoute');
const theaterRouter = require('./routes/theaterRoute');
const healthRouter = require('./routes/healthRoute');
const metricsRouter = require('./routes/metricsRoute');

if (process.env.NODE_ENV === 'development') {
    const morgan = require('morgan');
    app.use(morgan('dev'));
}
app.use(express.json()); // MIDDLEWARE: dùng để xử lý body của request
app.use(express.static(`${__dirname}/public`))
/*
express.json() là một built-in middleware trong express, dùng để:
- Ngăn Request lại khi vừa tới Server.
- Đọc chuỗi byte thô được gửi lên.
- Chuyển đổi (Parse) chuỗi đó thành một Object JavaScript.
- Gán Object đó vào thuộc tính body của đối tượng req (tức là tạo ra req.body).
- Gọi hàm tiếp theo để Request đi tiếp vào Route Handler.
- trả về (return) một hàm có cấu trúc (req, res, next)
*/

app.use((req, res, next) => {
    req.requestTime = new Date().toISOString();
    next();
})

// MIDDLEWARE: Thu thập Prometheus metrics (Rate, Duration, In-Flight) với chuẩn hóa route chặn High Cardinality
app.use(metricsMiddleware);

// =========================================================================
// KHU VỰC MOUNT ROUTES (Định tuyến API)
// Phục vụ DevOps làm mẫu mock backend, API load test, CI/CD và Containerize
// =========================================================================

// 0. Prometheus metrics endpoint: cho phép Prometheus Server scrape chỉ số ứng dụng
app.use('/metrics', metricsRouter);

// 1. Healthcheck endpoints: cực kỳ quan trọng trong DevOps (Docker HEALTHCHECK / K8s Probe)
app.use('/health', healthRouter);
app.use('/api/v1/health', healthRouter);

// 2. Các API routes cho từng collection theo sample data của MongoDB Compass
app.use('/api/v1/users', userRouter);                     // Collection 'users'
app.use('/api/v1/movies', movieRouter);                   // Collection 'movies'
app.use('/api/v1/embedded-movies', embeddedMovieRouter);   // Collection 'embedded_movies'
app.use('/api/v1/comments', commentRouter);               // Collection 'comments'
app.use('/api/v1/theaters', theaterRouter);               // Collection 'theaters'

// Giữ lại route tours cũ để bảo toàn tính tương thích ngược với code ban đầu
app.use('/api/v1/tours', tourRouter);

app.all('*splat', (req, res, next) => {
    // const error = new Error(`Can't find ${req.originalUrl} on server`);
    // error.statusCode = 404;
    // error.status = 'Not Found';
    // next(error);
    next(new appError(`Can't find ${req.originalUrl} on server`, 404)); // custom Error class
});

app.use(errorController); // send error to client
module.exports = app;