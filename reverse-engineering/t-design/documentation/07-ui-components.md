# UI Components — t-design.vn

Giá trị **exact** = computed style/đo DOM; **estimated** = từ ảnh. Token tham chiếu [06-design-system.md](06-design-system.md).

| ID | Component | Dùng ở | Status |
|---|---|---|---|
| UI-001 | Header desktop | mọi trang | OBSERVED / sticky VERIFIED |
| UI-002 | Header mobile + overlay menu | mọi trang (≤1024) | VERIFIED |
| UI-003 | Search box & popup | header | VERIFIED |
| UI-004 | Page banner (hero tĩnh) | 002–014 | OBSERVED |
| UI-005 | Carousel (banner / thẻ) | PAGE-001, PAGE-006 | VERIFIED |
| UI-006 | Section title | mọi trang | OBSERVED |
| UI-007 | Product card | 001, 004, 005, 006, 023 | OBSERVED |
| UI-008 | Project / post card | 001, 007, 008, 019 | OBSERVED |
| UI-009 | Category card (trang chủ) | 001 | OBSERVED |
| UI-010 | Category sidebar list | 004, 005, 008, 013, 019 | OBSERVED |
| UI-011 | Breadcrumb | nhiều trang | OBSERVED |
| UI-012 | Pagination | 004, 005, 007, 019 | VERIFIED |
| UI-013 | Product gallery | 006 | VERIFIED |
| UI-014 | Spec list | 006 | OBSERVED |
| UI-015 | Share buttons | 006 | OBSERVED |
| UI-016 | Download tabs + file card | 012 | VERIFIED |
| UI-017 | Contact form | 003 | VERIFIED (validation) |
| UI-018 | Contact info list & "Contact Us" card | 003 | OBSERVED |
| UI-019 | Floating contact buttons | mọi trang | OBSERVED |
| UI-020 | Video card + modal | 001 | VERIFIED |
| UI-021 | Stats counter strip | 001, 002 | OBSERVED |
| UI-022 | Timeline (About) | 002 | VERIFIED |
| UI-023 | Footer | mọi trang | OBSERVED |
| UI-024 | Empty state | 005, 023 | VERIFIED |
| UI-025 | Post meta & prev/next | 009–011, 014, 022 | OBSERVED |
| UI-026 | Map embed | 003, footer | VERIFIED |

---

## UI-001 — Header desktop
| Item | Value |
|---|---|
| Used on | mọi trang (≥ ~1025 px) |
| Evidence | EV-0101, EV-0206, [ảnh](../raw/screenshots/public/t-design-vn-9fe9bfb2__1440x900__viewport.png) |

- Anatomy: logo HTC GROUP (trái) · menu ngang 8 mục (chữ trắng 15–16px, active vàng) · ô tìm kiếm pill viền trắng · nút HOTLINE vàng pill có icon điện thoại, chữ 2 dòng.
- States: default (cao 109px, nền đen); scrolled (fixed, cao 119px, class `scrolled`) — exact; hover menu: UNKNOWN.

## UI-002 — Header mobile + overlay menu
- Hàng 1: logo trái, nút tròn xám nhạt icon kính lúp (`#searchBtn`) phải.
- Hàng 2: 3 ô ngăn cách bằng viền: "Home", "Về chúng tôi", "Xem thêm ☰" (`#mobileMenuBtn`).
- Overlay `#mobileMenuPopup`: nền đen mờ toàn màn hình, link trắng căn giữa, nút đóng tròn vàng chứa ✕ (EV-0221).
- Behavior: mở bằng "Xem thêm"; đóng bằng ✕ (OBSERVED).

## UI-003 — Search box & popup
- Desktop: input pill, placeholder "Tìm kiếm …", không hiện nút submit (EV-0208).
- Mobile: popup `#searchPopup` (display flex) chứa form (EV-0222).
- Trang kết quả: có lại ô tìm kiếm ở đầu và trong trạng thái rỗng.

## UI-004 — Page banner
Ảnh full-width cao ~340 px (estimated) dưới header; nội dung ảnh theo trang (sản phẩm, đội ngũ, đèn sân khấu).

## UI-005 — Carousel
| Variant | Mô tả | Evidence |
|---|---|---|
| Banner | 1 slide/khung, mũi tên tròn 50px trắng 80% hai bên, chấm tròn dưới (active xanh) | EV-0201 |
| Card carousel | 4 thẻ/khung (2 hàng ở dự án & sản phẩm), mũi tên hai bên lưng chừng | EV-0202 |
| Slide-fade | ảnh chuyển mờ, chấm ngang | EV-0203 |
- Behavior: dịch theo bội số độ rộng khung (exact: −1440/−2880; −1200/−2400); autoplay ở card carousel dự án (VERIFIED); vòng lặp vô hạn (INFERRED từ slide nhân bản trong DOM).

## UI-006 — Section title
H2 30px/700 vàng #FFB700 căn giữa, viết hoa chữ cái đầu mỗi từ (exact).

## UI-007 — Product card
- Ảnh vuông dọc (ảnh có nền đen + bảng thông số), tên sản phẩm (trắng), [trang chủ: trích thông số 3 dòng + nút `.btn` "Xem chi tiết" vàng full-width radius 7px].
- Nền #111, viền xám mảnh ở trang danh sách (estimated).
- States: hover UNKNOWN.

## UI-008 — Project / post card
- Trang chủ: ảnh, tiêu đề h3 trắng, mô tả 3 dòng xám, nút trắng "Xem thêm" (chữ vàng) — estimated.
- `/category/du-an`: ảnh + tiêu đề + nút "Xem dự án".
- `/category/tin-tuc`: ảnh + tiêu đề in hoa.

## UI-009 — Category card (trang chủ)
Nền #111, ảnh sản phẩm có logo, tên danh mục chữ vàng in hoa, "{N} sản phẩm" xanh dương nhỏ (estimated).

## UI-010 — Category sidebar list
Tiêu đề "Danh Mục Sản Phẩm" vàng ~26px; danh sách mục cách nhau bằng đường kẻ; mục active nền vàng chữ trắng; số lượng trong ngoặc màu xám (EV-0104).

## UI-011 — Breadcrumb
Text trắng/xám "Trang chủ / … / …", ngăn bởi " / ", có đường kẻ ngang dưới (estimated). Mẫu theo trang: xem NAV-004.

## UI-012 — Pagination
"← Trước", số trang, "Sau →"; mobile: ô vuông bo nhẹ, trang hiện tại nền đỏ, các trang khác nền vàng (estimated, EV-0304).

## UI-013 — Product gallery
Ảnh lớn ~535 px (estimated) + hàng thumbnail 78 px (exact); thumbnail active viền vàng (class `thumb active`, EV-0215).

## UI-014 — Spec list
Danh sách bullet tròn rỗng, mỗi dòng "Thuộc tính: Giá trị", chữ trắng 16px, line-height ~26px (estimated).

## UI-015 — Share buttons
4 nút tròn ~36px nền xám đậm, icon trắng: Facebook, Twitter, LinkedIn, link (copy) (EV-0216).

## UI-016 — Download tabs + file card
- Tabs: `.category-card[data-category]` có icon SVG + h3 tên; active class `active` (EV-0211).
- File card `.download-item`: icon tài liệu cam, tiêu đề, "PDF · 428 KB", "0 lượt tải", nút "Tải xuống" (`.download-btn`).
- States: lọc (VERIFIED), hover/đang tải UNKNOWN.

## UI-017 — Contact form
| Property | Value | Exact/estimated |
|---|---|---|
| Bố cục | 2 cột (Họ tên, Email) rồi 3 hàng full-width (SĐT, Công ty, Tin nhắn) | exact (độ rộng 279/580px) |
| Ô nhập | nền #111, viền 1px #CFCFCF, padding 15px, radius 0, chữ trắng 13.33px Arial | exact |
| Textarea | như trên, font monospace, cao 122px | exact |
| Nút gửi | full-width 580×55, nền #FFB700, chữ #111 18px/500, viền outset 2px | exact |
| Validation | bong bóng mặc định của trình duyệt | VERIFIED |

## UI-018 — Contact info
Danh sách 5 mục: tiêu đề vàng 18px + gạch chân, giá trị trắng 14px; thẻ "Contact Us" nền be với pill trắng tiêu đề, các hàng icon + text (EV-0103).

## UI-019 — Floating contact buttons
4 nút tròn xếp dọc góc phải dưới (right 30px, bottom 30px — exact theo cấu hình plugin), màu theo kênh, glow (EV-0207). Hiển thị trên mọi viewport, đè nội dung trên mobile.

## UI-020 — Video card + modal
- Card: `div.htc-video-card[role=button][tabindex=0][aria-label][data-video-src]`, tiêu đề in hoa dưới thumbnail.
- Modal `#htc-video-modal`: overlay, `<video>` + nút "Đóng" (EV-0204).

## UI-021 — Stats counter strip
4 cột: số lớn vàng (ví dụ "850+") + nhãn in hoa nhỏ (estimated). Biến thể ở About: 2 chỉ số + logo chứng nhận.

## UI-022 — Timeline (About)
4 chấm trên thanh ngang; chấm active vàng; thanh tiến trình vàng tới mốc active; nhãn dưới chấm; đoạn văn bên dưới (EV-0226).

## UI-023 — Footer
Viền trên vàng 3px (estimated); 4 cột: tiêu đề trắng đậm 18px, link xám/trắng 14px, icon cho mục liên hệ; dải dưới: logo lớn, 5 icon tròn vàng (MXH), menu ngăn bởi "|", copyright, bộ đếm có icon (EV-0302).

## UI-024 — Empty state
Text căn giữa 2 dòng + link/nút (danh mục rỗng EV-0217; tìm kiếm rỗng EV-0210).

## UI-025 — Post meta & prev/next
"Lượt xem: N" dưới tiêu đề; cuối bài 2 khối "Bài trước {tiêu đề}" / "Bài tiếp {tiêu đề}" (EV-0220).

## UI-026 — Map embed
Iframe Google Maps, khung viền trắng ở footer (~300×150) và full-width ở trang Liên hệ (~300 px cao) (EV-0305).
