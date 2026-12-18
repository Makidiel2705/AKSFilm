const mongoose = require('mongoose');
const dotenv = require('dotenv');
// add configuration environment variable
dotenv.config({path: './config.env'});
// console.log(process.env); // see all environment variable
const app = require('./index');

// Get database
const DB = process.env.DATABASE.replace('<MONGODB_PASSWORD>', process.env.MONGODB_PASSWORD);

mongoose
    .connect(DB, { dbName: process.env.DB_NAME || 'sample_mflix' }) // Connect to database (mặc định sample_mflix nếu URI chưa ghi tên DB)
    .then(() => console.log("Success connect to database"));


/*
const TestUser = new user({
    name: 'Test User',
    email: 'test@icloud.com',
    password: '123456'
});

// save new user to database (old method)
TestUser
    .save() // return promise
    .then((a) => console.log(a))
*/


// Lấy PORT từ biến môi trường nếu có (rất quan trọng khi chạy Docker/DevOps container), mặc định 3000
const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => { // server lắng nghe request từ client trên port PORT
    console.log(`Server running on port ${PORT}`); // khi server bắt đầu lắng nghe, in ra màn hình
});

// =========================================================================
// DEVOPS & PRODUCTION UTILITIES: Graceful Shutdown & Error Handlers
// Giúp container (Docker / Kubernetes) tắt một cách an toàn mà không làm gián đoạn request đang xử lý
// =========================================================================

// Bắt các lỗi Promise bị Reject mà chưa được catch (Unhandled Rejection)
process.on('unhandledRejection', (err) => {
    console.error('UNHANDLED REJECTION! Đang chuẩn bị tắt server an toàn...');
    console.error(err.name, err.message);
    server.close(() => {
        process.exit(1);
    });
});

// Bắt các lỗi Exception đồng bộ chưa được xử lý (Uncaught Exception)
process.on('uncaughtException', (err) => {
    console.error('UNCAUGHT EXCEPTION! Đang tắt ứng dụng...');
    console.error(err.name, err.message);
    process.exit(1);
});

// Lắng nghe tín hiệu SIGTERM (tín hiệu do Docker / Kubernetes gửi khi dừng Pod/Container)
process.on('SIGTERM', () => {
    console.log('👋 Nhận tín hiệu SIGTERM. Đang đóng server nhẹ nhàng (Graceful shutdown)...');
    server.close(() => {
        console.log('💥 Process kết thúc!');
    });
});

