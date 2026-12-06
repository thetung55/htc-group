# Public Page Inventory — t-design.vn

Mỗi template được inspect bằng inspect-page.ts (1440x900, kèm XHR/fetch). 10 template có ảnh responsive 3 viewport (EV-0301).

| Page ID | Tên | URL mẫu | Template | HTTP | Load (ms)* | Evidence | Trạng thái |
|---|---|---|---|---|---|---|---|
| PAGE-001 | Trang chủ | / | home | 200 | 6947 | EV-0101, EV-0201…0207 | INSPECTED |
| PAGE-002 | Về chúng tôi | /ve-chung-toi | page-about | 200 | 3888 | EV-0102 | INSPECTED |
| PAGE-003 | Liên hệ | /lien-he | page-contact | 200 | 8008 | EV-0103, EV-0214 | INSPECTED |
| PAGE-004 | Tất cả sản phẩm | /san-pham | archive-sanpham | 200 | 3074 | EV-0104, EV-0218 | INSPECTED |
| PAGE-005 | Danh mục sản phẩm | /danh-muc-san-pham/moving-head-light | taxonomy-danh-muc-san-pham | 200 | 6691 | EV-0105, EV-0217 | INSPECTED |
| PAGE-006 | Chi tiết sản phẩm | /san-pham/12x40w-led-moving-head-light-with-zoom | single-sanpham | 200 | 3339 | EV-0106, EV-0215, EV-0216 | INSPECTED |
| PAGE-007 | Danh mục dự án | /category/du-an | category (lưới dự án) | 200 | 7018 | EV-0107 | INSPECTED |
| PAGE-008 | Danh mục tin tức | /category/tin-tuc | category (danh sách + sidebar) | 200 | 2753 | EV-0108 | INSPECTED |
| PAGE-009 | Chi tiết dự án | /quan-bar-h2-club-ninh-binh | single-post | 200 | 3333 | EV-0109, EV-0220 | INSPECTED |
| PAGE-010 | Chi tiết tin tức | /7-buoc-trong-quy-trinh-thiet-ke-cua-htc-group | single-post | 200 | 7744 | EV-0110 | INSPECTED |
| PAGE-011 | Chính sách bảo mật | /chinh-sach-bao-mat | single-post | 200 | 3956 | EV-0111 | INSPECTED (nội dung trống) |
| PAGE-012 | Download | /download | page-download | 200 | 5754 | EV-0112, EV-0211…0213 | INSPECTED |
| PAGE-013 | Danh mục download | /danh-muc-download/product-catalog | taxonomy-danh-muc-download | 200 | 3909 | EV-0113 | INSPECTED |
| PAGE-014 | Chi tiết file download | /download-file/file-download-1 | single-download-file | 200 | 8270 | EV-0114 | INSPECTED (nội dung trống) |
| PAGE-015 | Cửa hàng | /cua-hang | page (WooCommerce) | 200 | 2940 | EV-0115 | INSPECTED (rỗng) |
| PAGE-016 | Giỏ hàng | /gio-hang | page (WooCommerce) | 200 | 3612 | EV-0116 | INSPECTED (rỗng) |
| PAGE-017 | Thanh toán | /thanh-toan | page (WooCommerce) | 200 | 3135 | EV-0117 | INSPECTED (rỗng) |
| PAGE-018 | Tài khoản | /tai-khoan | page (WooCommerce) | 200 | 4275 | EV-0118 | INSPECTED (rỗng) |
| PAGE-019 | Trang tác giả | /author/diep | author archive | 200 | 3181 | EV-0119 | INSPECTED |
| PAGE-020 | Trang 404 | /du-an | 404 | 404 | 3133 | EV-0120 | INSPECTED |
| PAGE-021 | Sample Page | /sample-page | page | 200 | 9247 | EV-0121 | INSPECTED (nội dung mẫu WP) |
| PAGE-022 | Hướng dẫn mua hàng | /huong-dan-mua-hang | single-post | 200 | 5618 | EV-0122 | INSPECTED (nội dung trống) |
| PAGE-023 | Kết quả tìm kiếm | /?s=… | search | 200 | — | EV-0209, EV-0210 | INSPECTED |

\* Thời gian từ lúc điều hướng tới networkidle (tối đa 8 s) từ một máy khảo sát duy nhất — chỉ mang tính tham khảo, không phải số đo hiệu năng.

## Thành phần dùng chung trên mọi trang (OBSERVED, EV-0101…0122)
- Header desktop: logo, menu 8 mục (dropdown "Sản phẩm"), ô tìm kiếm, nút HOTLINE (tel:).
- Header mobile/tablet (≤ 1024 px theo media query; xác minh ở 768 và 390): logo, icon tìm kiếm, thanh dưới "Home | Về chúng tôi | Xem thêm ☰".
- Footer 4 cột + logo + mạng xã hội + menu footer + copyright + bộ đếm truy cập.
- 4 nút liên hệ nổi (Facebook, Zalo, Gọi, Email).
- Banner hero theo từng loại trang (sản phẩm, liên hệ…).
- Console: 3 lỗi 404 tài nguyên trên mọi trang, do đường dẫn script tương đối sai (`/{trang}/jquery/jquery-min.js`, `/{trang}/jquery/jquery-migrate.min.js`, `/{trang}/dynamic-contact-button/…`) — EV-0213, EV-0214.
