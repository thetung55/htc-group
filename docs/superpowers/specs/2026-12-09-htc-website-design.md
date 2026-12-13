# Thiết kế cập nhật website HTC Light

## Quản lý Dự án và Quản lý Bài viết

Tổ chức thành hai module có bảng dữ liệu, màn hình CRUD, API và quyền quản trị riêng.

- **Quản lý Dự án** lưu trong bảng `Projects`. Màn hình `/admin/projects/` quản lý tiêu đề, nội dung, ảnh, trạng thái xuất bản, loại dự án, diện tích thực tế theo m² và các trường tiếng Anh. API riêng phục vụ quản trị và website công khai.
- **Quản lý Bài viết** lưu trong bảng `Posts`. Màn hình `/admin/posts/` quản lý tin tức, bài chính sách và nội dung biên tập khác thông qua API bài viết.

Dùng migration để chuyển dữ liệu dự án hiện có thuộc `Project` và `Design` sang `Projects`, giữ slug, nội dung, ảnh, trạng thái xuất bản và phân biệt thi công với thiết kế. URL chi tiết cũ chuyển hướng đến URL chi tiết tương ứng của dự án. Các danh mục dự án cũ tiếp tục dẫn đến nhóm tương ứng. Tin tức và chính sách tiếp tục phục vụ từ `Posts`. Dự án cũ đủ điều kiện công khai xuất hiện trong danh sách tương ứng trước khi admin bổ sung phân loại công trình và diện tích.

## Trang Dự án và bộ lọc

Thêm mục **Dự án** vào menu công khai. Trang `/du-an/` hiển thị các dự án đã triển khai dưới dạng thẻ có ảnh, tiêu đề, diện tích nếu có và liên kết đến trang chi tiết. Khối **Dự án đã triển khai** ở trang chủ dẫn đến danh sách này. Dự án chỉ tham gia những bộ lọc có đủ dữ liệu để đối chiếu.

Trong module **Quản lý Dự án**, admin có hai mục thiết lập bộ lọc.

- **Loại dự án** quản lý tên Việt và Anh, thứ tự và trạng thái xuất hiện trong bộ lọc. Tạo sẵn Bar, Karaoke, Pub, Lounge, Bar Beer, Sky Bar, Beer Garden và Hội trường tiệc cưới.
- **Khoảng diện tích** quản lý giới hạn dưới, giới hạn trên, loại dự án áp dụng, thứ tự và trạng thái xuất hiện trong bộ lọc. Diện tích dùng số thập phân dương, với giới hạn dưới nhỏ hơn giới hạn trên. Ví dụ, admin có thể bật khoảng 100–120 m² và 900–1.000 m² cho Bar.

Khách có thể xem tất cả dự án, chọn một loại hoặc chọn thêm một khoảng diện tích của loại đó. Hai đầu khoảng đều được tính. Danh sách được lọc trước khi phân trang và lựa chọn nằm trong URL để có thể chia sẻ. Khi đổi loại, bộ lọc diện tích trở về mặc định. API công khai chỉ chấp nhận tổ hợp bộ lọc đang bật. Khi mở một URL cũ, trang bỏ lựa chọn đã bị ẩn, đã xóa hoặc sai loại, giữ lựa chọn hợp lệ và đưa danh sách về trang đầu. Admin quản lý trạng thái xuất bản tại hồ sơ dự án. Admin có thể ẩn loại đang được sử dụng và chỉ được xóa loại khi đã gỡ liên kết với dự án và khoảng diện tích.

Màn hình danh sách có dạng **Dự án → Tất cả loại dự án / Bar / Karaoke / … → Tất cả diện tích / 100–120 m² / 900–1.000 m² → Danh sách dự án**. Bộ lọc diện tích hiện các khoảng tương ứng sau khi khách chọn loại.

## Quản lý Sản phẩm nội bộ

Giữ dữ liệu sản phẩm, danh mục sản phẩm và chức năng quản trị nội bộ qua màn hình admin và API quản trị có phân quyền, gồm các trường tiếng Anh và nút dịch đã thống nhất. Gỡ mục Sản phẩm và các liên kết đến sản phẩm hoặc danh mục sản phẩm khỏi menu desktop, menu mobile, footer, trang chủ và các khu vực hiển thị công khai khác, kể cả liên kết trong banner hoặc nội dung trang chủ. Gỡ kết quả sản phẩm khỏi tìm kiếm và sitemap ở cả hai ngôn ngữ. Các URL danh sách, danh mục và chi tiết sản phẩm cũ trả về trang 404. Tắt các endpoint dành riêng cho sản phẩm trong API công khai và giữ API quản trị.

## Nội dung trang chủ

- **Đối tác** gồm tên, logo, liên kết website tùy chọn, thứ tự và trạng thái hiển thị.
- **Khách hàng nói về chúng tôi** gồm tên người nhận xét, công ty hoặc chức danh, ảnh tùy chọn, nội dung nhận xét, thứ tự và trạng thái hiển thị. Chức danh và nhận xét có trường tiếng Anh.

Mỗi mục có danh sách và thao tác thêm, sửa, xóa trong admin, dùng lại thư viện media và cơ chế phân quyền hiện có. Trang chủ hiển thị các mục đang bật theo thứ tự đã lưu. Khối tương ứng chỉ xuất hiện khi có nội dung công khai. Tên riêng và tên doanh nghiệp dùng chung giữa hai ngôn ngữ. Dữ liệu công khai cập nhật theo thời gian lưu đệm 60 giây hiện có, với khóa lưu đệm theo ngôn ngữ, bộ lọc và trang khi có các tham số đó.

## Cấu hình giao diện

Admin có thể lưu logo, font hỗ trợ tiếng Việt và bộ màu chủ đạo, nền, chữ cho hai chế độ sáng và tối. Website dùng cấu hình này trên các trang công khai, kể cả nội dung bài viết. Khi chưa có cấu hình, website dùng bảng màu và font mặc định. Trình chọn trên header hỗ trợ Sáng, Tối và Theo hệ thống. Website ghi nhớ lựa chọn của khách và dùng chế độ đó khi dựng trang tiếp theo.

## Tiếng Việt và tiếng Anh

Tiếng Việt là mặc định. Dùng từ điển i18n cho menu, bộ lọc, nút, nhãn, thông báo và nội dung giao diện cố định. Giữ URL tiếng Việt của các trang công khai thuộc phạm vi cập nhật và thêm tiền tố `/en/` cho trang tiếng Anh. Trình chọn ngôn ngữ mở bản tương ứng của trang đang xem, giữ bộ lọc nếu có. Tìm kiếm, tiêu đề trang, metadata và sitemap sử dụng ngôn ngữ tương ứng.

Thêm trường tiếng Anh trực tiếp trên từng bảng. `Projects` và `Posts` đều có `TitleEn`, `ExcerptEn`, `ContentHtmlEn`. Sản phẩm dùng `NameEn`, `ShortDescriptionEn`, `ContentHtmlEn` và các trường tiếng Anh cho nhãn hoặc giá trị thông số có văn bản cần dịch. Khi có cấu hình SEO tùy chỉnh cho dự án hoặc bài viết, thêm `SeoTitleEn` và `SeoDescriptionEn`. Metadata tiếng Anh ưu tiên các trường SEO tiếng Anh, tiếp đến là tiêu đề và mô tả tiếng Anh, rồi dùng dữ liệu tiếng Việt. Nhận xét dùng `RoleEn` và `QuoteEn`. Tên danh mục, tên loại dự án, tiêu đề tài liệu, nhãn banner và video có trường `*En` tương ứng khi được hiển thị công khai. Khoảng diện tích được định dạng theo ngôn ngữ từ hai giá trị số. Các cột bổ sung cho phép để trống, và bản tiếng Anh dùng nội dung tiếng Việt ở từng trường chưa có bản dịch.

## Dịch nhanh trong admin

Biểu mẫu có các trường Tiếng Việt và Tiếng Anh, cùng nút **Dịch sang tiếng Anh**. Nút lấy nội dung tiếng Việt đang nhập, gửi yêu cầu dịch qua API .NET và điền bản nháp vào các trường tiếng Anh còn trống. Admin có thể yêu cầu dịch lại một trường đã có nội dung, xem bản dịch, chỉnh sửa và lưu qua nút **Lưu** của biểu mẫu.

API dịch yêu cầu quyền biên tập tương ứng, giới hạn kích thước yêu cầu và lấy nhà cung cấp, model, khóa từ cấu hình máy chủ. Tích hợp một nhà cung cấp qua giao diện dịch để sử dụng cấu hình môi trường. Yêu cầu chỉ chứa văn bản cần dịch. Với nội dung định dạng, API trích phần văn bản để dịch rồi ghép lại vào cấu trúc HTML, giữ nguyên liên kết, ảnh và định dạng. Nội dung tiếng Anh được kiểm tra và làm sạch bằng luồng lưu nội dung hiện có. Nếu dịch lỗi hoặc chưa cấu hình nhà cung cấp, biểu mẫu giữ dữ liệu đang nhập và vẫn cho phép nhập bản tiếng Anh trực tiếp.

## Lựa chọn triển khai

- Cập nhật ứng dụng Next.js và .NET hiện tại theo hướng đã chọn. Bản xem thử sẽ dùng dữ liệu và luồng quản trị thật để có thể kiểm tra bộ lọc, bản dịch và giao diện qua từng đợt.
- Tách module **Quản lý Dự án** với bảng `Projects`, API và quyền riêng. Hai module có thể dùng chung trình soạn thảo và thư viện media. Loại dự án và khoảng diện tích là cấu hình của module Dự án.
- Lưu các trường `*En` trực tiếp theo yêu cầu. Chỉ tạo bản dịch AI khi admin bấm dịch, sau đó biên tập viên quyết định nội dung được lưu. Cấu hình nhà cung cấp được quản lý ở máy chủ triển khai.

## Tiêu chí nghiệm thu

- Hai module Dự án và Bài viết đọc và ghi vào bảng tương ứng qua API riêng. Dự án cũ xuất hiện ở danh sách tương ứng và URL chi tiết cũ dẫn đến hồ sơ đã chuyển. Trong hai khoảng mẫu, dự án Bar có diện tích 110 m² chỉ xuất hiện trong khoảng 100–120 m². Khoảng đã ẩn biến mất khỏi bộ lọc công khai. Lựa chọn được giữ khi phân trang.
- Admin có quyền có thể tạo, sửa, xóa, sắp xếp và ẩn đối tác, nhận xét. API công khai và trang chủ chỉ hiển thị đối tác và nhận xét đang bật.
- Cấu hình màu, logo và font hiển thị ở cả hai chế độ. Lựa chọn sáng hoặc tối được giữ khi tải lại và chuyển trang trên máy tính lẫn điện thoại.
- Menu và bộ lọc đổi ngôn ngữ. Nội dung có bản tiếng Anh hiển thị đúng trong trang chi tiết, danh sách và tìm kiếm. Tin tức và chính sách cũ vẫn đọc được sau migration.
- Kiểm tra việc gỡ các liên kết và mục sản phẩm khỏi menu, footer, trang chủ, tìm kiếm và sitemap ở cả hai ngôn ngữ. URL sản phẩm công khai cũ trả 404. Admin có quyền vẫn quản lý được dữ liệu sản phẩm qua màn hình và API nội bộ.
- Dịch thành công tạo bản nháp có thể chỉnh sửa, giữ ảnh và liên kết. Khi dịch lỗi, nội dung đang nhập vẫn còn. Giá trị chỉ được lưu khi admin lưu biểu mẫu. Kiểm tra API dịch với nhà cung cấp giả lập và thử luồng với nhà cung cấp thật khi môi trường có cấu hình hợp lệ.
