# API Proposal — Rebuild t-design.vn

> **PROPOSED design for the rebuild.** Not a description of the original website's internal implementation.
> **Cập nhật 2026-12-06:** Giai đoạn 1 backend đã triển khai trong `ProjectCore` (cột "Trạng thái" bên dưới). Đường dẫn và tên quyền dưới đây là **thực tế trong code**.

Quy ước theo repo hiện tại: ASP.NET Core 9, CQRS (MediatR), JWT Bearer, phân trang `page`/`pageSize`, phản hồi bọc trong `ApiResponse` (`success`, `data`, `message`, `errorCode`, `errors`); mọi message bằng tiếng Việt. Enum trong JSON dạng chữ (`"Published"`, `"News"`; vẫn nhận số). Public API không cần đăng nhập; Admin API yêu cầu JWT **và** permission.

## 1. Observed endpoints on the original site (OBSERVED — chỉ để tham khảo)

Quản trị gốc dùng màn hình WordPress chuẩn (`edit.php`, `post.php`, `edit-tags.php`, `options.php` cho Banner/Video) — EV-0401…0417; không gọi endpoint nào.

| Method | Path pattern | Bằng chứng | Ghi chú |
|---|---|---|---|
| GET | `/?s={keyword}` | EV-0209 | Tìm kiếm WordPress (HTML) |
| GET | `/download/?category={slug}` | EV-0212 | Cập nhật URL phía client |
| POST (không gọi) | `/lien-he/` | EV-0214 | Form `action=""` |
| POST (không gọi) | `/wp-admin/admin-ajax.php` | EV-0213 | `download_ajax.ajax_url` — action/payload UNKNOWN |
| GET | `maps.googleapis.com/maps/api/mapsjs/gen_204` | EV-0101 | Google Maps embed |

## 2. Public API

| API ID | Method | Path | Purpose | Related | Request/response notes | Trạng thái |
|---|---|---|---|---|---|---|
| API-001 | GET | /api/public/products | Danh sách sản phẩm | PROD-001, FR-010 | `?category={slug}&keyword=&page=1&pageSize=16`, mới nhất trước → `PagedResult{items, totalCount, pageIndex, pageSize, totalPages}`; mỗi item có `shortDescription`, `coverUrl` (ảnh bìa, không có thì lấy ảnh đầu gallery) | ĐÃ LÀM |
| API-002 | GET | /api/public/products/{slug} | Chi tiết sản phẩm | PROD-003/004, FR-012/013 | name, shortDescription, contentHtml, specs[{label,value}], images[{url}], categories[], seoTitle/seoDescription; slug sai/không có → 404 | ĐÃ LÀM |
| API-003 | GET | /api/public/products/{slug}/related | Sản phẩm cùng danh mục | PROD-005, FR-014 | `?limit=4`, loại trừ sản phẩm hiện tại (BR-013) | ĐÃ LÀM |
| API-004 | GET | /api/public/product-categories | Danh mục + số sản phẩm đã xuất bản | PROD-001, HOME-003, FR-011 | → [{name, slug, imageUrl, itemCount, parentId, sortOrder}] | ĐÃ LÀM |
| API-005 | GET | /api/public/products/featured | Sản phẩm trang chủ (tích "Hiển thị trên trang chủ") | HOME-004, FR-008, BR-036 | `?limit=24`, mới nhất trước | ĐÃ LÀM |
| API-006 | GET | /api/public/posts | Bài viết theo loại/danh mục | PROJ-001, NEWS-001, FR-020/022 | `?type=Project|Design|News|Policy&category={slug}&keyword=&page&pageSize=12`. Lọc theo tác giả: **chưa làm** | ĐÃ LÀM |
| API-007 | GET | /api/public/posts/{slug} | Chi tiết bài + bài trước/tiếp | PROJ-003, NEWS-002, FR-021 | → contentHtml, viewCount, previous{title,slug}, next{title,slug} trên toàn bộ bài (BR-016) | ĐÃ LÀM |
| API-008 | POST | /api/public/posts/{slug}/views | Ghi nhận lượt xem | STAT-001, FR-040 | 1 lần / khách (băm IP + user agent) / 30 phút; rate limit 60/phút/IP; → {viewCount} | ĐÃ LÀM |
| API-009 | GET | /api/public/post-categories | Danh mục bài viết + số lượng | NEWS-001 | | ĐÃ LÀM |
| API-010 | GET | /api/public/downloads | File download theo danh mục | DL-001/002, FR-030 | `?category={slug}` → [{id, title, fileType, fileSizeBytes (null = N/A), downloadCount, hasFile, categories[]}]; **không** trả URL file | ĐÃ LÀM |
| API-011 | GET | /api/public/download-categories | Danh mục download | DL-001 | | ĐÃ LÀM |
| API-012 | POST | /api/public/downloads/{id}/download | Ghi lượt tải, trả URL tải | DL-003, FR-031 | → `{url, downloadCount}`; 1 lần / khách / 30 phút; file chưa có → 404. URL là đường dẫn `/uploads/...` trực tiếp — **URL ký có hạn: chưa làm** | ĐÃ LÀM (một phần) |
| API-013 | GET | /api/public/search | Tìm kiếm | SEARCH-001…003, FR-050 | `?q=&page=1&pageSize=10` → [{type: product|post, title, slug, excerpt, coverUrl, publishedAt}], totalCount | ĐÃ LÀM |
| API-014 | POST | /api/public/contact-messages | Gửi form liên hệ | CONTACT-002, FR-060 | body {fullName*, email*, phone, company, message, sourcePage}; 201; 400 kèm lỗi; 429 khi quá 5 lần/10 phút/IP. Chỉ lưu DB (Q-002); IP lưu dạng băm | ĐÃ LÀM |
| API-019 | GET | /api/public/banners, /api/public/videos | Banner và thư viện video trang chủ (đang bật) | HOME-001, HOME-008 | | ĐÃ LÀM |
| API-015 | GET | /api/public/site-settings | Thông tin công ty, liên hệ, footer | FR-001 | **Không làm** — cố định trong code FE (Q-027) | BỎ |
| API-016 | GET | /api/public/home | Dữ liệu trang chủ gom nhóm | HOME-001…009 | Không làm; FE gọi API-005/006/019 | BỎ |
| API-017 | GET | /api/public/redirects/resolve | Redirect URL cũ | FR-071 | Không làm — giữ nguyên URL, URL không còn nội dung trả 404 (Q-025, Q-029) | BỎ |
| API-018 | GET | /sitemap.xml, /robots.txt | SEO | SYS-002, NFR-005 | Next.js `app/sitemap.ts`, `app/robots.ts` (sản phẩm, bài, danh mục có nội dung; chặn /admin/) | ĐÃ LÀM |

File media phục vụ tĩnh tại `/uploads/{yyyy}/{MM}/{tên-file}` (header `X-Content-Type-Options: nosniff`, cache 30 ngày).

## 3. Admin API (tất cả yêu cầu JWT + permission)

Mã quyền sinh tự động từ controller: `{TÊN CONTROLLER}.{TÊN ACTION}` (chữ hoa), ví dụ `PRODUCTS.CREATE`. Bộ lọc toàn cục `PermissionAuthorizationFilter` kiểm tra claim `permission` trong JWT (thiếu → 403, mã 1105). Quyền thay đổi có hiệu lực khi làm mới token (`POST /api/auth/refresh` đọc lại quyền từ DB, tối đa 15 phút) hoặc đăng nhập lại.

| API ID | Method + path | Purpose | Related | Permissions | Trạng thái |
|---|---|---|---|---|---|
| API-101 | GET, GET `{id}`, POST, PUT `{id}`, PATCH `{id}/show-on-home`, DELETE `{id}` — `/api/admin/products` | CRUD sản phẩm: album ảnh, nhiều danh mục, thông số, hiển thị trang chủ, xuất bản | CMS-001/002, FR-081, FR-087 | `PRODUCTS.GETALL/GETBYID/CREATE/UPDATE/SETSHOWONHOME/DELETE` | ĐÃ LÀM |
| API-102 | GET, GET `{id}`, POST, PUT, DELETE — `/api/admin/product-categories` | CRUD danh mục sản phẩm (ảnh danh mục, danh mục cha) | CMS-003 | `PRODUCTCATEGORIES.*` | ĐÃ LÀM |
| API-103 | GET, GET `{id}`, POST, PUT, DELETE — `/api/admin/posts` | CRUD bài viết (Project/Design/News/Policy), ghim, xuất bản | CMS-004, FR-082 | `POSTS.*` | ĐÃ LÀM |
| API-104 | … — `/api/admin/post-categories` | CRUD danh mục bài viết | CMS-005 | `POSTCATEGORIES.*` | ĐÃ LÀM |
| API-105 | … — `/api/admin/download-files`, `/api/admin/download-categories` | File download (upload từ thư viện media hoặc URL ngoài; loại file; dung lượng tự lấy từ file) | CMS-006/007, FR-083 | `DOWNLOADFILES.*`, `DOWNLOADCATEGORIES.*` | ĐÃ LÀM |
| API-106 | GET, POST (multipart `file`, `altText`), PUT `{id}`, DELETE `{id}` — `/api/admin/media` | Thư viện media: whitelist webp/jpg/png/gif/mp4/pdf/doc(x)/xls(x)/ppt(x)/zip/rar (không SVG), kiểm tra chữ ký file, giới hạn `Storage:MaxUploadSizeMB` (mặc định 100). Không xóa được file đang dùng. **Sinh WebP: chưa làm** | CMS-001 | `MEDIA.GETALL/UPLOAD/UPDATE/DELETE` | ĐÃ LÀM |
| API-107 | GET, GET `{id}`, PATCH `{id}/status` — `/api/admin/contact-messages` | Xem tin nhắn liên hệ, đổi trạng thái New/Read/Handled | CMS-012, FR-085 | `CONTACTMESSAGES.*` | ĐÃ LÀM |
| API-108 | GET, POST, PUT `{id}`, DELETE `{id}` — `/api/admin/banners`, `/api/admin/videos` | Banner và thư viện video trang chủ | CMS-008/009, FR-084 | `BANNERS.*`, `VIDEOS.*` | ĐÃ LÀM (site-settings, menus, home-blocks: **bỏ**, Q-027) |
| API-109 | /api/admin/redirects | Quản lý redirect | FR-086 | — | BỎ (Q-025) |
| API-110 | PUT `/api/users/{id}/roles` body `{roleIds:[…]}` | Gán vai trò cho tài khoản (ví dụ EDITOR). Phải còn ≥1 vai trò; admin không tự gỡ vai trò ADMIN của mình | FR-080 | `USERS.SETROLES` | ĐÃ LÀM |
| API-111 | GET `/api/permissions` | Danh sách quyền gom theo module, tên tiếng Việt, `dependsOn` (quyền cần kèm để dùng được trên admin — gợi ý) | FR-080 | `PERMISSIONS.GETALL` | ĐÃ LÀM |
| API-112 | PUT `/api/roles/{id}/permissions` body `{permissionIds:[…]}` | Thay toàn bộ quyền của vai trò. ADMIN bị khóa (1305) | FR-080 | `ROLES.SETPERMISSIONS` | ĐÃ LÀM |
| API-113 | POST `/api/roles` (kèm `permissionIds`), GET `/api/roles`, GET `/api/roles/{id}` | Vai trò trả `permissionIds`, `permissionCount`, `userCount`, `isLocked`. PUT `/api/roles/{id}` chỉ sửa tên/mô tả. Xóa: không xóa ADMIN (1304), không xóa vai trò đang gán (1303) | FR-080 | `ROLES.*` | ĐÃ LÀM |
| API-114 | GET `/api/users?roleId=` | Lọc người dùng theo vai trò. Không bỏ/xóa admin cuối cùng (1208) | FR-080 | `USERS.GETALL` | ĐÃ LÀM |
| — | /api/auth/* | Đăng nhập/làm mới/đăng xuất; refresh trả `user.permissions` mới | FR-080 | không | — |

**Vai trò (Q-026)** — seed tự động khi khởi động:
- `ADMIN`: mọi permission, được cấp lại mỗi lần khởi động; khóa (không sửa tên/quyền, không xóa).
- `EDITOR` (mô tả "Người đăng tin"): `PRODUCTS.*`, `PRODUCTCATEGORIES.*`, `POSTS.*`, `POSTCATEGORIES.*`, `MEDIA.GETALL/UPLOAD/UPDATE` (không có `MEDIA.DELETE`). Chỉ seed **một lần** khi khởi tạo DB mới; sau đó admin tự quản lý (bỏ quyền/xóa/đổi tên đều được giữ nguyên).

Không có API cửa hàng ở phase hiện tại (Q-004).

## 4. Quy ước chung
- Lỗi: `{ success: false, message, errorCode, errors: [{ field, code, message }] }` — mã số theo dải từng module, bảng tra cứu `ProjectCore/docs/error-codes.md` (sinh từ code). 400 validation (1001, chi tiết theo trường, tên trường tiếng Việt) / nghiệp vụ, 401 (11xx), 403 (1105), 404, 409 (trùng), 429 (1090), 500 (1099, không lộ chi tiết).
- Slug: chữ thường a–z, 0–9, dấu `-`; để trống thì tự sinh từ tên (bỏ dấu tiếng Việt). Slug bài viết không được trùng route cố định (`lien-he`, `ve-chung-toi`, `san-pham`, `download`, `category`…).
- Nội dung HTML được lọc (bỏ script, thuộc tính `on*`, `javascript:`) trước khi lưu.
- Public GET: cache/ISR xử lý ở Next.js (đợt FE). Rate limit cho API-008, API-012, API-014.
- Nhập dữ liệu cũ: `dotnet run --project ProjectCore.Presentation.API -- import-legacy --source <data-export>` (chạy lại không tạo trùng).
