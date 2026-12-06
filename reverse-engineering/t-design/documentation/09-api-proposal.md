# API Proposal — Rebuild t-design.vn

> **PROPOSED design for the rebuild.** Not a description of the original website's internal implementation.

Quy ước theo repo hiện tại: ASP.NET Core 9, CQRS (MediatR), JWT Bearer, permission `MODULE.ACTION`, phân trang `page`/`pageSize`. Public API không cần xác thực; Admin API yêu cầu JWT + permission.

## 1. Observed endpoints on the original site (OBSERVED — chỉ để tham khảo)

Quản trị gốc dùng màn hình WordPress chuẩn (`edit.php`, `post.php`, `edit-tags.php`, `options.php` cho Banner/Video) — EV-0401…0417; không gọi endpoint nào.

| Method | Path pattern | Bằng chứng | Ghi chú |
|---|---|---|---|
| GET | `/?s={keyword}` | EV-0209 | Tìm kiếm WordPress (HTML) |
| GET | `/download/?category={slug}` | EV-0212 | Cập nhật URL phía client |
| POST (không gọi) | `/lien-he/` | EV-0214 | Form `action=""` |
| POST (không gọi) | `/wp-admin/admin-ajax.php` | EV-0213 | `download_ajax.ajax_url` — action/payload UNKNOWN |
| GET | `maps.googleapis.com/maps/api/mapsjs/gen_204` | EV-0101 | Google Maps embed |

## 2. Public API (PROPOSED)

| API ID | Method | Proposed path | Purpose | Related feature | Request/response notes | Auth | Confidence |
|---|---|---|---|---|---|---|---|
| API-001 | GET | /api/public/products | Danh sách sản phẩm phân trang | PROD-001, FR-010 | `?category={slug}&page=1&pageSize=16` → `{items:[{name,slug,coverUrl}], total, page, pageSize}` | — | High |
| API-002 | GET | /api/public/products/{slug} | Chi tiết sản phẩm | PROD-003/004, FR-012/013 | → name, shortDescription, specs[{label,value}], images[], primaryCategory, seo | — | High |
| API-003 | GET | /api/public/products/{slug}/related | Sản phẩm cùng danh mục | PROD-005, FR-014 | `?limit=4`, loại trừ sản phẩm hiện tại (BR-013) | — | High |
| API-004 | GET | /api/public/product-categories | Danh mục + số sản phẩm | PROD-001, HOME-003, FR-011 | → [{name, slug, imageUrl, productCount}] | — | High |
| API-005 | GET | /api/public/products/featured | Sản phẩm nổi bật | HOME-004, FR-008 | `?limit=8` | — | Medium (Q-009) |
| API-006 | GET | /api/public/posts | Bài viết theo loại/danh mục | PROJ-001, NEWS-001, FR-020/022 | `?type=Project|Design|News|Policy&category={slug}&author={slug}&page&pageSize=12` | — | High |
| API-007 | GET | /api/public/posts/{slug} | Chi tiết bài + bài trước/tiếp | PROJ-003, NEWS-002, FR-021 | → content, viewCount, prev{title,slug}, next{title,slug} (BR-016) | — | High |
| API-008 | POST | /api/public/posts/{slug}/views | Ghi nhận lượt xem | STAT-001, FR-040 | Idempotent theo phiên (cookie/IP hash, 30 phút); → {viewCount} | — (rate limit) | Medium |
| API-009 | GET | /api/public/post-categories | Danh mục bài viết + số lượng | NEWS-001 | | — | High |
| API-010 | GET | /api/public/downloads | File download theo danh mục | DL-001/002, FR-030 | `?category={slug}` → [{title, fileType, fileSize, downloadCount, categories[]}] | — | High |
| API-011 | GET | /api/public/download-categories | Danh mục download | DL-001 | | — | High |
| API-012 | POST | /api/public/downloads/{id}/download | Ghi lượt tải, trả URL tải (signed) | DL-003, FR-031 | → `{url, expiresAt}`; tăng DownloadCount (BR-020) | — (rate limit) | Medium (INFERRED) |
| API-013 | GET | /api/public/search | Tìm kiếm | SEARCH-001…003, FR-050 | `?q=&page=1&pageSize=10` → [{type, title, slug, excerpt}], total | — | High |
| API-014 | POST | /api/public/contact-messages | Gửi form liên hệ | CONTACT-002, FR-060 | body {fullName*, email*, phone, company, message}; 201; 400 với lỗi theo trường; 429 khi spam. Giai đoạn 1: chỉ lưu DB | — (rate limit) | High (Q-002 đã trả lời) |
| API-015 | GET | /api/public/site-settings | Thông tin công ty, liên hệ, MXH, nút nổi, menu, footer | NAV-005, CONTACT-001/003/004, FR-001 | Cache dài | — | High |
| API-016 | GET | /api/public/home | Dữ liệu trang chủ gom nhóm | HOME-001…009, FR-007…009 | banners, featuredProjects, categories, featuredProducts, blocks, stats, news, videos | — | High |
| API-017 | GET | /api/public/redirects/resolve | Tra cứu redirect cho URL cũ | FR-071 | `?path=` → {to, statusCode} | — | High |
| API-018 | GET | /sitemap.xml, /robots.txt | SEO | SYS-002, NFR-005 | Sinh động từ dữ liệu | — | High |

## 3. Admin API (PROPOSED — tất cả yêu cầu JWT)

| API ID | Method | Proposed path | Purpose | Related feature | Permission | Confidence |
|---|---|---|---|---|---|---|
| API-101 | GET/POST/PUT/DELETE, PATCH …/{id}/show-on-home | /api/admin/products[/{id}] | CRUD sản phẩm, album ảnh, danh mục, bật hiển thị trang chủ | CMS-001, CMS-002, FR-087 | PRODUCT.READ/CREATE/UPDATE/DELETE | High |
| API-102 | GET/POST/PUT/DELETE | /api/admin/product-categories[/{id}] | CRUD danh mục sản phẩm | CMS-001 | PRODUCT_CATEGORY.* | High |
| API-103 | GET/POST/PUT/DELETE | /api/admin/posts[/{id}] | CRUD bài viết (dự án/thiết kế/tin tức/chính sách) | CMS-001 | POST.* | High |
| API-104 | GET/POST/PUT/DELETE | /api/admin/post-categories[/{id}] | CRUD danh mục bài viết | CMS-001 | POST_CATEGORY.* | High |
| API-105 | GET/POST/PUT/DELETE | /api/admin/downloads[/{id}], /api/admin/download-categories | Quản lý file download (file upload hoặc URL, loại, nhiều danh mục) | CMS-006, CMS-007 | DOWNLOAD.* | High |
| API-106 | POST | /api/admin/media | Upload ảnh/PDF/MP4 (kiểm tra MIME, giới hạn dung lượng) | CMS-001 | MEDIA.CREATE | High |
| API-107 | GET/PUT | /api/admin/contact-messages[/{id}] | Xem/đánh dấu xử lý tin nhắn liên hệ | CONTACT-002, FR-085 | CONTACT.READ/UPDATE | Medium |
| API-108 | GET/PUT | /api/admin/site-settings, /api/admin/menus, /api/admin/banners, /api/admin/home-blocks, /api/admin/videos | Cấu hình nội dung chung | CMS-001 | SETTING.* | High |
| API-109 | GET/POST/PUT/DELETE | /api/admin/redirects | Quản lý redirect | FR-071 | SEO.* | High |
| — | — | /api/auth/*, /api/users, /api/roles, /api/permissions | Dùng lại module có sẵn | CMS-001 | có sẵn | High |

Phân quyền (Q-026): **Người đăng tin** chỉ được API-101 (sản phẩm), API-103 (bài viết), API-106 (upload media); các API admin khác chỉ **Admin**. Không có API cửa hàng ở phase hiện tại (Q-004).

## 4. Quy ước chung (PROPOSED)
- Lỗi theo RFC 7807 (ProblemDetails), validation trả lỗi theo trường (FluentValidation).
- Public GET cho phép cache (ETag, `Cache-Control`), Next.js ISR revalidate khi admin cập nhật.
- Rate limit cho API-008, API-012, API-014.
