# STAT-001, STAT-002 — Bộ đếm

## Overview
- Module: STAT · Actor: Hệ thống · Priority: P3 · Access: PUBLIC · Status: OBSERVED

## STAT-001 — "Lượt xem" bài viết
- Hiển thị "Lượt xem: N" dưới tiêu đề bài viết/dự án/chính sách/file download (EV-0109, EV-0111, EV-0114, EV-0122).
- Tăng khi có lượt mở trang (433 → 441 trong khoảng 10 phút, EV-0225). Tính lượt theo phiên/IP, loại trừ bot: UNKNOWN. Không có request AJAX tăng đếm quan sát được ở trang dự án (EV-0101 network, I-101) → INFERRED tăng phía server khi render.
- Không có trên trang sản phẩm (OBSERVED).

## STAT-002 — Bộ đếm truy cập footer
- "Hôm nay: N · Tháng này: N · Tổng truy cập: N" ở cuối footer mọi trang (EV-0302). Nguồn dữ liệu/plugin: UNKNOWN.
- Trang chủ (desktop) phát sinh 1 request không phải GET bị trình duyệt khảo sát chặn (EV-0224) — có thể liên quan bộ đếm hoặc thống kê: UNKNOWN.

## Business Rules
BR-017

## Open Questions
- Q-024 Có cần giữ bộ đếm công khai không, hay thay bằng analytics (GA4)?
