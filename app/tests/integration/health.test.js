const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../index');

describe('Integration Test: Health Check Endpoints (/health & /api/v1/health)', () => {
    const originalReadyState = mongoose.connection.readyState;

    afterEach(() => {
        // Khôi phục lại trạng thái ban đầu của readyState
        mongoose.connection.readyState = originalReadyState;
    });

    test('GET /health - Trả về 503 DEGRADED khi MongoDB chưa kết nối (readyState = 0)', async () => {
        mongoose.connection.readyState = 0;

        const response = await request(app).get('/health');

        expect(response.status).toBe(503);
        expect(response.headers['content-type']).toMatch(/json/);
        expect(response.body).toHaveProperty('status', 'DEGRADED');
        expect(response.body).toHaveProperty('timestamp');
        expect(response.body).toHaveProperty('uptimeSeconds');
        expect(response.body.database).toEqual({
            status: 'Disconnected',
            readyState: 0
        });
        expect(response.body.system).toHaveProperty('nodeVersion');
    });

    test('GET /health - Trả về 200 UP khi MongoDB đã kết nối thành công (readyState = 1)', async () => {
        mongoose.connection.readyState = 1;

        const response = await request(app).get('/health');

        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toMatch(/json/);
        expect(response.body).toHaveProperty('status', 'UP');
        expect(response.body.database).toEqual({
            status: 'Connected',
            readyState: 1
        });
        expect(response.body.system).toHaveProperty('environment');
    });

    test('GET /api/v1/health - Endpoint alias cho healthcheck hoạt động đồng nhất', async () => {
        mongoose.connection.readyState = 1;

        const response = await request(app).get('/api/v1/health');

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('status', 'UP');
        expect(response.body.database.status).toBe('Connected');
    });
});
