const { recordErrorMetric } = require('../utils/metrics');

const devError = (error, res) => {
    res.status(error.statusCode).json({
        status: error.status,
        message: error.message,
        error: error,
        stackTrace: error.stack
    });
    
}

const productError = (error, res) => {
    res.status(error.statusCode).json({
        message: error.message,
        status: error.status
    });
}

exports.errorController = async (error, req, res, next) => {
    error.statusCode = error.statusCode || 500; // If statusCode not have status property, assign 500 
    error.status = error.status || 'error'; // If error not have status property, assign 'error'

    // Ghi nhận lỗi vào Prometheus metric với mã lỗi cố định (Enum), chặn High Cardinality
    recordErrorMetric(error, req);

    if (process.env.NODE_ENV === 'development') {
        devError(error, res);
        console.log('development err');
    }
    else { // PRODUCTION
        productError(error, res);
        console.log('production err');
    }
}