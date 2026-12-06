# Architecture Proposal — Rebuild t-design.vn

> **PROPOSED design for the rebuild.** Not a description of the original website's internal implementation.

## 1. Hệ thống gốc — chỉ những gì quan sát được (OBSERVED)
| Hạng mục | Quan sát | Evidence |
|---|---|---|
| CMS | WordPress (meta generator "WordPress 7.1.5") | EV-0101 |
| Theme | Theme tùy biến `htclight` (`/wp-content/themes/htclight/`) | EV-0213 |
| Plugin | `dynamic-contact-buttons` (nút nổi) | EV-0207, EV-0213 |
| Nội dung | CPT `sanpham`, `download-file`; taxonomy `danh-muc-san-pham`, `danh-muc-download`; WP core sitemap | EV-0003 |
| Front-end | jQuery (core WP), JS theme riêng, Speculation Rules prefetch | EV-0213 |
| Bên thứ ba | Google Maps embed, Facebook, Zalo, YouTube (link) | EV-0101, EV-0207 |
| Media | WebP ảnh, MP4 tự host trong `/wp-content/uploads/` | EV-0204 |
| Lỗi kỹ thuật | 3 script 404 do đường dẫn tương đối; 2 link nội bộ 404 | EV-0213, EV-0219 |
Hosting, web server, CDN, database, cache, backup: **UNKNOWN**.

## 2. Kiến trúc đề xuất (PROPOSED)
Tận dụng nền tảng có sẵn trong repo (ProjectCore: ASP.NET Core 9 Clean Architecture + Next.js 16).

```mermaid
flowchart LR
  V[Visitor - trình duyệt] -->|HTTPS| CDN[CDN / reverse proxy\nNginx hoặc Cloudflare]
  A[Admin / Editor] -->|HTTPS| CDN
  CDN --> FE[Next.js 16\nPublic site SSR/ISR\n+ Admin dashboard]
  FE -->|REST JSON| API[ASP.NET Core 9 API\nClean Architecture + CQRS]
  API --> DB[(SQL Server 2022)]
  API --> FS[(Object storage / disk\nảnh, PDF, MP4)]
  API --> MAIL[SMTP / email service\nthông báo liên hệ]
  API --> CAP[CAPTCHA provider\nTurnstile / reCAPTCHA]
  FE --> MAPS[Google Maps embed]
  API --> OBS[Serilog → Loki, Prometheus, Tempo\nGrafana - có sẵn]
```

### Thành phần
| Thành phần | Vai trò | Trace |
|---|---|---|
| Next.js public site (route group `(site)`) | Render SSR/ISR cho SEO: trang chủ, sản phẩm, dự án, tin tức, download, liên hệ, tìm kiếm, 404 | FR-001…FR-071, NFR-005 |
| Next.js admin (route group `(dashboard)` có sẵn) | CRUD nội dung, cấu hình, xem tin nhắn liên hệ | CMS-001, API-101…109 |
| API — Domain | Entity ENT-001…021 | 08-database-proposal |
| API — Application | Command/Query cho từng use case (ví dụ `GetProductsQuery`, `SubmitContactMessageCommand`) | 09-api-proposal |
| API — Infrastructure | EF Core, lưu file, email, CAPTCHA, full-text search | FR-050, FR-060 |
| Auth | JWT + RBAC sẵn có cho admin; public không đăng nhập | CMS-001, AUTH-001 (không cần) |
| Redirect middleware (Next.js) | Giữ URL cũ `/{slug}`, `/san-pham/{slug}`, `/category/...`, sửa link hỏng | FR-071, Q-025 |

## 3. Quyết định chính (PROPOSED, có lý do)
1. **Giữ cấu trúc URL gốc** (`/san-pham/{slug}`, `/danh-muc-san-pham/{slug}`, `/category/{slug}`, `/{post-slug}`) để không mất SEO; 301 cho URL bỏ đi (WooCommerce, sample-page, download-file). — SYS-002
2. **SSR/ISR** cho trang public vì đây là site giới thiệu/catalog phụ thuộc SEO. — NFR-005
3. **Không xây thương mại điện tử** cho tới khi Q-004 được trả lời. — BR-012, BR-031
4. **Form liên hệ lưu DB + email thông báo + CAPTCHA + đồng ý xử lý dữ liệu** (lấp khoảng trống UNKNOWN của bản gốc). — CONTACT-002, NFR-004
5. **Tải file qua API ký URL** để đếm lượt tải đáng tin cậy. — DL-003
6. **Nội dung trang chủ cấu hình được** (banner, khối, chỉ số, video) thay vì hard-code. — HOME-*, Q-008
7. **Ẩn username tác giả** (không công khai sitemap user/trang tác giả nếu không cần). — Q-010

## 4. Tích hợp bên thứ ba (đề xuất)
Google Maps embed (giữ nguyên), link Facebook/Zalo/tel/mailto, GA4 thay bộ đếm công khai (Q-024), CAPTCHA, SMTP.

## 5. Triển khai
Docker Compose có sẵn trong repo (API + SQL Server + observability) + container Next.js; reverse proxy TLS; backup DB và media hằng ngày (đề xuất).
