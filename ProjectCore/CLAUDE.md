# CLAUDE.md — ProjectCore

Tài liệu này là **bộ quy tắc chính** cho Claude Code khi làm việc với solution `ProjectCore`.
Đọc file này trước khi thực hiện bất kỳ thay đổi nào trong codebase.

---

## 1. Tổng quan dự án

| Mục | Giá trị |
|-----|---------|
| **Tên solution** | `ProjectCore` |
| **Mục đích** | User & Role Management API — nền tảng quản lý người dùng, phân quyền theo role/permission |
| **Kiến trúc** | Clean Architecture + CQRS (MediatR) + DDD tactical patterns |
| **Framework** | .NET 9 (tất cả 5 projects: Domain, Application, Infrastructure, Presentation.API, Tests) |
| **Database** | PostgreSQL 16 (EF Core 9 + Npgsql) |
| **Auth** | JWT Bearer (HS256) + Refresh Token |
| **Frontend** | Next.js (localhost:3000) |

---

## 2. Cấu trúc solution

```
ProjectCore/
├── ProjectCore.Domain/              ← Layer 1: Business rules, Entities, VOs, Exceptions
├── ProjectCore.Application/         ← Layer 2: Use cases (CQRS handlers), DTOs, Interfaces
├── ProjectCore.Infrastructure/      ← Layer 3: EF Core, Repositories, Security, UoW
└── ProjectCore.Presentation.API/    ← Layer 4: Controllers, Middleware, JWT, Models
```

### Thứ tự project reference (KHÔNG được đảo ngược)

```
Domain  ←  Application  ←  Infrastructure
                        ←  Presentation.API  →  Infrastructure
```

- **Domain**: không reference project nào trong solution
- **Application**: chỉ reference `Domain`
- **Infrastructure**: reference `Domain` + `Application` (implement interface từ cả hai)
- **Presentation.API**: reference `Application` + `Infrastructure` (composition root)

---

## 3. Quy tắc Dependency (TUYỆT ĐỐI không vi phạm)

| Quy tắc | Chi tiết |
|---------|----------|
| Domain không biết Infrastructure | Không `using ProjectCore.Infrastructure` trong Domain |
| Application không biết Infrastructure | Handler chỉ inject interface, không inject `DbContext`, `Repository` concrete |
| Controller không gọi Repository trực tiếp | Luồng nghiệp vụ đi qua Application layer (MediatR.Send) |
| Infrastructure implement interface của Domain/Application | `IUserRepository` ở Domain → `UserRepository` ở Infrastructure |

> **Ngoại lệ chấp nhận:** `Infrastructure` reference `Application` là OK vì các port như `IJwtTokenService`, `IDateTimeProvider`, `IPermissionQueryRepository`, `IPasswordHasher`, `IMediaUrlResolver`, `IDatabaseMigrator` đặt ở Application (`IUnitOfWork` đặt ở `Domain/Abstractions`).

---

## 4. CQRS Pattern (MediatR)

Mọi use case **phải** triển khai pattern sau:

```
Command/Query (ICommand / ICommand<TResponse> / IQuery<TResponse>)
    ←→  Handler (ICommandHandler / IQueryHandler)
```

### Quy tắc bắt buộc

- **Command**: thay đổi state → `ICommand` (Unit) hoặc `ICommand<TResponse>` (ví dụ `Guid` khi create)
- **Query**: đọc dữ liệu → `IQuery<TDto>` hoặc `IQuery<PagedResult<TDto>>`
- **Handler**: `sealed class`, implement `ICommandHandler<...>` / `IQueryHandler<...>` (hoặc `IDomainEventHandler<T>`), inject interface (không inject class concrete)
- **Dispatch**: luôn qua `IMediator.Send(command, cancellationToken)` — không gọi handler trực tiếp
- **Pipeline**: `LoggingBehavior<,>` → `ValidationBehavior<,>` (FluentValidation) trong `Application/Abstractions/Behaviors/` — tự động log và validate trước khi vào handler

### File structure cho mỗi use case

```
UseCases/{Domain}/{Commands|Queries}/{UseCaseName}/
    ├── {UseCaseName}Command.cs    (hoặc Query.cs)
    └── {UseCaseName}Handler.cs
```

---

## 5. Domain Layer — Quy tắc

### Entities & Domain Events

- `DomainEntity<TKey>` là base class (implement `IHasDomainEvents`) — **không** thêm public setter trên property domain
- Mọi Aggregate Root đánh dấu `IAggregateRoot` (`Domain/Abstractions/IAggregateRoot.cs`); Domain Repository chỉ thao tác trên Aggregate Root (được khóa bởi `ArchitectureTests`)
- Domain Events: khai báo pure interface `IDomainEvent` ở `Domain/Abstractions/`, phát sự kiện trong entity qua `RaiseDomainEvent(...)`, dispatch in-process sau `SaveChangesAsync` bởi `DomainEventDispatchInterceptor` tới `IDomainEventHandler<T>` ở Application
- Thay đổi state qua method có tên rõ ý nghĩa: `UpdateProfile()`, `AssignRole()`, `UpdateDetails()`
- ID luôn là `Guid` — tạo `Guid.NewGuid()` ở Application layer khi gọi constructor entity

### Value Objects

| Value Object | Validation |
|-------------|-----------|
| `UserName` | 3–50 ký tự, trimmed |
| `Email` | Valid email format, lowercase |
| `FullName` | Non-empty string |
| `PhoneNumber` | Regex: `^(0\|+84)[0-9]{9}$` |
| `Gender` | Enum: Unknown, Male, Female, Other |
| `Avatar` | Valid URI hoặc file path |
| `RoleName` | Max 50 chars, non-empty |
| `PermissionCode` | Format: `MODULE.ACTION` (uppercase) |
| `Slug` | Lowercase ASCII + digits + single dash (max 200) |
| `HexColor` | 6-digit CSS hex (`^#[0-9A-Fa-f]{6}$`), lowercase |
| `WebsiteUrl` | Absolute HTTP/HTTPS URL (max 1000) |
| `AreaRange` | `0 < MinSqm < MaxSqm` (inclusive bounds) |

- Value Object **immutable**: chỉ set lúc khởi tạo, validate trong constructor
- Value Object **không cho phép null** thuộc tính cốt lõi — throw `DomainException` nếu invalid

### Exceptions và mã lỗi

- Mã lỗi khai báo tập trung ở `ProjectCore.Domain/Errors/ErrorCodes.{Module}.cs`: mỗi module một lớp lồng nhau có `[ErrorRange(from, to, "Tên module")]`,
  mỗi lỗi là `ErrorDefinition(Code, Kind, "thông báo tiếng Việt {0}")`. Bảng tra cứu: `docs/error-codes.md` (sinh tự động, không sửa tay).
- Dải: 1000 Chung · 1100 Xác thực · 1200 Người dùng · 1300 Vai trò · 1400 Quyền · 2000 Danh mục · 2100 Sản phẩm · 2200 Bài viết ·
  2300 Media · 2400 Tài liệu · 2500 Banner · 2600 Video · 2700 Liên hệ · 2800 Nhập dữ liệu.
- `ErrorKind` quyết định HTTP (`Presentation.API/Errors/ErrorHttp.cs`): Validation/BusinessRule 400, NotFound 404, Conflict 409,
  Unauthorized 401, Forbidden 403, TooManyRequests 429, Internal 500.
- Exception domain (`ProjectCore.Domain/Exceptions/`) đều kế thừa `DomainException(ErrorDefinition, params args)`:
  `DomainValidationException`, `BusinessRuleException`, `ContentNotFoundException`, `SlugAlreadyExistsException`, `ContentInUseException`,
  `InvalidMediaException`, `User*Exception`, `Role*Exception`, `PermissionNotFoundException`, `InvalidLoginException`.
  Ví dụ: `throw new DomainValidationException(ErrorCodes.Common.MaxLength, "Tên danh mục", 200);`
- Thêm lỗi mới: thêm field vào đúng nhóm, mã nằm trong dải, không dùng lại mã cũ; sinh lại `docs/error-codes.md`.
  Catalog được kiểm tra khi khởi động (`ErrorCatalog.Validate()`): mã trùng/ngoài dải → API không chạy.
- Exception khác (kể cả `ArgumentNullException` dùng làm guard) → 1099, không lộ chi tiết; log tiếng Anh kèm `ErrorCode`.

**Không throw `Exception` generic** — luôn dùng exception domain cụ thể.

---

## 6. Application Layer — Quy tắc

### DependencyInjection

- File: `DependencyInjection.cs`, class `DependencyInjection`, method `AddApplication()`
- Đăng ký MediatR (`LoggingBehavior<,>`, `ValidationBehavior<,>`), FluentValidation validators và các helper dùng chung

### Interfaces (port) đặt ở Domain & Application

- `Domain/Abstractions/IUnitOfWork` — `SaveChangesAsync`, `BeginTransactionAsync`, `CommitAsync`, `RollbackAsync`
- `Application/Abstractions/Authentication/IJwtTokenService` — tạo & kiểm tra JWT access token
- `Application/Abstractions/Clock/IDateTimeProvider` — abstraction thời gian UTC (`DateTimeProvider` ở Infrastructure)
- `Application/Interfaces/IPermissionQueryRepository` — `GetPermissionsByUserIdAsync(userId)`
- `Application/Interfaces/IMediaUrlResolver` — resolve đường dẫn media sang public URL (local/R2)
- `Application/Interfaces/IDatabaseMigrator` — chạy EF Core migration khi startup
- `Application/Common/Security/IPasswordHasher` — `Hash(password)`, `Verify(hashedPassword, plainPassword)`
- `IPermissionScanner` — `Scan()` → `IEnumerable<PermissionScanResult>` (**TODO:** nên chuyển sang Presentation layer)

### DTOs

- `UserDto` và `RoleDto` kế thừa `DomainDto` (Status, CreatedBy, CreatedDate, UpdatedBy, UpdatedDate)
- **Không** trả Entity ra ngoài Application layer — luôn map sang DTO
- Mapper: static class `UserMapper.ToDto()`, `RoleMapper.ToDto()`

### PagedResult\<T\>

```csharp
new PagedResult<T>(items, totalCount, pageIndex, pageSize)
// Properties: Items, TotalCount, PageIndex, PageSize, TotalPages, HasPreviousPage, HasNextPage
```

---

## 7. Infrastructure Layer — Quy tắc

### DependencyInjection

- File: `DependencyInjection.cs`, method `AddInfrastructure(IConfiguration, contentRootPath)` được tách gọn theo trách nhiệm: `AddPersistence`, `AddAuthentication`, `AddAuthorization`, `AddMailing`, `AddContentServices`, `AddFileStorage`, `AddBootstrapOptions`, `AddHealthChecks` (`PostgresHealthCheck` → `GET /health`)
- Interceptors EF Core: `AuditSaveChangesInterceptor` + `DomainEventDispatchInterceptor`

### Repository pattern

- Interface ở Domain (`IUserRepository`, `IRoleRepository`, `IPermissionRepository`)
- Implementation ở Infrastructure (`Repositories/`)
- Repository **không** trả `IQueryable` ra ngoài
- Pagination: method `GetDataAsync(SearchBase, CancellationToken)` → `(IEnumerable<T>, int totalCount)`

### EF Core

- `ApplicationDbContext`: DbSet cho User, UserRole, Role, Permission, RolePermission
- Entity configurations: `Persistence/Configurations/` (Fluent API)
- Migrations: `Persistence/Migrations/`
- **Không** dùng raw SQL ngoại trừ `PermissionQueryRepository` (LINQ join phức tạp)

### Security

- Password hashing: `BCryptPasswordHasher` (BCrypt.Net-Next)
- **Không** lưu plain-text password ở bất kỳ đâu

---

## 8. Presentation.API Layer — Quy tắc

### Controllers

- Kế thừa `ControllerBase`, attribute `[ApiController]`, `[Route("api/[controller]")]`
- Hầu hết controller `[Authorize]` — Auth endpoints không có (anonymous)
- Controller chỉ làm 2 việc: nhận request → map sang Command/Query → dispatch qua `IMediator.Send()`
- **Không** nhồi business logic trong controller
- Đọc `CurrentUserId` từ JWT claims: `Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!)`

### Response format

Mọi API trả về `ApiResponse<T>` hoặc `ApiResponse`; mọi message (lỗi và thành công) bằng tiếng Việt:

```json
{
  "success": true|false,
  "data": { ... },
  "message": "...",
  "errorCode": null | 1202,
  "errors": [ { "field": "email", "code": 1007, "message": "..." } ]
}
```

- Thành công: `ApiResponse.Ok(SuccessMessages.Product.Created)` — message đặt ở `Models/Responses/SuccessMessages.cs`, không viết chuỗi trong controller.
- Lỗi do code trả trực tiếp: `ApiResponse.Fail(ErrorCodes.X.Y)` hoặc `ApiResponse.FailWith(ErrorCodes.X.Y, args)`.
- Validation (DataAnnotations): `errorCode` 1001, `errors` theo trường (camelCase). Tên trường tiếng Việt lấy từ `[Display(Name = "...")]`
  — **bắt buộc** đặt `[Display]` cho mọi thuộc tính của request model. Không viết `ErrorMessage` trên attribute
  (bị ghi đè bởi `Validation/ValidationMessages.cs`). JSON sai định dạng / sai kiểu → 1011.
- 401/403 của JWT và filter quyền, 429 của rate limit dùng cùng cấu trúc (1102/1105/1090).

### Composition Root & Middleware

- `Program.cs` (~39 dòng) chỉ làm composition root: `AddObservability()` → `AddApplication()` → `AddInfrastructure()` → `AddPresentation()` → `UsePresentationPipeline()`.
- 3 lệnh CLI (`export-error-codes`, `import-legacy`, `migrate-projects`) tách vào `Presentation.API/Cli/`; cấu hình DI/middleware/observability/bootstrap tách vào `Presentation.API/Extensions/`.
- `ExceptionMiddleware`: bắt `RequestValidationException` (FluentValidation → 400 / 1001) và `DomainException` → map HTTP status code.
- Endpoint hệ thống: `/metrics` (Prometheus) và `/health` (PostgreSQL health check).
- Thứ tự pipeline: `UseForwardedHeaders` → `UseSerilogRequestLogging` → `UseSwagger` → `UseCors` → `ExceptionMiddleware` → Static `/uploads` (nếu local) → `UseHttpsRedirection` (non-dev) → `UseAuthentication` → `UseAuthorization` → `UseRateLimiter` → `UseHttpMetrics` / `MapMetrics` / `MapHealthChecks` → `MapControllers`.

### JWT

- Access token: HS256, claims = `NameIdentifier(userId)`, `Name(userName)`, `Email`, `permission` (multi-value)
- Refresh token: 64-byte random (base64url), lưu **SHA-256 hash** trong bảng `RefreshTokens`, TTL = `JwtSettings:RefreshTokenExpirationDays`. Xoay vòng mỗi lần refresh; dùng lại token đã xoay → thu hồi mọi phiên của user. `POST /api/auth/refresh` đọc lại user + quyền từ DB (user đã xóa/khóa → 401 mã 1104); refresh token phải thuộc đúng user của access token
- Luồng tài khoản (`AuthController`, `UseCases/Auth`): register, profile, change-password, forgot/reset-password. Cấu hình `AuthFlow:*`; email qua `IEmailSender` (hàng đợi trong bộ nhớ → `EmailDispatcher` → SMTP/MailKit, cấu hình `Smtp:*`; `Smtp:Host` rỗng = chỉ log). Đổi/đặt lại mật khẩu thu hồi mọi refresh token.

### Phân quyền

- Quyền = `{CONTROLLER}.{ACTION}` sinh tự động (`ApiPermissionScanner`), đồng bộ vào DB mỗi lần khởi động kèm tên tiếng Việt.
- **Thêm controller/action mới:** khai báo tên tiếng Việt (và quyền phụ thuộc nếu có) trong `ProjectCore.Application/Common/Security/PermissionCatalog.cs` — unit test `Every_scanned_permission_has_a_Vietnamese_name` sẽ fail nếu thiếu.
- Vai trò ADMIN (tên từ cấu hình) luôn toàn quyền, khóa sửa/xóa (`AdminRoleRules`); phải còn ≥ 1 user ADMIN. EDITOR chỉ seed khi khởi tạo DB mới.

---

## 9. Naming Conventions

| Thành phần | Quy tắc | Ví dụ |
|------------|---------|--------|
| Namespace | PascalCase | `ProjectCore.Application.UseCases.Users` |
| Class | PascalCase | `CreateUserHandler`, `UserRepository` |
| Interface | `I` + PascalCase | `IUserRepository`, `IUnitOfWork` |
| Method | PascalCase + động từ | `GetByIdAsync()`, `SaveChangesAsync()` |
| Private field | `_` + camelCase | `_userRepository`, `_unitOfWork` |
| Async method | hậu tố `Async` | `HandleAsync`, `GetAllAsync` |
| Command | `{UseCase}Command` | `CreateUserCommand` |
| Query | `{UseCase}Query` | `GetUserByIdQuery` |
| Handler | `{UseCase}Handler` | `CreateUserHandler` |
| DTO | `{Entity}Dto` | `UserDto`, `RoleDto` |
| Request model | `{UseCase}Request` | `CreateUserRequest` |

---

## 10. Coding Conventions (C# / .NET)

- **Nullable**: `#nullable enable` cấp project (đã bật). Dùng `ArgumentNullException.ThrowIfNull(x)` tại entry public API
- **Async**: mọi method async công khai nhận `CancellationToken` và truyền xuống EF/repo
- **Async void**: không dùng ngoại trừ event handler
- **ImplicitUsings**: đã bật — **không** thêm `using System;`, `using System.Collections.Generic;`, etc. thừa
- **File-scoped namespace**: ưu tiên dùng `namespace X;` (giảm indent)
- **sealed**: Handler, Command, Query nên là `sealed class`
- **Record**: dùng cho DTO nhỏ, response models, value mang dữ liệu thuần
- **String interpolation logging**: `_logger.LogInformation("User {UserId} created", userId)` — không nối chuỗi

---

## 11. Các vấn đề đã biết (Known Issues / TODOs)

| # | Mức độ | Vị trí | Vấn đề |
|---|--------|--------|---------|
| 1 | 🟠 High | `IPermissionScanner` | Đặt ở Application nhưng là Presentation concern — cân nhắc chuyển sang Presentation layer |
| 2 | 🟡 Medium | `UserNotFoundException` | Không truyền userId vào message — chưa nhất quán với `RoleNotFoundException(id)` |
| 3 | 🟢 Low | Architecture Guard | Mọi quy tắc tầng & DDD cốt lõi được bảo vệ tự động bởi `ProjectCore.Tests/Architecture/ArchitectureTests.cs` |

---

## 12. Quy trình thêm Use Case mới

1. **Domain** (nếu cần): thêm method vào Entity hoặc interface Repository
2. **Application**: tạo folder `UseCases/{Domain}/{Commands|Queries}/{UseCaseName}/`
   - `{UseCase}Command.cs` implement `ICommand` / `ICommand<TResponse>` (hoặc `{UseCase}Query.cs` implement `IQuery<TResponse>`)
   - `{UseCase}Handler.cs` implement `ICommandHandler<...>` (hoặc `IQueryHandler<...>`)
   - `{UseCase}CommandValidator.cs` (khuyến nghị) kế thừa `AbstractValidator<TCommand>` để `ValidationBehavior` tự động kiểm tra
3. **Infrastructure** (nếu cần): thêm method vào Repository implementation
4. **Presentation.API**: thêm action vào Controller, tạo Request model nếu cần, map sang Command/Query
5. **Không** cần đăng ký thủ công — MediatR auto-scan assembly

---

## 13. Environment Variables

| Biến | Bắt buộc | Mô tả |
|------|----------|-------|
| `ADMIN_USERNAME` | ✅ | Username của admin seed |
| `ADMIN_EMAIL` | ✅ | Email của admin seed |
| `ADMIN_PASSWORD` | ✅ | Password của admin seed |
| `ADMIN_FULLNAME` | ❌ | Full name của admin seed |
| `ADMIN_ROLE_NAME` | ❌ | Tên role admin (default: `ADMIN`) |
| `ADMIN_ROLE_DESCRIPTION` | ❌ | Mô tả role admin |
| `Smtp__Host`, `Smtp__Port`, `Smtp__UserName`, `Smtp__Password`, `Smtp__FromEmail` | ❌ | SMTP gửi email (Host rỗng = không gửi, chỉ log) |
| `AuthFlow__ResetPasswordUrl` | ❌ | Trang FE nhận `?token=` để đặt lại mật khẩu |
| `AuthFlow__RegistrationEnabled`, `AuthFlow__DefaultRoleName` | ❌ | Bật/tắt tự đăng ký, role mặc định (`USER`) |

Có thể đặt trong file `.env` ở root project (DotNetEnv load lúc startup).

---

## 14. appsettings.json cần thiết

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=127.0.0.1;Port=5432;Database=htc_group;Username=...;Password=..."
  },
  "JwtSettings": {
    "SecretKey": "...",
    "Issuer": "ProjectCore",
    "Audience": "ProjectCore",
    "AccessTokenExpirationMinutes": 60
  },
  "AdminSeed": {
    "UserName": "admin",
    "Email": "admin@example.com",
    "Password": "Admin@123",
    "FullName": "System Administrator"
  },
  "AdminRole": {
    "Name": "ADMIN",
    "Description": "System Administrator Role"
  }
}
```
