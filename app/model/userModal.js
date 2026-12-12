const mongoose = require('mongoose');
const slugify = require('slugify');

const userSchema = new mongoose.Schema({ // Define Schemas (Structure of collection)
    name: {
        type: String,
        required: [true, 'Username is required']
    },
    email: {
        type: String,
        required: [true, 'email is required'],
        lowercase: true
    },
    password: {
        type: String,
        required: [true, 'password is required']
    },
    slug: String, // Chuỗi tạo từ name (vd: ned-stark)
    active: {
        type: Boolean,
        default: true
    },
    secretUser: {
        type: Boolean,
        default: false
    }
});

// =========================================================================
// 1. DOCUMENT MIDDLEWARE: Chạy TRƯỚC khi gọi .save() hoặc .create()
// Trong hàm này: 'this' chính là DOCUMENT (bản ghi) hiện tại chuẩn bị lưu vào DB.
// =========================================================================
userSchema.pre('save', function () { // run before save() and create() method
    console.log('--- 1. DOCUMENT MIDDLEWARE (pre save) ---');
    // Tự động tạo slug từ name trước khi save (vd: "Ned Stark" => "ned-stark")
    console.log(this);
    if (this.name) {
        this.slug = slugify(this.name, { lower: true });
    }
    // không cần next() vì mongoose sẽ tự động next() khi thấy không có tham số
});

// =========================================================================
// 2. QUERY MIDDLEWARE: Chạy TRƯỚC khi thực thi các lệnh find (find, findOne...)
// Trong hàm này: 'this' chính là MONGOOSE QUERY OBJECT (công cụ truy vấn).
// =========================================================================
userSchema.pre(/^find/, function () { // run before find, findOne, findById, findByIdAndUpdate, findByIdAndDelete
    console.log('--- 2. QUERY MIDDLEWARE (pre find) ---');
    console.log(this);
    // Tự động ẩn các user bị khóa (active = false) hoặc user bí mật khỏi mọi câu find
    this.find({ secretUser: { $ne: true }, active: { $ne: false } });
    this.start = Date.now(); // Ghi nhận thời điểm bắt đầu query
});

userSchema.post(/^find/, function (docs) {
    // Chạy SAU khi query hoàn tất để đo thời gian truy vấn DB
    console.log(`--- 2. QUERY MIDDLEWARE (post find): Thời gian chạy ${Date.now() - this.start} ms ---`);
});

// =========================================================================
// 3. AGGREGATION MIDDLEWARE: Chạy TRƯỚC khi thực thi pipeline aggregate()
// Trong hàm này: 'this' chính là AGGREGATION OBJECT (đối tượng pipeline).
// =========================================================================
userSchema.pre('aggregate', function () { // run before aggregate() method
    console.log('--- 3. AGGREGATION MIDDLEWARE (pre aggregate) ---');
    console.log(this);
    // Tự động chèn 1 bước $match vào ĐẦU PIPELINE để lọc bỏ secretUser
    this.pipeline().unshift({ $match: { secretUser: { $ne: true } } });
});

// =========================================================================
// 4. MODEL MIDDLEWARE: Chạy ở cấp độ Model (như hàm insertMany)
// Trong hàm này: 'this' chính là MODEL (Mongoose Model).
// =========================================================================
userSchema.pre('insertMany', function (docs) { // run before insertMany method
    console.log('--- 4. MODEL MIDDLEWARE (pre insertMany) ---');
    console.log(`Chuẩn bị thêm hàng loạt ${docs.length} bản ghi...`);
    console.log(this);
});

exports.user = mongoose.model('user', userSchema, 'users');

