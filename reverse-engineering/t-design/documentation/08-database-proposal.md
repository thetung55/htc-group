# Database Proposal — Rebuild t-design.vn

> **PROPOSED design for the rebuild.** Not a description of the original website's internal implementation.
> **Cập nhật 2026-12-06:** đã triển khai trong `ProjectCore` bằng migration `20261206143144_AddContentModule` (15 bảng mới, không sửa bảng User/Role cũ). Trạng thái bài/sản phẩm hiện chỉ có Nháp/Xuất bản (xem Q-041); tìm kiếm dùng LIKE, chưa có full-text index.
> Website gốc chạy WordPress (OBSERVED: meta generator, `/wp-content/`); cấu trúc DB gốc **không** được suy ra ở đây.

Mục tiêu: SQL Server (khớp stack hiện tại của repo: EF Core 9 + SQL Server), tái sử dụng bảng User/Role/Permission đã có cho quản trị (CMS-001).

## 1. ERD

```mermaid
erDiagram
  PRODUCT_CATEGORY ||--o{ PRODUCT_CATEGORY_MAP : groups
  PRODUCT ||--o{ PRODUCT_CATEGORY_MAP : "belongs to"
  PRODUCT ||--o{ PRODUCT_IMAGE : has
  PRODUCT ||--o{ PRODUCT_SPEC : has
  POST_CATEGORY ||--o{ POST_CATEGORY_MAP : groups
  POST ||--o{ POST_CATEGORY_MAP : "belongs to"
  POST ||--o{ POST_IMAGE : has
  USER ||--o{ POST : authors
  DOWNLOAD_CATEGORY ||--o{ DOWNLOAD_CATEGORY_MAP : groups
  DOWNLOAD_FILE ||--o{ DOWNLOAD_CATEGORY_MAP : "belongs to"
  MEDIA ||--o{ PRODUCT_IMAGE : used_by
  MEDIA ||--o{ DOWNLOAD_FILE : stores
  MEDIA ||--o{ VIDEO : stores
  CONTACT_MESSAGE }o--|| SITE_SETTING : "notified per"
  HOME_BLOCK ||--o{ HOME_BLOCK_ITEM : contains
  BANNER }o--|| MEDIA : image
```

## 2. Entities

| ID | Entity | Attributes (type) | Constraints | Source feature / requirement | Confidence |
|---|---|---|---|---|---|
| ENT-001 | Product | Id (uniqueidentifier), Name (nvarchar 255), Slug (varchar 255), ShortDescription (nvarchar 1000), Content (nvarchar(max) — HTML thông số gốc), CoverMediaId, ShowOnHome (bit — từ `mh_featured_home`), Status (Draft/Published), PublishedAt (datetime2), SortOrder (int), SeoTitle, SeoDescription, CreatedAt, UpdatedAt | Slug unique; Name required | PROD-001…003, HOME-004, FR-010…FR-014 | High |
| ENT-002 | ProductCategory | Id, Name, Slug, ParentId (null), Description, ImageMediaId (FK — từ `term_image_id`), SortOrder | Slug unique | PROD-001/002, HOME-003, FR-011 | High |
| ENT-003 | ProductCategoryMap | ProductId, CategoryId, IsPrimary (bit) | PK (ProductId, CategoryId); đúng 1 IsPrimary/Product | BR-014 (danh mục chính trong breadcrumb), Q-006 | Medium (nhiều-nhiều chưa xác minh) |
| ENT-004 | ProductSpec | Id, ProductId, Label (nvarchar 200), Value (nvarchar 1000), SortOrder | FK Product, cascade delete | PROD-003, Q-017 | Medium — site gốc nhập thông số dạng bullet tự do trong nội dung (EV-0404); bảng này là chuẩn hóa mới, migrate bằng tách "Thuộc tính: Giá trị" |
| ENT-005 | ProductImage | Id, ProductId, MediaId, SortOrder, IsCover (bit) | ≥1 ảnh khi Published (đề xuất) | PROD-004 | High |
| ENT-006 | Post | Id, Title, Slug, Excerpt, Content (nvarchar(max), HTML đã sanitize), CoverMediaId, AuthorId (FK User), Type (Project/Design/News/Policy), Status, PublishedAt, ViewCount (bigint — từ `mh_post_views`), IsSticky (bit), SeoTitle, SeoDescription | Slug unique toàn site (để giữ URL `/{slug}`) | PROJ-001…003, NEWS-001…003, STAT-001, FR-020…FR-025 | High |
| ENT-007 | PostCategory | Id, Name, Slug, ParentId (null), Description, SortOrder | Slug unique | NEWS-001 (sidebar có số lượng), PROJ-001 | High |
| ENT-008 | PostCategoryMap | PostId, CategoryId | PK kép | BR-030 | Medium |
| ENT-009 | PostImage | Id, PostId, MediaId, SortOrder, Caption | | PROJ-003 (ảnh trong bài) | Medium |
| ENT-010 | DownloadCategory | Id, Name, Slug, ParentId (null), Description, IconKey (mới — site gốc gắn icon trong theme), SortOrder | Slug unique | DL-001, FR-030 | High |
| ENT-011 | DownloadFile | Id, Title, Slug, CoverMediaId, MediaId (FK null), ExternalUrl (null), FileType (enum: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, ZIP, RAR, EXE, MP4, AVI, OTHER), FileSizeBytes (bigint null — tự tính khi upload), DownloadCount (bigint), Status, PublishedAt | MediaId hoặc ExternalUrl; FileSizeBytes null → "N/A" | CMS-006, DL-002, DL-003, BR-020, BR-021, BR-039, BR-040 | High (EV-0411) |
| ENT-012 | DownloadCategoryMap | DownloadFileId, CategoryId | PK kép | BR-018 (nhiều danh mục) | High |
| ENT-013 | Media | Id, StoragePath, OriginalName, MimeType, SizeBytes, Width, Height, AltText, CreatedBy, CreatedAt | | Mọi ảnh/file/video | High |
| ENT-014 | Video | Id, Title, MediaId (MP4), ThumbnailMediaId (null — chưa thấy ở site gốc), SortOrder, IsActive | | CMS-009, HOME-009, EV-0415, Q-013 | High |
| ENT-015 | Banner | Id, Placement (Home/Page key), MediaId, Title (null, mới), LinkUrl (null, mới), SortOrder, IsActive | | CMS-008, HOME-001, BR-041, EV-0414 | High |
| ENT-016 | HomeBlock / HomeBlockItem | Block: Key (WhyUs/Stats/About/Certifications), Title, Content; Item: Title, Description, IconMediaId, Value (vd "850+"), SortOrder | | HOME-005…007, ABOUT-001/002, Q-008 | Medium |
| ENT-017 | ContactMessage | Id, FullName (nvarchar 150), Email (varchar 254), Phone (varchar 30 null), Company (nvarchar 200 null), Message (nvarchar 4000 null), SourcePage, IpHash, UserAgent, Status (New/Read/Handled), CreatedAt | FullName, Email required | CONTACT-002, CMS-012, BR-001…005, Q-002 | High — giai đoạn 1 chỉ lưu DB (quyết định chủ sản phẩm) |
| ENT-018 | SiteSetting | Key (varchar 100 PK), Value (nvarchar(max)), Group | | Thông tin công ty, hotline, giờ làm việc, MXH, nút nổi, email nhận thông báo (NAV-005, CONTACT-003, BR-026) | High |
| ENT-019 | Menu / MenuItem | Menu: Key (Header/Footer/Mobile); Item: Label, Url hoặc RefType+RefId, ParentId, SortOrder | | NAV-001, NAV-003, NAV-005 | High |
| ENT-020 | Redirect | FromPath (unique), ToPath, StatusCode (301/302), HitCount | | Giữ URL cũ & sửa link hỏng `/du-an`, `/ve-htc-light` (EV-0219), Q-025 | High |
| ENT-021 | VisitStat (tùy chọn) | Date, PageViews, UniqueVisitors | | STAT-002, Q-024 | Low |
| — | User / Role / Permission | Dùng lại module RBAC có sẵn của ProjectCore | | CMS-001 | High |

## 3. Indexes (PROPOSED)
- Unique: `Product.Slug`, `Post.Slug`, `ProductCategory.Slug`, `PostCategory.Slug`, `DownloadCategory.Slug`, `DownloadFile.Slug`, `Redirect.FromPath`.
- `Product (Status, PublishedAt DESC)`, `Post (Type, Status, PublishedAt DESC)` cho danh sách phân trang (BR-008, BR-015).
- Full-text index trên `Product.Name, ShortDescription`, `Post.Title, Content` cho tìm kiếm (SEARCH-001).

## 4. Mapping từ WordPress (phục vụ migrate — OBSERVED trong admin, EV-0404…0417)
| WordPress | Bảng đề xuất |
|---|---|
| `sanpham`: title, content, excerpt, `_thumbnail_id`, `album_sanpham`, `mh_featured_home`, post_status, post_name | Product, ProductImage, ProductSpec (tách từ content) |
| taxonomy `danh-muc-san-pham` (+ `term_image_id`) | ProductCategory, ProductCategoryMap |
| `post` + `category` (+ `mh_post_views`, sticky, author) | Post (Type theo danh mục), PostCategory, PostCategoryMap |
| `download-file`: `download_file_url`, `download_file_size`, `download_file_type`, `download_count` + `danh-muc-download` | DownloadFile, DownloadCategory, DownloadCategoryMap |
| option `banner_gallery` | Banner (Placement=Home) |
| option `htc_video_library` [{id, title}] | Video |
| page Trang chủ / Về chúng tôi (HTML) | HomeBlock / HomeBlockItem (tách thủ công) |
| nav menus (2) | Menu, MenuItem |
| users (2, Administrator) | User + Role Admin (không migrate mật khẩu; mời đặt lại) |

## 5. Assumptions
- Một sản phẩm có thể thuộc nhiều danh mục (VERIFIED — BR-037); danh mục chính dùng cho breadcrumb là đề xuất mới.
- Chính sách lưu như `Post` loại Policy (giữ cấu trúc gốc) hoặc trang tĩnh (Q-005).
- Không có Cart/Order/Customer ở phase hiện tại (Q-004: chỉ xem sản phẩm); shop để phase sau.
- Vai trò: Admin, Người đăng tin (Q-026) — seed trên bảng Role/Permission có sẵn.
- ViewCount/DownloadCount chỉ hệ thống cập nhật (Q-028).
- Đếm lượt xem/lượt tải ở mức đơn giản; chống đếm trùng là yêu cầu mới (Q-024).
