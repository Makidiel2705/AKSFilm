class appError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
        this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
        this.isOperational = true;

        Error.captureStackTrace(this, this.constructor);
        /*
        tạo stack trace cho object this, nhưng bắt đầu ghi stack trace sau this.constructor
        Mục đích: Không đưa appError constructor vào stack trace; bắt đầu từ caller của nó vì constructor appError không phải nơi gây ra lỗi thực tế

        Tức là: Ghi lại lỗi này xảy ra từ đâu, nhưng bỏ qua phần constructor của appError
        */
    }
}
module.exports = { appError };

