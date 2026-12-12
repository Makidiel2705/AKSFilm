const request = require('supertest');
const app = require('../../index');

describe('Integration Test: Route & Middleware Handling', () => {
    test('Xử lý route không tồn tại (404 Not Found) cho phương thức GET', async () => {
        const response = await request(app).get('/api/v1/not-found-random-path');

        expect(response.status).toBe(404);
        expect(response.headers['content-type']).toMatch(/json/);
        expect(response.body).toHaveProperty('status', 'fail');
        expect(response.body.message).toMatch(/Can't find \/api\/v1\/not-found-random-path on server/);
    });

    test('Xử lý route không tồn tại (404 Not Found) cho phương thức POST', async () => {
        const response = await request(app)
            .post('/api/v1/unknown-post-route')
            .send({ test: 'data' });

        expect(response.status).toBe(404);
        expect(response.body).toHaveProperty('status', 'fail');
        expect(response.body.message).toMatch(/Can't find \/api\/v1\/unknown-post-route on server/);
    });

    test('Kiểm tra cấu hình CORS Headers trong response', async () => {
        const response = await request(app)
            .get('/health')
            .set('Origin', 'http://example.com');

        expect(response.headers['access-control-allow-origin']).toBe('*');
    });
});
