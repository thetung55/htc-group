# Open Questions — t-design.vn

Câu hỏi cần chủ sản phẩm / chủ website trả lời. "Chặn" = ảnh hưởng trực tiếp tới thiết kế hoặc phạm vi.

| ID | Câu hỏi | Liên quan | Chặn? |
|---|---|---|---|
| Q-001 | ~~Cơ sở ủy quyền~~ **Đã trả lời (2026-12-06): Có.** Quyền dùng lại logo/ảnh/chứng chỉ: giả định có theo xác nhận này — nên ghi bằng văn bản. | config | Đã đóng |
| Q-002 | ~~Xử lý form liên hệ~~ **Đã trả lời cho rebuild: giai đoạn hiện tại chỉ lưu DB.** Còn mở: ai xem/xử lý tin nhắn, khi nào thêm email thông báo, checkbox đồng ý xử lý dữ liệu (NĐ 13/2023). Site gốc không có màn hình tin nhắn trong admin (EV-0401). | CONTACT-002, BR-005, FR-061 | Không |
| Q-003 | Tài khoản khách hàng: **không cần ở phase hiện tại** (không có shop). Xem lại khi làm shop. | AUTH-001 | Hoãn |
| Q-004 | **Đã trả lời (cập nhật 2026-12-06): KHÔNG làm cửa hàng online ở phase hiện tại** — chỉ xem thông tin sản phẩm. Shop để phase sau (Q-030…Q-040 hoãn). | SHOP-001 | Đã đóng |
| Q-005 | **Đã trả lời:** tạm để trống nội dung 5 trang chính sách (giữ trang + URL). | NEWS-003, BR-029 | Đã đóng |
| Q-006 | **Đã đóng:** 58 sản phẩm khớp giữa sitemap, danh sách và admin (con số 62 trước đây là đếm nhầm). Một sản phẩm có thể thuộc nhiều danh mục (BR-037). | PROD-001 | Đã đóng |
| Q-007 | **Đã trả lời:** link hỏng `/du-an`, `/ve-htc-light` và "Learn More" (#) → dẫn về trang 404 Not Found. | EV-0219, FR-071 | Đã đóng |
| Q-008 | Nguồn và cách cập nhật số liệu chỉ số (năm kinh nghiệm, khách hàng, dự án, đối tác)? | HOME-007 | Không |
| Q-009 | Sản phẩm trang chủ = sản phẩm tích "Hiển thị trên trang chủ" (**đã xác minh**, EV-0404). Còn mở: tiêu chí chọn dự án trên trang chủ. | HOME-002, BR-024 | Không |
| Q-010 | Có cần trang tác giả không? Sitemap users đang công khai 2 username quản trị — đề nghị ẩn. | NEWS-004, NFR-004 | Không |
| Q-011 | Dropdown menu mở bằng hover hay click; có cấp con sâu hơn không? | NAV-001 | Không |
| Q-012 | Tìm kiếm bao gồm những loại nội dung nào; kết quả có phân trang không (35 kết quả, 10 hiển thị)? | SEARCH-003, BR-006/007 | Không |
| Q-013 | Ảnh thumbnail video lấy từ đâu (upload riêng hay khung hình)? | HOME-009 | Không |
| Q-014 | **Đã trả lời:** tên thương hiệu chính thức "Công Ty TNHH Thiết Bị và Công Nghệ HTC Group". Còn mở: domain chính thức; năm thành lập 2016 vs "4+ năm kinh nghiệm". | ABOUT-001 | Không |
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
| Q-025 | **Đã trả lời: giữ nguyên các URL hiện tại.** Còn mở: dữ liệu Search Console (nếu có). | SYS-002, FR-071 | Đã đóng |
| Q-026 | **Đã trả lời:** Admin (toàn quyền) + Người đăng tin (sản phẩm, tin bài, **được tạo danh mục và tự xuất bản**). Dữ liệu migrate đã xuất (data-export/). | CMS-001, TASK-052 | Đã đóng |

| Q-027 | **Đã trả lời: KHÔNG** cần cho admin sửa footer, thông tin liên hệ, chỉ số, khối trang chủ → giữ cố định trong code. | CMS-010, FR-084 | Đã đóng |
| Q-028 | **Đã trả lời: KHÔNG** cho sửa tay lượt xem/lượt tải. | BR-038, BR-039, FR-088 | Đã đóng |
| Q-029 | **Đã đóng — câu hỏi dựa trên số đếm sai:** không có URL sản phẩm thừa (58 = 58). Quyết định "URL không tồn tại → 404" vẫn áp dụng chung (FR-071). | FR-071 | Đã đóng |
| Q-030 | Shop: bán sản phẩm nào — toàn bộ 58 sản phẩm catalog hay chỉ một phần? Sản phẩm không bán thì hiện "Liên hệ báo giá"? | SHOP | Hoãn (phase shop) |
| Q-031 | Shop: giá bán hiển thị công khai không; có giá theo biến thể (màu, công suất…) hay giá đại lý/giá theo số lượng? Giá đã gồm VAT? | SHOP | Hoãn (phase shop) |
| Q-032 | Shop: có quản lý tồn kho (số lượng, hết hàng) không? | SHOP | Hoãn (phase shop) |
| Q-033 | Shop: phương thức thanh toán (COD, chuyển khoản, VNPay, MoMo, thẻ…)? | SHOP | Hoãn (phase shop) |
| Q-034 | Shop: vận chuyển — phí ship tính thế nào (cố định, theo khu vực, theo đơn vị vận chuyển GHN/GHTK), giao hàng toàn quốc? | SHOP | Hoãn (phase shop) |
| Q-035 | Shop: trạng thái đơn hàng và quy trình xử lý (ai xác nhận đơn, hủy/hoàn hàng, đổi trả — liên quan trang nháp "Chính sách đổi trả hàng")? | SHOP | Hoãn (phase shop) |
| Q-036 | Shop: có xuất hóa đơn VAT (thông tin công ty, MST) không? | SHOP | Hoãn (phase shop) |
| Q-037 | Shop: mã giảm giá/khuyến mãi có cần ở giai đoạn đầu không? | SHOP | Hoãn (phase shop) |
| Q-038 | Shop: thông báo đơn hàng gửi cho ai và qua kênh nào (email khách, email/Zalo admin)? | SHOP | Hoãn (phase shop) |
| Q-039 | Shop: vai trò nào quản lý đơn hàng — chỉ Admin hay cả Người đăng tin? | SHOP, Q-026 | Hoãn (phase shop) |
| Q-040 | Shop: URL cho giỏ hàng/thanh toán/tài khoản — giữ `/cua-hang`, `/gio-hang`, `/thanh-toan`, `/tai-khoan` theo Q-025? | SHOP, SYS-002 | Hoãn (phase shop) |
| Q-041 | Có cần trạng thái "Chờ duyệt" cho bài/sản phẩm không? FR-081 (từ khảo sát WordPress) có trạng thái này, nhưng code hiện chỉ có Nháp/Xuất bản, vì Người đăng tin được tự xuất bản (Q-026). | FR-081, Q-026 | Mở |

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