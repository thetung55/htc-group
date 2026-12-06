# Implementation Roadmap — Rebuild t-design.vn

> **PROPOSED plan.** Ước lượng là tương đối (S ≤ 1 ngày, M 2–3 ngày, L 4–5 ngày cho 1 dev) và cần đánh giá lại sau khi trả lời câu hỏi mở.
> Nền tảng: ProjectCore (ASP.NET Core 9 + Next.js 16) có sẵn trong repo.

## Giai đoạn 0 — Xác nhận (trước khi code)
| Task | Nội dung | Phụ thuộc |
|---|---|---|
| TASK-000 | Đã trả lời các câu hỏi chặn (2026-12-06) | — |

## Giai đoạn 1 — Nền tảng: quản trị, quyền, dữ liệu
| Task | Nội dung | Trace | Size | Phụ thuộc |
|---|---|---|---|---|
| TASK-001 | Seed 2 vai trò: Admin (toàn quyền) và Người đăng tin (PRODUCT.*, PRODUCT_CATEGORY.*, POST.*, POST_CATEGORY.*, MEDIA.CREATE — được xuất bản) trên RBAC có sẵn | FR-080 | S | TASK-000 | Đã trả lời các câu hỏi chặn (2026-12-06) | — |
| TASK-002 | Entity + migration ENT-001…021, index slug, full-text | 08-database-proposal | L | TASK-001 |
| TASK-003 | Module Media: upload, kiểm tra MIME/dung lượng, sinh WebP, lưu trữ | API-106 | M | TASK-002 |

## Giai đoạn 2 — Layout & design system
| Task | Nội dung | Trace | Size |
|---|---|---|---|
| TASK-010 | Token Tailwind (màu, font Roboto, container 1200, radius) theo 06-design-system | UI-* | S |
| TASK-011 | Header desktop sticky, dropdown, search, hotline; header mobile + overlay | FR-001, FR-002 | M |
| TASK-012 | Footer, nút nổi (không che menu), breadcrumb, pagination, page banner, section title, empty state | FR-003…006 | M |
| TASK-013 | Component carousel dùng chung (banner, card, fade), có aria-label và điều khiển bàn phím | UI-005, NFR-003 | M |

## Giai đoạn 3 — Tính năng lõi
| Task | Nội dung | Trace | Size |
|---|---|---|---|
| TASK-020 | API + trang danh sách sản phẩm, danh mục, sidebar số lượng, trạng thái rỗng | FR-010, FR-011, API-001, API-004 | M |
| TASK-021 | Trang chi tiết sản phẩm: specs, gallery, sản phẩm liên quan, chia sẻ | FR-012…015, API-002, API-003 | M |
| TASK-022 | Bài viết: dự án, dự án thiết kế, tin tức, chính sách; chi tiết + bài trước/tiếp | FR-020…023, API-006, 007, 009 | L |
| TASK-023 | Trang liên hệ: thông tin, bản đồ, form có validation, lưu DB, rate limit (email thông báo: giai đoạn sau) | FR-060…062, API-014 | M |
| TASK-024 | Admin UI cho sản phẩm (album, bật trang chủ), bài viết, danh mục, tin nhắn liên hệ — theo trường đã khảo sát ở CMS-001 spec | FR-081, FR-082, FR-085, FR-087 | L |

## Giai đoạn 4 — Tính năng phụ
| Task | Nội dung | Trace | Size |
|---|---|---|---|
| TASK-030 | Trang chủ: banner, các khối, chỉ số, video modal; admin cấu hình | FR-007…009, FR-084, API-016 | L |
| TASK-031 | Trang giới thiệu + timeline | FR-025 | M |
| TASK-032 | Trung tâm download: tab, deep-link `?category=`, thẻ file, tải qua URL ký + đếm; admin | FR-030…032, FR-083, API-010…012 | M |
| TASK-033 | Tìm kiếm: header, popup mobile, trang kết quả, trạng thái rỗng | FR-050, API-013 | M |
| TASK-034 | Lượt xem bài (chống đếm trùng, không sửa tay); bộ đếm footer hoặc GA4 | FR-040, FR-041, API-008 | S |

## Giai đoạn 5 — Responsive & accessibility
| Task | Nội dung | Trace | Size |
|---|---|---|---|
| TASK-040 | Kiểm tra 1440/1024/768/390, sửa vỡ bố cục | NFR-002 | M |
| TASK-041 | 1 H1/trang, aria cho carousel/tab, focus, tương phản; textarea/nút dùng font thống nhất | NFR-003 | M |

## Giai đoạn 5b — Cửa hàng online: **HOÃN sang phase sau** (Q-004 cập nhật 2026-12-06)
| Task | Nội dung | Trace | Size |
|---|---|---|---|
| TASK-060 | Workshop chốt yêu cầu shop + viết feature spec SHOP-xxx, BR, AC | Q-003, Q-030…Q-040 | M |
| TASK-061 | Thiết kế DB/API shop (Cart, Order, OrderItem, Payment, Shipping, Customer…) — PROPOSED sau TASK-060 | FR-090…096 | M |
| TASK-062 | Giá/tồn kho trên sản phẩm | FR-090 | M |
| TASK-063 | Giỏ hàng | FR-091 | M |
| TASK-064 | Checkout + tích hợp thanh toán/vận chuyển | FR-092 | L |
| TASK-065 | Tài khoản khách hàng (nếu cần) | FR-093 | M |
| TASK-066 | Quản lý đơn hàng + thông báo | FR-094, FR-095 | L |

## Giai đoạn 6 — Kiểm thử, SEO, chuyển đổi
| Task | Nội dung | Trace | Size |
|---|---|---|---|
| TASK-050 | Metadata, canonical, sitemap.xml, robots.txt, trang 404 | FR-070, FR-072 | S |
| TASK-051 | Kiểm tra giữ nguyên URL: so khớp toàn bộ URL sitemap cũ với route mới (200), URL không còn nội dung (sample-page, trang shop) trả 404 | FR-071, FR-086 | S |
| TASK-052 | Import dữ liệu đã xuất (`data-export/normalized/*.json` + `media/`, 2026-12-06: 58 sản phẩm, 46 bài, 16 danh mục, 10 file, 2 banner, 4 video, 692 media) vào DB mới; tách thông số đã có sẵn trong `specs` | Q-026 | L |
| TASK-053 | Test: unit (handler/validator), integration API, E2E Playwright cho AC-001…AC-012, Lighthouse | 11-srs §5 | L |
| TASK-054 | Triển khai Docker, TLS, backup, giám sát | NFR-006, NFR-007 | M |

## Đường găng
TASK-000 → 001 → 002 → (010–013 song song với 003) → 020–023 → 030–034 → 040–041 → 050–053 → 054.

## Rủi ro
| Rủi ro | Ảnh hưởng | Giảm thiểu |
|---|---|---|
| Chưa có quy trình xử lý lead ngoài lưu DB | Lead bị bỏ sót nếu không ai xem | Màn hình tin nhắn + đánh dấu xử lý (FR-085); bổ sung email ở giai đoạn sau |
| Không có export dữ liệu WordPress | Nhập tay 100+ mục | Xin quyền export / WP REST nội bộ (TASK-052) |
| Quyền sử dụng ảnh, logo | Không dùng lại được tài sản | Xác nhận Q-001/Q-014 |
| Shop làm ở phase sau | Phải mở rộng bảng Product (giá, tồn kho) | Thiết kế Product cho phép thêm cột/bảng giá về sau, không ảnh hưởng URL |
