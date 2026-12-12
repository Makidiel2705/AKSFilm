const express = require('express');
const router = express.Router();
const theaterController = require('../controller/theaterController');

// =========================================================================
// ROUTE: Quản lý các endpoint cho Theaters (/api/v1/theaters)
// =========================================================================

router.param('id', (req, res, next, val) => {
    console.log(`[Theater Route] Request đang tác động lên Theater ID: ${val}`);
    next();
});

// Tìm kiếm rạp theo tên thành phố
router.get('/city/:city', theaterController.getTheatersByCity);

// Các endpoint thao tác trên toàn bộ danh sách rạp
router.route('/')
    .get(theaterController.getAllTheaters)
    .post(theaterController.createTheater);

// Các endpoint thao tác trên 1 rạp cụ thể theo ID
router.route('/:id')
    .get(theaterController.getTheaterById)
    .patch(theaterController.updateTheater)
    .delete(theaterController.deleteTheater);

module.exports = router;
