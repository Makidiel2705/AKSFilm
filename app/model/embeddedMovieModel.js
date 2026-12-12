const mongoose = require('mongoose');

// =========================================================================
// SCHEMA: Định nghĩa cấu trúc cho Collection 'embedded_movies' trong sample_mflix
// Collection này tương tự 'movies' nhưng có thêm các trường Vector Embedding 
// phục vụ cho tìm kiếm ngữ nghĩa (Semantic Search / Vector Search) trong AI & DevOps
// =========================================================================
const embeddedMovieSchema = new mongoose.Schema(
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
            type: [String],
            default: []
        },
        runtime: {
            type: Number
        },
        cast: {
            type: [String],
            default: []
        },
        poster: {
            type: String
        },
        languages: {
            type: [String],
            default: []
        },
        released: {
            type: Date
        },
        directors: {
            type: [String],
            default: []
        },
        writers: {
            type: [String],
            default: []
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
            type: Number
        },
        imdb: {
            rating: { type: Number },
            votes: { type: Number },
            id: { type: Number }
        },
        countries: {
            type: [String],
            default: []
        },
        type: {
            type: String,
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
            default: 0
        },
        // Các trường vector nhúng ngữ nghĩa (Binary/Array) phục vụ Vector Search
        plot_embedding: {
            type: mongoose.Schema.Types.Mixed
        },
        plot_embedding_voyage_3_large: {
            type: mongoose.Schema.Types.Mixed
        },
        plot_embedding_voyage_4_large: {
            type: mongoose.Schema.Types.Mixed
        }
    },
    {
        // strict: false để tương thích tối đa với dữ liệu nhúng phong phú trong MongoDB
        strict: false,
        timestamps: true
    }
);

// Tạo Model liên kết trực tiếp với collection 'embedded_movies' trong MongoDB database
const EmbeddedMovie = mongoose.model('EmbeddedMovie', embeddedMovieSchema, 'embedded_movies');

module.exports = { EmbeddedMovie };
