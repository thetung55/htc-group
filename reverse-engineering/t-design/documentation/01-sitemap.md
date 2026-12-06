# Sitemap — t-design.vn (HTC Group / HTC Light)

- Nguồn: [raw/crawl/discovery.json](../raw/crawl/discovery.json) (EV-0001), wp-sitemap.xml (EV-0003), điều hướng header/footer (EV-0101, EV-0221)
- Ngày: 2026-12-06 · Trạng thái: **COMPLETE cho khu vực public** (153/153 URL đã kiểm tra); khu vực quản trị NOT_ACCESSIBLE

## Cây điều hướng

```mermaid
flowchart LR
  HOME[PAGE-001 Trang chủ /] --> ABOUT[PAGE-002 Về chúng tôi /ve-chung-toi]
  HOME --> PRODS[PAGE-004 Sản phẩm /san-pham]
  PRODS --> PCAT[PAGE-005 Danh mục SP /danh-muc-san-pham/slug ×5]
  PRODS --> PDET[PAGE-006 Chi tiết SP /san-pham/slug ×58]
  PCAT --> PDET
  HOME --> PROJ[PAGE-007 Thi công /category/du-an]
  HOME --> DES[PAGE-007 Thiết kế /category/du-an-thiet-ke]
  PROJ --> POST[PAGE-009 Chi tiết bài /slug ×46]
  DES --> POST
  HOME --> NEWS[PAGE-008 Tin tức /category/tin-tuc]
  NEWS --> POST
  HOME --> DL[PAGE-012 Download /download]
  DL -.->|data-category, ?category=| DL
  DLCAT[PAGE-013 Danh mục download ×6] --> DLF[PAGE-014 File download ×10]
  HOME --> CONTACT[PAGE-003 Liên hệ /lien-he]
  FOOT((Footer)) --> POL[PAGE-011/022 Chính sách ×5 — bài viết]
  FOOT --> PCAT
  HEAD((Header: tìm kiếm)) --> SEARCH[PAGE-023 Kết quả /?s=]
  HOME -.->|link hỏng| E404[PAGE-020 404 /du-an, /ve-htc-light]
  ORPH((Không có link điều hướng)) -.-> SHOP[PAGE-015…018 Cửa hàng/Giỏ/Thanh toán/Tài khoản — rỗng]
  ORPH -.-> SAMPLE[PAGE-021 Sample Page]
  ORPH -.-> AUTH[PAGE-019 Tác giả /author/username]
  ADMIN[/wp-admin — NOT_ACCESSIBLE/]
```

## Page inventory (template)

| Page ID | Page name | URL / pattern | Parent | Module | Access level | Template | Discovery source | Inspection status | Evidence | Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| PAGE-001 | Trang chủ | / | — | HOME | PUBLIC | home | seed, sitemap | INSPECTED | EV-0101 | 10 section |
| PAGE-002 | Về chúng tôi | /ve-chung-toi | PAGE-001 | ABOUT | PUBLIC | page-about | sitemap, nav | INSPECTED | EV-0102 | |
| PAGE-003 | Liên hệ | /lien-he | PAGE-001 | CONTACT | PUBLIC | page-contact | sitemap, nav | INSPECTED | EV-0103 | Form liên hệ |
| PAGE-004 | Sản phẩm | /san-pham, /san-pham/page/{n} | PAGE-001 | PROD | PUBLIC | archive-sanpham | nav, link | INSPECTED | EV-0104 | 4 trang |
| PAGE-005 | Danh mục sản phẩm | /danh-muc-san-pham/{slug} | PAGE-004 | PROD | PUBLIC | taxonomy | sitemap, nav | INSPECTED | EV-0105 | effect-light, laser-light, moving-head-light, ktv, moving-head-wash-light |
| PAGE-006 | Chi tiết sản phẩm | /san-pham/{slug} | PAGE-005 | PROD | PUBLIC | single-sanpham | sitemap | INSPECTED (mẫu) | EV-0106 | 58 URL |
| PAGE-007 | Danh mục dự án | /category/du-an, /category/du-an-thiet-ke | PAGE-001 | PROJ | PUBLIC | category-grid | sitemap, nav | INSPECTED | EV-0107 | du-an: 3 trang |
| PAGE-008 | Danh mục tin tức / chính sách | /category/tin-tuc, /category/chinh-sach-va-bao-mat | PAGE-001 | NEWS | PUBLIC | category-list | sitemap, nav | INSPECTED | EV-0108 | |
| PAGE-009 | Chi tiết dự án | /{slug} | PAGE-007 | PROJ | PUBLIC | single-post | sitemap | INSPECTED (mẫu) | EV-0109 | |
| PAGE-010 | Chi tiết tin tức | /{slug} | PAGE-008 | NEWS | PUBLIC | single-post | sitemap | INSPECTED (mẫu) | EV-0110 | |
| PAGE-011 | Chính sách bảo mật | /chinh-sach-bao-mat | footer | POLICY | PUBLIC | single-post | sitemap, footer | INSPECTED | EV-0111 | Nội dung trống |
| PAGE-012 | Download | /download | PAGE-001 | DL | PUBLIC | page-download | sitemap, nav | INSPECTED | EV-0112 | Lọc tab |
| PAGE-013 | Danh mục download | /danh-muc-download/{slug} | PAGE-012 | DL | PUBLIC | taxonomy | sitemap | INSPECTED (mẫu) | EV-0113 | Không có link từ /download |
| PAGE-014 | Chi tiết file download | /download-file/{slug} | PAGE-013 | DL | PUBLIC | single-download-file | sitemap | INSPECTED (mẫu) | EV-0114 | Nội dung trống |
| PAGE-015 | Cửa hàng | /cua-hang | — | SHOP | PUBLIC | page | sitemap | INSPECTED | EV-0115 | Rỗng, không có link |
| PAGE-016 | Giỏ hàng | /gio-hang | — | SHOP | PUBLIC | page | sitemap | INSPECTED | EV-0116 | Rỗng |
| PAGE-017 | Thanh toán | /thanh-toan | — | SHOP | PUBLIC | page | sitemap | INSPECTED | EV-0117 | Rỗng |
| PAGE-018 | Tài khoản | /tai-khoan | — | SHOP | PUBLIC | page | sitemap | INSPECTED | EV-0118 | Rỗng |
| PAGE-019 | Trang tác giả | /author/{username} | — | NEWS | PUBLIC | author | sitemap | INSPECTED | EV-0119 | |
| PAGE-020 | 404 | (URL không tồn tại) | — | SYS | PUBLIC | 404 | link hỏng | INSPECTED | EV-0120 | |
| PAGE-021 | Sample Page | /sample-page | — | SYS | PUBLIC | page | sitemap | INSPECTED | EV-0121 | Nội dung mẫu WP |
| PAGE-022 | Hướng dẫn mua hàng | /huong-dan-mua-hang | footer | POLICY | PUBLIC | single-post | sitemap, footer | INSPECTED | EV-0122 | Nội dung trống |
| PAGE-023 | Kết quả tìm kiếm | /?s={keyword} | header | SEARCH | PUBLIC | search | form tìm kiếm | INSPECTED | EV-0209 | |

## Main navigation (header desktop, EV-0101)

| Menu | Item | Target | Children | Visible to | Evidence |
|---|---|---|---|---|---|
| Main | Trang chủ | / | — | Mọi người | EV-0101 |
| Main | Về chúng tôi | /ve-chung-toi/ | — | Mọi người | EV-0101 |
| Main | Sản phẩm | /san-pham | Effect Light, Laser Light, Moving Head Light, KTV (dropdown — hover chưa kiểm tra, OBSERVED trong DOM) | Mọi người | EV-0101 |
| Main | Thi công | /category/du-an/ | — | Mọi người | EV-0101 |
| Main | Thiết kế | /category/du-an-thiet-ke/ | — | Mọi người | EV-0101 |
| Main | Tin tức | /category/tin-tuc/ | — | Mọi người | EV-0101 |
| Main | Download | /download/ | — | Mọi người | EV-0101 |
| Main | Liên hệ | /lien-he/ | — | Mọi người | EV-0101 |
| Utility | Ô tìm kiếm | GET /?s= | — | Mọi người | EV-0208 |
| Utility | HOTLINE | tel: | — | Mọi người | EV-0101 |

Ghi chú: danh mục "Moving Head Wash Light" có ở footer nhưng **không** có trong dropdown header. Menu mobile chỉ hiện 8 mục cấp 1 (EV-0221).

## Footer navigation (EV-0101, EV-0302)

| Group | Item | Target | Evidence |
|---|---|---|---|
| Thông tin công ty | Địa chỉ, CSKH, Hotline, Email, Giờ làm việc | text, tel:, mailto: | EV-0302 |
| Chính sách và bảo mật | Hướng dẫn mua hàng, Chính sách hoàn tiền, Chính sách vận chuyển hàng, Chính sách mua hàng, Chính sách bảo mật | /huong-dan-mua-hang/, /chinh-sach-hoan-tien/, /chinh-sach-van-chuyen-hang/, /chinh-sach-mua-hang/, /chinh-sach-bao-mat/ | EV-0101 |
| Danh mục sản phẩm | Effect Light, KTV, Moving Head Light, Moving Head Wash Light | /danh-muc-san-pham/… | EV-0101 |
| Liên hệ với chúng tôi | Google Maps embed | iframe | EV-0305 |
| Mạng xã hội | Facebook, Instagram, YouTube, Twitter, LinkedIn | facebook.com/…, YouTube channel (URL có dạng placeholder), các icon còn lại trỏ về `/` | EV-0101 |
| Menu footer | 12 mục giống menu header (gồm các danh mục con) | | EV-0101 |
| Bộ đếm | Hôm nay / Tháng này / Tổng truy cập | text | EV-0302 |

## Not inspected / inaccessible

| URL / pattern | Reason | Status |
|---|---|---|
| /wp-admin/*, trang đăng nhập WordPress | Robots Disallow; khu quản trị, không có quyền | NOT_ACCESSIBLE |
| /wp-admin/admin-ajax.php (download, form?) | Endpoint AJAX, chỉ gọi khi có hành động side-effect | NOT_ACCESSIBLE (không gọi) |
| File thực tế (PDF/MP4) sau nút "Tải xuống" | Bấm tải sẽ tăng bộ đếm lượt tải | Không thực hiện |
| Trang sản phẩm (58) và 44/46 bài viết (đính chính 2026-12-06: trước đây ghi 62 do đếm nhầm 4 URL `/danh-muc-san-pham/`) | Đã kiểm tra HTTP/tiêu đề bằng discover; inspect chi tiết chỉ 1 mẫu mỗi template | INSPECTED (mức discovery) |
