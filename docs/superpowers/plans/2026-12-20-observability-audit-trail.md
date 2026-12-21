# Plan: Xem log và audit trail phục vụ fix bug

**Ngày:** 2026-12-20
**Trạng thái:** Đã duyệt 2026-12-20
**Kế thừa:** `docs/superpowers/specs/2026-12-11-audit-log-design.md`. Plan này thay đổi hai điểm của bản đó: có ghi thao tác ngoài user đăng nhập, và có tự dọn log cũ.

## Mục tiêu

Từ một mã `traceId` (người dùng báo, hoặc lấy ở màn audit), tìm được toàn bộ request: log, exception, câu SQL và dữ liệu đã đổi. Ngược lại, từ một bản ghi dữ liệu sai, tìm được ai hoặc tiến trình nào đã sửa, lúc nào.

## Quyết định đã chốt

| Chủ đề | Quyết định |
|---|---|
| Nơi xem log | Grafana; màn audit trong admin có nút mở đúng trace |
| VPS | Chưa bật stack, RAM từ 4GB: bật kèm giới hạn bộ nhớ |
| Nguồn audit | User, job nền/webhook, CLI/seed, khách gửi form, mọi thao tác quản trị |
| Mở rộng | Cảnh báo tự động qua Telegram, tự dọn audit cũ |
| Lượt xem trong admin | Không ghi vào audit; chỉ có trong request log ở Loki |
| Không làm đợt này | Thu lỗi frontend, màn xem log trong admin, xuất CSV, khôi phục dữ liệu từ audit |

## Việc cần xong trước

Working tree đang có migration `20261220142008_AddExternalVideoLinks` chưa commit. Commit phần video trước, rồi mới tạo migration mới, để `ApplicationDbContextModelSnapshot` không lẫn hai tính năng.

---

## Giai đoạn 1: Nối traceId xuyên suốt (đã làm, PR 1)

Làm đầu tiên vì các giai đoạn sau đều dựa vào nó.

**1.1. Đưa TraceId vào log** (`ObservabilityExtensions.cs`)
- Thêm enricher ghi `TraceId`, `SpanId` từ `LogEvent` thành property. Loki sink 8.3.0 không tự ghi hai trường này, nên derived field trong `datasources.yaml` hiện không khớp gì.
- Không đưa `TraceId` vào label của Loki vì số giá trị quá lớn; chỉ để trong nội dung log.
- Thêm `TraceId` vào output template của Console và File, cả trong các file `appsettings*.example.json`.
- Request log ghi thêm `UserId`, `UserName`. Nhờ vậy request đọc (GET) trong admin cũng tra được theo user mà không làm phình bảng audit.

**1.2. Trả traceId khi lỗi**
- `ApiResponse` thêm `TraceId`, chỉ có giá trị khi lỗi. Gán tập trung cho cả `ExceptionMiddleware`, 401/403 và 429.
- Thêm header `X-Trace-Id` cho mọi response và expose qua CORS.
- Frontend: `types/api.ts` và `toErrorApiResponse` giữ lại `traceId`; lỗi 5xx hiển thị "Mã tra cứu: ...".

**1.3. Bổ sung trace**
- Thêm `Npgsql.OpenTelemetry` (bản 9.x, khớp Npgsql đang dùng) để có span SQL. Không ghi giá trị tham số.
- Thêm `ActivitySource` cho `FacebookImportService`, `AuthTokenCleanupService`, `EmailDispatcher` và các lệnh CLI, để mỗi lần chạy có traceId riêng.
- Bỏ `/health` và `/metrics` khỏi trace và request log.

**Nghiệm thu**
- Test: response lỗi có `traceId` trùng với `AuditLog.TraceId` và với log của cùng request.
- Test: token Facebook, mật khẩu và JWT không xuất hiện trong log hay span, kể cả trong query string của lời gọi Graph API.
- Chạy local: gây một lỗi, dán traceId vào Grafana, thấy log và span SQL, bấm qua lại được hai chiều.

## Giai đoạn 2: Grafana dùng được ngay và chạy trên VPS (đã làm, PR 2)

**2.1. Cấu hình datasource**
- Sửa `tracesToLogsV2` sang custom query theo label `app="projectcore-api"` và `TraceId`; mặc định Grafana lọc theo tag mà Loki không có.
- Tắt `metrics_generator` của Tempo và `serviceMap`. Hiện không có `remote_write` nên biểu đồ này luôn trống mà vẫn tốn RAM.

**2.2. Dashboard** (file JSON trong `docker/grafana/provisioning/dashboards/`)
- **Tra cứu request:** nhập `traceId` hoặc tên user, ra toàn bộ log liên quan. UID cố định `trace-lookup` để admin link tới.
- **Tổng quan lỗi:** số 5xx, exception theo loại, endpoint lỗi nhiều, lỗi job nền.
- **Hiệu năng:** p50/p95 theo endpoint, request và use case chậm nhất.

**2.3. Thời gian lưu và tài nguyên**

| Thành phần | Lưu hiện tại | Đề xuất | Giới hạn RAM ban đầu |
|---|---|---|---|
| Loki | 7 ngày | 30 ngày | 384 MB |
| Tempo | 2 ngày | 7 ngày | 384 MB |
| Prometheus | 15 ngày | 15 ngày, tối đa 2 GB | 256 MB |
| Grafana | - | - | 256 MB |

Các mức RAM là điểm khởi đầu, cần đo lại bằng `docker stats` sau khi bật. Kiểm tra RAM và đĩa trống của VPS trước khi bật.

**2.4. Triển khai**
- `.env` trên VPS: `COMPOSE_PROFILES=observability`, `LOKI_URI`, `OTEL_ENDPOINT`, mật khẩu Grafana mạnh.
- Bỏ mật khẩu mặc định `ChangeMeGrafana2026` trong `docker-compose.vps.yml`. Thiếu mật khẩu thì chỉ Grafana không khởi động, `api` và `web` vẫn deploy được.
- `cd-vps.yml`: khi `ProjectCore/docker/**` đổi thì tạo lại các container observability, chỉ khi profile đang bật. Không để thay đổi này kéo theo build lại `api`.
- Compose local: ghim version image giống VPS thay cho `latest`.
- Grafana vẫn chỉ nghe ở localhost, truy cập bằng `ssh -L 3001:127.0.0.1:3001 user@vps`.

**Nghiệm thu:** API vẫn phục vụ bình thường khi tắt Loki và Tempo; dashboard có dữ liệu thật; sửa một dashboard rồi deploy thì VPS nhận được.

## Giai đoạn 3: Mở rộng audit trail (đã làm, PR 3)

**3.1. Nguồn thay đổi**
- `AuditLog` thêm `ActorType` (`User`, `System`, `Cli`, `Guest`) và `Source` (ví dụ `FacebookImport`, `Seed`). Migration gán `User` cho bản ghi cũ; riêng `LoginFailed` không có `UserId` gán `Guest`.
- Thêm `AuditScope` dựa trên `AsyncLocal` để job, webhook và CLI khai báo nguồn. Chạy ngoài HTTP mà chưa khai báo thì ghi `System` / `Unknown`, không bỏ qua im lặng.

**3.2. Quy tắc ghi theo nguồn**

| Nguồn | Ghi gì |
|---|---|
| User | Như hiện tại |
| Job, webhook | Create/Update/Delete nội dung. Bỏ qua cập nhật trạng thái hàng đợi `FacebookPostImport` để tránh nhiễu |
| CLI, seed | Một bản ghi tổng kết mỗi lần chạy. Create chỉ lưu tên đối tượng và ID; Update/Delete lưu đủ trước/sau. Seed không đổi gì thì không ghi |
| Khách | Danh sách cho phép: gửi form liên hệ, tự đăng ký tài khoản. Các thao tác khác không ghi |

- Form liên hệ: che `FullName`, `Email`, `Phone`, `Company`, `Message`. Bản ghi audit giữ ID để mở bản gốc.
- Không ghi thay đổi chỉ gồm `ViewCount` hoặc `DownloadCount`, kể cả khi người xem đang đăng nhập.

**3.3. Mọi thao tác quản trị**

Interceptor chỉ thấy thao tác lưu DB thành công. Thêm `AdminActionAuditMiddleware` bọc ngoài `ExceptionMiddleware` để thấy status cuối cùng:
- Áp dụng cho controller trong trang quản trị và endpoint cần quyền (dùng lại `PermissionAuthorizationFilter.RequiresPermission`, nên gồm cả user và role), method khác GET.
- Chỉ ghi khi đã đăng nhập. Request không đăng nhập chỉ nằm trong Loki, để người ngoài không làm đầy bảng audit.
- Thất bại hoặc bị từ chối: ghi `ActionFailed` kèm HTTP status và mã lỗi.
- Thành công nhưng không đổi dữ liệu (ví dụ dịch thử): ghi `ActionExecuted`.
- Thành công và đã có bản ghi CRUD: không ghi thêm.
- Ghi bằng DI scope riêng, để không lưu nhầm entity dở dang của request vừa lỗi. Lỗi khi ghi audit chỉ log lại, không làm hỏng response.
- Không lưu request body.
- Xem dữ liệu (GET) nằm trong request log ở Loki 30 ngày, không vào bảng audit.

**3.4. Màn `/admin/audit-logs`**
- Thêm bộ lọc `traceId`, nguồn và hành động mới; bộ lọc nằm trên URL để gửi link cho nhau được.
- Chi tiết: nút copy traceId, nút "Xem log" mở dashboard `trace-lookup` và nút "Lịch sử đối tượng" lọc theo `entityName` + `entityId`.
- Link Grafana lấy từ `NEXT_PUBLIC_GRAFANA_URL`, để trống thì ẩn nút. Với SSH tunnel, đặt `http://localhost:3001` và cần mở tunnel trước khi bấm.

**Nghiệm thu:** test cho từng nguồn ở bảng trên; test 403, lỗi validation và lỗi 500 đều có đúng một bản ghi `ActionFailed`; test dữ liệu khách đã được che; test tăng lượt xem không sinh audit.

## Giai đoạn 4: Cảnh báo và dọn dữ liệu (đã làm, PR 4)

**4.1. Cảnh báo** (Grafana provisioning, ngưỡng ban đầu cần chỉnh theo lưu lượng thật)
- API không scrape được trong 2 phút.
- Từ 5 lỗi 5xx trong 5 phút.
- p95 trên 2 giây trong 10 phút.
- Từ 3 lỗi job nền trong 15 phút.
- Job dọn dữ liệu có 1 lỗi: job này chạy mỗi 6 hoặc 24 giờ nên không bao giờ đạt ngưỡng trên.
- Loki không phản hồi trong 5 phút: khi đó các cảnh báo dựa trên log không hoạt động.

Grafana nằm cùng VPS nên VPS sập thì cảnh báo cũng sập. Cần thêm một dịch vụ kiểm tra uptime từ bên ngoài gọi vào website.

**4.2. Dọn audit**
- `AuditLogCleanupService` theo mẫu `AuthTokenCleanupService`: chạy mỗi ngày, xóa theo lô 5.000 bản ghi.
- Cấu hình `AuditLog:RetentionDays`, mặc định 180, giá trị 0 là tắt. Log số bản ghi đã xóa.
- Bảng audit mới có từ 2026-12-11 nên sớm nhất tháng 6/2027 mới bắt đầu xóa.

**Nghiệm thu:** tắt API ở local thì nhận được cảnh báo; test dọn chỉ xóa bản ghi quá hạn và giá trị 0 không xóa gì.

---

## Thứ tự phát hành

| PR | Nội dung | Migration | Phụ thuộc |
|---|---|---|---|
| 1 | Giai đoạn 1 | Không | Phần video đã commit |
| 2 | Giai đoạn 2 | Không | PR 1 |
| 3 | Giai đoạn 3 | `AddAuditActorAndSource` | PR 1, dashboard của PR 2 |
| 4 | Giai đoạn 4 | Không | PR 2, PR 3 |

Kiểm tra mỗi PR: `dotnet test`; nếu chạm frontend thì thêm `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`. Cập nhật `docs/api-spec.md`, `docs/deployment.md` và `.env.vps.example` trong cùng PR.

## Rủi ro chính

| Rủi ro | Cách xử lý |
|---|---|
| Stack chiếm RAM làm chậm website | Giới hạn bộ nhớ; tắt bằng cách bỏ profile và để trống hai endpoint |
| Lộ dữ liệu nhạy cảm vào log | Test ở giai đoạn 1; không ghi body hay tham số SQL |
| Import CLI làm phình bảng audit | Create chỉ lưu ID; có tự dọn |
| Đĩa VPS đầy | Giới hạn thời gian lưu; kiểm tra dung lượng sau tuần đầu |
