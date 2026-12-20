# ProjectCore API — Postman

Bộ collection được sinh từ controller, request DTO và response DTO hiện tại trong `ProjectCore`, sử dụng định dạng **Postman Collection v2.1**.

## File import

| File | Nội dung |
| --- | --- |
| `ProjectCore.postman_collection.json` | 117 endpoint controller và 5 request vận hành/phục vụ media, có sẵn tham số, body mẫu, authentication và script kiểm tra response. |
| `ProjectCore.Local.postman_environment.json` | Environment mẫu cho API local, gồm URL, biến JWT, refresh token, ID tài nguyên và slug. |

## Import và chạy thử

1. Trong Postman, chọn **Import** và import cả hai file JSON trên.
2. Chọn environment **ProjectCore Local**.
3. Khởi động API ProjectCore với cấu hình database của môi trường local. URL mặc định của environment là `http://localhost:5036`, theo launch profile `http` của dự án. Có thể đổi `baseUrl` sang URL API đang chạy, bỏ dấu `/` cuối URL.
4. Điền `usernameOrEmail` và `password` bằng thông tin tài khoản được cấp quyền phù hợp. Mở **Account & Access → Auth → POST /api/auth/login** rồi chọn **Send**.
5. Script xử lý response tự lưu `authToken`, `refreshToken` và `currentUserId`. Các request yêu cầu xác thực tự sử dụng Bearer token này. Khi cần làm mới phiên, gửi `POST /api/auth/refresh` để cập nhật cả hai token.
6. Chọn request cần kiểm tra và gửi riêng. Collection chứa các thao tác tạo, cập nhật, xóa dữ liệu, đổi mật khẩu và phân quyền. Sử dụng dữ liệu kiểm thử khi gọi các thao tác này.

## API theo nhóm

| Nhóm | Số request | Nội dung |
| --- | ---: | --- |
| Account & Access | 25 | Đăng nhập, đăng ký, refresh/logout, hồ sơ, mật khẩu, người dùng, vai trò và quyền. |
| Public | 18 | Dự án, bài viết, danh mục, tải tài liệu, banner, video, trang chủ, tìm kiếm và gửi yêu cầu tư vấn. |
| Admin | 74 | CRUD nội dung, media, loại dự án, khoảng diện tích, danh mục sản phẩm/bài viết/tài liệu, giao diện, đối tác, đánh giá, liên hệ, audit log và dịch nội dung. |
| Operations & Media Serving | 5 | Health check, metrics, Swagger JSON, GET/HEAD file upload (tùy cấu hình storage). |
| **Tổng** | **122** | |

## Biến và dữ liệu mẫu

| Biến | Cách sử dụng |
| --- | --- |
| `baseUrl` | URL gốc API, mặc định `http://localhost:5036`. |
| `usernameOrEmail`, `password` | Thông tin đăng nhập. |
| `authToken`, `refreshToken`, `currentUserId` | Tự cập nhật khi đăng nhập, đăng ký, refresh hoặc đổi mật khẩu thành công. Đăng xuất sẽ xóa các giá trị này. |
| `newUserName`, `newUserEmail`, `newUserPassword` | Dùng cho API tạo người dùng/đăng ký. Đổi sang dữ liệu kiểm thử chưa tồn tại. |
| `resetEmail`, `resetToken`, `newPassword` | Dùng cho luồng quên/đặt lại hoặc đổi mật khẩu. |
| `projectId`, `projectTypeId`, `projectAreaRangeId`, `postId`, `productId`, `userId`, `roleId`, `contactMessageId` và các biến ID khác | Điền GUID lấy từ response thật. Request tạo tài nguyên và gửi liên hệ tự lưu ID trả về vào biến tương ứng. |
| `mediaId`, `videoMediaId` | Upload ảnh/video trước qua `POST /api/admin/media`. ID file upload tự lưu vào `mediaId`. Khi upload video, gán ID trả về cho `videoMediaId` để tạo video. |
| `locale` | `vi` hoặc `en` cho API public hỗ trợ đa ngôn ngữ. |
| Các biến slug | Lấy slug từ danh sách hoặc chi tiết nội dung tương ứng. |
| `uploadPath` | Đường dẫn file tương đối sau `/uploads/` để kiểm tra phục vụ media. |

Thông tin đăng nhập, mật khẩu và token mẫu để trống. Các body sử dụng dữ liệu minh họa. Với các bộ lọc tùy chọn, bật tham số cần sử dụng trong tab **Params** trước khi gửi request.

## Ví dụ luồng nhận tư vấn

1. Mở **Public → Contact Messages → POST /api/public/contact-messages**. Body mẫu có họ tên, email, điện thoại, công ty, nội dung và `sourcePage: "/"`.
2. Gửi request. Response `201 Created` trả về `data.id`, script tự lưu vào `contactMessageId`.
3. Đăng nhập tài khoản có quyền quản lý liên hệ nếu chưa đăng nhập.
4. Mở **Admin → Contact Messages**. Có thể gọi danh sách, lấy chi tiết theo `contactMessageId` và `PATCH /api/admin/contact-messages/:id/status` để cập nhật trạng thái (`New`, `Read`, `Handled`).

## Kiểm tra collection

- Collection đã được đối chiếu với các HTTP action trong controller, bao gồm các action CRUD kế thừa từ controller danh mục dùng chung, và nhóm request vận hành.
- JSON collection đã được xác thực bằng schema Postman Collection v2.1 chính thức. Các script kiểm thử có kiểm tra mã HTTP và cấu trúc response thành công.
- Các response được chuẩn bị từ cấu trúc DTO và mã trạng thái trong source code với dữ liệu minh họa. Chưa thực hiện request ghi dữ liệu tới một API đang chạy.
