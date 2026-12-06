# Design System — t-design.vn

Nguồn: computed styles, tần suất màu/font của ~2 000 phần tử hiển thị, CSS variables, media queries ([raw/browser-observations/](../raw/browser-observations/), EV-0101…0122) và ảnh chụp 3 viewport (EV-0301).
**exact** = đọc từ computed style/đo DOM · **estimated** = ước lượng từ ảnh.

> Tài liệu mô tả để tái hiện phong cách. Logo, ảnh sản phẩm, ảnh dự án, chứng chỉ là tài sản của chủ website — chỉ dùng lại khi có quyền.

## 1. Phong cách tổng thể
Dark theme (nền gần đen) + màu nhấn vàng hổ phách, phong cách "nightlife / stage lighting". Thẻ nội dung nền xám rất tối, chữ trắng/xám nhạt, tiêu đề section màu vàng căn giữa.

## 2. Màu sắc

| Token đề xuất | Giá trị | Nguồn | Dùng cho |
|---|---|---|---|
| `color.bg.page` | `#050505` rgb(5,5,5) | exact (body) | Nền trang |
| `color.bg.surface` | `#111111` | exact (124 phần tử nền) | Thẻ, ô nhập |
| `color.bg.black` | `#000000` | exact | Header, vùng banner |
| `color.accent.primary` | `#FFB700` rgb(255,183,0) | exact (màu h2, nút gửi form) | Tiêu đề section, nút chính, mục active |
| `color.accent.secondary` | `#FFAB2D` rgb(255,171,45) | exact (nền `.btn`, 40 phần tử) | Nút "Xem thêm/Xem chi tiết", nút trên thẻ |
| `color.text.primary` | `#FFFFFF` | exact | Tiêu đề thẻ (h3), menu |
| `color.text.muted` | `#CFCFCF` | exact (p) | Đoạn văn, mô tả |
| `color.text.dark` | `#111111` | exact | Chữ trên nút vàng |
| `color.control.arrow.bg` | `rgba(255,255,255,0.8)` | exact | Nút mũi tên carousel |
| `color.control.arrow.fg` | `#4A6EE0` | exact | Ký hiệu ‹ › |
| `color.border.input` | `#CFCFCF` | exact | Viền ô nhập form liên hệ |
| `color.icon.download` | `#FF6B35` | exact (SVG stroke) | Icon file download |
| `color.float.facebook` | `#00029E` | exact (cấu hình plugin) | Nút nổi Facebook |
| `color.float.zalo` | `#2B8CFF` | exact | Nút nổi Zalo |
| `color.float.call` | `#DB2525` | exact | Nút nổi gọi |
| `color.float.mail` | `#DD8C00` | exact | Nút nổi email |
| `color.contact.card` | be nhạt ~`#E8E1D5` | estimated | Thẻ "Contact Us" |
| `color.pagination.active` | đỏ ~`#E53935` | estimated (ảnh mobile) | Số trang hiện tại |

Ghi nhận không nhất quán (OBSERVED): link mặc định `rgb(0,0,238)` xuất hiện 249 lần trong computed style của phần tử ẩn/không được style; hai sắc vàng gần nhau (#FFB700 và #FFAB2D) dùng song song.

## 3. Typography

| Token | Giá trị | Nguồn |
|---|---|---|
| Font chính | `Roboto, sans-serif` (1 187 phần tử) | exact |
| Font ngoài ý muốn | `Arial` trên button/input, `monospace` trên textarea form liên hệ (chưa style) | exact |
| Icon font | `dashicons` (WordPress) | exact |
| Body | 16px / 400 / line-height normal | exact |
| Đoạn văn `p` | 14px / 400 / 22.4px, màu #CFCFCF | exact |
| H2 tiêu đề section | 30px / 700, màu #FFB700, căn giữa | exact |
| H3 tiêu đề thẻ | 16px / 500 / 22.4px, trắng | exact |
| H1 chi tiết sản phẩm | ~30px / 700, vàng | estimated |
| Chỉ số lớn (30+, 850+) | ~45–48px / 700 | exact (font-size 45–48px xuất hiện) / estimated (vị trí) |
| Thang cỡ chữ xuất hiện | 13, 14, 16, 18, 20, 24, 26, 30, 35.2, 40, 45, 48 px | exact |

## 4. Spacing, container, grid

| Hạng mục | Giá trị | Nguồn |
|---|---|---|
| Container nội dung | 1 200 px (h2 rộng 1 200 trong viewport 1 440) | exact (đo) |
| Lề container 1440 | 120 px mỗi bên | exact (suy từ 1 200/1 440) |
| Lưới sản phẩm desktop | Sidebar ~257 px + lưới 4 cột thẻ ~213 px, khoảng cách ~20 px | estimated |
| Lưới trang chủ (dự án, sản phẩm) | 4 cột × 2 hàng, thẻ ~250–285 px | exact (thẻ 285×364, h3 250) |
| Lưới mobile | 2 cột | estimated (EV-0304) |
| Padding nút `.btn` | 15px | exact |
| Margin h3 trong thẻ | 20px 0 −10px | exact |
| Padding ô nhập | 15px | exact |
| Header desktop | cao 109 px (119 px khi scrolled) | exact |
| Header mobile | cao 148 px (2 hàng) | exact (768) |
| Footer | cao ~874 px | exact |

## 5. Border, radius, shadow

| Thành phần | Giá trị | Nguồn |
|---|---|---|
| `.btn` | radius 7px, không viền | exact |
| Nút mũi tên carousel | 50×50, radius 50%, shadow `0 2px 10px rgba(0,0,0,.2)` | exact |
| Ô nhập / textarea | radius 0, viền 1px #CFCFCF | exact |
| Nút "Gửi tin nhắn" | radius 0, viền `2px outset` (mặc định trình duyệt) | exact |
| Nút HOTLINE, ô tìm kiếm header | bo tròn pill | estimated |
| Thẻ sản phẩm/dự án | radius ~6–8px, nền #111 | estimated |
| Nút liên hệ nổi | tròn ~56px, có quầng sáng (glow) cùng màu | estimated |

## 6. Breakpoints (media queries, exact)
`max-width: 1024px`, `992px`, `900px`, `768px`, `767px`, `600px`, `480px`.
Hành vi xác minh: 768 và 390 dùng header mobile; 1440 dùng header desktop (EV-0223, EV-0221).

## 7. Iconography & imagery
- Dashicons (search, menu, facebook), SVG inline cho icon download/danh mục, icon chứng nhận dạng ảnh.
- Ảnh sản phẩm định dạng WebP, nền đen, có logo "HTC LIGHT" và bảng thông số in sẵn trong ảnh (OBSERVED).
- Banner mỗi trang: ảnh rộng toàn màn hình cao ~340–580 px.

## 8. Motion
- Carousel trượt ngang (transform translateX), autoplay ở khối dự án (EV-0202).
- Slide-fade ở khối "Vì sao chọn chúng tôi".
- Timeline trang Về chúng tôi có thanh tiến trình (EV-0226).
- Nút nổi có animation (cấu hình `animation: 1`) — kiểu chuyển động UNKNOWN.

## 9. Accessibility observations
| Vấn đề | Status | Evidence |
|---|---|---|
| Nhiều trang thiếu H1 (trang chủ, Về chúng tôi, Liên hệ, Sản phẩm, Tin tức, Download) | OBSERVED | EV-0101…0112 |
| Ô tìm kiếm có nhãn ẩn cho screen reader | OBSERVED | EV-0208 |
| Thẻ video có `role=button`, `tabindex=0`, `aria-label` | OBSERVED | EV-0204 |
| Nút mũi tên carousel dùng ký tự "❮ ❯" không có aria-label | OBSERVED | EV-0101 |
| Tab Download là `div` có thể bấm (không phải button/tab ARIA) | OBSERVED | EV-0211 |
| Form liên hệ có label gắn với input | OBSERVED | EV-0103 |
| Tương phản chữ #CFCFCF trên #050505 đạt mức cao; chữ trên nút vàng #111 trên #FFB700 tương phản tốt | estimated | — |
| Nút nổi che nội dung/menu trên mobile | OBSERVED | EV-0221 |
| Chỉ 1 ảnh thiếu alt trên trang chủ | OBSERVED | EV-0101 |
