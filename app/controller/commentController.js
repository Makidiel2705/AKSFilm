const { Comment } = require('../model/commentModel');
const { methodFeature } = require('../utils/methodFeature');
const { catchAsync } = require('../utils/catchAsync');
const { appError } = require('../utils/appError');

// =========================================================================
// CONTROLLER: Quản lý Collection 'comments'
// Xử lý các bình luận phim từ người dùng
// =========================================================================

// 1. Lấy danh sách tất cả bình luận (Hỗ trợ phân trang và lọc)
exports.getAllComments = catchAsync(async (req, res, next) => {
    const features = new methodFeature(req.query, Comment.find())
        .filtering()
        .sorting()
        .fieldLimit()
        .pagination();

    const comments = await features.queryObj.exec();

    res.status(200).json({
        status: 'success',
        results: comments.length,
        data: { comments }
    });
});

// 2. Lấy thông tin 1 bình luận theo ID
exports.getCommentById = catchAsync(async (req, res, next) => {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
        return next(new appError(`Không tìm thấy bình luận với ID: ${req.params.id}`, 404));
    }

    res.status(200).json({
        status: 'success',
        data: { comment }
    });
});

// 3. Lấy tất cả bình luận thuộc về một bộ phim cụ thể (qua movie_id)
exports.getCommentsByMovieId = catchAsync(async (req, res, next) => {
    const { movieId } = req.params;
    const comments = await Comment.find({ movie_id: movieId }).sort('-date');

    res.status(200).json({
        status: 'success',
        results: comments.length,
        data: { comments }
    });
});

// 4. Tạo bình luận mới
exports.createComment = catchAsync(async (req, res, next) => {
    // Nếu có movieId trên URL params lồng nhau thì tự động gán vào movie_id
    if (!req.body.movie_id && req.params.movieId) {
        req.body.movie_id = req.params.movieId;
    }

    const newComment = await Comment.create(req.body);

    res.status(201).json({
        status: 'success',
        data: { comment: newComment }
    });
});

// 5. Cập nhật bình luận theo ID
exports.updateComment = catchAsync(async (req, res, next) => {
    const updatedComment = await Comment.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });

    if (!updatedComment) {
        return next(new appError(`Không tìm thấy bình luận với ID: ${req.params.id} để cập nhật`, 404));
    }

    res.status(200).json({
        status: 'success',
        data: { comment: updatedComment }
    });
});

// 6. Xóa bình luận theo ID
exports.deleteComment = catchAsync(async (req, res, next) => {
    const deletedComment = await Comment.findByIdAndDelete(req.params.id);

    if (!deletedComment) {
        return next(new appError(`Không tìm thấy bình luận với ID: ${req.params.id} để xóa`, 404));
    }

    res.status(204).json({
        status: 'success',
        data: null
    });
});
