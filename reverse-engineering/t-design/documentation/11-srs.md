# Software Requirements Specification — Rebuild t-design.vn

| Mục | Giá trị |
|---|---|
| Phiên bản | 0.1 (bản nháp từ reverse engineering) |
| Ngày | 2026-12-06 |
| Nguồn | Khảo sát public pages t-design.vn (xem [../reports/coverage-report.md](../reports/coverage-report.md)) |
| Trạng thái | Chờ chủ sản phẩm xác nhận các câu hỏi mở ([../reports/open-questions.md](../reports/open-questions.md)) |

> Yêu cầu chức năng mô tả hành vi **quan sát được** trên site gốc. Phần ghi "(mới)" là yêu cầu bổ sung đề xuất cho bản rebuild, cần xác nhận — không phải hành vi đã xác minh của site gốc.

## 1. Giới thiệu
### 1.1 Mục đích
Đặc tả yêu cầu để xây lại website giới thiệu doanh nghiệp và catalog sản phẩm chiếu sáng sân khấu (thương hiệu hiển thị "HTC Light" / "HTC GROUP" — Q-014).

### 1.2 Phạm vi
- Trong phạm vi: site public (giới thiệu, sản phẩm, dự án, tin tức, chính sách, download, liên hệ, tìm kiếm), khu vực quản trị nội dung (mới, thay thế WordPress admin), SEO và chuyển hướng URL cũ.
- **Cửa hàng online: NGOÀI phạm vi phase hiện tại** (Q-004, cập nhật 2026-12-06) — chỉ xem thông tin sản phẩm; tài khoản khách hàng, giỏ hàng, thanh toán để phase sau (mục 3.9 giữ làm backlog).
- Thương hiệu: "Công Ty TNHH Thiết Bị và Công Nghệ HTC Group" (Q-014). Giữ nguyên toàn bộ URL hiện tại (Q-025).

### 1.3 Thuật ngữ
| Thuật ngữ | Nghĩa |
|---|---|
| Visitor | Khách truy cập ẩn danh |
| Editor / Admin | Người quản trị nội dung (vai trò mới, CMS-001 INFERRED) |
| Dự án | Bài viết thuộc danh mục "Dự án" (thi công) hoặc "Dự án thiết kế" |

## 2. Mô tả tổng quan
- Người dùng: Visitor (OBSERVED — mọi chức năng public không cần đăng nhập); Admin (VERIFIED — 2 tài khoản Administrator trên WordPress, EV-0416); vai trò biên tập cho bản rebuild chờ Q-026.
- Ngôn ngữ: tiếng Việt (`lang="vi"`), một số nhãn tiếng Anh ("Learn More", "Contact Us").
- Ràng buộc: giữ cấu trúc URL để bảo toàn SEO (Q-025); tài sản nội dung (logo, ảnh, chứng chỉ) thuộc chủ website.

## 3. Yêu cầu chức năng

### 3.1 Bố cục chung & điều hướng
| ID | Yêu cầu | Feature | Status nguồn | Ưu tiên |
|---|---|---|---|---|
| FR-001 | Header hiển thị logo, menu chính 8 mục, ô tìm kiếm, nút HOTLINE; dropdown "Sản phẩm" liệt kê danh mục; header cố định khi cuộn | NAV-001, NAV-002, CONTACT-004 | VERIFIED/OBSERVED | Must |
| FR-002 | Ở viewport ≤1024px dùng header mobile 2 hàng và menu overlay mở bằng "Xem thêm", đóng bằng ✕ | NAV-003 | VERIFIED | Must |
| FR-003 | Footer gồm thông tin công ty, chính sách, danh mục, bản đồ, mạng xã hội, menu, copyright — nội dung cấu hình được | NAV-005 | OBSERVED | Must |
| FR-004 | Breadcrumb trên trang danh sách và chi tiết | NAV-004 | OBSERVED | Should |
| FR-005 | Nút liên hệ nổi (Facebook, Zalo, gọi, email) trên mọi trang; **không được che menu mobile** (mới — sửa lỗi EV-0221) | CONTACT-003 | OBSERVED | Should |
| FR-006 | Phân trang "← Trước / số trang / Sau →" cho danh sách | NAV-006 | VERIFIED | Must |

### 3.2 Trang chủ
| ID | Yêu cầu | Feature | Status | Ưu tiên |
|---|---|---|---|---|
| FR-007 | Banner carousel có mũi tên và chấm điều hướng | HOME-001 | VERIFIED | Must |
| FR-008 | Các khối: dự án đã thi công (tự chạy), danh mục sản phẩm kèm số lượng, sản phẩm nổi bật, giới thiệu + chỉ số + chứng nhận, lý do chọn, tin hoạt động | HOME-002…008 | VERIFIED/OBSERVED | Must |
| FR-009 | Thư viện video; bấm thẻ mở modal phát MP4, có nút "Đóng" | HOME-009 | VERIFIED | Should |

### 3.3 Sản phẩm
| ID | Yêu cầu | Feature | Status | Ưu tiên |
|---|---|---|---|---|
| FR-010 | Danh sách tất cả sản phẩm, lưới 4 cột desktop / 2 cột mobile, phân trang | PROD-001 | VERIFIED | Must |
| FR-011 | Sidebar danh mục có số sản phẩm; lọc theo danh mục tại `/danh-muc-san-pham/{slug}`; danh mục rỗng hiện trạng thái rỗng | PROD-001, PROD-002 | VERIFIED | Must |
| FR-012 | Trang chi tiết `/san-pham/{slug}`: tên, mô tả ngắn, danh sách thông số "Thuộc tính: Giá trị" | PROD-003 | OBSERVED | Must |
| FR-013 | Gallery ảnh: ảnh lớn + thumbnail, bấm thumbnail đổi ảnh lớn | PROD-004 | VERIFIED | Must |
| FR-014 | Carousel "Sản phẩm khác của {danh mục}" không gồm sản phẩm hiện tại | PROD-005 | OBSERVED | Should |
| FR-015 | Nút chia sẻ Facebook, Twitter, LinkedIn, sao chép link | PROD-006 | OBSERVED | Could |

### 3.4 Dự án, tin tức, chính sách
| ID | Yêu cầu | Feature | Status | Ưu tiên |
|---|---|---|---|---|
| FR-020 | Danh sách dự án thi công và dự án thiết kế, phân trang | PROJ-001, PROJ-002 | OBSERVED | Must |
| FR-021 | Chi tiết bài: tiêu đề, lượt xem, nội dung HTML + ảnh, liên kết bài trước/bài tiếp | PROJ-003, NEWS-002 | OBSERVED | Must |
| FR-022 | Danh sách tin tức với sidebar danh mục bài viết có số lượng | NEWS-001 | OBSERVED | Must |
| FR-023 | Trang chính sách (5 bài) truy cập từ footer | NEWS-003 | OBSERVED (nội dung trống — Q-005) | Must |
| FR-024 | Trang tác giả | NEWS-004 | OBSERVED | Won't (đề xuất bỏ — Q-010) |
| FR-025 | Trang giới thiệu: intro, dịch vụ, chỉ số, chứng nhận, timeline 4 mốc đổi nội dung khi bấm | ABOUT-001, ABOUT-002 | VERIFIED | Must |

### 3.5 Download
| ID | Yêu cầu | Feature | Status | Ưu tiên |
|---|---|---|---|---|
| FR-030 | Trang download có tab theo danh mục; chọn tab lọc danh sách và cập nhật `?category=`; mở URL có `?category=` chọn đúng tab | DL-001 | VERIFIED (lọc) / UNKNOWN (deep-link — Q-021) | Must |
| FR-031 | Thẻ file hiển thị loại, dung lượng (hoặc "N/A"), lượt tải, nút "Tải xuống"; bấm tải tăng lượt tải | DL-002, DL-003 | OBSERVED / INFERRED | Must |
| FR-032 | Trang danh mục download và chi tiết file: giữ hoặc 301 về trang download (Q-022) | DL-004 | OBSERVED | Could |

### 3.6 Liên hệ
| ID | Yêu cầu | Feature | Status | Ưu tiên |
|---|---|---|---|---|
| FR-060 | Form liên hệ: Họ tên*, Email* (định dạng email), Số điện thoại, Công ty, Tin nhắn; báo lỗi khi thiếu trường bắt buộc | CONTACT-002 | VERIFIED (client) | Must |
| FR-061 | (mới) Giai đoạn 1: lưu tin nhắn vào DB, hiện thông báo thành công, chống spam (rate limit, CAPTCHA tùy chọn). Email thông báo: giai đoạn sau | CONTACT-002, CMS-012 | Quyết định chủ sản phẩm (Q-002); site gốc không có màn hình tin nhắn (EV-0401) | Must |
| FR-062 | Khối thông tin liên hệ và bản đồ Google Maps | CONTACT-001, CONTACT-005 | OBSERVED | Must |

### 3.7 Tìm kiếm, thống kê, hệ thống
| ID | Yêu cầu | Feature | Status | Ưu tiên |
|---|---|---|---|---|
| FR-050 | Tìm kiếm từ header (desktop) và popup (mobile); trang kết quả liệt kê kết quả và trạng thái rỗng có ô tìm lại | SEARCH-001…003 | VERIFIED | Must |
| FR-040 | Hiển thị và tăng "Lượt xem" bài viết | STAT-001 | OBSERVED | Should |
| FR-041 | Bộ đếm truy cập footer — giữ hoặc thay bằng analytics (Q-024) | STAT-002 | OBSERVED | Could |
| FR-070 | Trang 404 tùy biến có liên kết về trang chủ | SYS-001 | VERIFIED | Must |
| FR-071 | Giữ nguyên toàn bộ URL hiện tại (Q-025). URL không còn nội dung (vd trang mẫu, trang WooCommerce khi không làm shop) trả 404. Link hỏng `/du-an`, `/ve-htc-light`, "Learn More" → trang 404 Not Found (Q-007) | SYS-002 | OBSERVED (EV-0219) | Must |
| FR-072 | Title "{trang} – {tên công ty}", canonical, sitemap XML, robots.txt | SYS-002 | OBSERVED | Must |

### 3.8 Quản trị (dựa trên khảo sát WP admin — EV-0401…0418)
| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| FR-080 | Đăng nhập quản trị bằng module JWT/RBAC có sẵn. 2 vai trò (Q-026): **Admin** — toàn quyền; **Người đăng tin** — quản lý sản phẩm, tin bài và danh mục của chúng, được tự xuất bản (CMS-001…005). *Đã triển khai 2026-12-06: role `ADMIN` và `EDITOR` ("Người đăng tin"), quyền dạng `PRODUCTS.CREATE`; admin gán role qua `PUT /api/users/{id}/roles` (xem 09-api-proposal §3).* | Must |
| FR-081 | CRUD sản phẩm: tên, đường dẫn, mô tả ngắn, nội dung/thông số, ảnh đại diện, album nhiều ảnh, nhiều danh mục, trạng thái (nháp/chờ duyệt/xuất bản), ngày xuất bản *(code hiện có 2 trạng thái Nháp/Xuất bản — "chờ duyệt" chưa làm, xem Q-041)*; CRUD danh mục sản phẩm (tên, đường dẫn, cha, miêu tả, ảnh) — CMS-001, CMS-003 | Must |
| FR-082 | CRUD bài viết (dự án, thiết kế, tin tức, chính sách): tiêu đề, nội dung HTML, mô tả ngắn, ảnh đại diện, nhiều danh mục, ghim; CRUD danh mục bài viết — CMS-004, CMS-005 | Must |
| FR-083 | CRUD file download: tiêu đề, ảnh, file (upload hoặc URL), loại file (13 giá trị), dung lượng (tự tính khi upload), nhiều danh mục; lượt tải chỉ đọc; CRUD danh mục download — CMS-006, CMS-007, BR-040 | Must |
| FR-084 | Quản lý banner trang chủ (danh sách ảnh, sắp xếp) và thư viện video (file + tiêu đề) — CMS-008, CMS-009 (Admin). Footer, thông tin liên hệ, chỉ số, khối trang chủ **cố định trong code, không có màn hình quản trị** (Q-027) | Should |
| FR-085 | (mới) Xem danh sách/chi tiết tin nhắn liên hệ, đánh dấu đã xử lý — CMS-012 | Must |
| FR-086 | Quản lý redirect | Should |
| FR-087 | Bật/tắt "Hiển thị trên trang chủ" cho sản phẩm từ form sửa và danh sách; trang chủ chỉ hiện sản phẩm được bật — CMS-002, BR-036 | Must |
| FR-088 | Lượt xem/lượt tải chỉ do hệ thống tăng; **không cho sửa tay** (Q-028) | Must |

### 3.9 Cửa hàng online — BACKLOG phase sau (không làm ở phase hiện tại)
> Không có dữ liệu quan sát. Các dòng dưới chỉ là khung yêu cầu; nội dung chi tiết **chưa được xác nhận** và chờ Q-003, Q-030…Q-040. Không triển khai trước khi chốt.

| ID | Khung yêu cầu | Phụ thuộc | Status |
|---|---|---|---|
| FR-090 | Hiển thị giá và trạng thái còn hàng trên danh sách/chi tiết sản phẩm | Q-030, Q-031, Q-032 | Hoãn |
| FR-091 | Giỏ hàng: thêm, sửa số lượng, xóa | Q-030 | Hoãn |
| FR-092 | Thanh toán (checkout): thông tin nhận hàng, vận chuyển, phương thức thanh toán | Q-003, Q-033, Q-034, Q-036 | Hoãn |
| FR-093 | Tài khoản khách hàng / mua không cần tài khoản | Q-003 | Hoãn |
| FR-094 | Quản lý đơn hàng (admin): danh sách, trạng thái, xử lý | Q-035, Q-039 | Hoãn |
| FR-095 | Thông báo đơn hàng | Q-038 | Hoãn |
| FR-096 | Khuyến mãi / mã giảm giá | Q-037 | Hoãn |

## 4. Yêu cầu phi chức năng
| ID | Yêu cầu | Căn cứ |
|---|---|---|
| NFR-001 | Hiệu năng: LCP < 2.5 s trên 4G cho trang chủ và chi tiết sản phẩm; ảnh WebP/AVIF, lazy-load | Site gốc tải ảnh lớn, bản đồ lazy-load (EV-0305) |
| NFR-002 | Responsive: 1440, 1024, 768, 390 px không vỡ bố cục | EV-0301 |
| NFR-003 | Truy cập: mỗi trang 1 H1, nút carousel/tab có tên truy cập, điều khiển bằng bàn phím, tương phản WCAG 2.1 AA | Lỗi quan sát ở 06-design-system §9 |
| NFR-004 | Bảo mật & dữ liệu cá nhân: HTTPS, CAPTCHA, rate limit, không lộ username quản trị, đồng ý xử lý dữ liệu theo NĐ 13/2023 | Q-002, Q-010 |
| NFR-005 | SEO: SSR/ISR, giữ URL, metadata, sitemap; không lỗi 404 tài nguyên | EV-0213 (script 404), EV-0219 |
| NFR-006 | Quan sát vận hành: log có cấu trúc, metric, trace (dùng stack có sẵn) | Kiến trúc repo |
| NFR-007 | Sao lưu DB và media hằng ngày (đề xuất) | — |

## 5. Tiêu chí chấp nhận (mẫu Given/When/Then)
| AC | Yêu cầu | Tiêu chí |
|---|---|---|
| AC-001 | FR-060 | Given form liên hệ, When bấm "Gửi tin nhắn" khi Họ tên trống, Then không gửi và báo lỗi tại Họ tên |
| AC-002 | FR-060 | Given Email "abc", When gửi, Then báo lỗi định dạng email |
| AC-003 | FR-061 | Given dữ liệu hợp lệ + CAPTCHA đạt, When gửi, Then lưu bản ghi, gửi email cho admin, hiện thông báo thành công |
| AC-004 | FR-011 | Given danh mục không có sản phẩm, When mở trang danh mục, Then hiện trạng thái rỗng và liên kết về danh sách |
| AC-005 | FR-013 | Given sản phẩm có ≥2 ảnh, When bấm thumbnail 2, Then ảnh lớn đổi và thumbnail 2 có trạng thái active |
| AC-006 | FR-030 | Given trang download, When chọn tab danh mục X, Then chỉ hiện file thuộc X và URL có `?category=x` |
| AC-007 | FR-050 | Given từ khóa không có kết quả, When tìm, Then hiện thông báo rỗng và ô tìm kiếm |
| AC-008 | FR-002 | Given viewport 390px, When bấm "Xem thêm", Then menu overlay mở; bấm ✕ thì đóng; nút nổi không che menu |
| AC-016 | FR-071 | Given toàn bộ 139 URL trong sitemap cũ, When truy cập trên hệ thống mới, Then mọi URL nội dung còn tồn tại trả 200 cùng đường dẫn; URL không còn nội dung trả 404 |
| AC-009 | FR-071 | Given link `/du-an` hoặc `/ve-htc-light`, When truy cập, Then hiển thị trang 404 Not Found (HTTP 404) |
| AC-010 | FR-009 | Given thẻ video, When bấm (hoặc Enter), Then modal mở và phát video; "Đóng" dừng video và đóng modal |
| AC-011 | FR-021 | Given bài viết giữa danh sách, Then hiện liên kết bài trước và bài tiếp đúng thứ tự |
| AC-012 | NFR-003 | Mỗi template có đúng 1 H1 (kiểm bằng axe/Lighthouse) |
| AC-013 | FR-087 | Given sản phẩm X chưa bật "Hiển thị trên trang chủ", When admin bật và lưu, Then X xuất hiện ở khối sản phẩm trang chủ; tắt thì biến mất |
| AC-014 | FR-083 | Given admin upload file PDF, When lưu, Then loại = PDF và dung lượng tự điền; trang download hiển thị đúng |
| AC-015 | FR-085 | Given khách gửi form hợp lệ, Then tin nhắn có trạng thái "Mới" trong màn hình quản trị |

## 6. Ma trận truy vết
| Feature | FR | API (PROPOSED) | Entity (PROPOSED) | Task |
|---|---|---|---|---|
| NAV-001/002/003/005 | FR-001…003 | API-015 | ENT-018, ENT-019 | TASK-010…012 |
| HOME-001…009 | FR-007…009 | API-016, API-005 | ENT-014…016 | TASK-030 |
| PROD-001…006 | FR-010…015 | API-001…004 | ENT-001…005 | TASK-020, TASK-021 |
| PROJ-*, NEWS-* | FR-020…024 | API-006, 007, 009 | ENT-006…009 | TASK-022 |
| ABOUT-001/002 | FR-025 | API-016 | ENT-016 | TASK-031 |
| DL-001…004 | FR-030…032 | API-010…012 | ENT-010…012 | TASK-032 |
| CONTACT-001…005 | FR-005, FR-060…062 | API-014, API-015 | ENT-017, ENT-018 | TASK-023 |
| SEARCH-001…003 | FR-050 | API-013 | full-text index | TASK-033 |
| STAT-001/002 | FR-040, FR-041 | API-008 | ENT-006, ENT-021 | TASK-034 |
| SYS-001/002 | FR-070…072 | API-017, API-018 | ENT-020 | TASK-050, TASK-051 |
| CMS-001…012, AUTH-002 | FR-080…088 | API-101…109 | tất cả | TASK-001…003, TASK-024, TASK-052 |
| SHOP-001, AUTH-001 | FR-090…096 (backlog, hoãn) | — | — | TASK-060…066 (hoãn) |
