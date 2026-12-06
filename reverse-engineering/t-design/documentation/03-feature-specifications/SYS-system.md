# SYS-001, SYS-002 — Trang 404 & SEO

## SYS-001 — Trang 404 (OBSERVED, EV-0120)
- URL không tồn tại → HTTP 404, title "Không tìm thấy trang này – {Tên công ty}", header + footer đầy đủ, vùng nội dung trống (không có thông điệp, ô tìm kiếm hay link gợi ý — OBSERVED).
- 2 link nội bộ đang dẫn tới 404: `/du-an`, `/ve-htc-light` (EV-0219).

## SYS-002 — SEO (OBSERVED)
| Hạng mục | Quan sát | Evidence |
|---|---|---|
| Title | "{Tiêu đề trang} – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; trang chủ chỉ tên công ty; phân trang thêm "– Trang n" | EV-0101, EV-0218 |
| Meta description | Không có trên trang chủ | EV-0101 |
| Canonical | Có | EV-0101 |
| Lang | vi | EV-0101 |
| Robots meta | max-image-preview:large | EV-0101 |
| XML sitemap | WordPress core `wp-sitemap.xml` (posts, pages, sanpham, download-file, taxonomies, users) | EV-0003 |
| robots.txt | Disallow /wp-admin/ | EV-0002 |
| H1 | Thiếu trên nhiều trang (trang chủ, Về chúng tôi, Liên hệ, danh sách sản phẩm, tin tức, download) | EV-0101…0122 |
| Ảnh thiếu alt | 1 ảnh trên trang chủ | EV-0101 |
| Prefetch | Speculation Rules (prefetch conservative) | EV-0213 |
| Open Graph | Không thấy og:title trên trang chủ | EV-0101 |

## Open Questions
- Q-025 Yêu cầu SEO cho bản rebuild (giữ nguyên URL để không mất thứ hạng?).
