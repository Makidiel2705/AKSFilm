## Tính Năng Chính

1. **Khám Phá & Lọc Phim (Film Explorer):**
   - Danh sách phim từ MongoDB với phân trang, tìm kiếm động (Debounce).
   - Lọc theo thể loại, sắp xếp theo điểm IMDb hoặc năm phát hành.
   - Banner Top 5 phim có điểm IMDb cao nhất.
   - Xem chi tiết phim trong popup Modal (poster, plot, rating, đạo diễn, diễn viên).
2. **Hệ Thống Bình Luận (Interactive Comments):**
   - Xem danh sách bình luận của từng bộ phim.
   - Gửi bình luận mới trực tiếp qua API `POST /api/v1/comments` và cập nhật tức thì (DOM Injection).
3. **Cụm Rạp Chiếu Phim (Cinema Explorer):**
   - Xem danh sách cụm rạp chiếu, lọc theo tên thành phố.
   - Xem địa chỉ và tọa độ GeoJSON.
4. **DevOps Monitoring & System Healthcheck:**
   - Endpoint `/health` cung cấp thông tin Uptime, RAM (Heap/RSS), trạng thái kết nối MongoDB, phiên bản Node.js.
   - Hỗ trợ IP Whitelisting bảo vệ an ninh hệ thống.

---

## Công Nghệ Sử Dụng

- **Backend:** Node.js, Express 5 (`express@5.2.1`), Mongoose 9 (`mongoose@9.9.4`).
- **Database:** MongoDB Atlas (`sample_mflix`).
- **Frontend:** HTML5 Semantic, Vanilla CSS (Glassmorphism, Dark mode, Animation), Vanilla JavaScript (ES6+). Không dùng framework cồng kềnh, tối ưu tốc độ tải trang cực nhanh.

---

## Cấu Trúc Thư Mục

```text
Film Project/
├── controller/          # Bộ điều khiển xử lý logic API (Movies, Theaters, Comments...)
├── model/               # Mongoose Schemas (Movie, Theater, Comment, User)
├── routes/              # Express Routers định tuyến API
├── utils/               # Tiện ích bổ trợ (APIFeatures, catchAsync, appError)
├── frontend/            # Mã nguồn giao diện chính (HTML, CSS, JS)
├── public/              # Thư mục chứa static assets phục vụ trình duyệt
├── config.env.example   # File mẫu biến môi trường
├── index.js             # Cấu hình Express app và middleware
├── server.js            # Khởi động server và kết nối MongoDB
├── DEVOPS_API_GUIDE.md  # Tài liệu chi tiết các endpoint API cho DevOps
└── package.json         # Danh sách thư viện và scripts
```
