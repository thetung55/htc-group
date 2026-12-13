# Audit Log Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add full-stack Audit Logging (EF Core `SaveChangesInterceptor` + Auth event hooks + PostgreSQL `AuditLogs` table + Admin API + Next.js `/admin/audit-logs` UI with Before/After diff viewer) for all authenticated user operations.

**Architecture:** Hybrid Approach A — `AuditSaveChangesInterceptor` attached to `ApplicationDbContext` captures entity `Create`/`Update`/`Delete` (including soft-delete) with `OldValues`/`NewValues`/`ChangedColumns` in the same DB transaction whenever `ICurrentUserContext.IsAuthenticated` is true, while `IAuditLogger` records explicit Auth events (`Login`, `LoginFailed`, `Logout`, `ChangePassword`, `ResetPassword`). Admin API (`AuditLogsController`) exposes paginated filtered listing and detail (with sibling `TraceId` grouping) guarded by auto-scanned permissions `AUDITLOGS.GETALL` and `AUDITLOGS.GETBYID`, consumed by `/admin/audit-logs`.

**Tech Stack:** .NET 9, EF Core 9 + Npgsql (PostgreSQL 16 `jsonb`), MediatR, xUnit + Testcontainers PostgreSQL, Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-11-audit-log-design.md`

## Global Constraints

- Only log authenticated user operations (plus `LoginFailed` security events); skip anonymous public actions, `GET` requests, and startup seeding/CLI jobs.
- Never persist secrets (`PasswordHash`, `TokenHash`, `SecurityStamp`, `SecretKey`) or technical token tables (`RefreshToken`, `PasswordResetToken`, `AuditLog`).
- Truncate individual JSON string field values exceeding 32,768 chars with suffix `"... [truncated, original length: {len} chars]"`.
- Soft-delete (`DomainEntity.Status`: `Active -> Deleted`) must be recorded as `AuditAction.Delete`.
- All timestamps stored as UTC (`timestamptz`); UI renders in local time.
- No auto-retention job and no CSV/Excel export in this iteration.

## Review Focus

- `LoginFailed` must still persist an `AuditLog` row even though `LoginUserHandler` throws `InvalidLoginException` (must not be lost when no outer `SaveChanges` commits).
- Updating a `User`'s password (`ChangePassword` / `ResetPassword`) must NOT produce a spurious `Update` audit row containing `PasswordHash` or empty `ChangedColumns`.
- Owned Value Objects (`UserName`, `Email`, `FullName`, `Slug`, `LocalizedField`) edited on an entity must be merged into the owner entity's `OldValues`/`NewValues`/`ChangedColumns` rather than emitted as orphan audit rows.
- `AuditSaveChangesInterceptor` must never recurse when saving newly added `AuditLog` rows (and must handle both `Guid` and `int` keys).
- Invalid query parameters on `GET /api/admin/audit-logs` (out-of-range `page`/`pageSize`, invalid `action` enum, `fromDate > toDate`) must degrade safely (clamp page/pageSize, ignore invalid action or return empty) without throwing 500.

---

### Task 1: Domain Entity, EF Core Configuration, Migration & `ICurrentUserContext`

**Files:**
- Create: `ProjectCore/ProjectCore.Domain/Enums/AuditAction.cs`
- Create: `ProjectCore/ProjectCore.Domain/Entities/Audit/AuditLog.cs`
- Create: `ProjectCore/ProjectCore.Application/Interfaces/ICurrentUserContext.cs`
- Create: `ProjectCore/ProjectCore.Infrastructure/Persistence/AuditConfigurations.cs`
- Create: `ProjectCore/ProjectCore.Presentation.API/Security/HttpCurrentUserContext.cs`
- Modify: `ProjectCore/ProjectCore.Infrastructure/Persistence/ApplicationDbContext.cs`
- Modify: `ProjectCore/ProjectCore.Presentation.API/Program.cs`
- Create: `ProjectCore/ProjectCore.Infrastructure/Migrations/*_AddAuditLogs.cs`

**Interfaces:**
- Produces:
  - `ProjectCore.Domain.Enums.AuditAction` (`Create, Update, Delete, Login, LoginFailed, Logout, ChangePassword, ResetPassword`)
  - `ProjectCore.Domain.Entities.Audit.AuditLog` with factory `AuditLog.Create(...)`
  - `ProjectCore.Application.Interfaces.ICurrentUserContext` (`IsAuthenticated`, `UserId`, `UserName`, `IpAddress`, `UserAgent`, `RequestPath`, `HttpMethod`, `TraceId`)
  - `ApplicationDbContext.AuditLogs` (`DbSet<AuditLog>`)

- [ ] **Step 1:** Create `AuditAction` enum and immutable `AuditLog` entity with `AuditLog.Create(...)` factory enforcing column length caps (`UserAgent` <= 512, `RequestPath` <= 512, `IpAddress` <= 64, `TraceId` <= 128).
- [ ] **Step 2:** Create `ICurrentUserContext` in `ProjectCore.Application/Interfaces` and `HttpCurrentUserContext` in `ProjectCore.Presentation.API/Security`; register `AddHttpContextAccessor()` and `AddScoped<ICurrentUserContext, HttpCurrentUserContext>()` in `Program.cs`.
- [ ] **Step 3:** Add `DbSet<AuditLog> AuditLogs` to `ApplicationDbContext` and `AuditLogConfiguration` (`IEntityTypeConfiguration<AuditLog>`) mapping `OldValues`, `NewValues`, `ChangedColumns` to `jsonb`, `Action` as string (`varchar(32)`), and indexes on `(CreatedAt)`, `(UserId, CreatedAt)`, `(EntityName, EntityId)`, `(Action, CreatedAt)`, `(TraceId)`.
- [ ] **Step 4:** Generate EF Core migration `AddAuditLogs` via `dotnet ef migrations add AddAuditLogs` and verify `dotnet build ProjectCore/ProjectCore.sln` succeeds.

---

### Task 2: `AuditSaveChangesInterceptor` (CRUD + Soft-Delete + Owned VOs + Redaction)

**Files:**
- Create: `ProjectCore/ProjectCore.Infrastructure/Persistence/Interceptors/AuditSaveChangesInterceptor.cs`
- Modify: `ProjectCore/ProjectCore.Infrastructure/DependencyInjection.cs`
- Test: `ProjectCore/ProjectCore.Tests/Audit/AuditSaveChangesInterceptorTests.cs`

**Interfaces:**
- Consumes: `ICurrentUserContext`, `AuditLog`, `AuditAction`, `DomainEntity<T>`
- Produces: `AuditSaveChangesInterceptor` registered as Scoped and wired via `options.AddInterceptors(sp.GetRequiredService<AuditSaveChangesInterceptor>())` in `AddDbContext<ApplicationDbContext>` (resolving `ICurrentUserContext` safely via optional DI `sp.GetService<ICurrentUserContext>()` so CLI/non-web hosts still work).

- [ ] **Step 1:** Implement `AuditSaveChangesInterceptor : SaveChangesInterceptor`:
  - Skip when `currentUser?.IsAuthenticated != true`.
  - Ignore `AuditLog`, `RefreshToken`, `PasswordResetToken`.
  - Redact/skip properties `PasswordHash`, `TokenHash`, `SecurityStamp`, `SecretKey`.
  - Merge Owned Value Object entries (`entry.Metadata.IsOwned()`) into their owner entity's `OldValues`/`NewValues`/`ChangedColumns` (flatten single-property `Value` VOs like `UserName.Value` -> `UserName`).
  - Detect soft-delete (`Status` changing from `Active` to `Deleted`) -> `AuditAction.Delete`.
  - Skip `Modified` entries where no non-metadata properties changed (e.g. only `PasswordHash` + `UpdatedDate`/`UpdatedBy` changed).
  - Truncate any string value > 32,768 chars with `"... [truncated, original length: {len} chars]"`.
  - Support entities with DB-generated keys (`int` identity) by capturing temporary entries in `SavingChangesAsync` and updating `EntityId` / persisting in `SavedChangesAsync` (guarded against recursion).
- [ ] **Step 2:** Wire `AuditSaveChangesInterceptor` in `DependencyInjection.cs`.
- [ ] **Step 3:** Write `AuditSaveChangesInterceptorTests` covering: Create, Update (partial diff only), Soft-Delete, Owned Value Objects (`UserName`, `Email`, `LocalizedField`), `PasswordHash` redaction & no-op skip, `RefreshToken` ignore, anonymous skip (`IsAuthenticated == false`), and > 32 KB truncation.
- [ ] **Step 4:** Run `dotnet test ProjectCore/ProjectCore.Tests --filter AuditSaveChangesInterceptorTests` and verify all pass.

---

### Task 3: `IAuditLogger` & Auth Event Hooks

**Files:**
- Create: `ProjectCore/ProjectCore.Application/Interfaces/IAuditLogger.cs`
- Create: `ProjectCore/ProjectCore.Infrastructure/Services/AuditLogger.cs`
- Modify: `ProjectCore/ProjectCore.Infrastructure/DependencyInjection.cs`
- Modify: `ProjectCore/ProjectCore.Application/UseCases/Users/Commands/Login/LoginUserHandler.cs`
- Modify: `ProjectCore/ProjectCore.Presentation.API/Controllers/AuthController.cs`
- Modify: `ProjectCore/ProjectCore.Application/UseCases/Auth/Commands/ChangePassword/ChangePasswordHandler.cs`
- Modify: `ProjectCore/ProjectCore.Application/UseCases/Auth/Commands/ResetPassword/ResetPasswordHandler.cs`
- Modify: `ProjectCore/ProjectCore.Tests/Auth/Handlers/AuthFakes.cs` (and any affected unit tests)

**Interfaces:**
- Consumes: `AuditLog`, `AuditAction`, `ICurrentUserContext`, `ApplicationDbContext`
- Produces: `IAuditLogger.LogAuthEventAsync(AuditAction action, Guid? userId, string? userName, object? metadata = null, CancellationToken cancellationToken = default)`

- [ ] **Step 1:** Create `IAuditLogger` and `AuditLogger` (adds `AuditLog` with `EntityName = "Auth"`, `EntityId = userId?.ToString()`, `NewValues = serialized metadata`, context fields from `ICurrentUserContext`, and persists immediately via `SaveChangesAsync` without triggering interceptor recursion).
- [ ] **Step 2:** Register `IAuditLogger` -> `AuditLogger` in `DependencyInjection.cs`.
- [ ] **Step 3:** Hook `IAuditLogger` into:
  - `LoginUserHandler`: log `AuditAction.Login` on success, `AuditAction.LoginFailed` (with `user?.Id`, `command.UserNameOrEmail`, `{ reason = "InvalidCredentials" }`) before throwing `InvalidLoginException`.
  - `AuthController.Logout`: log `AuditAction.Logout` with `CurrentUserId` and `User.Identity?.Name`.
  - `ChangePasswordHandler`: log `AuditAction.ChangePassword` after password update succeeds.
  - `ResetPasswordHandler`: log `AuditAction.ResetPassword` after password reset succeeds.
- [ ] **Step 4:** Update existing unit test constructors (`PasswordHandlersTests`, etc.) with a `NullAuditLogger` fake if needed and run `dotnet test ProjectCore/ProjectCore.Tests --filter Auth` to confirm all pass.

---

### Task 4: Audit Log Query Use Cases, Admin API Controller & Integration Tests

**Files:**
- Create: `ProjectCore/ProjectCore.Domain/Interfaces/AuditRepository/IAuditLogRepository.cs`
- Create: `ProjectCore/ProjectCore.Infrastructure/Repositories/AuditLogRepository.cs`
- Create: `ProjectCore/ProjectCore.Application/Dtos/Audit/AuditLogDtos.cs`
- Create: `ProjectCore/ProjectCore.Application/UseCases/AuditLogs/Queries/GetAuditLogs/GetAuditLogsQuery.cs`
- Create: `ProjectCore/ProjectCore.Application/UseCases/AuditLogs/Queries/GetAuditLogs/GetAuditLogsHandler.cs`
- Create: `ProjectCore/ProjectCore.Application/UseCases/AuditLogs/Queries/GetAuditLogById/GetAuditLogByIdQuery.cs`
- Create: `ProjectCore/ProjectCore.Application/UseCases/AuditLogs/Queries/GetAuditLogById/GetAuditLogByIdHandler.cs`
- Create: `ProjectCore/ProjectCore.Presentation.API/Controllers/Admin/AuditLogsController.cs`
- Modify: `ProjectCore/ProjectCore.Infrastructure/DependencyInjection.cs`
- Test: `ProjectCore/ProjectCore.Tests/Audit/AuditLogsApiTests.cs`

**Interfaces:**
- Produces:
  - `GET /api/admin/audit-logs?page=1&pageSize=20&userId=&action=&entityName=&entityId=&traceId=&fromDate=&toDate=&keyword=` -> `ApiResponse<AuditLogListResponse>` (`items`, `totalCount`, `page`, `pageSize`, `entityNames`) — Permission `AUDITLOGS.GETALL`
  - `GET /api/admin/audit-logs/{id:guid}` -> `ApiResponse<AuditLogDetailDto>` (includes `oldValues`, `newValues`, `changedColumns`, `relatedLogs` sharing `traceId`) — Permission `AUDITLOGS.GETBYID`

- [ ] **Step 1:** Implement `IAuditLogRepository` and `AuditLogRepository` (AsNoTracking, safe pagination clamping `page >= 1`, `pageSize` 1..100, filtering by `UserId`, `Action`, `EntityName`, `EntityId`, `TraceId`, `FromDate`, `ToDate`, `Keyword` using `EF.Functions.ILike`, plus `GetDistinctEntityNamesAsync` and `GetByTraceIdAsync`).
- [ ] **Step 2:** Implement `GetAuditLogsQuery`/`Handler` and `GetAuditLogByIdQuery`/`Handler` (throwing `NotFoundException` if not found).
- [ ] **Step 3:** Create `AuditLogsController : AdminControllerBase` at `api/admin/audit-logs` with `GetAll` and `GetById`.
- [ ] **Step 4:** Write integration tests in `ProjectCore.Tests/Audit/AuditLogsApiTests.cs` using `AuthApiFactory` (real PostgreSQL container) verifying:
  - Login + LoginFailed + Logout + ChangePassword produce audit rows with no password leaked.
  - Admin Create/Update/Delete on a resource (e.g., Banner or ProductCategory) produces audit rows with accurate `OldValues`/`NewValues`/`ChangedColumns` and `TraceId`.
  - `GET /api/admin/audit-logs` filtering & `GET /api/admin/audit-logs/{id}` detail + `403` for user without `AUDITLOGS.GETALL`.
- [ ] **Step 5:** Run `dotnet test ProjectCore/ProjectCore.Tests` and verify all tests pass.

---

### Task 5: Frontend Admin UI (`/admin/audit-logs`) + Diff Viewer + Tests

**Files:**
- Modify: `fe_nextjs/lib/permissions.ts`
- Modify: `fe_nextjs/components/layout/sidebar.tsx`
- Create: `fe_nextjs/services/audit-log.service.ts`
- Create: `fe_nextjs/components/admin/audit-diff-drawer.tsx`
- Create: `fe_nextjs/app/(backoffice)/admin/audit-logs/page.tsx`
- Test: `fe_nextjs/__tests__/admin/audit-logs.test.tsx`

**Interfaces:**
- Consumes: `GET /api/admin/audit-logs`, `GET /api/admin/audit-logs/{id}`
- Produces:
  - `P.auditLogs = { list: "AUDITLOGS.GETALL", detail: "AUDITLOGS.GETBYID" }`
  - Sidebar item `"Nhật ký hoạt động"` at `/admin/audit-logs/`
  - Admin page `/admin/audit-logs` with filters (keyword, action, entityName, fromDate, toDate), paginated table, and slide-over Diff Drawer showing Old vs New values + related logs by `TraceId`.

- [ ] **Step 1:** Add `P.auditLogs` to `fe_nextjs/lib/permissions.ts` and add `"Nhật ký hoạt động"` nav item to `fe_nextjs/components/layout/sidebar.tsx`.
- [ ] **Step 2:** Create `fe_nextjs/services/audit-log.service.ts` with typed DTOs (`AuditLogItem`, `AuditLogDetail`, `AuditLogListResult`, `AuditLogQuery`) using existing `api` client.
- [ ] **Step 3:** Create `fe_nextjs/components/admin/audit-diff-drawer.tsx` rendering metadata (timestamp, user, action badge, entity, IP, User-Agent, path, traceId), side-by-side Old/New diff table for `Update` (or single snapshot table for `Create`/`Delete`), and clickable sibling logs sharing `TraceId`.
- [ ] **Step 4:** Create `fe_nextjs/app/(backoffice)/admin/audit-logs/page.tsx` following existing admin console styling (`admin-theme`, dark obsidian cyan palette, `RequirePermission` / `useCan`).
- [ ] **Step 5:** Write `fe_nextjs/__tests__/admin/audit-logs.test.tsx` testing table render, action/keyword filter trigger, and opening the Before/After diff drawer with old & new values visible.
- [ ] **Step 6:** Run `npm test`, `npm run lint`, `npx tsc --noEmit`, and `npm run build` in `fe_nextjs`.

---

### Task 6: Final End-to-End Verification

- [ ] **Step 1:** Run full backend test suite: `dotnet test ProjectCore/ProjectCore.sln`.
- [ ] **Step 2:** Run full frontend checks: `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`.
- [ ] **Step 3:** Review `git status` and `git diff --stat` to ensure no unintended files or leaked secrets.
