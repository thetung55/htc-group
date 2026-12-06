# PAGE-006 — Chi tiết sản phẩm

| Item | Value |
|---|---|
| URL pattern | /san-pham/{slug} (62 URL) |
| Sample URLs | /san-pham/12x40w-led-moving-head-light-with-zoom |
| Access level | PUBLIC |
| Template | single-sanpham |
| Purpose | Trình bày thông số và hình ảnh một thiết bị |
| Status | OBSERVED · gallery VERIFIED |
| Screenshots | [1440](../../raw/screenshots/public/t-design-vn-san-pham-12x40w-led-moving-head-light-with-zoom-f1936e30__1440x900__full.png) · [768](../../raw/screenshots/public/t-design-vn-san-pham-12x40w-led-moving-head-light-with-zoom-f1936e30__768x1024__full.png) · [390](../../raw/screenshots/public/t-design-vn-san-pham-12x40w-led-moving-head-light-with-zoom-f1936e30__390x844__full.png) |
| Observation | EV-0106, EV-0215, EV-0216 |

## Layout and sections
| # | Section | Content | Components |
|---|---|---|---|
| 1 | Banner | ảnh sản phẩm | UI-004 |
| 2 | Breadcrumb | Trang chủ / Sản phẩm / {Danh mục} / {Tên} | UI-011 |
| 3 | Cột trái | gallery (ảnh lớn + 5 thumbnail), nút chia sẻ | UI-013, UI-015 |
| 4 | Cột phải | h1 vàng, mô tả ngắn "[…]", danh sách thông số | UI-014 |
| 5 | Liên quan | "Sản phẩm khác của {Danh mục}", carousel 4 thẻ | UI-005, UI-007 |

## Interactions
| Element | Action | Result | Status | Evidence |
|---|---|---|---|---|
| Thumbnail | click | đổi ảnh lớn | VERIFIED | EV-0215 |
| Chia sẻ FB/Twitter/LinkedIn | link | tab mới tới mạng xã hội | OBSERVED | EV-0216 |
| Copy link | click | UNKNOWN (không bấm) | UNKNOWN | EV-0216 |
| Carousel liên quan | mũi tên | UNKNOWN | OBSERVED | EV-0106 |

## Responsive behavior
| Viewport | Changes |
|---|---|
| 1440 | 2 cột |
| 768 / 390 | xếp dọc: gallery → thông số → liên quan (xem ảnh) |

## Related features
PROD-003…006 · Unknowns: Q-016, Q-017
