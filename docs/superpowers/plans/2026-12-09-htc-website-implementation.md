# Kế hoạch triển khai website HTC Light

> Dùng skill writing-plans. Khi bắt đầu triển khai, dùng executing-plans nếu làm trong phiên hiện tại. Kiểm tra từng hạng mục và ghi kết quả trước khi chuyển sang hạng mục phụ thuộc.

**Mục tiêu** — Thêm module Dự án và bộ lọc, đưa Sản phẩm về quản trị nội bộ, bổ sung nội dung trang chủ, cấu hình giao diện Việt–Anh và hỗ trợ AI dịch nội dung.

**Kiến trúc** — Next.js giữ luồng quản trị và giao diện công khai. API .NET xử lý nghiệp vụ qua MediatR, phân quyền theo module và lưu dữ liệu qua EF Core. Dự án lưu trong `Projects`, bài viết lưu trong `Posts`. Nội dung tiếng Anh nằm trong các cột `*En` của từng bảng.

**Công nghệ trong repo** — Next.js 16.2.1 App Router, ASP.NET Core 9, EF Core 9, PostgreSQL và Vitest. Kiểm thử tích hợp .NET dùng PostgreSQL thật qua Testcontainers.

**Tài liệu liên quan** — [Thiết kế đã chốt](../specs/2026-12-09-htc-website-design.md), [quy trình chuyển dữ liệu và phát hành](../runbooks/2026-12-09-htc-website-rollout.md) và [hướng dẫn triển khai hiện có](../../deployment.md).

## Thứ tự triển khai

| Bước | Hạng mục | Phụ thuộc | Kết quả có thể nghiệm thu |
| --- | --- | --- | --- |
| 1 | Sản phẩm nội bộ | | Site công khai sạch liên kết sản phẩm, admin vẫn CRUD được |
| 2 | Tách dữ liệu và nghiệp vụ Dự án | | Áp được migration trên PostgreSQL, Project và Post có API và quyền riêng |
| 3 | Quản trị và danh sách Dự án | 2 | CRUD dự án và cấu hình bộ lọc, xem dự án cũ và mới từ website |
| 4 | Nội dung và giao diện trang chủ | | CRUD đối tác, nhận xét và chỉnh giao diện sáng/tối |
| 5 | Dữ liệu tiếng Anh và i18n | 1, 3, 4 | Điều hướng và nội dung Việt–Anh, gồm tìm kiếm và metadata |
| 6 | Dịch nhanh bằng AI | 5 | Viết nội dung, dịch ra bản nháp, biên tập và lưu |
| 7 | Kiểm tra tích hợp và diễn tập phát hành | 1–6 | Xác minh luồng người dùng và kết quả chuyển dữ liệu trên staging |

Các bước 1 và 2 có thể làm độc lập trong code. Bước 4 có thể bắt đầu khi đã chốt hợp đồng dữ liệu cho trang chủ. Thứ tự phát hành frontend, API và migration được ghi trong runbook.

## Quy ước kỹ thuật

- Tuân thủ `ProjectCore/CLAUDE.md` và `fe_nextjs/AGENTS.md`. Đọc tài liệu App Router, Proxy, locale và layout trong `fe_nextjs/node_modules/next/dist/docs` khi sửa route. Giữ cấu trúc `ApiResponse`, `PagedResult`, quy tắc DTO, mã lỗi và quét quyền đang dùng.
- URL công khai có dấu `/` cuối. Trang Việt giữ URL gốc của các nội dung thuộc phạm vi. Trang Anh có tiền tố `/en/`. Query API công khai dùng `locale=vi|en`, mặc định là `vi`. Khóa cache gồm locale và toàn bộ tham số truy vấn đã chuẩn hóa, giữ chu kỳ 60 giây hiện có.
- Một dự án có thể có một loại công trình và một giá trị diện tích. `Kind` thi công hoặc thiết kế là đặc điểm riêng để giữ các trang cũ. Khoảng diện tích thuộc một loại công trình và dùng giới hạn bao gồm cả hai đầu. Dữ liệu cũ được phép thiếu loại và diện tích.
- API trả `400` theo định dạng lỗi hiện có cho locale hoặc tổ hợp bộ lọc không hợp lệ. Trang web đưa bộ lọc lỗi về lựa chọn hợp lệ trước khi tải lại danh sách.
- Kiểm thử ưu tiên các tình huống dễ hồi quy gồm dự án cũ bị hiển thị hai lần, bài nháp bị lộ, phép lọc sai ở ranh giới, liên kết sản phẩm còn sót, cache trộn hai ngôn ngữ và bản dịch trả về khi biên tập viên đã đổi nội dung nguồn.

## Bước 1 — Đưa Sản phẩm về quản trị nội bộ

**Điểm vào** — `fe_nextjs/app/(site)/page.tsx`, `fe_nextjs/lib/site-config.ts`, `fe_nextjs/components/site/{header,footer,banner-slider}.tsx`, `fe_nextjs/app/(site)/search-results.tsx`, `fe_nextjs/app/sitemap.ts`, các route `san-pham` và `danh-muc-san-pham`, `PublicContentControllers.cs`, `SearchContentHandler.cs` và `fe_nextjs/app/admin/products/`.

- [ ] Viết kiểm thử cho trang chủ, menu desktop/mobile, footer, banner, tìm kiếm và sitemap với dữ liệu mẫu có sản phẩm. Kiểm thử API khẳng định `/api/admin/products` vẫn yêu cầu quyền, và các API sản phẩm công khai đều trả 404 sau khi hoàn tất bước này. Chạy kiểm thử để xác nhận hiện trạng còn lộ dữ liệu.
- [ ] Gỡ nội dung, URL và liên kết nội bộ đến sản phẩm ở website công khai. Khi banner hoặc nội dung biên tập cũ lưu liên kết đến URL sản phẩm thì chỉ bỏ liên kết lúc hiển thị, giữ văn bản, ảnh và dữ liệu gốc. Nhận diện cả URL tương đối và URL tuyệt đối cùng domain, gồm các đường dẫn có tiền tố ngôn ngữ.
- [ ] Cho các họ route công khai `/san-pham/` và `/danh-muc-san-pham/` trả 404 rõ ràng ở cả hai ngôn ngữ, gồm chi tiết và phân trang. Chặn dynamic route chung nhận các URL này và gỡ chúng khỏi sitemap.
- [ ] Gỡ API sản phẩm và danh mục sản phẩm công khai. Xóa nguồn Product khỏi truy vấn tìm kiếm cùng tổng đếm, để kết quả và phân trang phản ánh nguồn còn lại. Giữ bảng, DTO và API admin. Gỡ mô tả và điều khiển admin gắn với công khai sản phẩm trên trang chủ, giữ tương thích với cờ dữ liệu cũ.
- [ ] Chạy lại kiểm thử công khai và thử CRUD sản phẩm/danh mục với tài khoản có quyền. Bàn giao danh sách đường dẫn bị gỡ để dùng lại ở bước i18n và staging.

## Bước 2 — Tách dữ liệu, API và quyền Dự án

**Điểm vào** — các lớp `Post`, `PublishableEntity`, `PostType`, `ApplicationDbContext`, `ContentConfigurations.cs`, `PostRepository.cs`, `MediaRepository.cs`, `ImportLegacyContentHandler.cs`, `PostsController.cs` và `PermissionCatalog.cs`.

**Hợp đồng** — `Projects` giữ `Id`, `Slug`, `Kind`, `Title`, `Excerpt`, `ContentHtml`, `CoverMediaId`, `ProjectTypeId`, `AreaSqm` và dữ liệu cũ liên quan gồm tác giả, `LegacyId`, lượt xem, trạng thái ghim, thông tin xuất bản, SEO và audit. `ProjectTypes` lưu tên, slug, thứ tự, trạng thái bật. `ProjectAreaRanges` lưu `ProjectTypeId`, `MinSqm`, `MaxSqm`, thứ tự và trạng thái bật. Giữ ánh xạ các đường dẫn và danh mục dự án cũ theo dữ liệu thực tế. Tái sử dụng các lớp dùng chung cho media, slug và xuất bản.

- [ ] Tạo bộ dữ liệu kiểm thử PostgreSQL ở migration hiện tại với Project, Design, News, Policy, bản nháp, ảnh và liên kết danh mục. Kiểm thử phải đối chiếu ID, slug, loại cũ, trạng thái, nội dung và liên kết sau khi nâng cấp. So sánh bằng giá trị dữ liệu, kể cả khi migration được gọi lại.
- [ ] Thêm entity, cấu hình EF, repository, DTO, truy vấn/command dự án riêng. Tạo migration bổ sung bảng và seed tám loại theo khóa ổn định. Thêm lệnh vận hành `migrate-projects` ở API startup theo mẫu `import-legacy`, với `--dry-run`, `--apply` và `--verify`. Xử lý qua MediatR và EF, ghi theo giao dịch, chạy lại an toàn. Giữ dữ liệu nguồn phục vụ khôi phục và loại các dòng dự án nguồn khỏi luồng Bài viết ở phiên bản mới.
- [ ] Thêm `/api/admin/projects` với `GET`, `GET /{id}`, `POST`, `PUT /{id}` và `DELETE /{id}` theo các controller hiện có. Thêm CRUD cho `/api/admin/project-types` và `/api/admin/project-area-ranges`. Thêm `/api/public/projects`, `/api/public/projects/{slug}` và `/api/public/projects/filters` trả danh sách đã xuất bản, chi tiết hoặc cấu hình bộ lọc đang bật. API danh sách nhận `kind`, `type`, `range`, `page`, `pageSize` và hỗ trợ locale từ bước 5. `type` và `range` dùng khóa URL ổn định, gồm slug của loại và ID của khoảng.
- [ ] Kiểm tra khoảng phải thuộc đúng loại, giới hạn dương và dưới nhỏ hơn trên. Áp điều kiện xuất bản, loại và diện tích trước `COUNT`, `SKIP` và `TAKE`. Sắp xếp xác định theo ngày xuất bản và ID. Chặn xóa loại đang có dự án hoặc khoảng liên kết bằng lỗi nghiệp vụ theo chuẩn hiện tại.
- [ ] Bổ sung tên và quyền phụ thuộc cho API mới trong `PermissionCatalog.cs`. Đảm bảo tài khoản có quyền Bài viết chỉ thao tác trên `Posts`. Định tuyến lại importer theo loại, giữ kiểm tra trùng LegacyId và slug trên miền dữ liệu tương ứng. Cập nhật kiểm tra media đang được tham chiếu để nhận diện ảnh bìa và ảnh nhúng trong `Projects`.
- [ ] Chạy kiểm thử migration, phân quyền và CRUD. Kiểm thử một dự án Bar 110 m² với hai khoảng mẫu, điểm đúng ở 100 và 120 m², dữ liệu thiếu diện tích, khoảng bị ẩn và danh sách tổng hợp vẫn có bản ghi cũ hợp lệ.

## Bước 3 — Quản trị và trang công khai Dự án

**Điểm vào** — `fe_nextjs/services/content-admin.service.ts`, `fe_nextjs/types/{admin-content,content}.ts`, `fe_nextjs/lib/{permissions,site-api}.ts`, `fe_nextjs/components/layout/sidebar.tsx`, `fe_nextjs/app/admin/page.tsx` và các route công khai, phần tìm kiếm và sitemap.

- [ ] Kiểm thử hiển thị quyền menu, dữ liệu danh sách, bộ lọc phụ thuộc và điều hướng legacy. Chuẩn bị dự án thi công, thiết kế, draft và bài News có slug giống một dự án mới để kiểm tra cách phân giải.
- [ ] Tạo `/admin/projects/`, `/admin/projects/new/`, `/admin/projects/{id}/`, `/admin/projects/types/` và `/admin/projects/area-ranges/`. Tái sử dụng bộ chọn media, trình soạn thảo, thông báo lỗi và kiểm tra quyền hiện có. Cập nhật màn hình Bài viết để dùng tập loại dành cho `Posts`.
- [ ] Tạo `/du-an/` và `/du-an/{slug}/`. Dùng `?type=<slug>&range=<id>&page=<n>` để chia sẻ bộ lọc. Đổi loại xóa khoảng và về trang 1. Khi mở URL có lựa chọn đã ẩn, đã xóa hoặc sai loại, điều hướng về URL hợp lệ, giữ những tham số lọc còn hợp lệ. Đưa khối trang chủ sang API dự án và liên kết **Xem tất cả** đến `/du-an/`.
- [ ] Chuyển hướng `308` từ slug chi tiết cũ sang dự án đã chuyển bằng ánh xạ đã kiểm chứng. Dành riêng slug legacy để URL chuyển hướng được giữ khi tạo bài viết mới. Giữ hai nhóm `du-an` và `du-an-thiet-ke` hoạt động bằng phân loại `Kind`, kể cả URL phân trang cũ. Duy trì phản hồi 404 cho dự án nháp và URL không tồn tại.
- [ ] Thêm nguồn Dự án vào tìm kiếm với `type: 'project'` và URL chuẩn. Mỗi dự án có một kết quả, kể cả khi dấu vết dữ liệu cũ vẫn có trong database. Cập nhật sitemap với URL dự án chuẩn và ngày sửa/xuất bản tương ứng.
- [ ] Chạy kiểm thử component và thử trình duyệt với hai bộ lọc mẫu, chia sẻ URL đã lọc, phân trang, ẩn khoảng, chuyển hướng slug cũ và đăng nhập với quyền Bài viết hoặc Dự án riêng.

## Bước 4 — Nội dung trang chủ và cấu hình sáng/tối

**Điểm vào** — mẫu quản trị banner và video, `MediaRepository.cs`, `ApplicationDbContext.cs`, `PermissionCatalog.cs`, `fe_nextjs/app/(site)/{layout,page}.tsx`, `fe_nextjs/app/globals.css` và các component công khai.

- [ ] Viết kiểm thử API và giao diện cho thứ tự, trạng thái bật, dữ liệu rỗng, vai trò bị từ chối, tham chiếu media và tải lại sau khi đổi giao diện. Dùng màu nền, màu chữ và logo khác nhau với mặc định để dễ bắt lỗi.
- [ ] Thêm dữ liệu `Partners`, `Testimonials` và cấu hình giao diện có một bản ghi cho website. Cung cấp CRUD qua `/api/admin/partners` và `/api/admin/testimonials`, cấu hình qua `GET/PUT /api/admin/site-appearance`, dữ liệu hiển thị qua `/api/public/home-content` và `/api/public/site-appearance`. Kiểm tra liên kết website đối tác, media còn tồn tại, mã màu và giá trị font trong danh sách đã hỗ trợ.
- [ ] Tạo các mục quản trị tương ứng ở sidebar. Phần đối tác và nhận xét dùng bộ chọn media, sắp xếp theo thứ tự và ID, có bật/tắt hiển thị. Bảo vệ xóa media đang được đối tác, nhận xét hoặc logo sử dụng.
- [ ] Hiển thị hai khối homepage bằng mục công khai theo thứ tự đã lưu. Ẩn khối rỗng. Dùng CSS variables theo chế độ cho nền, chữ, link, bề mặt, logo và nội dung HTML đã làm sạch. Rà soát các component đang gán trực tiếp `text-white`, `bg-black` hoặc màu cố định.
- [ ] Thêm lựa chọn **Sáng**, **Tối**, **Theo hệ thống** trên header. Lưu cookie chỉ chứa giá trị hợp lệ để dựng chế độ từ lần tải HTML sau. Dùng media query cho chế độ theo hệ thống. Kiểm tra giao diện trên mobile, desktop, trang chi tiết và nội dung rich text.

## Bước 5 — Thêm dữ liệu tiếng Anh và i18n

**Điểm vào** — entity nội dung, DTO, `ContentRequests.cs`, mapper và repository, `fe_nextjs/app/layout.tsx`, cây route `(site)`, `fe_nextjs/lib/site-api.ts`, component giao diện, `sitemap.ts`, biểu mẫu bài viết, dự án, sản phẩm, nhận xét và các danh mục hiển thị công khai.

- [ ] Viết kiểm thử hợp đồng với các bản ghi có đủ bản dịch, có bản dịch một phần và bản ghi cũ. Xác nhận locale khác nhau tách cache, metadata tiếng Anh ưu tiên dữ liệu đúng trường và dữ liệu tìm kiếm phản ánh ngôn ngữ đã chọn. Kiểm thử cập nhật bằng request cũ bỏ qua trường tiếng Anh và thao tác xóa một bản dịch có chủ ý.
- [ ] Thêm cột `*En` nullable và mở rộng CRUD, validation, mapping theo danh sách trong thiết kế. Request sửa dùng `null` hoặc bỏ trường để giữ dữ liệu tiếng Anh cũ, chuỗi rỗng để xóa bản dịch. Dùng chung giới hạn và quy trình làm sạch HTML với tiếng Việt. Bổ sung lựa chọn tiếng Anh trong trang quản trị theo từng loại nội dung. Sản phẩm có đầy đủ dữ liệu tiếng Anh cho use case nội bộ.
- [ ] Tạo `Locale` gồm `vi` và `en`, từ điển giao diện và helper sinh URL công khai. Đưa route công khai vào `app/(site)/[locale]/` với root layout đọc locale để dựng `<html lang>`. Dùng `proxy.ts` rewrite URL Việt về phân đoạn nội bộ `vi`, chuẩn hóa truy cập trực tiếp `/vi/` về URL Việt và phục vụ URL Anh tại `/en/`. Tách root layout admin và auth vào nhóm `(backoffice)`, giữ URL của chúng. Giữ `/api`, uploads, sitemap và tài nguyên tĩnh độc lập với rewrite. Dùng thành phần root chung cho font và providers.
- [ ] Thêm trình chọn ngôn ngữ chuyển đến bản tương ứng của trang hiện tại và giữ query hợp lệ. Dịch menu, bộ lọc, nhãn, nút, trạng thái rỗng và lỗi cố định. Hỗ trợ cache và hiển thị dự án, bài viết, đối tác/nhận xét và các nội dung công khai theo locale, với fallback theo từng trường. Nội dung tiếng Anh chỉ tìm theo trường hiển thị tiếng Anh hoặc trường tiếng Việt được dùng thay thế khi chưa dịch. Bổ sung canonical, `hreflang`, title, description và URL sitemap tương ứng.
- [ ] Đọc lại tài liệu Next.js trong dependency đã cài và chạy lint, typecheck, test và production build. Kiểm tra request SSR và các link khi điều hướng với `/`, `/en/`, `/du-an/`, `/en/du-an/`, một bài viết, tìm kiếm, sitemap, `/admin/` và một tài nguyên trong `/uploads/`. Kiểm tra các URL sản phẩm dưới `/en/` tiếp tục trả 404.

## Bước 6 — Dịch nhanh bằng AI trong admin

**Điểm vào** — MediatR Application, controller admin, cấu hình và `DependencyInjection.cs` trong Infrastructure, `fe_nextjs/services/content-admin.service.ts`, các form có trường `*En`.

**Hợp đồng** — API `POST /api/admin/translations/preview` nhận nhóm tài nguyên, ID tùy chọn cho bản ghi đang sửa và các trường nguồn có tên được hỗ trợ. Trả về các trường đích `*En` để form hiển thị. Quyền của yêu cầu phải tương ứng với quyền thêm hoặc sửa tài nguyên. Cấu hình backend `Translation__Endpoint`, `Translation__Model`, `Translation__ApiKey` chứa endpoint, model và khóa của nhà cung cấp triển khai. Dùng một adapter `IContentTranslator` với cấu hình môi trường và một implementation giả lập cho kiểm thử.

- [ ] Viết kiểm thử cho request thiếu quyền, trường sai, yêu cầu quá lớn, timeout, lỗi nhà cung cấp, kết quả thiếu trường, rich text có link/ảnh và ca dữ liệu form đổi trong lúc dịch. Kiểm tra gọi preview không sửa dữ liệu ở PostgreSQL.
- [ ] Triển khai adapter qua `HttpClient` phía .NET, giới hạn dữ liệu và thời gian theo cấu hình backend. Dữ liệu gửi đi gồm những đoạn văn bản cần dịch. Với HTML, ghép văn bản đã dịch vào các text node đã đánh dấu và giữ markup, URL, ảnh. Kiểm tra mapping giữa nguồn và kết quả trước khi trả. Giá trị dùng trong cấu hình mẫu để trống, log chỉ ghi trạng thái và số đo cần thiết.
- [ ] Thêm **Dịch sang tiếng Anh** vào form. Điền bản nháp ở ô còn trống, cho phép dịch lại theo từng trường, giữ các chỉnh sửa đã có và bỏ kết quả cũ khi nguồn đã thay đổi. Khi dịch lỗi, tiếp tục cho admin nhập tiếng Anh và lưu qua form hiện tại.
- [ ] Chạy kiểm thử với adapter giả lập. Thử từ form trên staging bằng nhà cung cấp đã cấu hình cho môi trường đó, gồm một bài dài có ảnh, link và một ca timeout. Kết quả staging ghi rõ nếu chưa có thông tin nhà cung cấp để thử trực tiếp.

## Bước 7 — Kiểm tra tích hợp và diễn tập phát hành

- [ ] Chạy `dotnet build ProjectCore/ProjectCore.sln -c Release` và `dotnet test ProjectCore/ProjectCore.sln -c Release` từ root. Các bài tích hợp PostgreSQL cần Docker đang chạy.
- [ ] Chạy `npm ci`, `npm run lint`, `npm run test`, `npx tsc --noEmit` và `npm run build` trong `fe_nextjs`. Build xác minh SSR và route thực tế theo cấu hình của dự án.
- [ ] Trên staging, kiểm tra CRUD với admin có quyền và người dùng thiếu quyền. Đi qua trang chủ → Dự án → bộ lọc → chi tiết → đổi ngôn ngữ → đổi sáng/tối. Kiểm tra thêm URL cũ, edit bài viết, quản lý sản phẩm, tìm kiếm, sitemap và bản nháp AI.
- [ ] Dùng [runbook](../runbooks/2026-12-09-htc-website-rollout.md) để diễn tập migration, đối soát, chạy lại và rollback trên bản sao database. Ghi lại kết quả và thông tin cấu hình staging còn thiếu để dùng trong lần phát hành.
- [ ] Đối chiếu toàn bộ tiêu chí trong [bản thiết kế](../specs/2026-12-09-htc-website-design.md#tiêu-chí-nghiệm-thu). Ghi lệnh đã chạy, kết quả, phiên bản artifact, kiểm thử trình duyệt và các hạng mục chưa khả dụng ở môi trường đang kiểm tra.

## Kiểm thử hồi quy cần giữ trong repo

| Nhóm kiểm thử | Ca bắt buộc | Kết quả kỳ vọng |
| --- | --- | --- |
| `ProjectMigrationTests` | Nâng schema từ bộ dữ liệu Project/Design và chạy backfill hai lần | Mỗi ID nguồn có một dự án đích với dữ liệu xuất bản, SEO và tham chiếu đã đối soát |
| `ProjectApiTests` | ADMIN, tài khoản chỉ có quyền Bài viết, dự án draft và Bar ở hai đầu khoảng | API thực thi quyền đúng, bản nháp trả 404, hai đầu khoảng được tính |
| `PublicProductVisibilityTests` | URL/API công khai và API quản trị có quyền | Công khai trả 404, API quản trị cho phép CRUD |
| `HomeContentApiTests` | Đối tác hoặc nhận xét bị ẩn, hai mục cùng thứ tự | API chỉ trả mục bật và có thứ tự nhất quán |
| `localized-content.test.ts` | Cùng ID ở hai locale, cập nhật request cũ và dữ liệu chỉ có một trường tiếng Anh | Cache tách theo locale, giá trị cũ được giữ, fallback ở đúng trường |
| `TranslationPreviewTests` và `translation-fields.test.tsx` | Rich text có ảnh, provider timeout, nguồn đổi giữa chừng | Markup gốc được giữ, dữ liệu form và database được bảo toàn |
