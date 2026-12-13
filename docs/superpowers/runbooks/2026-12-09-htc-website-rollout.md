# Quy trình chuyển dữ liệu và phát hành HTC Light

Quy trình này đi kèm [kế hoạch triển khai](../plans/2026-12-09-htc-website-implementation.md) và dùng cho staging trước khi áp dụng vào môi trường thật. Lệnh `migrate-projects` trong tài liệu là hợp đồng cần triển khai ở bước 2 của kế hoạch.

## Phạm vi dữ liệu và ứng dụng

| Dữ liệu hoặc luồng | Trước khi chuyển | Sau khi chuyển |
| --- | --- | --- |
| Dự án thi công và thiết kế | `Posts.Type` có giá trị `Project` hoặc `Design`, kèm `PostCategoryLinks` | `Projects`, giữ loại cũ trong `Kind` và ánh xạ các URL/danh mục legacy |
| Tin tức và chính sách | `Posts` | `Posts`, dùng API Bài viết hiện có |
| Sản phẩm và danh mục | API quản trị và API công khai | API và giao diện quản trị có phân quyền |
| Các cột tiếng Anh | Dữ liệu Việt hiện có | Thêm cột nullable trực tiếp trên các bảng tương ứng |

Điểm ghi cần kiểm soát gồm form Bài viết/Dự án, API admin tương ứng, công việc import legacy và thao tác media có thể ảnh hưởng đến dự án. Dữ liệu mới của `Projects` chỉ có một nguồn ghi sau khi chuyển. Thời gian lưu đệm công khai hiện tại là 60 giây.

## Chuẩn bị bản sao staging

1. Ghi phiên bản frontend, backend và migration đang chạy. Sao lưu PostgreSQL bằng quy trình đang dùng và kiểm tra khả năng khôi phục trên database tách biệt. Giữ nguyên tham chiếu đối tượng media và hạn chế các thao tác ghi vào kho media thật trong staging.
2. Kiểm kê số lượng Project, Design, News và Policy theo trạng thái xuất bản. Lấy mẫu có ảnh bìa, ảnh hoặc liên kết trong HTML, slug không dấu, danh mục cũ và dữ liệu thiếu thông tin. Lưu dữ liệu đối soát ở môi trường nội bộ, theo dõi ID và slug thay vì sao chép nội dung ra log.
3. Dùng cùng bản build frontend/backend dự kiến phát hành. Giữ khóa AI trong biến môi trường backend. Dùng adapter giả lập trong kiểm thử tự động, dùng khóa thử nghiệm riêng nếu cần kiểm tra nhà cung cấp thật trên staging.

## Chuyển dữ liệu trên staging

1. Áp dụng migration bổ sung schema bằng một tiến trình duy nhất. Nếu triển khai chạy migration lúc API khởi động qua `DatabaseMigration__RunOnStartup`, xác nhận tiến trình đó kết thúc trước bước kế tiếp. Kiểm tra bảng và các cột mới xuất hiện, dữ liệu hiện có vẫn truy cập được với schema mở rộng.
2. Chạy chế độ `--dry-run` trên bản sao. Báo cáo tổng số dòng nguồn, dòng đã có đích, dòng cần chép, số liên kết và xung đột ID/slug. Đối soát mọi xung đột trước khi chạy `--apply`.
3. Diễn tập tạm dừng ghi nội dung dự án từ bản cũ và dừng import legacy. Chạy `--apply` một lần. Lệnh chép theo ID nguồn trong giao dịch, tạo ánh xạ URL và danh mục, bỏ qua dữ liệu đích đã được chép với cùng khóa nguồn. Khi có xung đột, lệnh dừng và báo ID để đối soát.
4. Chạy `--verify` và so sánh từng dòng nguồn với dự án đích theo ID, slug, loại, tiêu đề, tóm tắt, HTML, ảnh, tác giả, ngày và trạng thái xuất bản, SEO và các liên kết đã ánh xạ. Đối soát tin tức, chính sách, sản phẩm và tham chiếu media trên bộ dữ liệu kiểm tra. Chạy lại `--apply`, sau đó chạy lại `--verify`. Kết quả mong đợi là số bản ghi bổ sung bằng 0, số xung đột bằng 0 và dữ liệu đích không bị ghi đè.
5. Bật API và frontend dự kiến phát hành trên staging. Kiểm tra dự án cũ, draft, hai nhóm legacy, tìm kiếm, bộ lọc, quản trị độc lập và URL sản phẩm ở cả hai ngôn ngữ. Kiểm tra số lượng ở trang trước và sau khi cache hết hạn. Diễn tập quy trình rollback trước khi kết thúc.

Các lệnh sau dùng từ root repo sau khi hợp đồng CLI được triển khai. Chuỗi kết nối lấy từ cấu hình của môi trường staging.

```powershell
dotnet run --project ProjectCore/ProjectCore.Presentation.API -- migrate-projects --dry-run
dotnet run --project ProjectCore/ProjectCore.Presentation.API -- migrate-projects --apply
dotnet run --project ProjectCore/ProjectCore.Presentation.API -- migrate-projects --verify
```

## Trình tự phát hành thực tế

1. Hoàn tất luồng Sản phẩm nội bộ trước và dùng bản này làm mốc rollback ứng dụng. Khi triển khai bước này riêng, đưa frontend đã gỡ link lên trước, để cache công khai hết hạn, rồi tắt API sản phẩm công khai. Xác nhận `/admin/products/` vẫn thao tác được và các URL/API công khai trả 404.
2. Chuẩn bị bản dựng đã qua staging và bản sao lưu có thể khôi phục. Áp schema bổ sung trước. Trong khoảng chuyển đổi đã thống nhất, tạm dừng ghi các dữ liệu liên quan đến dự án từ phiên bản cũ và chạy `--dry-run`, `--apply`, `--verify` trên cùng cơ sở dữ liệu đã kiểm tra. Nếu kiểm kê lệch, giữ phiên bản ứng dụng hiện tại và xử lý dữ liệu trước khi đổi phiên bản.
3. Đưa API và frontend tương thích lên trong cùng khoảng chuyển đổi để frontend cũ và API mới chỉ tồn tại song song trong thời gian ngắn. Giữ việc ghi dự án tạm dừng cho đến khi xác minh phiên bản mới. Chờ cache công khai hết hạn hoặc xóa cache theo cách đang vận hành, rồi chạy kiểm tra smoke trên cả hai ngôn ngữ.
4. Mở lại ghi dữ liệu qua module Dự án mới khi luồng công khai và quản trị đã qua kiểm tra. Ghi mã bản dựng, migration, kết quả đối soát, thời điểm mở lại ghi và tình trạng cấu hình AI. Giữ bản sao dữ liệu nguồn phục vụ đối soát và khôi phục.

## Khôi phục khi phát hành gặp lỗi

- **Trước khi chuyển phiên bản ứng dụng**, giữ hệ thống ở bản đang chạy và điều tra kết quả đối soát. Schema bổ sung và dữ liệu đã chép có thể dùng cho lần chạy tiếp theo.
- **Sau khi chuyển, trước khi mở lại ghi**, khôi phục cặp frontend/backend về mốc Sản phẩm nội bộ. Dữ liệu `Posts` nguồn còn để phiên bản cũ đọc. Giữ schema bổ sung và bản sao dữ liệu `Projects`, rồi kiểm tra trang chủ, bài viết, dự án, sản phẩm nội bộ và tình trạng API công khai.
- **Sau khi đã mở ghi ở module mới**, tạm dừng ghi và tạo bản sao bảo toàn thay đổi sau chuyển đổi. Xác định bản ghi mới, sửa và xóa dựa trên nhật ký phát hành và đối soát dữ liệu. Ưu tiên sửa phiên bản mới và giữ `Projects` làm nguồn ghi. Nếu phải quay lại bản cũ, diễn tập ánh xạ thay đổi vào mô hình cũ trên staging, đối chiếu đủ dữ liệu rồi mới áp dụng theo phương án khôi phục. Giữ các trường mới chưa biểu diễn được trong bản cũ để phục hồi ở lần phát hành kế tiếp.

## Biên bản cần lưu

- Phiên bản build và migration, thời điểm chuyển đổi, mã bản sao lưu đã thử khôi phục.
- Số bản ghi nguồn/đích và liên kết, xung đột, kết quả lần chạy lại, mẫu URL legacy đã kiểm tra.
- Kết quả kiểm tra sản phẩm công khai và quản trị, mobile/desktop, Việt/Anh, sáng/tối, tìm kiếm, cache và bản dịch AI. Ghi rõ tình trạng kiểm tra AI bằng adapter giả lập hay nhà cung cấp thật.
