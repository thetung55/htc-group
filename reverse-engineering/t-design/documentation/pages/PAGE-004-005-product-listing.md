# PAGE-004 / PAGE-005 — Danh sách sản phẩm & danh mục sản phẩm

| Item | Value |
|---|---|
| URL pattern | /san-pham, /san-pham/page/{n}, /danh-muc-san-pham/{slug}, /danh-muc-san-pham/{slug}/page/{n} |
| Sample URLs | /san-pham · /danh-muc-san-pham/moving-head-light · /danh-muc-san-pham/laser-light (rỗng) |
| Access level | PUBLIC |
| Template | archive-sanpham / taxonomy-danh-muc-san-pham (cùng bố cục) |
| Purpose | Duyệt catalog sản phẩm |
| Status | VERIFIED |
| Screenshots | [1440](../../raw/screenshots/public/t-design-vn-san-pham-5b5d3f42__1440x900__full.png) · [768](../../raw/screenshots/public/t-design-vn-san-pham-5b5d3f42__768x1024__full.png) · [390](../../raw/screenshots/public/t-design-vn-san-pham-5b5d3f42__390x844__full.png) · [danh mục 1440](../../raw/screenshots/public/t-design-vn-danh-muc-san-pham-moving-head-light-01495ccd__1440x900__full.png) · [rỗng](../../raw/screenshots/public/interactions/category-laser-empty.png) |
| Observation | EV-0104, EV-0105, EV-0217, EV-0218 |

## Layout and sections
| # | Section | Content | Components |
|---|---|---|---|
| 1 | Banner | ảnh 2 đèn moving head | UI-004 |
| 2 | Breadcrumb | Trang chủ / Sản phẩm [/ Danh mục] | UI-011 |
| 3 | Sidebar | "Danh Mục Sản Phẩm" + 6 mục có số lượng | UI-010 |
| 4 | Lưới | 16 thẻ sản phẩm | UI-007 |
| 5 | Phân trang | ← Trước 1 2 3 4 Sau → | UI-012 |

## Interactions
| Element | Action | Result | Status | Evidence |
|---|---|---|---|---|
| Mục sidebar | click | trang danh mục | VERIFIED | EV-0105 |
| Số trang | click | trang n | VERIFIED | EV-0218 |
| Danh mục 0 SP | mở | empty state | VERIFIED | EV-0217 |

## Responsive behavior
| Viewport | Changes | Evidence |
|---|---|---|
| 1440 | sidebar trái + 4 cột | EV-0304 |
| 768 | xem ảnh | EV-0301 |
| 390 | sidebar lên trên, 2 cột, phân trang ô màu | EV-0304 |

## Related features
PROD-001, PROD-002, NAV-004, NAV-006 · Unknowns: Q-006, Q-015
