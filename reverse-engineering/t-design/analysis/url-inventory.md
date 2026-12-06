# URL Inventory — t-design.vn

- Nguồn: discover.ts ([raw/crawl/discovery.json](../raw/crawl/discovery.json), bảng đầy đủ 153 dòng: [url-inventory.draft.md](../raw/crawl/url-inventory.draft.md)), EV-0001, EV-0003
- Tổng: **153 URL trong scope**, 153 inspected · 151 HTTP 200 · 2 HTTP 404 · 0 redirect sang trang đăng nhập · 0 bị chặn
- Nguồn phát hiện: sitemap 139 URL (9 file sitemap), link nội bộ thêm 14 URL (phân trang + 2 link hỏng + /san-pham + /danh-muc-san-pham/laser-light)

## Theo nhóm URL / template

| Nhóm | Pattern | Số URL | Access | Template (Page ID) | Ghi chú |
|---|---|---|---|---|---|
| Trang chủ | `/` | 1 | PUBLIC | PAGE-001 | |
| Trang tĩnh | `/ve-chung-toi`, `/lien-he`, `/download` | 3 | PUBLIC | PAGE-002, PAGE-003, PAGE-012 | WP pages |
| Trang WooCommerce | `/cua-hang`, `/gio-hang`, `/thanh-toan`, `/tai-khoan` | 4 | PUBLIC | PAGE-015…018 | Chỉ có tiêu đề, không nội dung |
| Trang mẫu WordPress | `/sample-page` | 1 | PUBLIC | PAGE-021 | Nội dung mặc định của WordPress còn sót |
| Bài viết (post) | `/{slug}` | 46 | PUBLIC | PAGE-009 (dự án), PAGE-010 (tin tức), PAGE-011/022 (chính sách) | 3 nhóm danh mục; có slug trùng nội dung (`-2`) |
| Danh mục bài viết | `/category/{slug}` (+ `/page/{n}`) | 4 (+2) | PUBLIC | PAGE-007, PAGE-008 | du-an, du-an-thiet-ke, tin-tuc, chinh-sach-va-bao-mat |
| Sản phẩm | `/san-pham/{slug}` | 58 | PUBLIC | PAGE-006 | Custom post type `sanpham` |
| Danh sách sản phẩm | `/san-pham` (+ `/page/{n}`) | 1 (+3) | PUBLIC | PAGE-004 | 4 trang, 16 sp/trang |
| Danh mục sản phẩm | `/danh-muc-san-pham/{slug}` (+ `/page/{n}`) | 5 (+2) | PUBLIC | PAGE-005 | Taxonomy `danh-muc-san-pham` |
| File download | `/download-file/{slug}` | 10 | PUBLIC | PAGE-014 | Custom post type `download-file` |
| Danh mục download | `/danh-muc-download/{slug}` | 6 | PUBLIC | PAGE-013 | Taxonomy `danh-muc-download` |
| Trang tác giả | `/author/{username}` (+ `/page/{n}`) | 2 (+3) | PUBLIC | PAGE-019 | Lộ username qua sitemap users (Q-010) |
| Tìm kiếm | `/?s={keyword}` | (động) | PUBLIC | PAGE-023 | Không có trong sitemap; khảo sát qua EV-0209 |
| Link hỏng | `/du-an`, `/ve-htc-light` | 2 | ERROR 404 | PAGE-020 | Link từ trang chủ (EV-0219) |
| Quản trị | `/wp-admin/*` | — | NOT_ACCESSIBLE | — | Disallow trong robots.txt; ngoài scope |

## Phân loại theo access

| Access | Số URL |
|---|---|
| PUBLIC | 151 |
| AUTHENTICATION | 0 quan sát được (không có form đăng nhập công khai) |
| PROTECTED | 0 phát hiện qua crawl; /wp-admin/ suy ra từ robots.txt (NOT_ACCESSIBLE) |
| ERROR | 2 |

## Bất thường về URL / nội dung (OBSERVED)
- 3 cặp bài dự án trùng tiêu đề: `las-vegas-beer-club-da-lat` / `-2`, `xinh-lounge-ha-noi` / `-2`, `chill-beer-club-ha-noi` / `-2`.
- Slug không mô tả nội dung: `bai-viet-tin-tuc-3` ("Vũ Trường NEW SKY"), `bai-viet-tin-tuc-4` ("KARAOKE T BẢO BÌNH"), `file-download-{n}`.
- Slug sai chính tả trong taxonomy: `libraly`, `user-manuga`.
- Tổng số sản phẩm theo danh mục (8 + 24 + 0 + 21 + 5 = 58) **khớp** số URL sản phẩm trong sitemap (58) (đính chính 2026-12-06: trước đây ghi 62 do đếm nhầm 4 URL `/danh-muc-san-pham/`).
