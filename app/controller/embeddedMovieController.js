const { EmbeddedMovie } = require('../model/embeddedMovieModel');
const { methodFeature } = require('../utils/methodFeature');
const { catchAsync } = require('../utils/catchAsync');
const { appError } = require('../utils/appError');

// =========================================================================
// CONTROLLER: Quản lý Collection 'embedded_movies'
// Tương tự collection 'movies' nhưng chứa thêm dữ liệu vector embeddings
// =========================================================================

// 1. Lấy danh sách phim nhúng vector
exports.getAllEmbeddedMovies = catchAsync(async (req, res, next) => {
    // Không trả về các mảng vector lớn mặc định trừ khi được yêu cầu để tối ưu băng thông
    const features = new methodFeature(req.query, EmbeddedMovie.find())
        .filtering()
        .sorting()
        .fieldLimit()
        .pagination();

    const movies = await features.queryObj.exec();

    res.status(200).json({
        status: 'success',
        results: movies.length,
        data: { movies }
    });
});

// 2. Lấy thông tin chi tiết 1 bộ phim nhúng theo ID
exports.getEmbeddedMovieById = catchAsync(async (req, res, next) => {
    const movie = await EmbeddedMovie.findById(req.params.id);

    if (!movie) {
        return next(new appError(`Không tìm thấy phim nhúng với ID: ${req.params.id}`, 404));
    }

    res.status(200).json({
        status: 'success',
        data: { movie }
    });
});

// 3. Tạo mới 1 bản ghi phim nhúng
exports.createEmbeddedMovie = catchAsync(async (req, res, next) => {
    const newMovie = await EmbeddedMovie.create(req.body);

    res.status(201).json({
        status: 'success',
        data: { movie: newMovie }
    });
});

// 4. Cập nhật phim nhúng theo ID
exports.updateEmbeddedMovie = catchAsync(async (req, res, next) => {
    const updatedMovie = await EmbeddedMovie.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });

    if (!updatedMovie) {
        return next(new appError(`Không tìm thấy phim nhúng với ID: ${req.params.id} để cập nhật`, 404));
    }

    res.status(200).json({
        status: 'success',
        data: { movie: updatedMovie }
    });
});

// 5. Xóa phim nhúng theo ID
exports.deleteEmbeddedMovie = catchAsync(async (req, res, next) => {
    const deletedMovie = await EmbeddedMovie.findByIdAndDelete(req.params.id);

    if (!deletedMovie) {
        return next(new appError(`Không tìm thấy phim nhúng với ID: ${req.params.id} để xóa`, 404));
    }

    res.status(204).json({
        status: 'success',
        data: null
    });
});
