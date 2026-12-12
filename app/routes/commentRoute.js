const express = require('express');
const router = express.Router();
const commentController = require('../controller/commentController');

// =========================================================================
// ROUTE: Quản lý các endpoint cho Comments (/api/v1/comments)
// =========================================================================

router.param('id', (req, res, next, val) => {
    console.log(`[Comment Route] Request đang tác động lên Comment ID: ${val}`);
    next();
});

// Lấy danh sách bình luận theo movie_id
router.get('/movie/:movieId', commentController.getCommentsByMovieId);

// Các endpoint thao tác trên toàn bộ comments
router.route('/')
    .get(commentController.getAllComments)
    .post(commentController.createComment);

// Các endpoint thao tác trên 1 bình luận theo ID
router.route('/:id')
    .get(commentController.getCommentById)
    .patch(commentController.updateComment)
    .delete(commentController.deleteComment);

module.exports = router;
