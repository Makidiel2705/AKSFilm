const express = require('express');
const router = express.Router();
const userController = require('../controller/userController');

// =========================================================================
// ROUTE: Quản lý các endpoint cho User (/api/v1/users)
// =========================================================================

// Param middleware để log ID kiểm tra khi có request chứa param 'id'
router.param('id', (req, res, next, val) => {
    console.log(`[User Route] Request đang tác động lên User ID: ${val}`);
    next();
});

// Endpoint thống kê người dùng theo domain email
// Lưu ý: Phải đặt trước '/:id' để Express không nhầm lẫn 'stats' là một id
router.get('/stats', userController.getUserStats);

// Các endpoint thao tác trên toàn bộ danh sách users
router.route('/')
    .get(userController.getAllUsers)
    .post(userController.createUser);

// Các endpoint thao tác trên 1 user cụ thể theo ID
router.route('/:id')
    .get(userController.getUserById)
    .patch(userController.updateUser)
    .delete(userController.deleteUser);

module.exports = router;
