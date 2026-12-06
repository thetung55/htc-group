# PAGE-013 / PAGE-014 — Danh mục download & chi tiết file

| Item | Value |
|---|---|
| URL pattern | /danh-muc-download/{slug}, /download-file/{slug} |
| Access level | PUBLIC (chỉ truy cập được qua sitemap / URL trực tiếp) |
| Status | OBSERVED |
| Screenshots | [danh mục](../../raw/screenshots/public/t-design-vn-danh-muc-download-product-catalog-3ebe45e7__1440x900__full.png) · [file](../../raw/screenshots/public/t-design-vn-download-file-file-download-1-3b19feb3__1440x900__full.png) |
| Observation | EV-0113, EV-0114 |

## Layout
- PAGE-013: breadcrumb → tiêu đề → sidebar danh mục **bài viết** → danh sách "Không có ảnh" + tiêu đề.
- PAGE-014: template bài viết; chỉ có tiêu đề, "Lượt xem: 0", bài trước/tiếp; không có nút tải hay thông tin file.

## Assessment
Trang hệ quả mặc định của WordPress cho CPT/taxonomy, chưa được thiết kế. Đề xuất bản rebuild: bỏ hoặc chuyển hướng về /download?category= (Q-022).
