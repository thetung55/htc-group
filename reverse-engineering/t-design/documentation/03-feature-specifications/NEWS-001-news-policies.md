# NEWS-001…NEWS-004 — Tin tức, chính sách, trang tác giả

## Overview
- Module: NEWS · Actor: Visitor · Priority: P1 (NEWS-001…003), P3 (NEWS-004) · Access: PUBLIC
- Pages: PAGE-008, PAGE-010, PAGE-011, PAGE-019, PAGE-022 · Status: OBSERVED

## NEWS-001 — Danh sách tin tức (EV-0108)
- `/category/tin-tuc/`: breadcrumb, tiêu đề "Tin tức", sidebar danh mục bài viết có số lượng ("Chính sách và bảo mật (5)", "Dự án thiết kế (8)", "Tin tức (4)"), danh sách bài (ảnh + tiêu đề in hoa).
- Danh mục "Dự án" (`du-an`) **không** xuất hiện trong sidebar (OBSERVED).

## NEWS-002 — Chi tiết tin tức (EV-0110)
- Cùng template với chi tiết dự án: breadcrumb "Trang chủ / Tin tức / Tin tức / {Tiêu đề}", h1, "Lượt xem", nội dung dài có các mục đánh số.

## NEWS-003 — Trang chính sách (EV-0111, EV-0122)
- 5 bài thuộc danh mục `chinh-sach-va-bao-mat`: Hướng dẫn mua hàng, Chính sách hoàn tiền, Chính sách vận chuyển hàng, Chính sách mua hàng, Chính sách bảo mật. Liên kết từ footer.
- **Nội dung trống**: chỉ có tiêu đề, "Lượt xem", "Bài trước/Bài tiếp" (OBSERVED).

## NEWS-004 — Trang tác giả (EV-0119)
- `/author/{username}`: danh sách bài của tác giả, phân trang 4 trang (author `diep`), sidebar danh mục; tiêu đề h2 ẩn.

## Business Rules
BR-016, BR-017, BR-029, BR-030, BR-035

## Evidence
EV-0108, EV-0110, EV-0111, EV-0119, EV-0122

## Open Questions
- Q-005 Nội dung chính sách chính thức; chính sách có nên là trang tĩnh thay vì bài viết?
- Q-010 Có cần trang tác giả công khai không (lộ username)?
