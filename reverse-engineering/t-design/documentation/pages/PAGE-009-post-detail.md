# PAGE-009 / 010 / 011 / 022 — Chi tiết bài viết (dự án, tin tức, chính sách)

| Item | Value |
|---|---|
| URL pattern | /{post-slug} (46 bài) |
| Sample URLs | /quan-bar-h2-club-ninh-binh · /7-buoc-trong-quy-trinh-thiet-ke-cua-htc-group · /chinh-sach-bao-mat · /huong-dan-mua-hang |
| Access level | PUBLIC |
| Template | single-post |
| Status | OBSERVED |
| Screenshots | [dự án 1440](../../raw/screenshots/public/t-design-vn-quan-bar-h2-club-ninh-binh-641af096__1440x900__full.png) · [768](../../raw/screenshots/public/t-design-vn-quan-bar-h2-club-ninh-binh-641af096__768x1024__full.png) · [390](../../raw/screenshots/public/t-design-vn-quan-bar-h2-club-ninh-binh-641af096__390x844__full.png) · [tin tức](../../raw/screenshots/public/t-design-vn-7-buoc-trong-quy-trinh-thiet-ke-cua-htc-group-5daa96e8__1440x900__full.png) · [chính sách](../../raw/screenshots/public/t-design-vn-chinh-sach-bao-mat-ca5b5e71__1440x900__full.png) · [hướng dẫn mua hàng](../../raw/screenshots/public/t-design-vn-huong-dan-mua-hang-1f844ea2__1440x900__full.png) |
| Observation | EV-0109, EV-0110, EV-0111, EV-0122, EV-0220 |

## Layout and sections
Banner → breadcrumb "Trang chủ / Tin tức / {Danh mục} / {Tiêu đề}" → h1 → "Lượt xem: N" → nội dung (văn bản + ảnh) → "Bài trước / Bài tiếp".
Không hiển thị ngày đăng, tác giả, thẻ, bình luận, chia sẻ (OBSERVED).

## Interactions
| Element | Action | Result | Status | Evidence |
|---|---|---|---|---|
| Bài trước/Bài tiếp | link | bài liền kề theo toàn site | OBSERVED | EV-0220 |
| Mở trang | GET | lượt xem tăng | OBSERVED | EV-0225 |

## Content gaps
Chính sách bảo mật, mua hàng, vận chuyển, hoàn tiền, hướng dẫn mua hàng: **trống** (EV-0111, EV-0122).

## Related features
PROJ-003, NEWS-002, NEWS-003, STAT-001 · Unknowns: Q-005, Q-019
