const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../../index');
const { Movie } = require('../../model/movieModel');

// Tăng timeout cho Jest vì lần đầu MongoMemoryServer có thể mất thời gian tải binary (~590MB)
jest.setTimeout(180000);

let mongoServer;

beforeAll(async () => {
    // 1. Khởi động instance MongoDB trên RAM (khóa phiên bản ổn định 7.0.14 cho cả Windows & Linux CI)
    mongoServer = await MongoMemoryServer.create({
        binary: { version: '7.0.14' }
    });
    const uri = mongoServer.getUri();

    // 2. Kết nối Mongoose tới MongoDB in-memory
    await mongoose.connect(uri);
});

afterEach(async () => {
    // 3. Dọn sạch dữ liệu bảng movies sau mỗi test case để tránh ảnh hưởng test khác
    await Movie.deleteMany({});
});

afterAll(async () => {
    // 4. Đóng kết nối Mongoose và dừng MongoMemoryServer
    await mongoose.disconnect();
    if (mongoServer) {
        await mongoServer.stop();
    }
});

describe('Integration Test với Database MongoDB In-Memory thật', () => {

    test('Health Check: /health trả về 200 UP và DB Connected khi kết nối MongoDB', async () => {
        const response = await request(app).get('/health');

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('status', 'UP');
        expect(response.body.database).toEqual({
            status: 'Connected',
            readyState: 1
        });
    });

    test('POST /api/v1/movies - Thêm mới một bộ phim thành công vào MongoDB', async () => {
        const moviePayload = {
            title: 'Inception',
            plot: 'A thief who steals corporate secrets through the use of dream-sharing technology.',
            runtime: 148,
            genres: ['Action', 'Sci-Fi'],
            imdb: {
                rating: 8.8,
                votes: 2000000
            }
        };

        const response = await request(app)
            .post('/api/v1/movies')
            .send(moviePayload);

        expect(response.status).toBe(201);
        expect(response.body.status).toBe('success');
        expect(response.body.data.movie).toHaveProperty('_id');
        expect(response.body.data.movie.title).toBe('Inception');
        expect(response.body.data.movie.genres).toEqual(expect.arrayContaining(['Action', 'Sci-Fi']));

        // Xác nhận dữ liệu thực sự đã được lưu trong MongoDB
        const movieInDb = await Movie.findById(response.body.data.movie._id);
        expect(movieInDb).not.toBeNull();
        expect(movieInDb.title).toBe('Inception');
    });

    test('POST /api/v1/movies - Trả về lỗi khi thiếu trường bắt buộc (title)', async () => {
        const invalidPayload = {
            plot: 'Phim không có tiêu đề',
            runtime: 90
        };

        const response = await request(app)
            .post('/api/v1/movies')
            .send(invalidPayload);

        // Mongoose validation error
        expect(response.status).toBeGreaterThanOrEqual(400);
    });

    test('GET /api/v1/movies - Lấy danh sách phim và kiểm tra phân trang / lọc', async () => {
        // Tạo trước 3 bộ phim mẫu
        await Movie.create([
            { title: 'The Dark Knight', genres: ['Action'], runtime: 152, imdb: { rating: 9.0 } },
            { title: 'Interstellar', genres: ['Sci-Fi'], runtime: 169, imdb: { rating: 8.7 } },
            { title: 'Dunkirk', genres: ['War'], runtime: 106, imdb: { rating: 7.8 } }
        ]);

        const response = await request(app)
            .get('/api/v1/movies')
            .query({ sort: '-imdb.rating' });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe('success');
        expect(response.body.results).toBe(3);
        // Kiểm tra bộ phim đầu tiên có điểm IMDb cao nhất
        expect(response.body.data.movies[0].title).toBe('The Dark Knight');
    });

    test('GET /api/v1/movies/:id - Lấy chi tiết một bộ phim theo ID', async () => {
        const createdMovie = await Movie.create({
            title: 'Avatar',
            genres: ['Action', 'Adventure'],
            runtime: 162
        });

        const response = await request(app).get(`/api/v1/movies/${createdMovie._id}`);

        expect(response.status).toBe(200);
        expect(response.body.status).toBe('success');
        expect(response.body.data.movie._id).toBe(createdMovie._id.toString());
        expect(response.body.data.movie.title).toBe('Avatar');
    });

    test('GET /api/v1/movies/:id - Trả về 404 khi ID không tồn tại', async () => {
        const nonExistentId = new mongoose.Types.ObjectId();
        const response = await request(app).get(`/api/v1/movies/${nonExistentId}`);

        expect(response.status).toBe(404);
        expect(response.body.status).toBe('fail');
    });

    test('PATCH /api/v1/movies/:id - Cập nhật thông tin phim', async () => {
        const movie = await Movie.create({
            title: 'Old Title',
            runtime: 100
        });

        const response = await request(app)
            .patch(`/api/v1/movies/${movie._id}`)
            .send({ title: 'New Title Updated' });

        expect(response.status).toBe(200);
        expect(response.body.data.movie.title).toBe('New Title Updated');

        // Kiểm tra trong DB thật
        const updatedInDb = await Movie.findById(movie._id);
        expect(updatedInDb.title).toBe('New Title Updated');
    });

    test('DELETE /api/v1/movies/:id - Xóa bộ phim thành công', async () => {
        const movie = await Movie.create({
            title: 'Movie To Delete'
        });

        const response = await request(app).delete(`/api/v1/movies/${movie._id}`);

        expect(response.status).toBe(204);

        // Kiểm tra không còn trong DB
        const checkDb = await Movie.findById(movie._id);
        expect(checkDb).toBeNull();
    });

    test('GET /api/v1/movies/stats - Thống kê phim qua Aggregation Pipeline của MongoDB', async () => {
        await Movie.create([
            { title: 'Film 1', genres: ['Action'], runtime: 120, imdb: { rating: 8.0 } },
            { title: 'Film 2', genres: ['Action'], runtime: 140, imdb: { rating: 9.0 } },
            { title: 'Film 3', genres: ['Drama'], runtime: 100, imdb: { rating: 7.0 } }
        ]);

        const response = await request(app).get('/api/v1/movies/stats');

        expect(response.status).toBe(200);
        expect(response.body.status).toBe('success');
        expect(Array.isArray(response.body.data.stats)).toBe(true);

        const actionStat = response.body.data.stats.find(s => s.genre === 'Action');
        expect(actionStat).toBeDefined();
        expect(actionStat.numMovies).toBe(2);
        expect(actionStat.avgRating).toBe(8.5);
    });
});
