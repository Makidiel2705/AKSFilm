const { user } = require('../model/userModal');
const { methodFeature } = require('../utils/methodFeature');
const { catchAsync } = require('../utils/catchAsync');
const { appError } = require('../utils/appError');

// =========================================================================
// CONTROLLER: Quản lý Collection 'users'
// Xử lý các nghiệp vụ liên quan đến tài khoản người dùng
// =========================================================================

// 1. Lấy danh sách users (Hỗ trợ lọc, sắp xếp, chọn trường hiển thị, phân trang)
exports.getAllUsers = catchAsync(async (req, res, next) => {
    // Khởi tạo methodFeature áp dụng các tính năng truy vấn linh hoạt
    const features = new methodFeature(req.query, user.find())
        .filtering()
        .sorting()
        .fieldLimit()
        .pagination();

    const users = await features.queryObj.exec();

    res.status(200).json({
        status: 'success',
        results: users.length,
        data: { users }
    });
});

// 2. Lấy thông tin 1 user theo ID
exports.getUserById = catchAsync(async (req, res, next) => {
    const foundUser = await user.findById(req.params.id);

    if (!foundUser) {
        return next(new appError(`Không tìm thấy user với ID: ${req.params.id}`, 404));
    }

    res.status(200).json({
        status: 'success',
        data: { user: foundUser }
    });
});

// 3. Tạo mới một user
exports.createUser = catchAsync(async (req, res, next) => {
    const newUser = await user.create(req.body);

    res.status(201).json({
        status: 'success',
        data: { user: newUser }
    });
});

// 4. Cập nhật thông tin user theo ID
exports.updateUser = catchAsync(async (req, res, next) => {
    const updatedUser = await user.findByIdAndUpdate(req.params.id, req.body, {
        new: true, // Trả về bản ghi mới sau khi cập nhật
        runValidators: true // Áp dụng các quy tắc validate trong schema
    });

    if (!updatedUser) {
        return next(new appError(`Không tìm thấy user với ID: ${req.params.id} để cập nhật`, 404));
    }

    res.status(200).json({
        status: 'success',
        data: { user: updatedUser }
    });
});

// 5. Xóa user theo ID
exports.deleteUser = catchAsync(async (req, res, next) => {
    const deletedUser = await user.findByIdAndDelete(req.params.id);

    if (!deletedUser) {
        return next(new appError(`Không tìm thấy user với ID: ${req.params.id} để xóa`, 404));
    }

    // Trả về mã 204 No Content theo chuẩn RESTful khi xóa thành công
    res.status(204).json({
        status: 'success',
        data: null
    });
});

// 6. Thống kê Users theo domain email (Aggregation Pipeline)
exports.getUserStats = catchAsync(async (req, res, next) => {
    const stats = await user.aggregate([
        {
            $match: {
                email: { $regex: /@/ }
            }
        },
        {
            $project: {
                name: 1,
                email: 1,
                domain: { $arrayElemAt: [{ $split: ['$email', '@'] }, 1] }
            }
        },
        {
            $group: {
                _id: '$domain',
                numUsers: { $sum: 1 },
                userNames: { $push: '$name' }
            }
        },
        {
            $sort: { numUsers: -1 }
        }
    ]);

    res.status(200).json({
        status: 'success',
        data: { stats }
    });
});
