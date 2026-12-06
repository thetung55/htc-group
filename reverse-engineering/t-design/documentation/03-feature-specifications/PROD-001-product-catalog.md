# PROD-001, PROD-002 — Danh sách sản phẩm & lọc theo danh mục

## Overview
- Module: PROD · Actor: Visitor · Priority: P0 · Access: PUBLIC · Pages: PAGE-004, PAGE-005
- Status: VERIFIED · Confidence: High

## Description
Catalog thiết bị chiếu sáng sân khấu (không bán online). Bố cục: banner → breadcrumb → sidebar "Danh Mục Sản Phẩm" (mục "Tất cả sản phẩm" + 5 danh mục kèm số lượng trong ngoặc, mục đang xem nền vàng) → lưới thẻ sản phẩm → phân trang (EV-0104, EV-0304).

## Preconditions
Không.

## Trigger
Vào "Sản phẩm" trên menu, bấm một danh mục (menu, sidebar, footer, trang chủ) hoặc "Xem tất cả" ở khối sản phẩm nổi bật.

## Main Flow
1. Visitor mở `/san-pham` → 16 sản phẩm đầu tiên, phân trang 4 trang (EV-0104, EV-0218).
2. Visitor bấm danh mục ở sidebar → `/danh-muc-san-pham/{slug}` với cùng bố cục, mục danh mục được tô nổi, breadcrumb thêm cấp danh mục (EV-0105).
3. Visitor bấm ảnh hoặc tên thẻ → trang chi tiết (PROD-003).

## Alternative / Exception Flows
- A1 Danh mục rỗng (Laser Light (0)): "Không có sản phẩm nào trong danh mục này", "Vui lòng quay lại sau hoặc xem các danh mục khác.", link "Xem tất cả sản phẩm" (EV-0217).
- A2 Trang phân trang vượt số trang: UNKNOWN (chưa thử).

## Inputs
Không có input form; tham số đường dẫn `{slug}` danh mục và `page/{n}`.

## Outputs / Visible Result
Thẻ sản phẩm: ảnh (khung có logo HTC LIGHT và bảng thông số in trên ảnh), tên sản phẩm. Không có giá, không có nút mua/hỏi giá (OBSERVED).

## Business Rules
BR-008, BR-009, BR-010, BR-011, BR-012

## Permissions
Public.

## UI States
| State | Observed? | Description | Evidence |
|---|---|---|---|
| Default | Có | Lưới 4 cột (1440), 2 cột (390) | EV-0304 |
| Danh mục đang chọn | Có | Nền vàng | EV-0104 |
| Empty | Có | Thông điệp danh mục rỗng | EV-0217 |
| Loading/Error | Không | Full page reload | — |

## Danh mục (OBSERVED, EV-0104)
| Slug | Tên | Số SP hiển thị |
|---|---|---|
| effect-light | Effect Light | 8 |
| ktv | KTV | 24 |
| laser-light | Laser Light | 0 |
| moving-head-light | Moving Head Light | 21 |
| moving-head-wash-light | Moving Head Wash Light | 5 |

## Evidence
EV-0104, EV-0105, EV-0217, EV-0218, EV-0304

## Open Questions
- Q-006 (đã đóng): 58 sản phẩm = 58 URL sitemap = 58 trong admin (đính chính 2026-12-06: trước đây ghi 62 do đếm nhầm 4 URL `/danh-muc-san-pham/`).
- Q-015 Thứ tự sắp xếp sản phẩm, có cần lọc/sắp xếp nâng cao không.
