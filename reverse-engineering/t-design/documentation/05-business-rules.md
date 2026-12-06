# Business Rules — t-design.vn

Status: VERIFIED · OBSERVED · INFERRED · UNKNOWN · NOT_ACCESSIBLE · NOT_APPLICABLE.
Confidence: High / Medium / Low. Impact (đối với bản rebuild): High / Medium / Low.
Thuộc tính HTML (`required`, `type=email`) là rule **phía client**; rule phía server luôn UNKNOWN vì không gửi form.

## Summary
| Status | Count |
|---|---|
| VERIFIED | 20 |
| OBSERVED | 18 |
| INFERRED | 3 |
| UNKNOWN | 1 |
| NOT_ACCESSIBLE | 0 |
| **Tổng** | **42** |

Đếm theo status chính (từ đầu tiên). 7 rule có status hỗn hợp, phần sau là UNKNOWN/INFERRED: BR-007, BR-014, BR-022, BR-024, BR-028, BR-030, BR-041.

## Liên hệ (CONTACT)

| ID | Rule | Feature / Page | Status | Evidence | Confidence | Impact | Open question |
|---|---|---|---|---|---|---|---|
| BR-001 | "Họ và tên" bắt buộc nhập (client-side). | CONTACT-002 / PAGE-003 | VERIFIED | EV-0214 | High | High | — |
| BR-002 | "Email" bắt buộc và phải đúng định dạng email (client-side, kiểm tra của trình duyệt). | CONTACT-002 / PAGE-003 | VERIFIED | EV-0214 | High | High | — |
| BR-003 | "Số điện thoại" và "Tên công ty" không bắt buộc; không có kiểm tra định dạng số điện thoại. | CONTACT-002 / PAGE-003 | VERIFIED | EV-0214 | High | Medium | — |
| BR-004 | Nhãn "Tin nhắn *" hiển thị là bắt buộc nhưng trường không bị bắt buộc ở client. | CONTACT-002 / PAGE-003 | OBSERVED | EV-0103, EV-0214 | High | Medium | Q-023 |
| BR-005 | Kiểm tra phía server, lưu trữ, gửi email thông báo, chống spam sau khi gửi form. Site gốc: không có màn hình tin nhắn trong admin (EV-0401). Rebuild giai đoạn này: chỉ lưu DB (quyết định của chủ sản phẩm). | CONTACT-002 | UNKNOWN (site gốc) | EV-0401 | — | High | Q-002 (đã trả lời cho rebuild) |
| BR-026 | Giờ làm việc công bố: sáng 8h–11h, chiều 14h–16h, các ngày trong tuần trừ Thứ 7 và Chủ nhật. | NAV-005 / footer | OBSERVED | EV-0302 | High | Low | — |

## Tìm kiếm (SEARCH)

| ID | Rule | Feature / Page | Status | Evidence | Confidence | Impact | Open question |
|---|---|---|---|---|---|---|---|
| BR-006 | Trang kết quả hiển thị tổng số kết quả và tối đa 10 kết quả mỗi trang. | SEARCH-003 / PAGE-023 | OBSERVED (35 kết quả, 10 hiển thị) | EV-0209 | Medium | Medium | Q-012 |
| BR-007 | Tìm kiếm bao gồm sản phẩm (CPT `sanpham`); việc có bao gồm bài viết/file download hay không chưa rõ. | SEARCH-001 | VERIFIED (sản phẩm) / UNKNOWN (loại khác) | EV-0209 | Medium | Medium | Q-012 |
| BR-034 | Khi không có kết quả: hiển thị "Có 0 kết quả", thông điệp gợi ý và nút về trang chủ. | SEARCH-003 | VERIFIED | EV-0210 | High | Low | — |

## Sản phẩm (PROD)

| ID | Rule | Feature / Page | Status | Evidence | Confidence | Impact | Open question |
|---|---|---|---|---|---|---|---|
| BR-008 | Danh sách sản phẩm hiển thị 16 sản phẩm mỗi trang. | PROD-001 / PAGE-004 | VERIFIED | EV-0104, EV-0218 | High | Medium | — |
| BR-009 | Sidebar danh mục hiển thị số sản phẩm của từng danh mục, kể cả danh mục 0 sản phẩm. | PROD-001 / PAGE-004 | OBSERVED | EV-0104 | High | Low | — |
| BR-010 | Danh mục không có sản phẩm hiển thị thông điệp rỗng và link "Xem tất cả sản phẩm". | PROD-002 / PAGE-005 | VERIFIED | EV-0217 | High | Low | — |
| BR-011 | Sản phẩm được sắp xếp theo ngày đăng mới nhất trước. | PROD-001 | INFERRED (thứ tự danh sách ngược thứ tự sitemap) | EV-0003, EV-0104 | Low | Low | Q-015 |
| BR-012 | Website không bán hàng trực tuyến: sản phẩm không có giá, không có nút mua/giỏ hàng. | PROD-003 / PAGE-006 | OBSERVED | EV-0106, EV-0115…0118 | High | High | Q-004 |
| BR-013 | Trang chi tiết hiển thị tối đa 4 "Sản phẩm khác" cùng danh mục, không gồm sản phẩm đang xem. | PROD-005 / PAGE-006 | OBSERVED | EV-0106 | Medium | Low | — |
| BR-014 | Mỗi sản phẩm hiển thị một danh mục trong breadcrumb và tiêu đề khối liên quan. Sản phẩm thuộc nhiều danh mục hay không: chưa rõ. | PROD-003 | OBSERVED / UNKNOWN | EV-0106 | Medium | Medium | Q-006 |
| BR-023 | Số sản phẩm theo danh mục ở trang chủ trùng với sidebar danh sách sản phẩm. | HOME-003 | OBSERVED | EV-0101, EV-0104 | High | Low | — |
| BR-024 | "Sản phẩm nổi bật" ở trang chủ là các sản phẩm được admin tích "Hiển thị trên trang chủ" (xem BR-036). Tiêu chí chọn dự án trên trang chủ vẫn chưa rõ. | HOME-004 | VERIFIED (sản phẩm) / UNKNOWN (dự án) | EV-0101, EV-0404 | High | Medium | Q-009 |

## Dự án & bài viết (PROJ, NEWS)

| ID | Rule | Feature / Page | Status | Evidence | Confidence | Impact | Open question |
|---|---|---|---|---|---|---|---|
| BR-015 | Trang danh mục dự án hiển thị 12 dự án mỗi trang. | PROJ-001 / PAGE-007 | OBSERVED | EV-0107 | High | Low | — |
| BR-016 | "Bài trước/Bài tiếp" duyệt theo toàn bộ bài viết, không giới hạn trong cùng danh mục. | PROJ-003, NEWS-002 | OBSERVED | EV-0220 | Medium | Low | — |
| BR-017 | Mỗi lần mở trang bài viết làm tăng bộ đếm "Lượt xem" (cách loại trùng/bot chưa rõ). | STAT-001 | OBSERVED | EV-0225 | Medium | Low | Q-024 |
| BR-025 | Khối "Dự án đã thi công" trang chủ lấy bài thuộc danh mục dự án (gồm cả bài có slug `bai-viet-tin-tuc-*`). | HOME-002 | INFERRED | EV-0101 | Medium | Medium | Q-009 |
| BR-029 | Các chính sách (mua hàng, vận chuyển, hoàn tiền, bảo mật, hướng dẫn mua hàng) là bài viết thuộc danh mục "Chính sách và bảo mật"; hiện chưa có nội dung. | NEWS-003 | OBSERVED | EV-0111, EV-0122 | High | High | Q-005 |
| BR-030 | Breadcrumb bài viết luôn có cấp "Tin tức" trước tên danh mục (các danh mục bài viết được trình bày như con của "Tin tức"). | NAV-004 | OBSERVED (breadcrumb) / INFERRED (cấu trúc) | EV-0220 | Medium | Low | — |
| BR-035 | Trang tác giả công khai cho mọi tài khoản có bài viết; danh sách tác giả có trong sitemap. | NEWS-004 | OBSERVED | EV-0003, EV-0119 | High | Medium (bảo mật) | Q-010 |

## Download (DL)

| ID | Rule | Feature / Page | Status | Evidence | Confidence | Impact | Open question |
|---|---|---|---|---|---|---|---|
| BR-018 | Một file download có thể thuộc nhiều danh mục download. | DL-001 | OBSERVED (`data-category` nhiều slug) | EV-0211 | High | Medium | — |
| BR-019 | Chọn tab danh mục lọc danh sách tại chỗ và ghi `?category={slug}` vào URL. | DL-001 | VERIFIED | EV-0212 | High | Medium | Q-021 |
| BR-020 | Mỗi lần bấm "Tải xuống" làm tăng "lượt tải" của file (giá trị lưu ở trường `download_count`, xem BR-039). | DL-003 | INFERRED | EV-0211, EV-0213 | Medium | Medium | Q-020 |
| BR-021 | Thẻ file hiển thị loại file và dung lượng; dung lượng không xác định hiển thị "N/A". | DL-002 | OBSERVED | EV-0112 | High | Low | — |

## Giao diện & điều hướng (NAV, HOME, SYS)

| ID | Rule | Feature / Page | Status | Evidence | Confidence | Impact | Open question |
|---|---|---|---|---|---|---|---|
| BR-022 | Carousel "Dự án đã thi công" tự chuyển slide (chu kỳ ≤ 6 giây). | HOME-002 | VERIFIED (tự chạy) / INFERRED (chu kỳ) | EV-0202 | Medium | Low | — |
| BR-027 | Header cố định ở đỉnh màn hình khi người dùng cuộn trang. | NAV-002 | VERIFIED | EV-0206 | High | Low | — |
| BR-028 | Ở màn hình tablet/mobile, menu desktop được thay bằng header mobile (đã kiểm tra ở 768 px và 390 px; breakpoint dự kiến 1024 px theo media query). | NAV-003 | VERIFIED (768, 390) / INFERRED (1024) | EV-0223, EV-0221 | Medium | Medium | — |
| BR-031 | Các trang Cửa hàng, Giỏ hàng, Thanh toán, Tài khoản tồn tại nhưng không có chức năng. | SHOP-001 | OBSERVED | EV-0115…0118 | High | High | Q-004 |
| BR-032 | URL không tồn tại trả HTTP 404 với tiêu đề "Không tìm thấy trang này". | SYS-001 | VERIFIED | EV-0120 | High | Low | — |
| BR-033 | Video trang chủ phát trong popup từ file MP4 tự lưu trữ; nút "Đóng" ẩn popup. | HOME-009 | VERIFIED | EV-0204, EV-0205 | High | Low | Q-013 |

## Quản trị (CMS) — từ khảo sát admin

| Rule ID | Rule | Feature | Status | Evidence | Confidence | Impact | Q |
|---|---|---|---|---|---|---|---|
| BR-036 | Sản phẩm chỉ xuất hiện ở khối sản phẩm trang chủ khi được tích "Hiển thị trên trang chủ" (`mh_featured_home`). | CMS-002, HOME-004 | VERIFIED (chú thích admin) | EV-0402, EV-0404 | High | Medium | — |
| BR-037 | Sản phẩm, bài viết, file download đều có thể gán nhiều danh mục (checkbox). | CMS-001, CMS-004, CMS-006 | VERIFIED | EV-0404, EV-0408, EV-0411 | High | Medium | Q-006 |
| BR-038 | Lượt xem bài lưu trong trường tùy chỉnh `mh_post_views`; admin có thể sửa tay. | CMS-004, STAT-001 | VERIFIED | EV-0408 | High | Low | Q-024 |
| BR-039 | Lượt tải là trường số `download_count` admin sửa tay được (mặc định 0). | CMS-006, DL-002 | VERIFIED | EV-0411 | High | Low | — |
| BR-040 | Loại file chọn trong 13 giá trị (PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, ZIP, RAR, EXE, MP4, AVI, Khác); kích thước file là text nhập tay, không tính tự động. | CMS-006, DL-002 | VERIFIED | EV-0411 | High | Low | — |
| BR-041 | Banner trang chủ chỉ là danh sách ảnh (không tiêu đề/link); thứ tự hiển thị theo thứ tự trong danh sách. | CMS-008, HOME-001 | VERIFIED (cấu trúc) / INFERRED (thứ tự) | EV-0414 | Medium | Low | — |
| BR-042 | Chỉ vai trò "Quản lý" (Administrator) đang được sử dụng; không có phân quyền biên tập riêng. | CMS-011 | OBSERVED | EV-0416 | High | Medium | Q-026 |

## Rule cần làm rõ với High impact (đã chuyển sang open questions)
BR-005 (Q-002), BR-012 / BR-031 (Q-004), BR-029 (Q-005).
