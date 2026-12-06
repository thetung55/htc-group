# Coverage Report — t-design.vn

| Mục | Giá trị |
|---|---|
| Ngày khảo sát | 2026-12-06 |
| Ủy quyền | Có (Q-001, xác nhận 2026-12-06): public + khu quản trị chỉ đọc |
| Kết quả chung | **PARTIAL** — public: COMPLETE; quản trị (tính năng nghiệp vụ, chỉ đọc): COMPLETE trong phạm vi đã chọn; thao tác ghi dữ liệu và vai trò khác: không khảo sát |
| Công cụ | Script Playwright đi kèm skill (discover, inspect, screenshots), probe tương tác chỉ GET, curl cho robots.txt |

## 1. Độ phủ URL
| Hạng mục | Số lượng |
|---|---|
| URL phát hiện (sitemap + crawl) | 153 |
| URL đã phân loại | 153 / 153 |
| Trang/template đã inspect sâu (DOM, style, ảnh) | 22 URL → 23 PAGE (gồm trang kết quả tìm kiếm) |
| URL chỉ phân loại theo template, không inspect riêng | 131 (sản phẩm, bài viết, file, danh mục cùng template) |
| Ảnh chụp | 101 (22 trang × 2 ở 1440; 30 responsive; 17 tương tác; …) |
| Observation JSON | 26 (22 trang + 4 file tương tác) |
| Evidence ID | 74 (56 public + 18 admin) |
| Khu vực bảo vệ | `/wp-admin/`: 18 màn hình nghiệp vụ khảo sát (ADM-001…017, ADM-020), 2 không khảo sát (ADM-018 nút liên hệ, ADM-019 menu chi tiết) — EV-0401…0418, 18 ảnh `raw/screenshots/authenticated/` |
| URL lỗi | 2 link nội bộ 404 (`/du-an`, `/ve-htc-light`) |

## 2. Tài liệu
| Tài liệu | Kết quả |
|---|---|
| Sitemap, URL inventory, page inventory | Xong |
| Feature list | 61 feature / 14 module (VERIFIED 26, OBSERVED 31, INFERRED 1, NOT_ACCESSIBLE 1, NOT_APPLICABLE 2) |
| Feature specs | 13 file |
| User flows | FLOW-001…008 |
| Business rules | 42 (VERIFIED 20, OBSERVED 18, INFERRED 3, UNKNOWN 1) |
| Design system, UI components | Xong (UI-001…026), giá trị ghi exact/estimated |
| Page specs | 13 file cho 23 PAGE |
| DB / API / Architecture | PROPOSED: ENT-001…021, API-001…018 + API-101…109 |
| SRS | FR, NFR-001…007, AC-001…012, ma trận truy vết |
| Roadmap | TASK-000…054, 7 giai đoạn |

## 3. Không khảo sát được / giới hạn
| Phần | Lý do | Ảnh hưởng |
|---|---|---|
| Màn hình "Thêm mới", Lưu/Cập nhật/Xóa trong admin | Tránh tạo dữ liệu rác / sửa dữ liệu thật (yêu cầu người dùng) | Validation phía server của form admin UNKNOWN |
| Quyền vai trò khác ngoài Administrator | Site chỉ có 2 tài khoản Administrator | Phân quyền rebuild theo Q-026 |
| Cấu hình nút liên hệ nổi, menu chi tiết, plugin, cài đặt WP | Ngoài phạm vi người dùng chọn | Lấy từ quan sát public (UI-019) |
| Biến thể dữ liệu nhiều bản ghi trong admin | Chỉ mở 1 bản ghi mẫu/loại | Có thể có trường trống/khác ở bản ghi khác |
| Đăng nhập khách hàng | Không tồn tại trên public site (không thấy form/link) | AUTH-001 NOT_ACCESSIBLE |
| Nơi lưu tin nhắn liên hệ trên site gốc | Không có màn hình trong admin; không gửi form thử | UNKNOWN; rebuild: lưu DB |
| Gửi form liên hệ | Hành động side-effect, chưa được phép | Chỉ xác minh validation phía client; xử lý server UNKNOWN |
| Bấm "Tải xuống" | Side-effect (gọi admin-ajax, tăng lượt tải) | Cơ chế tải INFERRED từ `download.js` |
| Thanh toán/giỏ hàng | Trang rỗng | NOT_APPLICABLE |
| Hover state, animation chi tiết | Chụp tĩnh | Đánh dấu UNKNOWN/estimated |
| Mỗi sản phẩm/bài viết riêng lẻ | Chỉ inspect 1 mẫu/template | Biến thể nội dung có thể khác |
| Hiệu năng, Lighthouse, SEO kỹ thuật sâu | Không đo | Cần đo khi lập baseline |
| Nội dung trang chính sách | Trống trên site | Q-005 |

## 4. Tác động & an toàn
- Mọi request không phải GET/HEAD/OPTIONS bị chặn ở trình duyệt (1 request bị chặn trên trang chủ — EV-0224).
- **Tác động phụ đã biết:** các lượt GET làm tăng bộ đếm "Lượt xem"/truy cập của site (433 → 441 ở bài mẫu — EV-0225).
- robots.txt không tải được bằng Node fetch (lỗi mạng/TLS) nhưng tải được bằng curl; nội dung chỉ chặn `/wp-admin/`, crawl không vào vùng này (EV-0303).
- Khu quản trị: phiên do **người dùng tự đăng nhập** trong cửa sổ trình duyệt (Claude không dùng mật khẩu được gửi trong chat); chặn mọi request không phải GET (8 request nền bị chặn), chặn điều hướng `post-new.php`/xóa/thùng rác/`_wpnonce`; mở màn hình sửa 1 bản ghi mẫu/loại (sản phẩm, danh mục sản phẩm, bài viết dự án, file download, danh mục download, trang chủ) — WordPress tự ghi khóa `_edit_lock` tạm thời, không đổi nội dung. File phiên đã xóa.
- Đã redact: WordPress nonce trong observation, email/số điện thoại trong dữ liệu thô. Không lưu cookie, session hay storage state trong tài liệu; username quản trị trong JSON thay bằng `[ADMIN_USER_n]`, cột email/tên làm mờ trong ảnh.
- Tốc độ: concurrency 1, delay ≥1 s; không gặp 429/503 hay chặn bot.

## 5. Quality gates
| Gate | Kết quả |
|---|---|
| Mọi URL được phân loại; inspected/không inspect/không truy cập đếm riêng | Đạt |
| Trang public quan trọng và điều hướng chính đã inspect; tương tác an toàn | Đạt |
| Trang đăng nhập: inspect khi được phép, ngược lại NOT_ACCESSIBLE | Đạt (admin khảo sát bằng phiên do người dùng tự đăng nhập) |
| Feature nguyên tử, ID ổn định, có evidence | Đạt |
| Flow có nhánh lỗi | Đạt |
| BR có status/evidence/confidence; không nâng INFERRED thành VERIFIED | Đạt (đã đếm lại bảng tóm tắt) |
| Page spec có link ảnh; giá trị exact/estimated | Đạt |
| Entity/endpoint truy vết tới feature/FR và gắn PROPOSED | Đạt |
| Không có credential, cookie, token, storage state, dữ liệu cá nhân thừa | Đạt (đã grep) |
| Nêu rõ giới hạn, hành động bỏ qua, redaction | Đạt (mục 3–4) |
