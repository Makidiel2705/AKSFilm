const mongoose = require('mongoose');

// =========================================================================
// SCHEMA: Định nghĩa cấu trúc cho Collection 'movies' trong sample_mflix
// Dữ liệu mẫu chứa thông tin chi tiết về các bộ phim điện ảnh
// =========================================================================
const movieSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, 'Tên phim không được để trống'],
            trim: true
        },
        plot: {
            type: String,
            trim: true
        },
        fullplot: {
            type: String,
            trim: true
        },
        genres: {
            type: [String], // Mảng các thể loại phim, ví dụ: ["Short", "Western"]
            default: []
        },
        runtime: {
            type: Number // Thời lượng phim tính theo phút
        },
        cast: {
            type: [String], // Danh sách diễn viên tham gia
            default: []
        },
        poster: {
            type: String // Link URL ảnh poster phim
        },
        languages: {
            type: [String], // Các ngôn ngữ được sử dụng trong phim
            default: []
        },
        released: {
            type: Date // Ngày phát hành phim
        },
        directors: {
            type: [String], // Danh sách đạo diễn
            default: []
        },
        writers: {
            type: [String], // Danh sách biên kịch
            default: []
        },
        rated: {
            type: String, // Đánh giá độ tuổi, ví dụ: "TV-G", "PG-13", "R"
            default: 'UNRATED'
        },
        awards: {
            wins: { type: Number, default: 0 },
            nominations: { type: Number, default: 0 },
            text: { type: String, default: '' }
        },
        lastupdated: {
            type: String
        },
        year: {
            type: Number // Năm sản xuất
        },
        imdb: {
            rating: { type: Number },
            votes: { type: Number },
            id: { type: Number }
        },
        countries: {
            type: [String], // Quốc gia sản xuất
            default: []
        },
        type: {
            type: String, // Loại media, thường là 'movie' hoặc 'series'
            default: 'movie'
        },
        tomatoes: {
            viewer: {
                rating: Number,
                numReviews: Number,
                meter: Number
            },
            critic: {
                rating: Number,
                numReviews: Number,
                meter: Number
            },
            fresh: Number,
            rotten: Number,
            production: String,
            lastUpdated: Date
        },
        num_mflix_comments: {
            type: Number,
            default: 0 // Tổng số bình luận của người dùng trên hệ thống
        }
    },
    {
        // strict: false cho phép nhận thêm các trường động phát sinh từ sample database MongoDB
        strict: false,
        timestamps: true
    }
);

// Tạo Model liên kết trực tiếp với collection 'movies' trong MongoDB database
const Movie = mongoose.model('Movie', movieSchema, 'movies');

module.exports = { Movie };
