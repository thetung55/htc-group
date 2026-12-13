# Audit Log — Tài Liệu Thiết Kế (Design Specification)

**Ngày:** 2026-12-11  
**Phạm vi:** Backend (.NET 9 / Clean Architecture / PostgreSQL) + Frontend (Next.js 16 Admin Console)  
**Trạng thái:** Chờ phê duyệt trước khi lập kế hoạch triển khai

---

## 1. Mục tiêu & Lý do (Intent & Why)

Hiện tại hệ thống mới chỉ lưu `CreatedBy` / `UpdatedBy` / `CreatedDate` / `UpdatedDate` trên `DomainEntity` (chỉ biết người chỉnh sửa cuối cùng, không lưu lịch sử và không biết giá trị trước khi sửa), còn `LoggingBehavior` chỉ ghi log kỹ thuật ra Serilog stdout (bị trôi trên Render và không hỗ trợ truy vết nghiệp vụ).

Tính năng **Audit Log** giúp quản trị viên kiểm soát và truy vết đầy đủ mọi thao tác của người dùng đã đăng nhập: **ai** đã làm **gì**, vào **lúc nào**, trên **đối tượng nào**, từ **IP/trình duyệt nào**, và **dữ liệu trước – sau khi thay đổi** cụ thể là gì.

---

## 2. Goals, Non-goals & Anti-goals

### Goals (Mục tiêu bản đầu)
- Ghi nhận tự động mọi thao tác **Tạo mới / Cập nhật / Xóa (kể cả soft-delete)** do người dùng đã đăng nhập thực hiện trên toàn bộ entity nghiệp vụ.
- Lưu chính xác dữ liệu **Trước (`OldValues`)** và **Sau (`NewValues`)** dưới dạng JSONB, kèm danh sách các trường đã thay đổi (`ChangedColumns`).
- Ghi nhận đầy đủ các sự kiện **Auth**: `Login`, `LoginFailed`, `Logout`, `ChangePassword`, `ResetPassword`.
- Gom nhóm các thay đổi trong cùng một HTTP request bằng `TraceId` (ví dụ: sửa `Product` đồng thời thêm/xóa `ProductImage`, `ProductCategoryLink`).
- Cung cấp API quản trị (`GET /api/admin/audit-logs`, `GET /api/admin/audit-logs/{id}`) tích hợp sẵn cơ chế phân quyền tự động (`AUDITLOGS.GETALL`, `AUDITLOGS.GETBYID`).
- Cung cấp màn hình `/admin/audit-logs` trong Admin Console cho phép lọc, tìm kiếm và xem chi tiết so sánh **Trước – Sau** trực quan.

### Non-goals (Chưa làm ở bản đầu)
- Không log thao tác của khách vãng lai (public site) và không log các request đọc (`GET`).
- Không tự động xóa / dọn log cũ theo retention policy (sẽ bổ sung sau nếu cần).
- Không xuất file CSV / Excel ở bản đầu.
- Không hỗ trợ rollback/khôi phục dữ liệu tự động từ audit log.

### Anti-goals (Tuyệt đối tránh)
- **Không bao giờ** lưu dữ liệu nhạy cảm (`PasswordHash`, `RefreshToken`, `PasswordResetToken`, `TokenHash`, `ApiKey`, `Secret`) vào bảng `AuditLogs`.
- Không ghi log ảo khi transaction chính bị rollback (trừ `LoginFailed` là sự kiện bảo mật độc lập).
- Không yêu cầu sửa tay từng Command Handler trong 40+ handlers hiện có để ghi CRUD audit.

---

## 3. Ràng buộc hệ thống (Constraints)

- **Database:** PostgreSQL 16 (EF Core 9 + Npgsql), migration chạy tự động khi startup nếu `DatabaseMigration:RunOnStartup = true`.
- **Reverse Proxy:** Backend chạy sau Render reverse proxy (`app.UseForwardedHeaders()` đã được bật đầu pipeline ở `Program.cs`), nên `HttpContext.Connection.RemoteIpAddress` phản ánh IP thực của client.
- **Permission System:** `ApiPermissionScanner` quét tự động mọi public action của controller kế thừa `AdminControllerBase` theo định dạng `{CONTROLLER}.{ACTION}` (chữ hoa) và `SeedDataHandler` tự gán toàn bộ quyền mới cho role `ADMIN` khi startup.
- **Hiện trạng User Context:** Dự án **chưa có** `ICurrentUser` và chưa đăng ký `AddHttpContextAccessor()`; hiện tại các controller đang tự đọc `ClaimTypes.NameIdentifier`. Cần bổ sung `ICurrentUserContext` để tầng Infrastructure truy cập được thông tin người dùng hiện tại.

---

## 4. Các hướng tiếp cận đã cân nhắc (Approaches)

| Hướng | Cách hoạt động | Đánh đổi | Quyết định |
|---|---|---|---|
| **A. Hybrid: EF Core `SaveChangesInterceptor` + Auth Audit Service** | Interceptor tự động đọc `ChangeTracker` (`OriginalValues` vs `CurrentValues`) trong cùng transaction; Auth hooks gọi `IAuditLogger` cho `Login/LoginFailed/Logout/ChangePassword/ResetPassword`. | Cần xử lý gọn Owned Value Objects của EF Core (`UserName`, `Email`, `LocalizedField`...) và lọc bỏ entity kỹ thuật. | **Đã chọn** — Phủ 100% CRUD không sót, diff Trước/Sau chuẩn xác theo DB, tự rollback khi lỗi. |
| **B. MediatR Pipeline Behavior** | Chặn mọi MediatR Command để log payload request. | Không có `OldValues` (trước khi sửa); muốn có phải sửa tay 40+ handlers để query DB trước. | Loại. |
| **C. HTTP Middleware** | Chặn mọi `POST/PUT/PATCH/DELETE` và lưu request body. | Không có `OldValues`, khó xử lý `multipart/form-data`, dễ lọt dữ liệu nhạy cảm. | Loại. |

---

## 5. Thiết kế chi tiết

### 5.1. Database & Domain Layer (`ProjectCore.Domain`)

Tạo entity `AuditLog` trong `ProjectCore.Domain/Entities/Audit/AuditLog.cs` (không kế thừa `DomainEntity<Guid>` vì bản ghi audit là bất biến / append-only, không có `UpdatedBy` hay soft-delete) và enum `AuditAction`:

```csharp
public enum AuditAction
{
    Create,
    Update,
    Delete,
    Login,
    LoginFailed,
    Logout,
    ChangePassword,
    ResetPassword
}
```

**Bảng `AuditLogs` (PostgreSQL):**

| Cột | Kiểu PostgreSQL | Ghi chú |
|---|---|---|
| `Id` | `uuid` (PK) | `Guid.NewGuid()` |
| `UserId` | `uuid` (nullable) | `null` nếu `LoginFailed` với tài khoản không tồn tại |
| `UserName` | `varchar(256)` (nullable) | Snapshot `UserName` (hoặc identifier nhập lúc `LoginFailed`) để vẫn đọc được ngay cả khi user bị đổi tên/xóa |
| `Action` | `varchar(32)` | Tên enum (`Create`, `Update`, `Delete`, `Login`, ...) |
| `EntityName` | `varchar(128)` | Tên entity (`Product`, `Post`, `Project`, `User`, `Role`, `Auth`, ...) |
| `EntityId` | `varchar(128)` (nullable) | Khóa chính dạng string (hỗ trợ cả `Guid`, `int`, khóa ghép) |
| `OldValues` | `jsonb` (nullable) | Snapshot trước thay đổi (chỉ gồm các field thay đổi khi `Update`; full snapshot khi `Delete`; `null` khi `Create`) |
| `NewValues` | `jsonb` (nullable) | Snapshot sau thay đổi (chỉ gồm các field thay đổi khi `Update`; full snapshot khi `Create`; `null` khi `Delete`) |
| `ChangedColumns` | `jsonb` (nullable) | Mảng JSON các tên trường bị thay đổi (`["Title", "Price"]`) |
| `IpAddress` | `varchar(64)` (nullable) | IP client từ `HttpContext.Connection.RemoteIpAddress` |
| `UserAgent` | `varchar(512)` (nullable) | Cắt gọn tối đa 512 ký tự |
| `RequestPath` | `varchar(512)` (nullable) | Ví dụ `/api/admin/products/{id}` |
| `HttpMethod` | `varchar(16)` (nullable) | `POST`, `PUT`, `PATCH`, `DELETE` |
| `TraceId` | `varchar(128)` (nullable) | `Activity.Current?.TraceId` hoặc `HttpContext.TraceIdentifier` để gom các bảng con trong cùng 1 request |
| `CreatedAt` | `timestamptz` | UTC timestamp |

**Indexes:**
- `IX_AuditLogs_CreatedAt` (`CreatedAt DESC`) — danh sách mặc định mới nhất trước.
- `IX_AuditLogs_UserId_CreatedAt` (`UserId`, `CreatedAt DESC`) — lọc theo người dùng.
- `IX_AuditLogs_EntityName_EntityId` (`EntityName`, `EntityId`) — tra lịch sử của 1 đối tượng cụ thể.
- `IX_AuditLogs_Action_CreatedAt` (`Action`, `CreatedAt DESC`) — lọc theo loại hành động.
- `IX_AuditLogs_TraceId` (`TraceId`) — gom nhóm thay đổi trong cùng 1 request.

---

### 5.2. Ngữ cảnh người dùng (`ICurrentUserContext`)

- **Interface (`ProjectCore.Application/Interfaces/ICurrentUserContext.cs`):**
  ```csharp
  public interface ICurrentUserContext
  {
      bool IsAuthenticated { get; }
      Guid? UserId { get; }
      string? UserName { get; }
      string? IpAddress { get; }
      string? UserAgent { get; }
      string? RequestPath { get; }
      string? HttpMethod { get; }
      string? TraceId { get; }
  }
  ```
- **Implementation (`ProjectCore.Presentation.API/Security/HttpCurrentUserContext.cs`):**
  - Dùng `IHttpContextAccessor` (đăng ký `builder.Services.AddHttpContextAccessor()` trong `Program.cs`).
  - Đọc `ClaimTypes.NameIdentifier` → `UserId`, `ClaimTypes.Name` → `UserName`, `Connection.RemoteIpAddress` → `IpAddress`, `Request.Headers.UserAgent` (cắt tối đa 512 ký tự) → `UserAgent`, `Request.Path` → `RequestPath`, `Request.Method` → `HttpMethod`, `HttpContext.TraceIdentifier` → `TraceId`.
  - Khi chạy ngoài HTTP request (seed data khi startup, CLI migration, background tests) → `IsAuthenticated = false`, toàn bộ thuộc tính trả `null`.

---

### 5.3. Tự động ghi CRUD Audit (`AuditSaveChangesInterceptor`)

Đặt tại `ProjectCore.Infrastructure/Persistence/Interceptors/AuditSaveChangesInterceptor.cs` và đăng ký vào `AddDbContext<ApplicationDbContext>` qua `options.AddInterceptors(...)`.

**Quy tắc hoạt động:**
1. **Điều kiện kích hoạt:** Chỉ chạy khi `ICurrentUserContext.IsAuthenticated == true` (tự động bỏ qua SeedData lúc startup, CLI import, và thao tác khách vãng lai như tăng view count / gửi form liên hệ public).
2. **Loại trừ (Ignore list):**
   - Không audit chính entity `AuditLog` (tránh đệ quy vô hạn).
   - Không audit các bảng token kỹ thuật: `RefreshToken`, `PasswordResetToken`.
   - Bỏ qua các thuộc tính nhạy cảm trên mọi entity: `PasswordHash`, `TokenHash`, `SecurityStamp`, `SecretKey`.
   - Bỏ qua các cột audit kỹ thuật chỉ thay đổi theo hệ thống nếu không có field nghiệp vụ nào khác thay đổi (`UpdatedDate`, `UpdatedBy` vẫn có thể hiện nếu có thay đổi khác, nhưng nếu toàn bộ thay đổi chỉ là metadata rỗng thì bỏ qua).
3. **Phát hiện Soft-Delete:**
   - Nếu entity kế thừa `DomainEntity<T>` có `Status` chuyển từ `Active` sang `Deleted` → ghi `Action = AuditAction.Delete` (thay vì `Update`) và lưu snapshot `OldValues`.
4. **Xử lý EF Core Owned Value Objects:**
   - Các entity trong dự án dùng Owned Types (`UserName`, `Email`, `FullName`, `Slug`, `LocalizedField`...).
   - Khi quét `ChangeTracker.Entries()`, nếu gặp owned entry thuộc một owner entity, gom tên thuộc tính phẳng theo dạng `OwnerProperty` (nếu single-value VO như `UserName.Value` → `UserName`) hoặc `OwnerProperty.SubProperty` (nếu multi-value VO như `LocalizedField`), gắn vào cùng bản ghi audit của owner entity thay vì tạo dòng audit rời rạc.
5. **Xử lý `Added` với khóa tự sinh & Giá trị chuỗi quá dài:**
   - Với `Create`, thu thập thông tin trước khi save, hoàn thiện `EntityId` (với entity dùng `Guid` đã có sẵn ID trước save; nếu `int` identity thì cập nhật sau `SavedChangesAsync` nếu cần — các entity hiện tại dùng `Guid` hoặc `int`, hỗ trợ cả hai).
   - **Quyết định kỹ thuật (Builder call):** Với các field HTML rất lớn (ví dụ bài viết dài > 50 KB), vẫn lưu nguyên giá trị nếu ≤ 32 KB/field; nếu vượt quá 32 KB thì cắt gọn kèm hậu tố `"... [truncated, original length: N chars]"` để bảo vệ hiệu năng DB PostgreSQL trên Render.
6. **Transactional safety:** Các bản ghi `AuditLog` được add vào cùng `DbContext` trước khi commit, nên nếu thao tác chính lỗi & rollback thì audit log cũng tự rollback.

---

### 5.4. Ghi nhận sự kiện Auth (`IAuditLogger`)

- **Interface (`ProjectCore.Application/Interfaces/IAuditLogger.cs`):**
  ```csharp
  public interface IAuditLogger
  {
      Task LogAuthEventAsync(
          AuditAction action,
          Guid? userId,
          string? userName,
          object? metadata = null,
          CancellationToken cancellationToken = default);
  }
  ```
- **Điểm gọi cụ thể:**
  - `LoginUserHandler` / `AuthController.Login`:
    - Thành công → `AuditAction.Login` (lưu `userId`, `userName`).
    - Thất bại → `AuditAction.LoginFailed` (lưu `userId` nếu tìm thấy user, `userName = identifier`, metadata `{ "reason": "InvalidCredentials" }` — **không bao giờ lưu password**). Lưu độc lập để vẫn ghi nhận dù handler ném `InvalidLoginException`.
  - `AuthController.Logout`: → `AuditAction.Logout`.
  - `ChangePasswordHandler`: → `AuditAction.ChangePassword` (sau khi đổi mật khẩu thành công).
  - `ResetPasswordHandler`: → `AuditAction.ResetPassword` (sau khi reset mật khẩu thành công).
- Lưu ý: Khi `ChangePassword` / `ResetPassword` cập nhật `User.PasswordHash`, `AuditSaveChangesInterceptor` đã lọc bỏ `PasswordHash` nên sẽ không sinh thêm bản ghi `Update` trùng lặp hoặc rò rỉ hash.

---

### 5.5. Backend Query & Admin API

- **Application Layer (`ProjectCore.Application/UseCases/AuditLogs/`):**
  - `GetAuditLogsQuery` + `GetAuditLogsHandler` (phân trang `Page`, `PageSize` mặc định 20 tối đa 100; lọc theo `UserId`, `Action`, `EntityName`, `EntityId`, `TraceId`, `FromDate`, `ToDate`, `Keyword` tìm trên `UserName` / `EntityName` / `EntityId` / `RequestPath`).
  - `GetAuditLogByIdQuery` + `GetAuditLogByIdHandler` (trả đầy đủ `OldValues`, `NewValues`, `ChangedColumns`, kèm danh sách bản ghi liên quan có cùng `TraceId` nếu có).
- **Presentation Layer (`ProjectCore.Presentation.API/Controllers/Admin/AuditLogsController.cs`):**
  - Route: `[Route("api/admin/audit-logs")]`, kế thừa `AdminControllerBase`.
  - `GET /api/admin/audit-logs` → quyền tự sinh: `AUDITLOGS.GETALL`.
  - `GET /api/admin/audit-logs/{id:guid}` → quyền tự sinh: `AUDITLOGS.GETBYID`.
  - `GET /api/admin/audit-logs/meta` (tùy chọn hoặc trả danh sách `entityNames` & `actions` để dropdown filter trên UI không phải hardcode — hoặc dùng chung với `GetAll`). *Quyết định: dùng danh sách `actions` cố định và trả `entityNames` từ query hoặc constant để không thêm permission thừa.*

---

### 5.6. Frontend Admin UI (`fe_nextjs`)

- **Route mới:** `fe_nextjs/app/(backoffice)/admin/audit-logs/page.tsx`
- **Permission:** Thêm `auditLogs: { list: "AUDITLOGS.GETALL", detail: "AUDITLOGS.GETBYID" }` vào `fe_nextjs/lib/permissions.ts`.
- **Sidebar:** Thêm mục **"Nhật ký hoạt động"** (`href: "/admin/audit-logs/"`, icon `History` hoặc `ScrollText`, `perm: P.auditLogs.list`) trong nhóm quản trị hệ thống (cạnh Người dùng & Vai trò) tại `fe_nextjs/components/layout/sidebar.tsx`.
- **Bố cục màn hình `/admin/audit-logs`:**
  ```text
  +-----------------------------------------------------------------------+
  | Nhật ký hoạt động (Audit Logs)                                        |
  +-----------------------------------------------------------------------+
  | [Tìm kiếm user/đối tượng...] [Hành động v] [Đối tượng v] [Từ] [Đến]   |
  +-----------------------------------------------------------------------+
  | Thời gian       | Người dùng | Hành động | Đối tượng     | IP    | Xem |
  | 11/12 23:40:12  | admin      | [Update]  | Product #a1b2 | 1.2.. | [>] |
  | 11/12 23:38:05  | admin      | [Login]   | Auth          | 1.2.. | [>] |
  +-----------------------------------------------------------------------+
  |                    < Trang 1 / 12 >                                   |
  +-----------------------------------------------------------------------+
  ```
- **Drawer / Modal chi tiết (khi bấm Xem):**
  - Thông tin ngữ cảnh: Thời gian (hiển thị theo giờ địa phương), Người dùng, Hành động (badge màu theo `Create`/`Update`/`Delete`/`Login`/`LoginFailed`), Đối tượng & ID, IP, User-Agent, Request Path, `TraceId`.
  - **Bảng so sánh Trước – Sau (Diff Viewer):**
    - Với `Update`: liệt kê từng field trong `ChangedColumns` thành 2 cột **Giá trị cũ** (highlight đỏ nhạt) vs **Giá trị mới** (highlight xanh nhạt).
    - Với `Create`: hiển thị bảng các trường trong `NewValues`.
    - Với `Delete`: hiển thị bảng các trường trong `OldValues`.
    - Nếu cùng `TraceId` có bản ghi con liên quan (vd: ảnh sản phẩm, danh mục), hiển thị danh sách chuyển nhanh ngay trong drawer.

---

## 6. Chiến lược kiểm thử (Testing Strategy)

- **Backend Unit & Integration Tests (`ProjectCore.Tests/Audit/`):**
  - `AuditSaveChangesInterceptorTests`: verify `Create`, `Update` (chỉ lưu field thay đổi, đúng `OldValues`/`NewValues`), soft-delete (`Status: Active -> Deleted` ghi thành `Delete`), Owned Value Objects (`UserName`, `Email`, `LocalizedField`), che/lọc `PasswordHash` và bỏ qua `RefreshToken`/`AuditLog`, bỏ qua khi `IsAuthenticated == false`.
  - `AuthAuditTests`: verify `Login`, `LoginFailed` (không lộ password), `Logout`, `ChangePassword`, `ResetPassword`.
  - `AuditLogsQueryTests`: verify phân trang, lọc theo `Action`, `EntityName`, `UserId`, `FromDate`/`ToDate`, `Keyword`, và phân quyền `AUDITLOGS.GETALL`.
- **Frontend Tests (`fe_nextjs/__tests__/admin/audit-logs.test.tsx`):**
  - Render danh sách, lọc theo hành động/từ khóa, mở drawer và hiển thị đúng bảng so sánh Trước – Sau.

---

## 7. Phần để lại cho bước lập kế hoạch & triển khai

- Tên chính xác của EF Core Migration (`AddAuditLogs`).
- Thứ tự chia task chi tiết từng file và lệnh verify (`dotnet test`, `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`).
