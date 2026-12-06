# Target Configuration — t-design.vn (HTC Group / HTC Light)

| Item | Value |
|---|---|
| Project slug | t-design |
| Target URL (normalized) | https://t-design.vn/ |
| Website type | Corporate website + product catalog + project portfolio + download center (WordPress) |
| Survey date | 2026-12-06 |
| Analyst | Claude Code (skill website-reverse-engineering) theo yêu cầu người dùng |
| Authorization basis | Chủ sản phẩm xác nhận được phép khảo sát (Q-001 = Có, 2026-12-06): public + khu quản trị, **chỉ đọc** |
| Output folder | reverse-engineering/t-design/ |

## Scope

| Item | Value |
|---|---|
| Allowed origins | https://t-design.vn |
| Allowed subdomains | none |
| Path prefixes | toàn bộ, trừ /wp-admin/ (robots) |
| Excluded areas | Tính năng mặc định/nâng cao của WordPress (Plugin, Công cụ, Cài đặt, Bình luận, Thư viện, Cập nhật, Sửa tệp), màn hình "Thêm mới", cấu hình nút liên hệ nổi; mọi thao tác tạo/sửa/xóa/lưu |
| Languages | vi (html lang="vi"); một số nội dung sản phẩm bằng tiếng Anh |
| Viewports | 1440x900, 768x1024, 390x844 |
| Max pages / depth | 50 → mở rộng 160 (--resume) / 3 |
| Delay / concurrency | 1000 ms / 1 |
| robots.txt respected | Có về kết quả (không URL nào thuộc /wp-admin/), nhưng script không tải được robots lúc crawl — xem EV-0303 |

## Authentication

| Item | Value |
|---|---|
| Protected area exists | Không có khu vực đăng nhập cho khách. Khu quản trị `/wp-admin/` — khảo sát 2026-12-06 (xem analysis/admin-analysis.md) |
| Access method | None |
| Roles available for testing | 1 phiên vai trò "Quản lý" do người dùng tự đăng nhập; Claude không nhập mật khẩu; file phiên đã xóa. Cho phép mở màn hình sửa 1 bản ghi mẫu/loại (ghi `_edit_lock` tạm) |
| MFA / CAPTCHA | Không gặp |
| Credentials stored | **Never** |

## Allowed actions

| Class | Allowed? | Notes |
|---|---|---|
| Read-only navigation & screenshots | Yes | |
| Low-risk UI interaction | Yes | carousel, tab, modal video, menu mobile, tìm kiếm GET, thumbnail gallery |
| Side-effect actions | **No** | Không gửi form liên hệ, không bấm "Tải xuống" (có bộ đếm lượt tải), không chia sẻ mạng xã hội. Mọi request không phải GET bị trình duyệt chặn |

## Tooling detected

| Tool | Status | Notes |
|---|---|---|
| Playwright MCP / browser tools | Not available | |
| Bundled scripts (Node + Playwright) | Installed | @playwright/test 1.65.2, Chromium 1255 |
| Firecrawl | Not configured | |
| Fallback used | Không cần | curl dùng để lấy lại robots.txt |

## Restrictions and notes
- Truy cập GET làm tăng bộ đếm "Lượt xem" bài viết và bộ đếm truy cập ở footer (EV-0225) — tác động nhỏ, không tránh được khi khảo sát.
- Thông tin liên hệ doanh nghiệp (số điện thoại cá nhân kèm tên người, email) được redact trong evidence JSON và không chép vào tài liệu.
