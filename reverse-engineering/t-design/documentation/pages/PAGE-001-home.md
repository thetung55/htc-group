# PAGE-001 — Trang chủ

| Item | Value |
|---|---|
| URL pattern | / |
| Access level | PUBLIC |
| Template | home |
| Purpose | Giới thiệu năng lực (dự án đã thi công), dẫn tới catalog sản phẩm, video, liên hệ |
| Status | OBSERVED (cấu trúc) · VERIFIED (carousel, video modal, sticky header) |
| Screenshots | [1440](../../raw/screenshots/public/t-design-vn-9fe9bfb2__1440x900__full.png) · [768](../../raw/screenshots/public/t-design-vn-9fe9bfb2__768x1024__full.png) · [390](../../raw/screenshots/public/t-design-vn-9fe9bfb2__390x844__full.png) |
| Observation | [JSON](../../raw/browser-observations/t-design-vn-9fe9bfb2.json) (EV-0101) |

## Layout and sections
| # | Section | Content | Components | Notes |
|---|---|---|---|---|
| 0 | Header | logo, menu, tìm kiếm, hotline | UI-001/002/003 | sticky |
| 1 | Banner | 4 slide | UI-005 | HOME-001 |
| 2 | Dự án đã thi công | 2×4 thẻ dự án, "Xem tất cả" | UI-005, UI-008 | HOME-002; link 404 |
| 3 | Danh mục sản phẩm | 4 thẻ danh mục | UI-009 | HOME-003 |
| 4 | Sản phẩm nổi bật | 2×4 thẻ, "Xem tất cả" | UI-007 | HOME-004 |
| 5 | Về HTC Light | intro, 30+/70+, chứng nhận, ảnh | UI-021 | HOME-005; "Tìm hiểu thêm" 404 |
| 6 | Vì sao lựa chọn chúng tôi | slide-fade + 4 lý do | UI-005 | HOME-006; "Learn More" → # |
| 7 | Chỉ số | 4+ / 2 125+ / 850+ / 42+ | UI-021 | HOME-007 |
| 8 | Hoạt động của chúng tôi | carousel tin tức (nền họa tiết điểm sáng) | UI-008 | HOME-008 |
| 9 | Video HTC Light | 4 thẻ video | UI-020 | HOME-009 |
| 10 | Footer | | UI-023 | |
| — | Nút nổi | 4 kênh | UI-019 | |

## Interactions
| Element | Action | Result | Status | Evidence |
|---|---|---|---|---|
| Banner "›" | click | slide kế | VERIFIED | EV-0201 |
| Carousel dự án | chờ | tự chạy | VERIFIED | EV-0202 |
| Thẻ video | click | modal MP4 | VERIFIED | EV-0204 |
| "Đóng" modal | click | ẩn modal | VERIFIED | EV-0205 |
| Cuộn trang | scroll | header fixed | VERIFIED | EV-0206 |
| "Xem tất cả" (dự án) | click/GET | 404 | VERIFIED | EV-0219 |
| "Tìm hiểu thêm" | GET | 404 | VERIFIED | EV-0219 |

## Responsive behavior
| Viewport | Changes | Evidence |
|---|---|---|
| 1440x900 | header desktop; lưới 4 cột | EV-0301 |
| 768x1024 | header mobile 2 hàng; menu desktop ẩn | EV-0223 |
| 390x844 | header mobile; carousel 2 thẻ/khung; nút nổi đè nội dung | EV-0221 |

## SEO / meta (observed)
Title = tên công ty; canonical "/"; lang vi; không có meta description; không có H1.

## Related features
HOME-001…009, NAV-001…003, NAV-005, SEARCH-001/002, CONTACT-003/004

## Unknowns
Q-007, Q-008, Q-009, Q-013; EV-0224 (1 request không phải GET bị chặn).
