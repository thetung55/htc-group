# Admin (WP) Business Analysis — t-design.vn

Ngày: 2026-12-06 · Tài khoản: vai trò "Quản lý" do người dùng tự đăng nhập · Chế độ: chỉ đọc (POST bị chặn, không bấm Lưu) · Màn hình sửa: 1 bản ghi mẫu/loại (được người dùng cho phép).

## 1. Mô hình dữ liệu quản trị quan sát được (VERIFIED)

| Loại nội dung | WP type | Trường nghiệp vụ | Evidence |
|---|---|---|---|
| Sản phẩm | CPT `sanpham` | Tiêu đề; Nội dung (HTML — **thông số là danh sách bullet "Thuộc tính: Giá trị" gõ tay**); Mô tả ngắn (excerpt); Ảnh đại diện; Album ảnh (`album_sanpham`, nhiều ảnh, thêm/xóa); Danh mục (chọn nhiều); "Hiển thị trên trang chủ" (`mh_featured_home`); Đường dẫn; Trạng thái/Hiển thị/Ngày xuất bản | EV-0404 |
| Danh mục sản phẩm | taxonomy `danh-muc-san-pham` | Tên, Đường dẫn, Danh mục cha, Miêu tả, Ảnh đại diện (`term_image_id`) | EV-0403, EV-0405 |
| Bài viết (dự án, dự án thiết kế, tin tức, chính sách) | `post` | Tiêu đề, Nội dung HTML, Mô tả ngắn, Ảnh đại diện, Danh mục (chọn nhiều), Thẻ (chưa dùng), Tác giả, Sticky, Lượt xem (`mh_post_views` — trường tùy chỉnh, sửa tay được) | EV-0406…0408 |
| Danh mục bài viết | `category` | Tên, Đường dẫn, Danh mục cha, Miêu tả. Hiện có: Chính sách và bảo mật (5), Dự án, Dự án thiết kế, Tin tức, Uncategorized | EV-0407 |
| File download | CPT `download-file` | Tiêu đề; Ảnh đại diện; File URL (chọn từ thư viện hoặc dán URL); Kích thước file (text tự do); Loại file (13 lựa chọn); **Số lượt download (ô số, sửa tay)**; Danh mục (chọn nhiều) | EV-0409, EV-0411 |
| Danh mục download | taxonomy `danh-muc-download` | Tên, Đường dẫn, Danh mục cha, Miêu tả (icon trên giao diện public **không** cấu hình ở đây → INFERRED: gắn cứng trong theme) | EV-0410 |
| Trang | `page` | Trang chủ, Về chúng tôi, Liên hệ, Download dùng mẫu trang riêng (template); **nội dung trang chủ là HTML ~110 KB trong trình soạn thảo** — không có trường cấu hình riêng cho từng khối | EV-0412, EV-0413 |
| Banner trang chủ | option `banner_gallery` | Danh sách ảnh (hiện 2); chỉ ảnh, không tiêu đề/link | EV-0414 |
| Thư viện video | option `htc_video_library` | Danh sách {file video từ thư viện, tiêu đề} (hiện 4) | EV-0415 |
| Menu | nav menus | 2 menu (header 12 mục; menu thứ hai) | EV-0417 |
| Người dùng | users | 2 tài khoản "Quản lý" | EV-0416 |

## 2. Thao tác nghiệp vụ có sẵn (OBSERVED — không thực hiện)
| Màn hình | Thao tác |
|---|---|
| Danh sách sản phẩm / bài viết / file | Tìm kiếm, lọc theo tháng (bài viết thêm lọc danh mục), phân trang 20/trang, sắp xếp theo tiêu đề, sửa nhanh, sửa hàng loạt, bỏ vào thùng rác, xem |
| Danh mục | Thêm (form bên trái), sửa nhanh, xóa, xóa hàng loạt |
| Sửa sản phẩm/bài/file | Lưu nháp, Xem trước, Cập nhật, đổi trạng thái (Đã xuất bản/Chờ duyệt/Bản nháp), hiển thị (Công khai/Mật khẩu/Riêng tư), hẹn giờ xuất bản |
| Banner / Video | Thêm ảnh/video, xóa (x), Lưu thay đổi (lưu cả danh sách) |
| Tài khoản | Thêm, xóa, đổi vai trò, gửi đặt lại mật khẩu |

## 3. Phát hiện chính
1. **"Sản phẩm nổi bật" trên trang chủ = sản phẩm được tích `mh_featured_home`** (chú thích trong admin). Trả lời Q-009 cho sản phẩm. Tiêu chí dự án trên trang chủ vẫn UNKNOWN.
2. **Thông số sản phẩm là văn bản tự do** trong nội dung (không có trường có cấu trúc) — trả lời Q-017.
3. **Lượt tải là số nhập tay được** (`download_count`) và lượt xem bài là custom field `mh_post_views` — admin có thể sửa trực tiếp.
4. **File download mẫu không có File URL** ("File download 10") → dữ liệu download hiện tại là placeholder (Q-022, mới kiểm 1/10 file).
5. **Không có màn hình quản lý tin nhắn liên hệ** trong admin. Kết hợp với form `action=""` → nơi lưu tin nhắn trên site gốc vẫn UNKNOWN. Bản rebuild: lưu DB (theo người dùng, Q-002).
6. **Nội dung trang chủ, giới thiệu, footer, thông tin liên hệ, chỉ số không có màn hình cấu hình** — trang chủ là HTML lớn trong trang, footer/liên hệ/chỉ số không thấy trong Customizer → INFERRED: gắn cứng trong theme hoặc trong HTML trang.
7. Danh mục có trường "Danh mục cha" nhưng tất cả danh mục hiện là cấp 1.
8. Sản phẩm: 58 trong admin = 58 trên trang danh sách = 58 URL sitemap (đính chính 2026-12-06: trước đây ghi 62 do đếm nhầm 4 URL `/danh-muc-san-pham/`).
9. Plugin hỗ trợ nghiệp vụ: viết nội dung bằng AI (`wio-ai`), tối ưu ảnh WebP, Rank Math (meta SEO còn lưu trên trang), Advanced Editor Tools.
10. WooCommerce đã từng được cài (vai trò Shop manager/Customer, 4 trang shop) nhưng không có menu Sản phẩm WooCommerce → không dùng (BR-031).

## 4. Không khảo sát (theo phạm vi người dùng chọn / an toàn)
- Màn hình "Thêm mới" (post-new.php tạo bản nháp rác).
- Cấu hình nút liên hệ nổi (dcb-settings), Thiết lập Menu chi tiết, Plugin, Cài đặt, Công cụ, Bình luận, Thư viện.
- Mọi thao tác Lưu/Cập nhật/Xóa; quyền của vai trò khác ngoài "Quản lý".
- Biến thể trường dữ liệu giữa nhiều bản ghi (chỉ 1 mẫu/loại).
