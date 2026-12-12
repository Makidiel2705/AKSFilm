const mongoose = require('mongoose');

// =========================================================================
// SCHEMA: Định nghĩa cấu trúc cho Collection 'theaters' trong sample_mflix
// Chứa thông tin về hệ thống rạp chiếu phim cùng vị trí địa lý (GeoJSON Point)
// =========================================================================
const theaterSchema = new mongoose.Schema(
    {
        theaterId: {
            type: Number,
            required: [true, 'Mã định danh rạp (theaterId) là bắt buộc'],
            unique: true
        },
        location: {
            address: {
                street1: { type: String, trim: true },
                city: { type: String, trim: true },
                state: { type: String, trim: true },
                zipcode: { type: String, trim: true }
            },
            // Cấu trúc GeoJSON Point hỗ trợ lập chỉ mục không gian địa lý (2dsphere geospatial index)
            geo: {
                type: {
                    type: String,
                    enum: ['Point'],
                    default: 'Point'
                },
                coordinates: {
                    type: [Number], // Tọa độ [kinh độ (longitude), vĩ độ (latitude)]
                    default: [0, 0]
                }
            }
        }
    },
    {
        strict: false,
        timestamps: true
    }
);

// Tạo Model liên kết trực tiếp với collection 'theaters' trong MongoDB database
const Theater = mongoose.model('Theater', theaterSchema, 'theaters');

module.exports = { Theater };
