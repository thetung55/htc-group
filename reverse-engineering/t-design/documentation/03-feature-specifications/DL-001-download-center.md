# DL-001…DL-004 — Trung tâm Download

## Overview
- Module: DL · Actor: Visitor · Priority: P1 (DL-001…003), P3 (DL-004) · Access: PUBLIC
- Pages: PAGE-012, PAGE-013, PAGE-014
- Status: DL-001 VERIFIED; DL-002, DL-004 OBSERVED; DL-003 INFERRED

## Description
Trang `/download/` liệt kê tài liệu & video kỹ thuật (custom post type `download-file`, taxonomy `danh-muc-download`). Hàng tab danh mục ở trên, lưới thẻ file bên dưới (EV-0112, EV-0211).

## Main Flow — DL-001 lọc theo danh mục (VERIFIED, EV-0212)
1. Mặc định tab "Tất cả" active, hiển thị 10 file.
2. Visitor bấm tab (ví dụ "DMX Channel", `data-category="dmx-channel"`).
3. Danh sách lọc tại chỗ (không tải lại trang) còn các file có `data-category` chứa slug; URL cập nhật `?category=dmx-channel`.

## DL-002 — Thẻ file (OBSERVED)
Icon tài liệu (màu cam #FF6B35), tiêu đề, loại file (PDF/MP4), dung lượng ("428 KB", "32 MB", hoặc "N/A"), "{N} lượt tải" (tất cả đang 0), nút "Tải xuống".

## DL-003 — Tải xuống (INFERRED — không thực hiện)
- Nút `.download-btn` mang `data-file-url` và `data-post-id`; theme nạp `download.js` và biến `download_ajax.ajax_url = /wp-admin/admin-ajax.php` kèm nonce (EV-0211, EV-0213).
- Suy luận: bấm nút gửi AJAX ghi nhận lượt tải rồi mở/tải file. **Chưa xác minh**; với item mẫu `data-file-url` rỗng (OBSERVED) → hành vi khi thiếu file UNKNOWN.

## DL-004 — Trang danh mục download & chi tiết file (OBSERVED)
- `/danh-muc-download/{slug}`: tiêu đề danh mục, sidebar danh mục **bài viết** (không phải danh mục download — OBSERVED), danh sách item "Không có ảnh" + tiêu đề (EV-0113).
- `/download-file/{slug}`: template bài viết, chỉ có tiêu đề, "Lượt xem: 0", bài trước/tiếp; không có nút tải (EV-0114).
- Không có link từ `/download/` tới các trang này (chỉ có trong sitemap).

## Inputs
Không có form. Tham số `?category={slug}`.

## Business Rules
BR-018, BR-019, BR-020, BR-021

## UI States
| State | Observed? | Description | Evidence |
|---|---|---|---|
| Default (Tất cả) | Có | 10 item | EV-0211 |
| Đã lọc | Có | 8 item với DMX Channel | EV-0212 |
| Danh mục không có file | Không | — | — |
| Đang tải xuống / lỗi | Không | — | — |

## Danh mục download (OBSERVED)
Colors And Gobo · DMX Channel · Libraly · Product Catalog · User Manuga · Video hướng dẫn (lỗi chính tả "Libraly", "Manuga").

## Evidence
EV-0112, EV-0113, EV-0114, EV-0211, EV-0212, EV-0213

## Open Questions
- Q-020 Tải file có cần điền thông tin (lead capture) không? Có giới hạn tài liệu theo khách hàng?
- Q-021 Mở trực tiếp `/download/?category=x` có tự chọn tab không (chưa kiểm tra)?
- Q-022 File thật đang ở đâu (Media Library, link ngoài)? Dữ liệu hiện là placeholder ("File download 1…10").
