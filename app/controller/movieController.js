const { Movie } = require('../model/movieModel');
const { methodFeature } = require('../utils/methodFeature');
const { catchAsync } = require('../utils/catchAsync');
const { appError } = require('../utils/appError');

// =========================================================================
// CONTROLLER: Quản lý Collection 'movies'
// Xử lý các thao tác RESTful API cho danh sách phim trong MongoDB sample_mflix
// =========================================================================

// Middleware tiện ích: Tự động gán query để lấy top 5 phim có điểm IMDb cao nhất
exports.aliasTopMovies = (req, res, next) => {
    // req.query.limit = '5';
    // req.query.sort = '-imdb.rating';
    // req.query.fields = 'title,year,imdb,genres,poster,plot';
    // next();
    // Trong Express 5, định nghĩa lại thuộc tính query trên instance req
    Object.defineProperty(req, 'query', {
        value: {
            ...req.query,
            limit: '5',
            sort: '-imdb.rating',
            fields: 'title,year,imdb,genres,poster,plot',
            'imdb.rating': { gte: '1' }
        },
        writable: true,
        configurable: true
    });
    next();
};

// 1. Lấy danh sách phim (Hỗ trợ phân trang, lọc nâng cao, sắp xếp và chọn trường)
exports.getAllMovies = catchAsync(async (req, res, next) => {
    const features = new methodFeature(req.query, Movie.find())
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

// 2. Lấy thông tin chi tiết 1 bộ phim theo ID
exports.getMovieById = catchAsync(async (req, res, next) => {
    const movie = await Movie.findById(req.params.id);

    if (!movie) {
        return next(new appError(`Không tìm thấy phim với ID: ${req.params.id}`, 404));
    }

    res.status(200).json({
        status: 'success',
        data: { movie }
    });
});

// 3. Thêm mới một bộ phim vào danh mục
exports.createMovie = catchAsync(async (req, res, next) => {
    const newMovie = await Movie.create(req.body);

    res.status(201).json({
        status: 'success',
        data: { movie: newMovie }
    });
});

// 4. Cập nhật thông tin bộ phim theo ID
exports.updateMovie = catchAsync(async (req, res, next) => {
    const updatedMovie = await Movie.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });

    if (!updatedMovie) {
        return next(new appError(`Không tìm thấy phim với ID: ${req.params.id} để cập nhật`, 404));
    }

    res.status(200).json({
        status: 'success',
        data: { movie: updatedMovie }
    });
});

// 5. Xóa bộ phim khỏi hệ thống
exports.deleteMovie = catchAsync(async (req, res, next) => {
    const deletedMovie = await Movie.findByIdAndDelete(req.params.id);

    if (!deletedMovie) {
        return next(new appError(`Không tìm thấy phim với ID: ${req.params.id} để xóa`, 404));
    }

    res.status(204).json({
        status: 'success',
        data: null
    });
});

// 6. Báo cáo thống kê phim theo thể loại (Aggregation Pipeline)
// Tính tổng số phim, điểm IMDb trung bình và thời lượng trung bình cho từng thể loại
exports.getMovieStats = catchAsync(async (req, res, next) => {
    const stats = await Movie.aggregate([
        // Bóc tách mảng genres thành từng document riêng biệt
        { $unwind: '$genres' },
        // Chỉ xét các phim có điểm đánh giá IMDb hợp lệ
        {
            $match: {
                'imdb.rating': { $gt: 0 }
            }
        },
        // Gom nhóm theo từng thể loại phim
        {
            $group: {
                _id: '$genres',
                numMovies: { $sum: 1 },
                avgRating: { $avg: '$imdb.rating' },
                avgRuntime: { $avg: '$runtime' },
                minRating: { $min: '$imdb.rating' },
                maxRating: { $max: '$imdb.rating' }
            }
        },
        // Làm tròn điểm số trung bình (2 chữ số thập phân)
        {
            $project: {
                genre: '$_id',
                numMovies: 1,
                avgRating: { $round: ['$avgRating', 2] },
                avgRuntime: { $round: ['$avgRuntime', 0] },
                minRating: 1,
                maxRating: 1
            }
        },
        // Sắp xếp thể loại có nhiều phim nhất lên đầu
        {
            $sort: { numMovies: -1 }
        }
    ]);

    res.status(200).json({
        status: 'success',
        data: { stats }
    });
});
