# Open Questions — t-design.vn

Câu hỏi cần chủ sản phẩm / chủ website trả lời. "Chặn" = ảnh hưởng trực tiếp tới thiết kế hoặc phạm vi.

| ID | Câu hỏi | Liên quan | Chặn? |
|---|---|---|---|
| Q-001 | ~~Cơ sở ủy quyền~~ **Đã trả lời (2026-12-06): Có.** Quyền dùng lại logo/ảnh/chứng chỉ: giả định có theo xác nhận này — nên ghi bằng văn bản. | config | Đã đóng |
| Q-002 | ~~Xử lý form liên hệ~~ **Đã trả lời cho rebuild: giai đoạn hiện tại chỉ lưu DB.** Còn mở: ai xem/xử lý tin nhắn, khi nào thêm email thông báo, checkbox đồng ý xử lý dữ liệu (NĐ 13/2023). Site gốc không có màn hình tin nhắn trong admin (EV-0401). | CONTACT-002, BR-005, FR-061 | Không |
| Q-003 | Có cần tài khoản/đăng nhập cho khách hàng hoặc đại lý không? | AUTH-001 | Có |
| Q-004 | Các trang cửa hàng, giỏ hàng, thanh toán, tài khoản (WooCommerce, đang rỗng) có dự định dùng không? | SHOP-001, BR-031 | Có |
| Q-005 | Nội dung 5 trang chính sách (đang trống) là gì? | NEWS-003, BR-029 | Không |
| Q-006 | Sitemap có 62 sản phẩm nhưng danh sách hiển thị 58 — 4 sản phẩm còn lại ẩn vì sao? Một sản phẩm có thuộc nhiều danh mục không? | PROD-001, ENT-003 | Không |
| Q-007 | Đích đúng của link hỏng `/du-an`, `/ve-htc-light` và nút "Learn More" (#)? | EV-0219, FR-071 | Không |
| Q-008 | Nguồn và cách cập nhật số liệu chỉ số (năm kinh nghiệm, khách hàng, dự án, đối tác)? | HOME-007 | Không |
| Q-009 | Sản phẩm trang chủ = sản phẩm tích "Hiển thị trên trang chủ" (**đã xác minh**, EV-0404). Còn mở: tiêu chí chọn dự án trên trang chủ. | HOME-002, BR-024 | Không |
| Q-010 | Có cần trang tác giả không? Sitemap users đang công khai 2 username quản trị — đề nghị ẩn. | NEWS-004, NFR-004 | Không |
| Q-011 | Dropdown menu mở bằng hover hay click; có cấp con sâu hơn không? | NAV-001 | Không |
| Q-012 | Tìm kiếm bao gồm những loại nội dung nào; kết quả có phân trang không (35 kết quả, 10 hiển thị)? | SEARCH-003, BR-006/007 | Không |
| Q-013 | Ảnh thumbnail video lấy từ đâu (upload riêng hay khung hình)? | HOME-009 | Không |
| Q-014 | Tên thương hiệu chính thức (HTC Light / HTC GROUP) và domain; năm thành lập 2016 mâu thuẫn với "4+ năm kinh nghiệm"? | ABOUT-001 | Có (nội dung) |
| Q-015 | Thứ tự sắp xếp sản phẩm/bài viết và có cần bộ lọc thêm (giá, công suất…)? | BR-011, PROD-001 | Không |
| Q-016 | Có cần CTA "Yêu cầu báo giá" hoặc tài liệu (datasheet) gắn từng sản phẩm? | PROD-003 | Không |
| Q-017 | **Đã xác minh:** thông số là văn bản tự do trong nội dung (EV-0404). Câu hỏi còn lại: bản rebuild có chuẩn hóa thành thuộc tính có cấu trúc không? | ENT-004 | Không |
| Q-018 | Dự án thi công và dự án thiết kế khác nhau về trường dữ liệu không (khách hàng, địa điểm, năm)? | PROJ-001/002 | Không |
| Q-019 | Các bài trùng hậu tố `-2` có phải nội dung trùng cần gộp? | url-inventory | Không |
| Q-020 | Tải file có cần thu thập thông tin người tải (lead) hoặc giới hạn tài liệu? | DL-003 | Không |
| Q-021 | Link có `?category=` có cần mở đúng tab khi truy cập trực tiếp? | DL-001, FR-030 | Không |
| Q-022 | File download mẫu không có File URL (EV-0411) → dữ liệu hiện là placeholder. Có file thật để nhập không; giữ trang danh mục/chi tiết file không? | DL-004 | Không |
| Q-023 | Trường "Tin nhắn" có bắt buộc không? | CONTACT-002 | Không |
| Q-024 | Giữ bộ đếm truy cập công khai ở footer hay chuyển sang analytics (GA4)? | STAT-002 | Không |
| Q-025 | Yêu cầu SEO: giữ nguyên toàn bộ URL hiện tại? Có dữ liệu Search Console để ưu tiên redirect? | SYS-002, FR-071 | Có |
| Q-026 | Site gốc chỉ có 2 tài khoản Administrator (EV-0416). Bản rebuild cần vai trò nào (Admin, Biên tập…)? Chuyển hẳn sang .NET + Next.js? Có thể cung cấp export DB/WXR WordPress để migrate? | CMS-001, TASK-052 | Có |

| Q-027 | Footer, thông tin liên hệ, chỉ số, khối giới thiệu không có màn hình cấu hình trong admin (gắn trong theme/HTML trang chủ). Bản rebuild có cần cho admin sửa các nội dung này không? | CMS-010, FR-084 | Không |
| Q-028 | Lượt xem và lượt tải hiện admin sửa tay được. Bản rebuild có cần giữ khả năng chỉnh tay không? | BR-038, BR-039, FR-088 | Không |
| Q-029 | Sitemap có 62 URL sản phẩm nhưng admin chỉ có 58 sản phẩm (không có thùng rác). 4 URL thừa là gì (slug cũ?) — cần redirect không? | Q-006, FR-071 | Không |

## Khu vực đăng nhập — trạng thái sau khảo sát 2026-12-06
- [x] WordPress admin: loại nội dung, trường tùy biến của `sanpham`, `download-file`, Banner, Video (EV-0401…0417).
- [x] Vai trò thực tế: 2 Administrator.
- [x] Nơi xử lý tin nhắn liên hệ: không có màn hình trong admin.
- [x] Cơ chế lưu lượt xem (`mh_post_views`) và lượt tải (`download_count`).
- [ ] Cấu hình plugin `dynamic-contact-buttons` — ngoài phạm vi người dùng chọn.
- [ ] Màn hình "Thêm mới" — không mở (tạo bản nháp rác).
- [ ] Quyền của vai trò khác — không có tài khoản thuộc vai trò khác.
- [ ] Gửi form / bấm tải file — chưa được phép thao tác thật.
- [ ] **Đổi mật khẩu tài khoản quản trị** đã gửi qua chat.