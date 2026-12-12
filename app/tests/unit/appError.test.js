const { appError } = require('../../utils/appError');

describe('Unit Test: appError Class', () => {
    test('nên khởi tạo đúng message và statusCode', () => {
        const error = new appError('Resource not found', 404);

        expect(error.message).toBe('Resource not found');
        expect(error.statusCode).toBe(404);
        expect(error.status).toBe('fail');
        expect(error.isOperational).toBe(true);
    });

    test('nên gán status là "fail" cho mã lỗi 4xx', () => {
        const error400 = new appError('Bad Request', 400);
        const error403 = new appError('Forbidden', 403);

        expect(error400.status).toBe('fail');
        expect(error403.status).toBe('fail');
    });

    test('nên gán status là "error" cho mã lỗi 5xx', () => {
        const error500 = new appError('Internal Server Error', 500);
        const error503 = new appError('Service Unavailable', 503);

        expect(error500.status).toBe('error');
        expect(error503.status).toBe('error');
    });

    test('phải là instance của Error và có stack trace', () => {
        const error = new appError('Test error', 400);

        expect(error instanceof Error).toBe(true);
        expect(error.stack).toBeDefined();
    });
});
