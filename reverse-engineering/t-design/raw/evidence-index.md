# Evidence Index — t-design.vn

Ngày khảo sát: 2026-12-06 · Mọi evidence thu thập ở chế độ read-only (không gửi form, không bấm tải file). Text đã được redact email/số điện thoại/token; WordPress nonce đã được xóa.

## Discovery

## EV-0001
- Page URL: https://t-design.vn/ (seed) + 9 sitemap files
- Observation: [raw/crawl/discovery.json](crawl/discovery.json) · [url-inventory.draft.md](crawl/url-inventory.draft.md)
- Action performed: discover.ts, max-pages 50 rồi --resume tới 160, max-depth 3, delay 1000 ms, concurrency 1
- Observed result: 153 URL trong scope, 153 inspected (151 HTTP 200, 2 HTTP 404)
- Date: 2026-12-06
- Related: documentation/01-sitemap.md

## EV-0002
- Page URL: https://t-design.vn/robots.txt
- Observation: [raw/crawl/robots.txt](crawl/robots.txt)
- Action performed: curl GET (discover.ts fetch thất bại — xem EV-0303)
- Observed result: Disallow /wp-admin/, Allow /wp-admin/admin-ajax.php, Sitemap /wp-sitemap.xml
- Date: 2026-12-06
- Related: config/target-config.md

## EV-0003
- Page URL: https://t-design.vn/wp-sitemap.xml (qua /sitemap.xml)
- Observation: [raw/crawl/sitemap-urls.txt](crawl/sitemap-urls.txt)
- Action performed: đọc sitemap index và 8 sitemap con
- Observed result: 139 URL; sitemap con: posts-post, posts-page, posts-sanpham, posts-download-file, taxonomies-category, taxonomies-danh-muc-san-pham, taxonomies-danh-muc-download, users
- Date: 2026-12-06
- Related: DATA-*, documentation/08-database-proposal.md

## Page inspections (inspect-page.ts, 1440x900)

## EV-0101
- Page URL: https://t-design.vn/ (PAGE-001)
- Observation: [raw/browser-observations/t-design-vn-9fe9bfb2.json](browser-observations/t-design-vn-9fe9bfb2.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-9fe9bfb2__1440x900__full.png) · responsive full: [1440x900](screenshots/public/t-design-vn-9fe9bfb2__1440x900__full.png) · [768x1024](screenshots/public/t-design-vn-9fe9bfb2__768x1024__full.png) · [390x844](screenshots/public/t-design-vn-9fe9bfb2__390x844__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 200; title "Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 143, links 242, buttons 33, forms 2; console errors 4
- Date: 2026-12-06
- Related: PAGE-001

## EV-0102
- Page URL: https://t-design.vn/ve-chung-toi (PAGE-002)
- Observation: [raw/browser-observations/t-design-vn-ve-chung-toi-534cdbbd.json](browser-observations/t-design-vn-ve-chung-toi-534cdbbd.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-ve-chung-toi-534cdbbd__1440x900__full.png) · responsive full: [1440x900](screenshots/public/t-design-vn-ve-chung-toi-534cdbbd__1440x900__full.png) · [768x1024](screenshots/public/t-design-vn-ve-chung-toi-534cdbbd__768x1024__full.png) · [390x844](screenshots/public/t-design-vn-ve-chung-toi-534cdbbd__390x844__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 200; title "Về chúng tôi – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 9, links 64, buttons 2, forms 2; console errors 4
- Date: 2026-12-06
- Related: PAGE-002

## EV-0103
- Page URL: https://t-design.vn/lien-he (PAGE-003)
- Observation: [raw/browser-observations/t-design-vn-lien-he-cc50acb3.json](browser-observations/t-design-vn-lien-he-cc50acb3.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-lien-he-cc50acb3__1440x900__full.png) · responsive full: [1440x900](screenshots/public/t-design-vn-lien-he-cc50acb3__1440x900__full.png) · [768x1024](screenshots/public/t-design-vn-lien-he-cc50acb3__768x1024__full.png) · [390x844](screenshots/public/t-design-vn-lien-he-cc50acb3__390x844__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 200; title "Liên hệ – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 10, links 63, buttons 3, forms 3; console errors 7
- Date: 2026-12-06
- Related: PAGE-003

## EV-0104
- Page URL: https://t-design.vn/san-pham (PAGE-004)
- Observation: [raw/browser-observations/t-design-vn-san-pham-5b5d3f42.json](browser-observations/t-design-vn-san-pham-5b5d3f42.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-san-pham-5b5d3f42__1440x900__full.png) · responsive full: [1440x900](screenshots/public/t-design-vn-san-pham-5b5d3f42__1440x900__full.png) · [768x1024](screenshots/public/t-design-vn-san-pham-5b5d3f42__768x1024__full.png) · [390x844](screenshots/public/t-design-vn-san-pham-5b5d3f42__390x844__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 200; title "Sản phẩm – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 22, links 106, buttons 2, forms 2; console errors 4
- Date: 2026-12-06
- Related: PAGE-004

## EV-0105
- Page URL: https://t-design.vn/danh-muc-san-pham/moving-head-light (PAGE-005)
- Observation: [raw/browser-observations/t-design-vn-danh-muc-san-pham-moving-head-light-01495ccd.json](browser-observations/t-design-vn-danh-muc-san-pham-moving-head-light-01495ccd.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-danh-muc-san-pham-moving-head-light-01495ccd__1440x900__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 200; title "Moving Head Light – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 22, links 105, buttons 2, forms 2; console errors 4
- Date: 2026-12-06
- Related: PAGE-005

## EV-0106
- Page URL: https://t-design.vn/san-pham/12x40w-led-moving-head-light-with-zoom (PAGE-006)
- Observation: [raw/browser-observations/t-design-vn-san-pham-12x40w-led-moving-head-light-with-zoom-f1936e30.json](browser-observations/t-design-vn-san-pham-12x40w-led-moving-head-light-with-zoom-f1936e30.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-san-pham-12x40w-led-moving-head-light-with-zoom-f1936e30__1440x900__full.png) · responsive full: [1440x900](screenshots/public/t-design-vn-san-pham-12x40w-led-moving-head-light-with-zoom-f1936e30__1440x900__full.png) · [768x1024](screenshots/public/t-design-vn-san-pham-12x40w-led-moving-head-light-with-zoom-f1936e30__768x1024__full.png) · [390x844](screenshots/public/t-design-vn-san-pham-12x40w-led-moving-head-light-with-zoom-f1936e30__390x844__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 200; title "12x40W LED Moving Head Light With Zoom – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 10, links 77, buttons 11, forms 2; console errors 4
- Date: 2026-12-06
- Related: PAGE-006

## EV-0107
- Page URL: https://t-design.vn/category/du-an (PAGE-007)
- Observation: [raw/browser-observations/t-design-vn-category-du-an-4777d52f.json](browser-observations/t-design-vn-category-du-an-4777d52f.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-category-du-an-4777d52f__1440x900__full.png) · responsive full: [1440x900](screenshots/public/t-design-vn-category-du-an-4777d52f__1440x900__full.png) · [768x1024](screenshots/public/t-design-vn-category-du-an-4777d52f__768x1024__full.png) · [390x844](screenshots/public/t-design-vn-category-du-an-4777d52f__390x844__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 200; title "Dự án – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 18, links 91, buttons 2, forms 2; console errors 4
- Date: 2026-12-06
- Related: PAGE-007

## EV-0108
- Page URL: https://t-design.vn/category/tin-tuc (PAGE-008)
- Observation: [raw/browser-observations/t-design-vn-category-tin-tuc-ac253a0d.json](browser-observations/t-design-vn-category-tin-tuc-ac253a0d.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-category-tin-tuc-ac253a0d__1440x900__full.png) · responsive full: [1440x900](screenshots/public/t-design-vn-category-tin-tuc-ac253a0d__1440x900__full.png) · [768x1024](screenshots/public/t-design-vn-category-tin-tuc-ac253a0d__768x1024__full.png) · [390x844](screenshots/public/t-design-vn-category-tin-tuc-ac253a0d__390x844__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 200; title "Tin tức – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 9, links 75, buttons 2, forms 2; console errors 4
- Date: 2026-12-06
- Related: PAGE-008

## EV-0109
- Page URL: https://t-design.vn/quan-bar-h2-club-ninh-binh (PAGE-009)
- Observation: [raw/browser-observations/t-design-vn-quan-bar-h2-club-ninh-binh-641af096.json](browser-observations/t-design-vn-quan-bar-h2-club-ninh-binh-641af096.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-quan-bar-h2-club-ninh-binh-641af096__1440x900__full.png) · responsive full: [1440x900](screenshots/public/t-design-vn-quan-bar-h2-club-ninh-binh-641af096__1440x900__full.png) · [768x1024](screenshots/public/t-design-vn-quan-bar-h2-club-ninh-binh-641af096__768x1024__full.png) · [390x844](screenshots/public/t-design-vn-quan-bar-h2-club-ninh-binh-641af096__390x844__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 200; title "H2 CLUB – Ninh Bình – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 5, links 71, buttons 3, forms 2; console errors 4
- Date: 2026-12-06
- Related: PAGE-009

## EV-0110
- Page URL: https://t-design.vn/7-buoc-trong-quy-trinh-thiet-ke-cua-htc-group (PAGE-010)
- Observation: [raw/browser-observations/t-design-vn-7-buoc-trong-quy-trinh-thiet-ke-cua-htc-group-5daa96e8.json](browser-observations/t-design-vn-7-buoc-trong-quy-trinh-thiet-ke-cua-htc-group-5daa96e8.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-7-buoc-trong-quy-trinh-thiet-ke-cua-htc-group-5daa96e8__1440x900__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 200; title "7 BƯỚC TRONG QUY TRÌNH THIẾT KẾ CỦA HTC GROUP – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 5, links 71, buttons 3, forms 2; console errors 4
- Date: 2026-12-06
- Related: PAGE-010

## EV-0111
- Page URL: https://t-design.vn/chinh-sach-bao-mat (PAGE-011)
- Observation: [raw/browser-observations/t-design-vn-chinh-sach-bao-mat-ca5b5e71.json](browser-observations/t-design-vn-chinh-sach-bao-mat-ca5b5e71.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-chinh-sach-bao-mat-ca5b5e71__1440x900__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 200; title "Chính sách bảo mật – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 5, links 71, buttons 3, forms 2; console errors 4
- Date: 2026-12-06
- Related: PAGE-011

## EV-0112
- Page URL: https://t-design.vn/download (PAGE-012)
- Observation: [raw/browser-observations/t-design-vn-download-71b32bb9.json](browser-observations/t-design-vn-download-71b32bb9.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-download-71b32bb9__1440x900__full.png) · responsive full: [1440x900](screenshots/public/t-design-vn-download-71b32bb9__1440x900__full.png) · [768x1024](screenshots/public/t-design-vn-download-71b32bb9__768x1024__full.png) · [390x844](screenshots/public/t-design-vn-download-71b32bb9__390x844__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 200; title "Download – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 21, links 63, buttons 12, forms 2; console errors 4
- Date: 2026-12-06
- Related: PAGE-012

## EV-0113
- Page URL: https://t-design.vn/danh-muc-download/product-catalog (PAGE-013)
- Observation: [raw/browser-observations/t-design-vn-danh-muc-download-product-catalog-3ebe45e7.json](browser-observations/t-design-vn-danh-muc-download-product-catalog-3ebe45e7.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-danh-muc-download-product-catalog-3ebe45e7__1440x900__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 200; title "Product Catalog – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 13, links 83, buttons 2, forms 2; console errors 4
- Date: 2026-12-06
- Related: PAGE-013

## EV-0114
- Page URL: https://t-design.vn/download-file/file-download-1 (PAGE-014)
- Observation: [raw/browser-observations/t-design-vn-download-file-file-download-1-3b19feb3.json](browser-observations/t-design-vn-download-file-file-download-1-3b19feb3.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-download-file-file-download-1-3b19feb3__1440x900__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 200; title "File download 1 – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 5, links 70, buttons 3, forms 2; console errors 4
- Date: 2026-12-06
- Related: PAGE-014

## EV-0115
- Page URL: https://t-design.vn/cua-hang (PAGE-015)
- Observation: [raw/browser-observations/t-design-vn-cua-hang-79a609a0.json](browser-observations/t-design-vn-cua-hang-79a609a0.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-cua-hang-79a609a0__1440x900__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 200; title "Cửa hàng – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 5, links 64, buttons 2, forms 2; console errors 4
- Date: 2026-12-06
- Related: PAGE-015

## EV-0116
- Page URL: https://t-design.vn/gio-hang (PAGE-016)
- Observation: [raw/browser-observations/t-design-vn-gio-hang-679333d3.json](browser-observations/t-design-vn-gio-hang-679333d3.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-gio-hang-679333d3__1440x900__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 200; title "Giỏ hàng – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 5, links 64, buttons 2, forms 2; console errors 4
- Date: 2026-12-06
- Related: PAGE-016

## EV-0117
- Page URL: https://t-design.vn/thanh-toan (PAGE-017)
- Observation: [raw/browser-observations/t-design-vn-thanh-toan-14b92ae9.json](browser-observations/t-design-vn-thanh-toan-14b92ae9.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-thanh-toan-14b92ae9__1440x900__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 200; title "Thanh toán – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 5, links 64, buttons 2, forms 2; console errors 4
- Date: 2026-12-06
- Related: PAGE-017

## EV-0118
- Page URL: https://t-design.vn/tai-khoan (PAGE-018)
- Observation: [raw/browser-observations/t-design-vn-tai-khoan-e1f855fc.json](browser-observations/t-design-vn-tai-khoan-e1f855fc.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-tai-khoan-e1f855fc__1440x900__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 200; title "Tài khoản – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 5, links 64, buttons 2, forms 2; console errors 4
- Date: 2026-12-06
- Related: PAGE-018

## EV-0119
- Page URL: https://t-design.vn/author/diep (PAGE-019)
- Observation: [raw/browser-observations/t-design-vn-author-diep-d7cbfaaa.json](browser-observations/t-design-vn-author-diep-d7cbfaaa.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-author-diep-d7cbfaaa__1440x900__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 200; title "Diep – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 11, links 81, buttons 2, forms 2; console errors 4
- Date: 2026-12-06
- Related: PAGE-019

## EV-0120
- Page URL: https://t-design.vn/du-an (PAGE-020)
- Observation: [raw/browser-observations/t-design-vn-du-an-2e549927.json](browser-observations/t-design-vn-du-an-2e549927.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-du-an-2e549927__1440x900__full.png) · responsive full: [1440x900](screenshots/public/t-design-vn-du-an-2e549927__1440x900__full.png) · [768x1024](screenshots/public/t-design-vn-du-an-2e549927__768x1024__full.png) · [390x844](screenshots/public/t-design-vn-du-an-2e549927__390x844__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 404; title "Không tìm thấy trang này – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 4, links 63, buttons 2, forms 2; console errors 5
- Date: 2026-12-06
- Related: PAGE-020

## EV-0121
- Page URL: https://t-design.vn/sample-page (PAGE-021)
- Observation: [raw/browser-observations/t-design-vn-sample-page-98c516e7.json](browser-observations/t-design-vn-sample-page-98c516e7.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-sample-page-98c516e7__1440x900__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 200; title "Sample Page – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 5, links 64, buttons 2, forms 2; console errors 4
- Date: 2026-12-06
- Related: PAGE-021

## EV-0122
- Page URL: https://t-design.vn/huong-dan-mua-hang (PAGE-022)
- Observation: [raw/browser-observations/t-design-vn-huong-dan-mua-hang-1f844ea2.json](browser-observations/t-design-vn-huong-dan-mua-hang-1f844ea2.json)
- Screenshot: [full 1440](screenshots/public/t-design-vn-huong-dan-mua-hang-1f844ea2__1440x900__full.png)
- Action performed: navigate, scroll, extract DOM/metadata, record XHR/fetch
- Observed result: HTTP 200; title "Hướng dẫn mua hàng – Công Ty TNHH Thiết Bị và Công Nghệ HTC Group"; headings 5, links 71, buttons 3, forms 2; console errors 4
- Date: 2026-12-06
- Related: PAGE-022

## Interaction evidence (low-risk, read-only)

Nguồn: [interactions.json](browser-observations/interactions.json) (I-001…I-014), [interactions-2.json](browser-observations/interactions-2.json) (I-101…I-111), [interactions-3.json](browser-observations/interactions-3.json) (I-004 bản cuối, I-110 bản cuối), [interactions-4.json](browser-observations/interactions-4.json) (I-112; phần trích text của probe không bắt đúng phần tử — kết luận dựa trên ảnh chụp). Ảnh: [screenshots/public/interactions/](screenshots/public/interactions/).

| Evidence | Page | Element | Action | Observed result | Status | Screenshot |
|---|---|---|---|---|---|---|
| EV-0201 | PAGE-001 | Hero banner carousel, nút "❯" | click | Slide dịch 1 khung (translateX −1440 → −2880) | VERIFIED | [home-banner-after-next.png](screenshots/public/interactions/home-banner-after-next.png) |
| EV-0202 | PAGE-001 | Carousel "Dự án đã thi công" | chờ 6 s không thao tác | Tự chuyển slide (−1200 → −2400) → autoplay | VERIFIED | — |
| EV-0203 | PAGE-001 | Các section trang chủ | liệt kê DOM | 10 section: banner-home, du-an-home, category-home, product-home, about-htc-section, htc-vs-section, bd-home (counter), container-hsct-home, hdct-home, htc-video-section | OBSERVED | [full 1440](screenshots/public/t-design-vn-9fe9bfb2__1440x900__full.png) |
| EV-0204 | PAGE-001 | Video card "Bar Phi thuyền 250m" | click | Mở modal #htc-video-modal (display flex) phát thẻ `<video>` nguồn MP4 trong /wp-content/uploads/ | VERIFIED | [home-video-modal.png](screenshots/public/interactions/home-video-modal.png) |
| EV-0205 | PAGE-001 | Nút "Đóng" của modal video | click | Modal ẩn (display none) | VERIFIED | — |
| EV-0206 | PAGE-001 | Header | cuộn tới y=2500 | Header `position: fixed`, top 0, thêm class `scrolled` (sticky header) | VERIFIED | [home-scrolled-header.png](screenshots/public/interactions/home-scrolled-header.png) |
| EV-0207 | toàn site | Nút liên hệ nổi | inspect | 4 nút cố định góc phải dưới: Facebook, Zalo, gọi điện (tel:), email (mailto:) — plugin `dynamic-contact-buttons` | OBSERVED | [mobile-home-top.png](screenshots/public/interactions/mobile-home-top.png) |
| EV-0208 | toàn site | Ô tìm kiếm header | inspect markup | `form role=search method=get action=/` với input `s` | OBSERVED | — |
| EV-0209 | PAGE-023 | Tìm kiếm "moving head" | GET /?s=moving+head | Trang kết quả "Kết quả tìm kiếm cho: …", "Có 35 kết quả", 10 item/trang (tiêu đề, trích đoạn, "Xem chi tiết") | VERIFIED | [search-moving-head.png](screenshots/public/interactions/search-moving-head.png) |
| EV-0210 | PAGE-023 | Tìm kiếm không có kết quả | GET /?s=zzzxxyy-no-result | "Có 0 kết quả", "Không tìm thấy kết quả phù hợp", gợi ý thử từ khóa khác, nút "Về trang chủ" | VERIFIED | [search-empty.png](screenshots/public/interactions/search-empty.png) |
| EV-0211 | PAGE-012 | Tab & item Download | inspect | 7 tab (`.category-card[data-category]`), 10 item `.download-item[data-category="slug slug…"]` (1 file có thể thuộc nhiều danh mục); nút `.download-btn[data-file-url][data-post-id]` | OBSERVED | [download-default.png](screenshots/public/interactions/download-default.png) |
| EV-0212 | PAGE-012 | Tab "DMX Channel" | click | URL đổi thành `/download/?category=dmx-channel` (không reload toàn trang), còn 8 item hiển thị | VERIFIED | [download-tab-dmx.png](screenshots/public/interactions/download-tab-dmx.png) |
| EV-0213 | PAGE-012 | Script trang Download | đọc mã nguồn | Theme script `/wp-content/themes/htclight/assets/js/download.js` + biến `download_ajax.ajax_url = /wp-admin/admin-ajax.php` (có nonce — đã xóa) | OBSERVED | — |
| EV-0214 | PAGE-003 | Form #contactForm | checkValidity() trên form trống; gõ email sai — **không gửi** | `fullname`, `email` required; `phone`, `company`, `message` không required; email sai → "Please include an '@'…"; form `method=post action=""` | VERIFIED (client-side) | [contact-form.png](screenshots/public/interactions/contact-form.png) |
| EV-0215 | PAGE-006 | Thumbnail gallery #2 | click | Ảnh lớn đổi; thumbnail có class `active` | VERIFIED | [product-gallery-thumb2.png](screenshots/public/interactions/product-gallery-thumb2.png) |
| EV-0216 | PAGE-006 | Nút chia sẻ | inspect | Facebook sharer, Twitter intent, LinkedIn share (target _blank), nút `share-copy` (sao chép link) | OBSERVED | [product-detail.png](screenshots/public/interactions/product-detail.png) |
| EV-0217 | PAGE-005 | Danh mục rỗng "Laser Light (0)" | navigate | HTTP 200, "Không có sản phẩm nào trong danh mục này", "Vui lòng quay lại sau…", link "Xem tất cả sản phẩm" | VERIFIED | [category-laser-empty.png](screenshots/public/interactions/category-laser-empty.png) |
| EV-0218 | PAGE-004 | Phân trang | GET /san-pham/page/2/ | "← Trước 1 2 3 4 Sau →", 16 sản phẩm/trang, title "Sản phẩm – Trang 2" | VERIFIED | — |
| EV-0219 | PAGE-001 | Link "Xem tất cả" / "Tìm hiểu thêm" / "Learn More" | inspect href + mở đích | "Xem tất cả" dự án → `/du-an` (404); "Tìm hiểu thêm" → `/ve-htc-light` (404); 4× "Learn More" → `#` | VERIFIED | [404 1440](screenshots/public/t-design-vn-du-an-2e549927__1440x900__full.png) |
| EV-0220 | PAGE-009 | Chi tiết dự án | inspect | Breadcrumb "Trang chủ / Tin tức / Dự án / …", "Lượt xem: N", link "Bài trước"/"Bài tiếp" (ra bài "Hướng dẫn mua hàng" thuộc danh mục khác), không hiển thị ngày/tác giả | OBSERVED | [post-detail.png](screenshots/public/interactions/post-detail.png) |
| EV-0221 | PAGE-001 | Menu mobile "Xem thêm ☰" (#mobileMenuBtn) | click (390x844) | Mở overlay #mobileMenuPopup, 8 mục menu cấp 1, nút đóng ✕; nút liên hệ nổi đè lên overlay | VERIFIED | [mobile-menu-open.png](screenshots/public/interactions/mobile-menu-open.png) |
| EV-0222 | PAGE-001 | Icon tìm kiếm mobile (#searchBtn) | click | #searchPopup hiển thị (display flex) có ô `s` | VERIFIED | [mobile-search-popup.png](screenshots/public/interactions/mobile-search-popup.png) |
| EV-0223 | PAGE-001 | Header tablet 768 | inspect | `nav.main-navigation` ẩn; dùng header mobile (thanh dưới Home / Về chúng tôi / Xem thêm) | VERIFIED | [tablet-home-top.png](screenshots/public/interactions/tablet-home-top.png) |
| EV-0224 | PAGE-001 | Request nền | đếm request bị guard chặn | Trang chủ (desktop) phát sinh 1 request không phải GET (bị chặn, chưa xác định đích); trang dự án/sản phẩm: 0 | OBSERVED | — |
| EV-0226 | PAGE-002 | Timeline 4 mốc (Doanh nghiệp thành lập / Tầm nhìn / Sứ mệnh / Tuyên bố) | click "Tầm nhìn doanh nghiệp" | Mốc 2 active, thanh tiến trình chạy tới mốc 2, đoạn văn đổi sang nội dung tầm nhìn | VERIFIED (ảnh) | [about-timeline-vision.png](screenshots/public/interactions/about-timeline-vision.png) |
| EV-0225 | PAGE-009 | Bộ đếm "Lượt xem" | so sánh 2 lần GET | 433 (EV-0109) → 441 (EV-0220) trong ~10 phút: tăng khi có lượt xem trang | OBSERVED | — |

## Visual / responsive evidence

| Evidence | Nội dung | Nguồn |
|---|---|---|
| EV-0301 | 30 ảnh full-page + viewport của 10 template ở 1440x900, 768x1024, 390x844 | [manifest.json](screenshots/public/manifest.json) |
| EV-0302 | Footer (đọc từ ảnh): thông tin công ty (địa chỉ, CSKH, hotline, email, giờ làm việc "Sáng 8h–11h, chiều 14h–16h, trừ T7, CN"), cột chính sách, cột danh mục sản phẩm, khung bản đồ "Liên hệ với chúng tôi", logo, 5 icon mạng xã hội, menu footer, "Copyright © 2024 Htc-light.vn – Thiết kế bởi Cooneet.Com – Sơ đồ trang web", bộ đếm "Hôm nay / Tháng này / Tổng truy cập" | [full 1440](screenshots/public/t-design-vn-san-pham-12x40w-led-moving-head-light-with-zoom-f1936e30__1440x900__full.png) |
| EV-0303 | discover.ts không tải được robots.txt (lỗi mạng/TLS của Node fetch) trong khi curl nhận HTTP 200 → crawl chạy không có luật robots; robots chỉ chặn /wp-admin/, không URL nào đã truy cập thuộc vùng này | [robots.txt](crawl/robots.txt) |
| EV-0304 | Bố cục danh sách sản phẩm: desktop sidebar danh mục + lưới 4 cột; mobile danh mục xếp trên, lưới 2 cột | [1440](screenshots/public/t-design-vn-san-pham-5b5d3f42__1440x900__viewport.png) · [390](screenshots/public/t-design-vn-san-pham-5b5d3f42__390x844__full.png) |
| EV-0305 | Bản đồ Google Maps (iframe) trống trong ảnh full-page nhưng hiển thị bản đồ Hà Nội khi được cuộn vào viewport (lazy-load) | [about-timeline-vision.png](screenshots/public/interactions/about-timeline-vision.png) |

## Authenticated (WP admin) evidence — 2026-12-06

Phiên do **người dùng tự đăng nhập** (`npm run session -- --wait-url`); Claude không nhập mật khẩu. Mọi request không phải GET bị chặn; chặn điều hướng tới `post-new.php`, `action=trash/delete`, `_wpnonce=`, công cụ/cập nhật. Theo cho phép của người dùng: mở màn hình sửa **1 bản ghi mẫu / loại** (WordPress tự ghi `_edit_lock` tạm thời — không đổi nội dung). Không bấm Lưu/Cập nhật. Cột người dùng/email làm mờ trong ảnh; username trong JSON thay bằng `[ADMIN_USER_n]`. File phiên đã xóa sau khảo sát.

| Evidence | Màn hình | Hành động | Kết quả quan sát | Status | Nguồn |
|---|---|---|---|---|---|
| EV-0401 | Dashboard `/wp-admin/` | navigate, đọc menu | Menu nghiệp vụ: Bài viết, Trang, Banner, Video, Sản phẩm, Download Files, Tài khoản, Nút liên hệ; plugin thêm: "Tối ưu ảnh WebP", "AI Content Writer", "Advanced Editor Tools". **Không có menu tin nhắn liên hệ.** | VERIFIED | [json](browser-observations/admin/A-001-dashboard-menu.json) · [png](screenshots/authenticated/admin-dashboard.png) |
| EV-0402 | Danh sách Sản phẩm | navigate | 58 mục (đều Đã xuất bản); cột Tiêu đề, "Ẩn/hiện ngoài trang chủ", Thời gian; lọc theo tháng; tìm kiếm; hàng loạt: sửa nhanh, thùng rác | VERIFIED | [json](browser-observations/admin/A-010-products-list.json) · [png](screenshots/authenticated/A-010-products-list.png) |
| EV-0403 | Danh mục sản phẩm | navigate | 5 danh mục; cột Ảnh, Tên, Miêu tả, Đường dẫn, Lượt; form thêm: Tên, Đường dẫn, Danh mục cha, Miêu tả, Ảnh đại diện (`term_image_id`) | VERIFIED | [json](browser-observations/admin/A-011-product-categories.json) · [png](screenshots/authenticated/A-011-product-categories.png) |
| EV-0404 | Sửa sản phẩm (1 mẫu) | mở màn hình sửa | Trình soạn thảo cổ điển (TinyMCE); **thông số là danh sách bullet trong nội dung**; metabox: "Hiển thị trên trang chủ" (checkbox `mh_featured_home`, ghi chú "Sản phẩm được tích sẽ xuất hiện ở phần DANH SÁCH SẢN PHẨM trên trang chủ"), Danh mục sản phẩm (checkbox, chọn nhiều), Ảnh đại diện, "Album ảnh sản phẩm" (`album_sanpham`, 6 ảnh, nút Thêm ảnh / xóa từng ảnh), Mô tả ngắn (excerpt, trống), Đường dẫn; Xuất bản: trạng thái (Đã xuất bản/Chờ duyệt/Bản nháp), hiển thị (Công khai/Mật khẩu/Riêng tư), ngày | VERIFIED | [json](browser-observations/admin/A-012-product-edit.json) · [png](screenshots/authenticated/A-012-product-edit.png) |
| EV-0405 | Sửa danh mục sản phẩm | mở màn hình sửa | Tên, Đường dẫn, Danh mục cha, Miêu tả, Ảnh đại diện | VERIFIED | [json](browser-observations/admin/A-013-product-category-edit.json) |
| EV-0406 | Danh sách Bài viết | navigate | 46 mục; cột Tác giả, Danh mục, Thẻ, Bình luận, Thời gian; lọc theo danh mục (Chính sách và bảo mật, Dự án, Dự án thiết kế, Tin tức, Uncategorized) và tháng | VERIFIED | [json](browser-observations/admin/A-020-posts-list.json) · [png](screenshots/authenticated/A-020-posts-list.png) |
| EV-0407 | Danh mục / Thẻ bài viết | navigate | 5 danh mục (có Danh mục cha, Miêu tả); 0 thẻ | VERIFIED | [json](browser-observations/admin/A-021-post-categories.json) · [json](browser-observations/admin/A-022-post-tags.json) |
| EV-0408 | Sửa bài viết dự án (1 mẫu) | mở màn hình sửa | Trình soạn thảo cổ điển; Danh mục, Thẻ, Ảnh đại diện, Mô tả ngắn, Tác giả, Dán lên trang nhất (sticky), bình luận; **trường tùy chỉnh `mh_post_views`** (lượt xem, chỉnh tay được); metabox "Viết nội dung bằng AI" (độ dài, giọng văn) | VERIFIED | [json](browser-observations/admin/A-023-post-edit-project.json) · [png](screenshots/authenticated/A-023-post-edit-project.png) |
| EV-0409 | Danh sách Download Files | navigate | 10 mục; cột Danh Mục Download (nhiều danh mục/file) | VERIFIED | [json](browser-observations/admin/A-030-downloads-list.json) · [png](screenshots/authenticated/A-030-downloads-list.png) |
| EV-0410 | Danh mục download | navigate + mở 1 mẫu | 6 danh mục; Tên, Đường dẫn, Danh Mục Cha, Miêu tả (không có ảnh/icon) | VERIFIED | [json](browser-observations/admin/A-031-download-categories.json) · [json](browser-observations/admin/A-033-download-category-edit.json) |
| EV-0411 | Sửa Download File (1 mẫu) | mở màn hình sửa | Metabox "Thông Tin File Download": File URL (`download_file_url`, nút Chọn File từ thư viện), Kích Thước File (text tự do), Loại File (PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, ZIP, RAR, EXE, MP4, AVI, Khác), **Số Lượt Download (`download_count`, ô số chỉnh tay)**; + Danh mục, Ảnh đại diện. Mẫu "File download 10": File URL **trống** | VERIFIED | [json](browser-observations/admin/A-032-download-edit.json) · [png](screenshots/authenticated/A-032-download-edit.png) |
| EV-0412 | Danh sách Trang | navigate | 11 trang: Trang chủ (front page), Về chúng tôi, Liên hệ, Download, Sample Page, Cửa hàng, Giỏ hàng, Thanh toán, Tài khoản (WooCommerce); nháp: Chính sách đổi trả hàng, Privacy Policy | VERIFIED | [json](browser-observations/admin/A-041-pages-titles.json) · [png](screenshots/authenticated/A-040-pages-list.png) |
| EV-0413 | Sửa trang "Trang chủ" (1 mẫu) | mở màn hình sửa | Mẫu trang: Mặc định/Download/Liên hệ/Về chúng tôi; nội dung ~110 KB HTML trong trình soạn thảo cổ điển; trường tùy chỉnh `rank_math_*` (SEO); không có trường cấu hình riêng cho khối trang chủ | VERIFIED | [json](browser-observations/admin/A-042-home-page-edit.json) · [png](screenshots/authenticated/A-042-home-page-edit.png) |
| EV-0414 | Banner Settings | navigate | Option `banner_gallery[]`: danh sách ảnh (2 ảnh), nút "Thêm ảnh", "x" xóa ảnh, "Lưu thay đổi"; không có tiêu đề/link/thứ tự riêng | VERIFIED | [json](browser-observations/admin/A-050-banner-settings.json) · [png](screenshots/authenticated/A-050-banner-settings.png) |
| EV-0415 | Video Settings | navigate | Option `htc_video_library[n][id|title]`: 4 video, mỗi video = file thư viện + tiêu đề; "Thêm video", "x" | VERIFIED | [json](browser-observations/admin/A-051-video-settings.json) · [png](screenshots/authenticated/A-051-video-settings.png) |
| EV-0416 | Tài khoản | navigate (cột cá nhân làm mờ) | 2 tài khoản, cả 2 vai trò "Quản lý" (Administrator); vai trò có sẵn: Shop manager, Customer (WooCommerce), Thành viên đăng ký, Cộng tác viên, Tác giả, Biên tập viên, Quản lý | VERIFIED | [json](browser-observations/admin/A-060-users.json) · [png](screenshots/authenticated/A-060-users.png) |
| EV-0417 | Customizer | navigate (không lưu) | Chỉ có mục lõi WP: Nhận diện, Màu sắc, Menu (2 menu: id 22 có 12 mục, id 57), Trang chủ tĩnh, CSS bổ sung; tên giao diện hiển thị "MinimalHand - SanPham Migrator" (thư mục `htclight`). **Không có tùy chọn cho footer/thông tin liên hệ/chỉ số** | VERIFIED | [json](browser-observations/admin/A-043-customizer.json) · [png](screenshots/authenticated/A-043-customizer.png) |
| EV-0418 | Guard | đếm | Tổng 8 request không phải GET bị chặn trong các màn hình admin (heartbeat/AJAX nền); 0 điều hướng nguy hiểm | OBSERVED | — |

## Data export evidence — 2026-12-06

| Evidence | Nguồn | Hành động | Kết quả | Status | File |
|---|---|---|---|---|---|
| EV-0501 | REST API `/wp-json/wp/v2` (public) | GET phân trang | Công khai: sanpham 58, posts 46, download-file 10, pages 9, 3 taxonomy, media 1 217. Không trả custom field (album, mh_featured_home, download_*, mh_post_views) | VERIFIED | data-export/raw/api/ (git-ignore) |
| EV-0502 | HTML trang chủ, /download/, 58 trang sản phẩm | GET | Album (`data-full`), 24 sản phẩm hiển thị trang chủ, 2 banner, 4 video, thông tin 10 file download | VERIFIED | data-export/export-report.md |
| EV-0503 | Media | GET 692 file | 7 ảnh gốc đã bị xóa trên server (dùng bản 1536px); `LOGO-CHINH.pdf` của "File download 1" trả 404 trên site thật | VERIFIED | data-export/normalized/media-manifest.json |
