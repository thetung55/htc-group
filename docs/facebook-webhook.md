# Tạo Tin tức từ bài đăng trên fanpage Facebook

Khi fanpage đăng bài mới, hệ thống tạo một Tin tức. Mặc định tin ở trạng thái **bản nháp** để admin duyệt rồi xuất bản.

Muốn phát hành ngay, bật **Cấu hình hệ thống → Tự động phát hành tin tức tạo từ bài đăng trên fanpage** (`PUT /api/admin/system-settings`, quyền `SYSTEMSETTINGS.UPDATE`). Lưu ý khi bật:
- Bài không có chữ (chỉ ảnh hoặc video) vẫn lưu nháp, vì tiêu đề là tiêu đề tự đặt.
- Cấu hình được đọc lúc tạo tin, nên bài đang chờ hoặc đang thử lại cũng theo cấu hình mới nhất.
- Tin đã tạo trước đó giữ nguyên trạng thái.

| Nội dung | Cách xử lý |
|---|---|
| Tiêu đề | Dòng có chữ đầu tiên của bài. Bài không có chữ: `Bài viết Facebook dd/MM/yyyy` |
| Ảnh | Tải về kho media của web; ảnh đầu tiên làm ảnh bìa |
| Video | Không tải về; dùng ảnh thumbnail và link "Xem video trên Facebook" |
| Danh mục | `tin-tuc` (đổi bằng `Facebook__NewsCategorySlug`) |
| Bỏ qua | Bài sửa, bài xóa, bài chưa xuất bản, bài của khách trên fanpage, bình luận, cảm xúc |

## 1. Biến môi trường

Thiếu một trong bốn biến đầu thì tính năng tắt và webhook trả 503.

| Biến | VPS (`.env`) | Ý nghĩa |
|---|---|---|
| `Facebook__PageId` | `FACEBOOK_PAGE_ID` | ID dạng số của fanpage |
| `Facebook__AppSecret` | `FACEBOOK_APP_SECRET` | App Secret, trong App settings → Basic |
| `Facebook__VerifyToken` | `FACEBOOK_VERIFY_TOKEN` | Chuỗi ngẫu nhiên tự đặt, dùng lại ở bước 2 |
| `Facebook__PageAccessToken` | `FACEBOOK_PAGE_ACCESS_TOKEN` | Page Access Token dài hạn |
| `Facebook__GraphApiVersion` | `FACEBOOK_GRAPH_API_VERSION` | Mặc định `v27.0` |
| `Facebook__NewsCategorySlug` | `FACEBOOK_NEWS_CATEGORY_SLUG` | Mặc định `tin-tuc` |

Token cần quyền `pages_show_list`, `pages_manage_metadata` và `pages_read_engagement`.

## 2. Đăng ký webhook

Triển khai API kèm biến môi trường trước, vì Facebook gọi thử URL ngay khi lưu.

1. Trong Facebook App, mở **Webhooks**, chọn đối tượng **Page**.
2. Callback URL: `https://<domain>/api/webhooks/facebook` (bắt buộc HTTPS, chứng chỉ hợp lệ).
3. Verify Token: đúng giá trị `Facebook__VerifyToken`.
4. Đăng ký trường **`feed`** và bật **Include Values**.
5. Gắn app vào fanpage:

```bash
curl -X POST "https://graph.facebook.com/v27.0/<PAGE_ID>/subscribed_apps" \
  -d "subscribed_fields=feed" -d "access_token=<PAGE_ACCESS_TOKEN>"
```

## 3. Kiểm tra và xử lý lỗi

Đăng một bài lên fanpage; tin (nháp hoặc đã phát hành, theo cấu hình) xuất hiện trong trang quản trị sau khoảng 15 giây cộng thời gian tải ảnh.

Theo dõi ở **Quản trị → Bài từ Facebook** (`/admin/facebook-posts/`): trạng thái từng bài, nguyên nhân lỗi và nút **Thử lại ngay**.

| Hiện tượng | Nguyên nhân thường gặp |
|---|---|
| Không lưu được Callback URL | Sai Verify Token (403) hoặc thiếu biến môi trường (503) |
| Webhook trả 403 mã 3303 | Sai App Secret |
| Đăng bài nhưng không thấy trong danh sách | App chưa gắn vào fanpage, chưa bật Include Values, hoặc sai Page ID |
| Lỗi có `code 190` | Token hết hạn: thay token rồi khởi động lại API |

Bài lỗi được tự thử lại 7 lần trong khoảng 2,5 ngày, sau đó phải bấm **Thử lại ngay**.
