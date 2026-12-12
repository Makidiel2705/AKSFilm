const express = require('express');
const router = express.Router();
const movieController = require('../controller/movieController');

// =========================================================================
// ROUTE: Quản lý các endpoint cho Movies (/api/v1/movies)
// =========================================================================

// Param middleware để theo dõi movieId
router.param('id', (req, res, next, val) => {
    console.log(`[Movie Route] Request đang tác động lên Movie ID: ${val}`);
    next();
});

// Alias route: Lấy top 5 phim có điểm IMDb cao nhất
router.get('/top-5-rated', movieController.aliasTopMovies, movieController.getAllMovies);

// Thống kê phim theo thể loại (Aggregation)
router.get('/stats', movieController.getMovieStats);

// Các endpoint thao tác trên toàn bộ danh sách phim
router.route('/')
    .get(movieController.getAllMovies)
    .post(movieController.createMovie);

// Các endpoint thao tác trên 1 bộ phim cụ thể theo ID
router.route('/:id')
    .get(movieController.getMovieById)
    .patch(movieController.updateMovie)
    .delete(movieController.deleteMovie);

module.exports = router;
