const mongoose = require('mongoose');

// =========================================================================
// SCHEMA: Định nghĩa cấu trúc cho Collection 'comments' trong sample_mflix
// Chứa bình luận của người dùng đối với các bộ phim
// =========================================================================
const commentSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Tên người bình luận không được để trống'],
            trim: true
        },
        email: {
            type: String,
            required: [true, 'Email người bình luận không được để trống'],
            lowercase: true,
            trim: true
        },
        movie_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Movie', // Liên kết tham chiếu tới bộ phim được bình luận
            required: [true, 'ID bộ phim (movie_id) là bắt buộc']
        },
        text: {
            type: String,
            required: [true, 'Nội dung bình luận không được để trống'],
            trim: true
        },
        date: {
            type: Date,
            default: Date.now // Mặc định là thời điểm bình luận được tạo
        }
    },
    {
        strict: false,
        timestamps: true
    }
);

// Tạo Model liên kết trực tiếp với collection 'comments' trong MongoDB database
const Comment = mongoose.model('Comment', commentSchema, 'comments');

module.exports = { Comment };
