const express = require('express');
const router = express.Router();
const embeddedMovieController = require('../controller/embeddedMovieController');

// =========================================================================
// ROUTE: Quản lý các endpoint cho Embedded Movies (/api/v1/embedded-movies)
// =========================================================================

router.param('id', (req, res, next, val) => {
    console.log(`[Embedded Movie Route] Request đang tác động lên ID: ${val}`);
    next();
});

router.route('/')
    .get(embeddedMovieController.getAllEmbeddedMovies)
    .post(embeddedMovieController.createEmbeddedMovie);

router.route('/:id')
    .get(embeddedMovieController.getEmbeddedMovieById)
    .patch(embeddedMovieController.updateEmbeddedMovie)
    .delete(embeddedMovieController.deleteEmbeddedMovie);

module.exports = router;
