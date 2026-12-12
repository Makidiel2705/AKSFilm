const { Theater } = require('../model/theaterModel');
const { methodFeature } = require('../utils/methodFeature');
const { catchAsync } = require('../utils/catchAsync');
const { appError } = require('../utils/appError');

// =========================================================================
// CONTROLLER: Quản lý Collection 'theaters'
// Xử lý thông tin các cụm rạp chiếu phim và dữ liệu vị trí địa lý
// =========================================================================

// 1. Lấy danh sách tất cả các cụm rạp (Hỗ trợ phân trang và lọc)
exports.getAllTheaters = catchAsync(async (req, res, next) => {
    const features = new methodFeature(req.query, Theater.find())
        .filtering()
        .sorting()
        .fieldLimit()
        .pagination();

    const theaters = await features.queryObj.exec();

    res.status(200).json({
        status: 'success',
        results: theaters.length,
        data: { theaters }
    });
});

// 2. Lấy thông tin chi tiết 1 rạp theo ID MongoDB
exports.getTheaterById = catchAsync(async (req, res, next) => {
    const theater = await Theater.findById(req.params.id);

    if (!theater) {
        return next(new appError(`Không tìm thấy rạp với ID: ${req.params.id}`, 404));
    }

    res.status(200).json({
        status: 'success',
        data: { theater }
    });
});

// 3. Tìm danh sách rạp theo tên thành phố
exports.getTheatersByCity = catchAsync(async (req, res, next) => {
    const { city } = req.params;
    // Tìm kiếm không phân biệt chữ hoa/thường bằng biểu thức chính quy (case-insensitive)
    const theaters = await Theater.find({
        'location.address.city': { $regex: new RegExp(`^${city}$`, 'i') }
    });

    res.status(200).json({
        status: 'success',
        results: theaters.length,
        data: { theaters }
    });
});

// 4. Thêm một cụm rạp mới
exports.createTheater = catchAsync(async (req, res, next) => {
    const newTheater = await Theater.create(req.body);

    res.status(201).json({
        status: 'success',
        data: { theater: newTheater }
    });
});

// 5. Cập nhật thông tin rạp theo ID
exports.updateTheater = catchAsync(async (req, res, next) => {
    const updatedTheater = await Theater.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });

    if (!updatedTheater) {
        return next(new appError(`Không tìm thấy rạp với ID: ${req.params.id} để cập nhật`, 404));
    }

    res.status(200).json({
        status: 'success',
        data: { theater: updatedTheater }
    });
});

// 6. Xóa cụm rạp theo ID
exports.deleteTheater = catchAsync(async (req, res, next) => {
    const deletedTheater = await Theater.findByIdAndDelete(req.params.id);

    if (!deletedTheater) {
        return next(new appError(`Không tìm thấy rạp với ID: ${req.params.id} để xóa`, 404));
    }

    res.status(204).json({
        status: 'success',
        data: null
    });
});
