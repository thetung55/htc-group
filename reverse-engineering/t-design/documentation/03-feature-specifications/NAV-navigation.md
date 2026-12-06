# NAV-001…NAV-006 — Điều hướng & layout chung

## Overview
- Module: NAV · Actor: Visitor · Priority: P0/P1 · Access: PUBLIC
- Status: NAV-002, NAV-003, NAV-006 VERIFIED; NAV-001, NAV-004, NAV-005 OBSERVED
- Pages: tất cả

## NAV-001 — Menu chính desktop
- **Mô tả:** Header gồm logo (link về `/`), menu 8 mục, ô tìm kiếm, nút HOTLINE (tel:). Mục đang xem được tô màu vàng (OBSERVED trên ảnh: "Trang chủ", "Sản phẩm", "Về chúng tôi", "Liên hệ" active ở trang tương ứng — EV-0101, EV-0104, EV-0102, EV-0103).
- **Menu:** Trang chủ · Về chúng tôi · Sản phẩm (con: Effect Light, Laser Light, Moving Head Light, KTV) · Thi công · Thiết kế · Tin tức · Download · Liên hệ.
- **Dropdown:** có trong DOM; cách mở (hover/click) **chưa kiểm tra** → UNKNOWN.
- **Hiển thị:** desktop (1440). Ở 768 và 390 `nav.main-navigation` bị ẩn (EV-0223).

## NAV-002 — Sticky header (VERIFIED, EV-0206)
1. Visitor cuộn trang xuống.
2. Header chuyển `position: fixed; top: 0` và thêm class `scrolled` (cao 119 px ở 1440).
- Ngưỡng cuộn kích hoạt: UNKNOWN.

## NAV-003 — Menu mobile/tablet (VERIFIED, EV-0221, EV-0222, EV-0223)
- Header mobile: logo + icon tìm kiếm tròn (`#searchBtn`) ở hàng trên; thanh dưới 3 ô: "Home" · "Về chúng tôi" · "Xem thêm ☰" (`#mobileMenuBtn`).
- Main flow: bấm "Xem thêm" → overlay toàn màn hình `#mobileMenuPopup` nền tối, 8 mục cấp 1 căn giữa, nút ✕ màu vàng góc phải trên.
- Danh mục con sản phẩm có trong DOM nhưng không hiện trong overlay (OBSERVED) — cách mở menu con UNKNOWN.
- Lỗi giao diện OBSERVED: 4 nút liên hệ nổi đè lên overlay menu.

## NAV-004 — Breadcrumb (OBSERVED)
| Loại trang | Mẫu breadcrumb | Evidence |
|---|---|---|
| Danh sách sản phẩm | Trang chủ / Sản phẩm | EV-0104 |
| Danh mục sản phẩm | Trang chủ / Sản phẩm / {Danh mục} | EV-0105 |
| Chi tiết sản phẩm | Trang chủ / Sản phẩm / {Danh mục} / {Tên SP} | EV-0106 |
| Danh mục bài viết | Trang chủ / {Danh mục} | EV-0107, EV-0108 |
| Chi tiết bài viết | Trang chủ / Tin tức / {Danh mục} / {Tiêu đề} | EV-0220, EV-0122 |
| Chi tiết file download | Trang chủ / Tin tức / {Tiêu đề} | EV-0114 |
| Tìm kiếm | Trang chủ / Tìm kiếm | EV-0209 |

## NAV-005 — Footer (OBSERVED, EV-0302)
4 cột (thông tin công ty · Chính sách và bảo mật · Danh mục sản phẩm · Liên hệ với chúng tôi/bản đồ) → logo lớn → 5 icon mạng xã hội → menu footer → copyright → bộ đếm truy cập. Mobile: các cột xếp dọc (EV-0304).

## NAV-006 — Phân trang (VERIFIED, EV-0218)
- URL dạng `/{archive}/page/{n}/`; điều khiển "← Trước 1 2 3 4 Sau →"; trang hiện tại tô nổi (đỏ trên mobile — ảnh EV-0304).
- Title trang thêm hậu tố "– Trang {n}".

## Business Rules
- BR-027, BR-028, BR-030

## UI States
| State | Observed? | Description | Evidence |
|---|---|---|---|
| Default | Có | Header trong suốt trên nền đen | EV-0101 |
| Scrolled | Có | Header fixed | EV-0206 |
| Menu mobile mở | Có | Overlay | EV-0221 |
| Active item | Có | Chữ vàng | EV-0102 |

## Evidence
EV-0101, EV-0206, EV-0218, EV-0221, EV-0222, EV-0223, EV-0302, EV-0304

## Open Questions
- Q-011 Cách mở dropdown/menu con trên desktop & mobile.
