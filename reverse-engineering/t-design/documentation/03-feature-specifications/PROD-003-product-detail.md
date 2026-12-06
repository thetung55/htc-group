# PROD-003…PROD-006 — Chi tiết sản phẩm

## Overview
- Module: PROD · Actor: Visitor · Priority: P0 (PROD-003), P1 (PROD-004), P2–P3 (PROD-005, 006) · Access: PUBLIC · Page: PAGE-006
- Status: PROD-004 VERIFIED; còn lại OBSERVED · Confidence: High
- Mẫu: `/san-pham/12x40w-led-moving-head-light-with-zoom` (EV-0106), ảnh [1440 full](../../raw/screenshots/public/t-design-vn-san-pham-12x40w-led-moving-head-light-with-zoom-f1936e30__1440x900__full.png)

## Description
Bố cục 2 cột trên desktop: trái là gallery + nút chia sẻ; phải là tên sản phẩm (h1, màu vàng), đoạn mô tả ngắn bị cắt "[…]", danh sách thông số dạng "Thuộc tính: Giá trị". Bên dưới: carousel "Sản phẩm khác của {Danh mục}".

## Preconditions
Sản phẩm đã xuất bản.

## Trigger
Bấm thẻ sản phẩm ở danh sách/trang chủ/kết quả tìm kiếm/carousel liên quan.

## Main Flow
1. Hiển thị banner, breadcrumb "Trang chủ / Sản phẩm / {Danh mục} / {Tên}".
2. Gallery: ảnh lớn + 5 thumbnail; thumbnail đang chọn có viền vàng (class `active`).
3. Bấm thumbnail khác → ảnh lớn đổi (VERIFIED EV-0215).
4. Thông số kỹ thuật dạng danh sách (ví dụ: Số lượng LED, Công suất tối đa, Nguồn điện, Nhiệt độ màu, Góc chiếu, Chế độ điều khiển DMX512, Chuyển động X/Y, Kích thước, Trọng lượng — EV-0106).
5. Nút chia sẻ: Facebook sharer, Twitter intent, LinkedIn share (mở tab mới), nút sao chép link (`share-copy`) (EV-0216).
6. Carousel 4 sản phẩm cùng danh mục, mũi tên ‹ › (EV-0106).

## Alternative / Exception Flows
- Nút "Trước/Sau" của gallery: có trong DOM (EV-0106), hành vi UNKNOWN.
- Sao chép link: chưa bấm (thao tác clipboard) → kết quả/toast UNKNOWN.

## Inputs
Không.

## Outputs / Visible Result
Thông tin sản phẩm. **Không có**: giá, tồn kho, nút đặt hàng, nút yêu cầu báo giá, tài liệu tải về liên kết (OBSERVED).

## Business Rules
BR-012, BR-013, BR-014

## UI States
| State | Observed? | Description | Evidence |
|---|---|---|---|
| Default | Có | Thumbnail 1 active | EV-0106 |
| Đổi ảnh | Có | Thumbnail mới active | EV-0215 |
| Không có ảnh | Không | — | — |

## Data quan sát được (cho thiết kế dữ liệu)
Tên, slug, danh mục, mô tả ngắn, danh sách thông số (key/value dạng text), ảnh đại diện + gallery, sản phẩm liên quan (cùng danh mục).

## Evidence
EV-0106, EV-0215, EV-0216

## Open Questions
- Q-016 Có cần CTA "Yêu cầu báo giá"/liên hệ theo sản phẩm, tài liệu kỹ thuật (catalog, DMX channel) gắn với sản phẩm không?
- Q-017 Thông số nhập dạng văn bản tự do hay theo bộ trường cố định?
