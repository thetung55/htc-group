# Protected Page Inventory — WP Admin (chỉ khu vực nghiệp vụ)

Phạm vi theo yêu cầu: chỉ tính năng nghiệp vụ; bỏ qua tính năng mặc định/nâng cao của WordPress (Plugin, Công cụ, Cài đặt chung, Bình luận, Thư viện, Cập nhật, Sửa tệp…). Chi tiết: [admin-analysis.md](admin-analysis.md).

| ID | Màn hình | URL | Status | Evidence |
|---|---|---|---|---|
| ADM-001 | Dashboard + menu | /wp-admin/ | VERIFIED | EV-0401 |
| ADM-002 | Danh sách sản phẩm | edit.php?post_type=sanpham | VERIFIED | EV-0402 |
| ADM-003 | Sửa sản phẩm | post.php?post={id}&action=edit | VERIFIED (1 mẫu) | EV-0404 |
| ADM-004 | Thêm sản phẩm | post-new.php?post_type=sanpham | NOT inspected (tạo bản nháp rác) — giả định cùng form với ADM-003 (INFERRED) | — |
| ADM-005 | Danh mục sản phẩm (danh sách/thêm/sửa) | edit-tags.php / term.php ?taxonomy=danh-muc-san-pham | VERIFIED | EV-0403, EV-0405 |
| ADM-006 | Danh sách bài viết | edit.php | VERIFIED | EV-0406 |
| ADM-007 | Sửa bài viết | post.php?post={id}&action=edit | VERIFIED (1 mẫu: dự án) | EV-0408 |
| ADM-008 | Danh mục / Thẻ bài viết | edit-tags.php?taxonomy=category / post_tag | VERIFIED | EV-0407 |
| ADM-009 | Danh sách Download Files | edit.php?post_type=download-file | VERIFIED | EV-0409 |
| ADM-010 | Sửa Download File | post.php?post={id}&action=edit | VERIFIED (1 mẫu) | EV-0411 |
| ADM-011 | Danh mục download | edit-tags.php / term.php ?taxonomy=danh-muc-download | VERIFIED | EV-0410 |
| ADM-012 | Trang (danh sách) | edit.php?post_type=page | VERIFIED | EV-0412 |
| ADM-013 | Sửa trang (Trang chủ) | post.php?post=23&action=edit | VERIFIED (1 mẫu) | EV-0413 |
| ADM-014 | Banner Settings | admin.php?page=banner-settings | VERIFIED | EV-0414 |
| ADM-015 | Video Settings | admin.php?page=video-settings | VERIFIED | EV-0415 |
| ADM-016 | Tài khoản | users.php | VERIFIED (dữ liệu cá nhân làm mờ) | EV-0416 |
| ADM-017 | Customizer (menu, nhận diện) | customize.php | VERIFIED | EV-0417 |
| ADM-018 | Nút liên hệ (plugin dynamic-contact-buttons) | admin.php?page=dcb-settings | NOT inspected (ngoài phạm vi người dùng chọn) | — |
| ADM-019 | Thiết lập Menu | nav-menus.php | NOT inspected (cấu trúc menu xem qua Customizer) | EV-0417 |
| ADM-020 | Tin nhắn liên hệ | — | **Không tồn tại** trong menu quản trị | EV-0401 |
