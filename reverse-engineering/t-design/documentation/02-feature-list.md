# Feature List — t-design.vn

Status: VERIFIED · OBSERVED · INFERRED · UNKNOWN · NOT_ACCESSIBLE · NOT_APPLICABLE. Priority (cho bản rebuild): P0–P3.
Actor chính: **Khách truy cập (Visitor)** — website không có vai trò người dùng đăng nhập nào quan sát được. **Quản trị viên nội dung (Editor/Admin)** chỉ được suy ra từ việc site dùng WordPress (INFERRED).

## Modules

| Module code | Module | Mô tả | Pages |
|---|---|---|---|
| NAV | Điều hướng & layout chung | Header, menu, sticky, breadcrumb, footer, phân trang | tất cả |
| SEARCH | Tìm kiếm | Tìm kiếm toàn site | PAGE-023 |
| HOME | Trang chủ | Các khối giới thiệu, carousel | PAGE-001 |
| ABOUT | Giới thiệu | Trang Về chúng tôi | PAGE-002 |
| PROD | Sản phẩm | Catalog sản phẩm (không bán online) | PAGE-004, 005, 006 |
| PROJ | Dự án | Portfolio thi công & thiết kế | PAGE-007, 009 |
| NEWS | Tin tức & chính sách | Bài viết, chính sách, trang tác giả | PAGE-008, 010, 011, 019, 022 |
| DL | Download | Thư viện tài liệu/video | PAGE-012, 013, 014 |
| CONTACT | Liên hệ | Thông tin liên hệ, form, nút nổi, bản đồ | PAGE-003, toàn site |
| STAT | Thống kê | Lượt xem bài, bộ đếm truy cập | PAGE-009, footer |
| SHOP | Thương mại điện tử | Trang cửa hàng/giỏ/thanh toán/tài khoản (rỗng) | PAGE-015…018 |
| SYS | Hệ thống | 404, SEO, sitemap | PAGE-020, 021 |
| CMS | Quản trị nội dung | Back-office WordPress (khảo sát chỉ đọc) | ADM-001…020 |
| AUTH | Xác thực | Khách hàng: không có; quản trị: wp-login | — |

## Features

| Feature ID | Feature name | Module | Actor | Access | Pages | Priority | Status | Confidence | Evidence | Spec |
|---|---|---|---|---|---|---|---|---|---|---|
| NAV-001 | Menu chính desktop có dropdown danh mục sản phẩm | NAV | Visitor | PUBLIC | tất cả | P0 | OBSERVED | High (dropdown hover chưa test) | EV-0101 | [spec](03-feature-specifications/NAV-navigation.md) |
| NAV-002 | Header cố định khi cuộn (sticky) | NAV | Visitor | PUBLIC | tất cả | P1 | VERIFIED | High | EV-0206 | [spec](03-feature-specifications/NAV-navigation.md) |
| NAV-003 | Menu mobile/tablet dạng overlay ("Xem thêm ☰") | NAV | Visitor | PUBLIC | tất cả | P0 | VERIFIED | High | EV-0221, EV-0223 | [spec](03-feature-specifications/NAV-navigation.md) |
| NAV-004 | Breadcrumb | NAV | Visitor | PUBLIC | 004–014, 022, 023 | P2 | OBSERVED | High | EV-0105, EV-0106, EV-0220 | [spec](03-feature-specifications/NAV-navigation.md) |
| NAV-005 | Footer: thông tin công ty, chính sách, danh mục, bản đồ, MXH, menu, copyright | NAV | Visitor | PUBLIC | tất cả | P0 | OBSERVED | High | EV-0302 | [spec](03-feature-specifications/NAV-navigation.md) |
| NAV-006 | Phân trang danh sách (← Trước 1 2 … Sau →) | NAV | Visitor | PUBLIC | 004, 005, 007, 019 | P1 | VERIFIED | High | EV-0218 | [spec](03-feature-specifications/NAV-navigation.md) |
| SEARCH-001 | Tìm kiếm toàn site từ header (desktop) | SEARCH | Visitor | PUBLIC | tất cả | P1 | VERIFIED | High | EV-0208, EV-0209 | [spec](03-feature-specifications/SEARCH-001-site-search.md) |
| SEARCH-002 | Popup tìm kiếm trên mobile | SEARCH | Visitor | PUBLIC | tất cả | P1 | VERIFIED | High | EV-0222 | [spec](03-feature-specifications/SEARCH-001-site-search.md) |
| SEARCH-003 | Trang kết quả tìm kiếm + trạng thái rỗng | SEARCH | Visitor | PUBLIC | PAGE-023 | P1 | VERIFIED | High | EV-0209, EV-0210 | [spec](03-feature-specifications/SEARCH-001-site-search.md) |
| HOME-001 | Banner hero dạng carousel (mũi tên, chấm) | HOME | Visitor | PUBLIC | PAGE-001 | P1 | VERIFIED | High | EV-0201 | [spec](03-feature-specifications/HOME-homepage.md) |
| HOME-002 | Carousel "Dự án đã thi công" (tự chạy, 2 hàng × 4) | HOME | Visitor | PUBLIC | PAGE-001 | P1 | VERIFIED | High | EV-0202 | [spec](03-feature-specifications/HOME-homepage.md) |
| HOME-003 | Carousel "Danh mục sản phẩm" kèm số sản phẩm | HOME | Visitor | PUBLIC | PAGE-001 | P1 | OBSERVED | High | EV-0101 | [spec](03-feature-specifications/HOME-homepage.md) |
| HOME-004 | Carousel "Sản phẩm nổi bật" | HOME | Visitor | PUBLIC | PAGE-001 | P1 | OBSERVED | High (tiêu chí "nổi bật" UNKNOWN) | EV-0101 | [spec](03-feature-specifications/HOME-homepage.md) |
| HOME-005 | Khối "Về HTC Light" (giới thiệu, chỉ số, chứng nhận) | HOME | Visitor | PUBLIC | PAGE-001 | P2 | OBSERVED | High | EV-0203 | [spec](03-feature-specifications/HOME-homepage.md) |
| HOME-006 | Khối "Vì sao lựa chọn chúng tôi" (slide-fade + 4 lý do) | HOME | Visitor | PUBLIC | PAGE-001 | P2 | OBSERVED | Medium | EV-0203, EV-0219 | [spec](03-feature-specifications/HOME-homepage.md) |
| HOME-007 | Dải chỉ số thành tích (năm kinh nghiệm, khách hàng, dự án, đối tác) | HOME | Visitor | PUBLIC | PAGE-001 | P2 | OBSERVED | High (hiệu ứng đếm UNKNOWN) | EV-0203 | [spec](03-feature-specifications/HOME-homepage.md) |
| HOME-008 | Carousel "Hoạt động của chúng tôi" (bài tin tức) | HOME | Visitor | PUBLIC | PAGE-001 | P2 | OBSERVED | High | EV-0203 | [spec](03-feature-specifications/HOME-homepage.md) |
| HOME-009 | Thư viện video, mở popup phát MP4 | HOME | Visitor | PUBLIC | PAGE-001 | P1 | VERIFIED | High | EV-0204, EV-0205 | [spec](03-feature-specifications/HOME-homepage.md) |
| ABOUT-001 | Trang giới thiệu: intro, dịch vụ 01–03, chỉ số, chứng nhận, CTA liên hệ | ABOUT | Visitor | PUBLIC | PAGE-002 | P1 | OBSERVED | High | EV-0102 | [spec](03-feature-specifications/ABOUT-001-about-page.md) |
| ABOUT-002 | Timeline 4 mốc (thành lập/tầm nhìn/sứ mệnh/tuyên bố) đổi nội dung khi bấm | ABOUT | Visitor | PUBLIC | PAGE-002 | P2 | VERIFIED | High | EV-0226 | [spec](03-feature-specifications/ABOUT-001-about-page.md) |
| PROD-001 | Danh sách tất cả sản phẩm, sidebar danh mục có số lượng | PROD | Visitor | PUBLIC | PAGE-004 | P0 | VERIFIED | High | EV-0104, EV-0218, EV-0304 | [spec](03-feature-specifications/PROD-001-product-catalog.md) |
| PROD-002 | Xem sản phẩm theo danh mục (+ trạng thái danh mục rỗng) | PROD | Visitor | PUBLIC | PAGE-005 | P0 | VERIFIED | High | EV-0105, EV-0217 | [spec](03-feature-specifications/PROD-001-product-catalog.md) |
| PROD-003 | Chi tiết sản phẩm: tên, mô tả ngắn, thông số kỹ thuật | PROD | Visitor | PUBLIC | PAGE-006 | P0 | OBSERVED | High | EV-0106 | [spec](03-feature-specifications/PROD-003-product-detail.md) |
| PROD-004 | Gallery ảnh sản phẩm (ảnh lớn + thumbnail) | PROD | Visitor | PUBLIC | PAGE-006 | P1 | VERIFIED | High | EV-0215 | [spec](03-feature-specifications/PROD-003-product-detail.md) |
| PROD-005 | Carousel "Sản phẩm khác của {danh mục}" | PROD | Visitor | PUBLIC | PAGE-006 | P2 | OBSERVED | High | EV-0106 | [spec](03-feature-specifications/PROD-003-product-detail.md) |
| PROD-006 | Chia sẻ sản phẩm (Facebook, Twitter, LinkedIn, sao chép link) | PROD | Visitor | PUBLIC | PAGE-006 | P3 | OBSERVED | High (copy chưa bấm) | EV-0216 | [spec](03-feature-specifications/PROD-003-product-detail.md) |
| PROJ-001 | Danh sách dự án thi công (lưới, phân trang) | PROJ | Visitor | PUBLIC | PAGE-007 | P0 | OBSERVED | High | EV-0107 | [spec](03-feature-specifications/PROJ-001-projects.md) |
| PROJ-002 | Danh sách dự án thiết kế | PROJ | Visitor | PUBLIC | PAGE-007 | P1 | OBSERVED | Medium (chỉ discovery) | EV-0001 | [spec](03-feature-specifications/PROJ-001-projects.md) |
| PROJ-003 | Chi tiết dự án (nội dung + ảnh, lượt xem, bài trước/tiếp) | PROJ | Visitor | PUBLIC | PAGE-009 | P0 | OBSERVED | High | EV-0109, EV-0220 | [spec](03-feature-specifications/PROJ-001-projects.md) |
| NEWS-001 | Danh sách tin tức với sidebar danh mục bài viết | NEWS | Visitor | PUBLIC | PAGE-008 | P1 | OBSERVED | High | EV-0108 | [spec](03-feature-specifications/NEWS-001-news-policies.md) |
| NEWS-002 | Chi tiết tin tức | NEWS | Visitor | PUBLIC | PAGE-010 | P1 | OBSERVED | High | EV-0110 | [spec](03-feature-specifications/NEWS-001-news-policies.md) |
| NEWS-003 | Trang chính sách (5 bài thuộc danh mục "Chính sách và bảo mật") | NEWS | Visitor | PUBLIC | PAGE-011, 022 | P1 | OBSERVED (nội dung trống) | High | EV-0111, EV-0122 | [spec](03-feature-specifications/NEWS-001-news-policies.md) |
| NEWS-004 | Trang tác giả liệt kê bài viết | NEWS | Visitor | PUBLIC | PAGE-019 | P3 | OBSERVED | High | EV-0119 | [spec](03-feature-specifications/NEWS-001-news-policies.md) |
| DL-001 | Trung tâm download: tab lọc theo danh mục (cập nhật ?category=) | DL | Visitor | PUBLIC | PAGE-012 | P1 | VERIFIED | High | EV-0211, EV-0212 | [spec](03-feature-specifications/DL-001-download-center.md) |
| DL-002 | Thẻ file: loại (PDF/MP4), dung lượng, số lượt tải | DL | Visitor | PUBLIC | PAGE-012 | P1 | OBSERVED | High | EV-0112, EV-0211 | [spec](03-feature-specifications/DL-001-download-center.md) |
| DL-003 | Tải file qua nút "Tải xuống" (AJAX + đếm lượt tải) | DL | Visitor | PUBLIC | PAGE-012 | P1 | INFERRED | Medium | EV-0211, EV-0213 | [spec](03-feature-specifications/DL-001-download-center.md) |
| DL-004 | Trang danh mục download & trang chi tiết file | DL | Visitor | PUBLIC | PAGE-013, 014 | P3 | OBSERVED | High | EV-0113, EV-0114 | [spec](03-feature-specifications/DL-001-download-center.md) |
| CONTACT-001 | Khối thông tin liên hệ (nhà máy, VP bán hàng, điện thoại, email, hỗ trợ kỹ thuật) | CONTACT | Visitor | PUBLIC | PAGE-003 | P0 | OBSERVED | High | EV-0103 | [spec](03-feature-specifications/CONTACT-002-contact-form.md) |
| CONTACT-002 | Gửi form liên hệ | CONTACT | Visitor | PUBLIC | PAGE-003 | P0 | OBSERVED (validation client VERIFIED; xử lý sau gửi UNKNOWN) | Medium | EV-0214 | [spec](03-feature-specifications/CONTACT-002-contact-form.md) |
| CONTACT-003 | Nút liên hệ nổi: Facebook, Zalo, gọi, email | CONTACT | Visitor | PUBLIC | tất cả | P0 | OBSERVED | High | EV-0207 | [spec](03-feature-specifications/CONTACT-002-contact-form.md) |
| CONTACT-004 | Nút HOTLINE gọi nhanh trên header | CONTACT | Visitor | PUBLIC | tất cả | P1 | OBSERVED | High | EV-0101 | [spec](03-feature-specifications/CONTACT-002-contact-form.md) |
| CONTACT-005 | Bản đồ Google Maps nhúng | CONTACT | Visitor | PUBLIC | PAGE-003, footer | P2 | VERIFIED (hiển thị khi vào viewport) | High | EV-0305 | [spec](03-feature-specifications/CONTACT-002-contact-form.md) |
| STAT-001 | Bộ đếm "Lượt xem" bài viết/dự án | STAT | Hệ thống | PUBLIC | PAGE-009…011, 014, 022 | P3 | OBSERVED | High | EV-0225 | [spec](03-feature-specifications/STAT-counters.md) |
| STAT-002 | Bộ đếm truy cập footer (Hôm nay/Tháng này/Tổng) | STAT | Hệ thống | PUBLIC | tất cả | P3 | OBSERVED | High | EV-0302 | [spec](03-feature-specifications/STAT-counters.md) |
| SHOP-001 | Trang cửa hàng / giỏ hàng / thanh toán / tài khoản | SHOP | Visitor | PUBLIC | PAGE-015…018 | Backlog (phase sau) | OBSERVED (rỗng trên site gốc) → NOT_APPLICABLE cho phase hiện tại (Q-004) | Medium | EV-0115…0118 | — (Q-004) |
| SYS-001 | Trang 404 tùy biến | SYS | Visitor | PUBLIC | PAGE-020 | P2 | OBSERVED | High | EV-0120 | [spec](03-feature-specifications/SYS-system.md) |
| SYS-002 | SEO cơ bản: title "{trang} – {tên công ty}", canonical, lang vi, sitemap XML, robots | SYS | Search engine | PUBLIC | tất cả | P1 | OBSERVED | High | EV-0002, EV-0003, EV-0101 | [spec](03-feature-specifications/SYS-system.md) |
| CMS-001 | Quản lý sản phẩm: tiêu đề, nội dung/thông số (HTML), mô tả ngắn, ảnh đại diện, album ảnh, danh mục (nhiều), trạng thái, đường dẫn | CMS | Admin | PROTECTED | /wp-admin | P0 (rebuild) | VERIFIED | High | EV-0402, EV-0404 | [spec](03-feature-specifications/CMS-001-content-management.md) |
| CMS-002 | Đánh dấu sản phẩm "Hiển thị trên trang chủ" (checkbox + cột Ẩn/hiện ở danh sách) | CMS | Admin | PROTECTED | /wp-admin | P0 (rebuild) | VERIFIED | High | EV-0402, EV-0404 | [spec](03-feature-specifications/CMS-001-content-management.md) |
| CMS-003 | Quản lý danh mục sản phẩm (tên, đường dẫn, cha, miêu tả, ảnh) | CMS | Admin | PROTECTED | /wp-admin | P0 (rebuild) | VERIFIED | High | EV-0403, EV-0405 | [spec](03-feature-specifications/CMS-001-content-management.md) |
| CMS-004 | Quản lý bài viết dự án / dự án thiết kế / tin tức / chính sách (danh mục, ảnh đại diện, mô tả ngắn, tác giả, lượt xem sửa tay) | CMS | Admin | PROTECTED | /wp-admin | P0 (rebuild) | VERIFIED | High | EV-0406, EV-0408 | [spec](03-feature-specifications/CMS-001-content-management.md) |
| CMS-005 | Quản lý danh mục bài viết | CMS | Admin | PROTECTED | /wp-admin | P0 (rebuild) | VERIFIED | High | EV-0407 | [spec](03-feature-specifications/CMS-001-content-management.md) |
| CMS-006 | Quản lý file download: File URL (chọn từ thư viện), kích thước, loại file (13 lựa chọn), số lượt tải (sửa tay), danh mục (nhiều) | CMS | Admin | PROTECTED | /wp-admin | P0 (rebuild) | VERIFIED | High | EV-0409, EV-0411 | [spec](03-feature-specifications/CMS-001-content-management.md) |
| CMS-007 | Quản lý danh mục download | CMS | Admin | PROTECTED | /wp-admin | P0 (rebuild) | VERIFIED | High | EV-0410 | [spec](03-feature-specifications/CMS-001-content-management.md) |
| CMS-008 | Quản lý banner trang chủ (danh sách ảnh) | CMS | Admin | PROTECTED | /wp-admin | P0 (rebuild) | VERIFIED | High | EV-0414 | [spec](03-feature-specifications/CMS-001-content-management.md) |
| CMS-009 | Quản lý thư viện video trang chủ (file + tiêu đề) | CMS | Admin | PROTECTED | /wp-admin | P0 (rebuild) | VERIFIED | High | EV-0415 | [spec](03-feature-specifications/CMS-001-content-management.md) |
| CMS-010 | Quản lý trang tĩnh (mẫu trang Download/Liên hệ/Về chúng tôi; trang chủ là HTML) và menu | CMS | Admin | PROTECTED | /wp-admin | P0 (rebuild) | OBSERVED | Medium | EV-0412, EV-0413, EV-0417 | [spec](03-feature-specifications/CMS-001-content-management.md) |
| CMS-011 | Quản lý tài khoản quản trị & vai trò | CMS | Admin | PROTECTED | /wp-admin | P0 (rebuild) | VERIFIED | High | EV-0416 | [spec](03-feature-specifications/CMS-001-content-management.md) |
| CMS-012 | Xem tin nhắn liên hệ | CMS | Admin | PROTECTED | /wp-admin | P0 (rebuild) | NOT_APPLICABLE (không có trên site gốc; yêu cầu mới cho rebuild) | High | EV-0401 | [spec](03-feature-specifications/CMS-001-content-management.md) |
| AUTH-002 | Đăng nhập quản trị (wp-login → wp-admin) | AUTH | Admin | AUTHENTICATION | /wp-login.php | P0 | VERIFIED | High | EV-0401 | [auth](../analysis/authentication-analysis.md) |
| AUTH-001 | Đăng nhập khách hàng | AUTH | Customer | — | — | — | NOT_ACCESSIBLE (không quan sát thấy) | Medium | EV-0118 | — (Q-003) |

## Summary

| Status | Count |
|---|---|
| VERIFIED | 26 |
| OBSERVED | 31 (CMS-010; CONTACT-002: validation phía client VERIFIED, xử lý sau gửi UNKNOWN) |
| INFERRED | 1 (DL-003) |
| NOT_ACCESSIBLE | 1 (AUTH-001) |
| NOT_APPLICABLE | 2 (SHOP-001 trên site gốc — yêu cầu mới cho rebuild; CMS-012 không có trên site gốc) |

Tổng: **61 feature** trong 14 module (cập nhật sau khảo sát admin 2026-12-06). Các chi tiết UNKNOWN nằm trong từng spec và [reports/open-questions.md](../reports/open-questions.md).
