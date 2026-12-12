exports.catchAsync = (fn) => {
    return (req, res, next) => {
        fn(req, res, next).catch(err => next(err)); // Bat loi nhan duoc gui vao middleware tiep theo
    };
};