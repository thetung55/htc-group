# CMS-001…012 — Quản trị nội dung (WordPress admin)

| Mục | Giá trị |
|---|---|
| Module | CMS |
| Actor | Admin (vai trò "Quản lý" — 2 tài khoản) |
| Access | PROTECTED (`/wp-login.php` → `/wp-admin/`) |
| Status | VERIFIED (cấu trúc màn hình & trường) · OBSERVED (thao tác lưu/xóa — không thực hiện) |
| Evidence | EV-0401…0418 · [admin-analysis](../../analysis/admin-analysis.md) |

## Mục đích
Cho quản trị viên cập nhật catalog sản phẩm, bài viết dự án/tin tức/chính sách, tài liệu download, banner và video trang chủ.

## Màn hình & trường dữ liệu

### CMS-001/002 Sản phẩm (`sanpham`)
| Trường | Kiểu | Bắt buộc | Ghi chú | Status |
|---|---|---|---|---|
| Tiêu đề | text | UNKNOWN (WP cho phép trống) | | VERIFIED |
| Nội dung | rich text (TinyMCE) | — | Thông số kỹ thuật là danh sách bullet "Thuộc tính: Giá trị" gõ tay | VERIFIED |
| Mô tả ngắn | textarea (excerpt) | — | Mẫu: trống | VERIFIED |
| Ảnh đại diện | chọn từ thư viện | — | Ảnh trong thẻ danh sách | VERIFIED |
| Album ảnh sản phẩm | nhiều ảnh, thêm/xóa từng ảnh | — | Nguồn gallery chi tiết (PROD-004) | VERIFIED |
| Danh mục sản phẩm | checkbox nhiều | — | Có thể tạo danh mục mới ngay trong màn hình | VERIFIED |
| Hiển thị trên trang chủ | checkbox `mh_featured_home` | — | "Sản phẩm được tích sẽ xuất hiện ở phần DANH SÁCH SẢN PHẨM trên trang chủ"; danh sách hiển thị cột "Ẩn/hiện ngoài trang chủ" | VERIFIED |
| Đường dẫn, Trạng thái, Hiển thị, Ngày | chuẩn WP | — | Đã xuất bản / Chờ duyệt / Bản nháp; Công khai / Mật khẩu / Riêng tư | VERIFIED |

Danh sách: tìm kiếm, lọc theo tháng, 20 mục/trang, sửa nhanh, sửa hàng loạt, thùng rác.

### CMS-003 Danh mục sản phẩm
Tên, Đường dẫn, Danh mục cha, Miêu tả, Ảnh đại diện; danh sách có cột Ảnh và số sản phẩm. (EV-0403, EV-0405)

### CMS-004/005 Bài viết & danh mục
Tiêu đề, Nội dung HTML (ảnh dự án nằm trong nội dung), Mô tả ngắn, Ảnh đại diện, Danh mục (nhiều), Thẻ (chưa dùng), Tác giả, Sticky, trường tùy chỉnh `mh_post_views` (lượt xem — sửa tay được). Lọc danh sách theo danh mục và tháng. Hỗ trợ "Viết nội dung bằng AI" (plugin; chọn độ dài, giọng văn). (EV-0406…0408)

### CMS-006/007 File download & danh mục
| Trường | Kiểu | Ghi chú |
|---|---|---|
| Tiêu đề, Ảnh đại diện | | |
| File URL | url + nút "Chọn File" (thư viện) | Mẫu "File download 10" để trống → dữ liệu placeholder |
| Kích thước file | text tự do | Trống → giao diện "N/A" (BR-021) |
| Loại file | select: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, ZIP, RAR, EXE, MP4, AVI, Khác | |
| Số lượt download | number, sửa tay | Cùng giá trị tăng khi tải (DL-003, INFERRED) |
| Danh mục download | checkbox nhiều | 6 danh mục, không có trường icon |
(EV-0409…0411)

### CMS-008 Banner — danh sách ảnh (`banner_gallery`), thêm/xóa, lưu cả danh sách. Không có tiêu đề/link. (EV-0414)
### CMS-009 Video — danh sách {file video, tiêu đề} (`htc_video_library`), thêm/xóa. (EV-0415)
### CMS-010 Trang & menu — Trang chủ/Về chúng tôi/Liên hệ/Download dùng template; nội dung trang chủ là HTML lớn. 2 menu quản lý qua Customizer/Menu. Footer, thông tin liên hệ, chỉ số **không có màn hình cấu hình** (INFERRED: gắn trong theme/HTML). (EV-0412, 0413, 0417)
### CMS-011 Tài khoản — 2 tài khoản "Quản lý"; thêm/xóa/đổi vai trò/gửi đặt lại mật khẩu. (EV-0416)
### CMS-012 Tin nhắn liên hệ — **không có** trên site gốc (EV-0401). Bản rebuild: lưu DB và có màn hình xem (Q-002).

## Business rules liên quan
BR-036…BR-042 trong [05-business-rules.md](../05-business-rules.md).

## Khuyến nghị cho rebuild (PROPOSED)
- Chuẩn hóa thông số thành cặp thuộc tính/giá trị nhưng vẫn cho nhập tự do khi migrate.
- Banner/video/khối trang chủ/footer/thông tin liên hệ thành dữ liệu cấu hình được thay vì HTML gắn cứng.
- Lượt xem/lượt tải: chỉ hệ thống tăng; nếu cần chỉnh tay thì ghi audit log.
- Vai trò tối thiểu: Admin, Biên tập viên (chờ Q-026).

## Không khảo sát
Màn hình Thêm mới, cấu hình nút liên hệ nổi, thao tác lưu/xóa, quyền vai trò khác, biến thể nhiều bản ghi.
