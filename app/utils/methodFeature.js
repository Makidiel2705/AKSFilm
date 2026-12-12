class methodFeature {
    constructor(queryStr, queryObj) {
        this.queryStr = queryStr; // Ex: req.query
        this.queryObj = queryObj; // Ex: user.find();
    }
    filtering() {
        // 1A) FILTERING CƠ BẢN
        let URLParam = { ...this.queryStr }; // copy queryStr sang URLParam
        const excludedField = ['page', 'sort', 'limit', 'fields']; // các trường không có trong data
        excludedField.forEach(el => delete URLParam[el]); // delete các trường không có trong data

        // 1B) FILTERING NÂNG CAO (gte, gt, lte, lt)
        URLParam = JSON.stringify(URLParam); // chuyển URLParam thành chuỗi để regex có thể hoạt động
        URLParam = URLParam.replaceAll(/\b(gte|gt|lte|lt)\b/g, match => `$${match}`); // dùng replaceAll với regex để thay thế tất cả toán tử gte, gt, lte, lt thành $gte, $gt, $lte, $lt
        // { difficulty: 'easy', duration: '5', price: { lte: '1000' } }
        // => {difficulty: 'easy', duration: { $gte: 5 }, price: { $lte: 1000 }}

        // BUILD QUERY
        this.queryObj = this.queryObj.find(JSON.parse(URLParam)); // chuyển ngược lại thành object để query
        // biến query là một Query Object
        return this; // return this instance create from this class
    }
    sorting() {
        // 2) SẮP XẾP (SORTING)
        if (this.queryStr.sort) { // nếu có req.query.sort
            const sortBy = this.queryStr.sort.replaceAll(',', ' '); // replace dấu phẩy thành khoảng trắng
            // ví dụ: req.query.sort = "price,ratingsAverage" => sortBy = "price ratingsAverage": 
            // xếp theo thứ tự price từ trên xuống, nếu = nhau xét ratingsAverage
            this.queryObj = this.queryObj.sort(sortBy); // sort theo req.query.sort
            // thêm vào queryObj method sort
        } else { // nếu không có req.query.sort
            this.queryObj = this.queryObj.sort('-createdAt'); // sort theo createdAt (Query.prototype.sort())
            // return mongooseQueryObject (có thể tiếp tục chaining)
        }
        return this;
    }
    fieldLimit() {
        // 3) CHỌN TRƯỜNG HIỂN THỊ (FIELD LIMITING) 
        if (this.queryStr.fields) {
            const fields = this.queryStr.fields.replaceAll(',', ' ');
            // ví dụ: req.query.fields = "name,price,ratingsAverage" => fields = "name price ratingsAverage": 
            // chỉ hiện name, price, ratingsAverage
            this.queryObj = this.queryObj.select(fields);
        } else {
            this.queryObj = this.queryObj.select('-__v'); // mặc định không hiện __v
        }
        return this;
    }
    pagination() {
        // 4) PHÂN TRANG (PAGINATION)
        const page = this.queryStr.page * 1 || 1; // page mặc định = 1
        const limit = this.queryStr.limit * 1 || 100; // limit mặc định = 100
        const skip = (page - 1) * limit; // skip = (page - 1) * limit
        // ví dụ: page = 2, limit = 100 => skip = (2 - 1) * 100 = 100
        // query.skip(100).limit(100) => lấy từ user thứ 101 đến user thứ 200
        // query.skip(skip).limit(limit

        this.queryObj = this.queryObj.skip(skip).limit(limit);
        return this;
    }
}

module.exports = { methodFeature };