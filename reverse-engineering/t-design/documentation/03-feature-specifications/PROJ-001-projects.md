# PROJ-001…PROJ-003 — Dự án thi công & thiết kế

## Overview
- Module: PROJ · Actor: Visitor · Priority: P0/P1 · Access: PUBLIC · Pages: PAGE-007, PAGE-009
- Status: OBSERVED · Confidence: High (PROJ-002 Medium)

## Description
Dự án là **bài viết WordPress** thuộc danh mục `du-an` ("Dự án", menu "Thi công") hoặc `du-an-thiet-ke` ("Dự án thiết kế", menu "Thiết kế"). Trang danh mục dự án hiển thị lưới thẻ (ảnh, tiêu đề, nút "Xem dự án"), 12 thẻ/trang, `du-an` có 3 trang (EV-0107).

## Main Flow
1. Visitor mở "Thi công" → `/category/du-an/` (h1 "DỰ ÁN", breadcrumb "Trang chủ / Dự án").
2. Bấm thẻ → chi tiết dự án `/{slug}` (EV-0109).
3. Chi tiết: breadcrumb "Trang chủ / Tin tức / Dự án / {Tiêu đề}", h1, "Lượt xem: N", nội dung văn bản + ảnh (10 ảnh trong mẫu), điều hướng "Bài trước {tiêu đề}" / "Bài tiếp {tiêu đề}" (EV-0220).

## Alternative / Exception Flows
- A1 "Xem tất cả" ở trang chủ trỏ `/du-an` → 404 (EV-0219).
- A2 "Bài trước/Bài tiếp" có thể dẫn sang bài không phải dự án (ví dụ "Hướng dẫn mua hàng") — OBSERVED (EV-0220).

## Outputs
Không hiển thị ngày đăng, tác giả, địa điểm/khách hàng dạng trường riêng (tên địa điểm nằm trong tiêu đề, ví dụ "H2 CLUB – Ninh Bình").

## Business Rules
BR-015, BR-016, BR-017, BR-030

## UI States
Default; phân trang (EV-0107). Empty: UNKNOWN.

## Evidence
EV-0001, EV-0107, EV-0109, EV-0219, EV-0220

## Open Questions
- Q-018 Phân biệt "Thi công" và "Thiết kế" (một dự án có thể thuộc cả hai?), có cần trường cấu trúc (địa điểm, loại hình, quy mô, thiết bị sử dụng) không?
- Q-019 Xử lý 3 cặp bài trùng (`-2`).
