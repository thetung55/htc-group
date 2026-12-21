# Tài liệu Triển khai (Deployment Guide) — HTC Group

Tài liệu này ghi nhận toàn bộ kiến trúc, cấu hình và quy trình triển khai hệ thống **HTC Group** trên 4 nền tảng cloud (đều hỗ trợ gói miễn phí):

| Thành phần | Công nghệ | Nền tảng | Ghi chú |
|---|---|---|---|
| **Frontend** | Next.js 16 (App Router) | **Vercel** | Root Directory: `fe_nextjs` |
| **Backend** | ASP.NET Core 9 + EF Core 9 (Docker) | **Render** | Root Directory: `ProjectCore` |
| **Database** | PostgreSQL 16 (`citext`) | **Neon** | Database: `htc-group` (`ap-southeast-1`) |
| **Media / File** | S3-compatible Object Storage | **Cloudflare R2** | Bucket: `htc-uploads` (ảnh, video, file tải về) |

> **Bảo mật:** Tài liệu này **không chứa secret** (mật khẩu DB, R2 Access/Secret Key, JWT Secret, mật khẩu Admin). Các giá trị bí mật được quản lý trực tiếp trong phần **Environment Variables** của từng nền tảng (và trong `appsettings.Development.json` khi chạy local — đã được `.gitignore`).

---

## 1. Kiến trúc tổng quan

```mermaid
flowchart LR
  User["Trình duyệt người dùng"] --> FE["Frontend (Vercel)<br/>Next.js 16"]
  User -->|"Tải trực tiếp ảnh / video / PDF"| R2["Cloudflare R2 (CDN)<br/>bucket: htc-uploads"]
  FE -->|"HTTPS API (/api/*)"| BE["Backend (Render)<br/>ASP.NET Core 9 (Docker)"]
  BE -->|"Npgsql + SSL (DATABASE_URL)"| DB[("PostgreSQL (Neon)<br/>htc-group")]
  BE -->|"AWSSDK.S3 (Upload / Delete)"| R2
```

---

## 2. Cloudflare R2 (Lưu trữ ảnh, video, tài liệu)

### Thông tin cấu hình
- **Bucket name:** `htc-uploads`
- **Public Development URL:** `https://pub-671a0c772edf44649d24a2e161f7377f.r2.dev`
- **S3 API Endpoint:** `https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com`
- **Quyền API Token:** `Object Read & Write` trên bucket `htc-uploads`
- **Cấu trúc thư mục trong bucket:** giữ nguyên dạng `YYYY/MM/<tên-file>` (ví dụ `2025/12/1-34.webp`).

### Cách Backend tích hợp
- Code triển khai: `ProjectCore/ProjectCore.Infrastructure/Services/S3FileStorage.cs` (dùng `AWSSDK.S3`, đã tắt `DisablePayloadSigning` và `DisableDefaultChecksumValidation` theo yêu cầu của Cloudflare R2).
- Khi `Storage:Provider = "R2"` (hoặc env `STORAGE_PROVIDER=R2`):
  - Mọi file upload mới qua Admin (`POST /api/admin/media`) được ghi thẳng lên R2 với `Cache-Control: public, max-age=2592000`.
  - `MediaRules.ToPublicUrl(...)` tự động trả URL công khai `https://pub-671a0c772edf44649d24a2e161f7377f.r2.dev/<StoragePath>`.
  - Mọi request tới đường dẫn cũ `/uploads/{path}` trên BE được tự động `302 Redirect` sang `PublicBaseUrl` trên R2 CDN.
- Khi `Storage:Provider = "Local"` (mặc định nếu không cấu hình R2): fallback về `LocalFileStorage` lưu ở `ProjectCore.Presentation.API/uploads/`.

### Lưu ý CORS trên R2
Trong **Cloudflare Dashboard → R2 → `htc-uploads` → Settings → CORS Policy**, đảm bảo cho phép domain Frontend trên Vercel và `http://localhost:3000`.

---

## 3. Neon (PostgreSQL Database)

### Thông tin cấu hình
- **Nền tảng:** [console.neon.tech](https://console.neon.tech)
- **Region:** `ap-southeast-1` (Singapore)
- **Database:** `htc-group`
- **Chuỗi kết nối:** dạng `postgresql://<user>:<password>@<host>.neon.tech/htc-group?sslmode=require&channel_binding=require`

### Cách Backend kết nối & Migration
- Code đọc chuỗi kết nối: `ProjectCore/ProjectCore.Infrastructure/Persistence/PostgresConnectionString.cs`.
  - Ưu tiên biến môi trường **`DATABASE_URL`** (tự parse `sslmode=require`, `channel_binding=require` sang Npgsql).
  - Fallback sang `ConnectionStrings:DefaultConnection` (dạng `Host=...;Port=...;Database=...`).
- **Auto-migration:** khi `DatabaseMigration:RunOnStartup = true` (env `DatabaseMigration__RunOnStartup=true`), BE tự chạy `db.Database.MigrateAsync()` lúc khởi động (tạo đủ 20 bảng + extension `citext` cho so sánh không phân biệt hoa/thường ở `Users.UserName`, `Users.Email`, `Roles.Name`).
- **Admin seed:** ngay sau migration, `SeedDataHandler` tự đồng bộ 61 permissions từ các Controller, tạo role `ADMIN` (full 61 quyền), role `EDITOR` (24 quyền) và tài khoản `admin`.
- **Lưu ý Direct vs Pooled URL:** Nếu chạy DDL migration mới bị lỗi lock/timeout qua hostname `-pooler`, hãy tạm dùng **Direct connection string** (không có `-pooler`) trên Neon.

---

## 4. Render (Backend ASP.NET Core 9)

### Cấu hình Web Service trên Render
- **Nền tảng:** [dashboard.render.com](https://dashboard.render.com)
- **Loại dịch vụ:** Web Service
- **Runtime:** `Docker` (dùng `ProjectCore/Dockerfile`)
- **Root Directory:** `ProjectCore`
- **Region:** Singapore (cùng khu vực với Neon)

### Environment Variables bắt buộc trên Render

```env
# Runtime & Port (khớp với Dockerfile đang mở cổng 8080)
ASPNETCORE_ENVIRONMENT=Production
PORT=8080

# Database (Neon)
DATABASE_URL=postgresql://<user>:<password>@<host>.neon.tech/htc-group?sslmode=require&channel_binding=require
DatabaseMigration__RunOnStartup=true

# JWT (SecretKey >= 32 ký tự)
JwtSettings__SecretKey=<JWT_SECRET_KEY_AT_LEAST_32_CHARS>
JwtSettings__Issuer=ProjectCore.API
JwtSettings__Audience=ProjectCore.Client
JwtSettings__AccessTokenExpirationMinutes=15
JwtSettings__RefreshTokenExpirationDays=7

# Admin Seed
AdminSeed__UserName=admin
AdminSeed__Email=admin@htc-group.vn
AdminSeed__Password=<STRONG_ADMIN_PASSWORD>
AdminSeed__FullName=System Administrator
AdminRole__Name=ADMIN
AdminRole__Description=System administrator role

# Cloudflare R2
STORAGE_PROVIDER=R2
R2_ACCOUNT_ID=<CLOUDFLARE_ACCOUNT_ID>
R2_BUCKET_NAME=htc-uploads
R2_ACCESS_KEY_ID=<R2_ACCESS_KEY_ID>
R2_SECRET_ACCESS_KEY=<R2_SECRET_ACCESS_KEY>
R2_PUBLIC_BASE_URL=https://pub-671a0c772edf44649d24a2e161f7377f.r2.dev

# CORS (domain Frontend trên Vercel, KHÔNG có dấu / ở cuối)
Cors__AllowedOrigins__0=https://<your-project>.vercel.app
Cors__AllowedOrigins__1=http://localhost:3000
```

> **Lưu ý:** Vì `appsettings.json` nằm trong `.gitignore`, tất cả cấu hình `JwtSettings__*` và `AdminRole__*` ở trên đều cần khai báo trên Render.

### Endpoint kiểm tra nhanh sau deploy
- Public products: `GET https://<render-service>.onrender.com/api/public/products?pageSize=5`
- OpenAPI spec: `GET https://<render-service>.onrender.com/swagger/v1/swagger.json`
- Metrics: `GET https://<render-service>.onrender.com/metrics`

---

## 5. Vercel (Frontend Next.js 16)

### Cấu hình Project trên Vercel
- **Nền tảng:** [vercel.com](https://vercel.com)
- **Framework Preset:** `Next.js`
- **Root Directory:** `fe_nextjs`
- **Build Command:** mặc định `npm run build` *(nếu gặp lỗi Turbopack tải Google Fonts trên Vercel, đổi sang `npx next build --webpack`)*

### Environment Variables trên Vercel

| Key | Giá trị | Lưu ý |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `https://<render-service>.onrender.com` | Bắt buộc có `https://`, không có `/` ở cuối |
| `NEXT_PUBLIC_SITE_URL` | `https://<your-project>.vercel.app` | Bắt buộc có `https://`, không có `/` ở cuối (dùng cho `metadataBase`, `sitemap.xml`, `robots.txt`) |

### Cơ chế Rewrite trong `fe_nextjs/next.config.ts`
- `/api/:path*` → `${NEXT_PUBLIC_API_URL}/api/:path*`
- `/uploads/:path*` → `${NEXT_PUBLIC_API_URL}/uploads/:path*` (BE sẽ redirect `302` sang R2 CDN).

---

## 6. Nạp dữ liệu cũ (`data-export`) vào DB mới

Nếu cần dựng lại DB mới (Neon mới hoặc DB local mới), **không chỉnh sửa** các file trong `reverse-engineering/t-design/data-export/` — chỉ cần chạy lệnh CLI `import-legacy` từ máy local (với `appsettings.Development.json` đang bật `Storage:Provider = "R2"`):

```powershell
$env:ASPNETCORE_ENVIRONMENT = "Development"
$env:DATABASE_URL = "postgresql://<user>:<password>@<host>.neon.tech/<dbname>?sslmode=require&channel_binding=require"
cd E:\Outsource\htc_group\dotNetCore_API\ProjectCore\ProjectCore.Presentation.API
dotnet run -- import-legacy --source "E:/Outsource/htc_group/dotNetCore_API/reverse-engineering/t-design/data-export"
```

- Lệnh **an toàn khi chạy lại nhiều lần** (tự bỏ qua bản ghi đã có theo `LegacyId` / `SourceUrl` và không đụng tới bảng `Users`/`Roles`/`Permissions`).
- Các file đã có sẵn trên bucket `htc-uploads` (khớp kích thước) sẽ được tái sử dụng, không upload lại.
- Số lượng dữ liệu chuẩn sau import: **656** Media, **5** Product categories, **58** Products, **5** Post categories, **46** Posts, **6** Download categories, **10** Download files, **2** Banners, **4** Videos.

---

## 7. Xử lý sự cố thường gặp

| Triệu chứng | Nguyên nhân | Cách khắc phục |
|---|---|---|
| Vercel build lỗi `TypeError: Invalid URL` (`ERR_INVALID_URL`) ở `/_not-found` | `NEXT_PUBLIC_SITE_URL` thiếu `https://`, trống, hoặc có ký tự lạ | Sửa `NEXT_PUBLIC_SITE_URL=https://<domain>.vercel.app` trên Vercel → **Redeploy** |
| Vercel build lỗi `[next]/internal/font/google/... module-not-found` | Lỗi mạng/cache của Turbopack Next.js 16 khi tải Google Fonts | **Redeploy** và bỏ chọn **Use existing Build Cache**; nếu vẫn bị, đặt Build Command là `npx next build --webpack` |
| Gọi API từ FE bị lỗi CORS | `Cors__AllowedOrigins__0` trên Render chưa khớp domain Vercel hoặc dư dấu `/` ở cuối | Cập nhật chính xác `https://<domain>.vercel.app` trên Render và restart service |
| Request đầu tiên chậm 30–50 giây | Render Web Service gói Free tự ngủ đông sau 15 phút không có traffic | Chờ ~40s cho container khởi động lại, hoặc nâng gói trả phí / thiết lập ping định kỳ |
| Ảnh không hiển thị khi mở URL R2 | Nhầm `R2_PUBLIC_BASE_URL` sang S3 Endpoint (`*.r2.cloudflarestorage.com`) | Đổi `R2_PUBLIC_BASE_URL` sang Public Development URL (`https://pub-...r2.dev`) hoặc Custom Domain |

---

## 8. CI/CD (GitHub Actions: Staging trên Render & Vercel / Production trên Ubuntu VPS)

### Chiến lược tách nhánh
| Nhánh | Môi trường | Nền tảng | Cơ chế CD |
|---|---|---|---|
| `staging` | **Staging** | **Vercel (FE) + Render (BE)** | Auto-Deploy theo Git branch trên Vercel & Render |
| `develop` | **Production (VPS)** | **Ubuntu VPS (Docker Compose + Caddy)** | GitHub Actions (`.github/workflows/cd-vps.yml`) |

### GitHub Actions (CI & CD)
Các workflow nằm trong `.github/workflows/`:

- **`.github/workflows/ci-backend.yml`** (`Build, Test & Docker (Backend)`):
  - Tự chạy khi **push** hoặc mở **Pull Request** vào nhánh `develop` hoặc `staging` (và hỗ trợ chạy tay qua `workflow_dispatch`).
  - Tự phát hiện thay đổi trong `ProjectCore/**` bằng `dorny/paths-filter`. Nếu không sửa BE, job tự bỏ qua bước nặng và báo xanh sau vài giây (không làm treo Branch Protection).
  - Khi BE có thay đổi: `dotnet restore` → `dotnet build -c Release` → `dotnet test` → build thử Docker image từ `ProjectCore/Dockerfile`.
- **`.github/workflows/ci-frontend.yml`** (`Lint, Typecheck & Build (Frontend)`):
  - Tự chạy khi **push** hoặc mở **Pull Request** vào nhánh `develop` hoặc `staging` (và hỗ trợ `workflow_dispatch`).
  - Tự phát hiện thay đổi trong `fe_nextjs/**`.
  - Khi FE có thay đổi: `npm ci` → `npm run lint` → `npx tsc --noEmit` → `npm test` → `npx next build --webpack`.
- **`.github/workflows/cd-vps.yml`** (`Deploy to VPS (CD)`):
  - Chỉ tự chạy khi **push/merge** vào nhánh `develop` (và hỗ trợ chạy tay qua `workflow_dispatch` chọn `all` / `api` / `web` / `observability`).
  - Chỉ build & restart đúng service thay đổi (`api` khi sửa code trong `ProjectCore/ProjectCore.*/**` hoặc `Dockerfile`, `web` khi sửa `fe_nextjs/**`, `observability` khi sửa `ProjectCore/docker/**`, cả ba khi sửa `docker-compose.vps.yml`). `observability` tự bỏ qua nếu VPS chưa bật (mục 9); stack này lỗi thì website vẫn deploy bình thường, kiểm tra healthcheck `/health` & `/robots.txt`, rồi dọn dangling images.
  - Cần cấu hình **Repository secrets** trên GitHub: `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_APP_DIR` (và tuỳ chọn `VPS_PORT`, mặc định `22`).

### Cấu hình CD & Branch Protection (thiết lập 1 lần trên giao diện web)
1. **GitHub** (`Settings → Branches → Add branch protection rule` cho cả `develop` và `staging`):
   - Tích **Require a pull request before merging**.
   - Tích **Require status checks to pass before merging** → chọn:
     - `Build, Test & Docker (Backend)`
     - `Lint, Typecheck & Build (Frontend)`
2. **Render — Staging Backend** (`Service → Settings → Build & Deploy`):
   - **Branch:** `staging`
   - **Auto-Deploy:** `Yes`
   - **Build Filters → Included Paths:** `ProjectCore/**`
3. **Vercel — Staging Frontend** (`Project → Settings → Git`):
   - **Production Branch:** `staging`
   - **Root Directory:** `fe_nextjs` (Vercel tự bỏ qua deploy nếu commit không đụng `fe_nextjs/`).
   - **Ignored Build Step → Custom:** `[ "$VERCEL_GIT_COMMIT_REF" != "staging" ]` (chặn Vercel tự build Preview khi push/merge vào `develop` hoặc `feature/*`).

---

## 9. Xem log, trace và metric trên VPS (Grafana)

| Thành phần | Dữ liệu | Thời gian lưu | Giới hạn RAM |
|---|---|---|---|
| Loki | Log | 30 ngày | 384 MB |
| Tempo | Trace, câu SQL | 7 ngày | 384 MB |
| Prometheus | Metric | 15 ngày hoặc 2 GB | 256 MB |
| Grafana | Dashboard | - | 256 MB |

### Bật lần đầu

Chạy trong thư mục dự án trên VPS, sau khi code đã được deploy.

1. Kiểm tra tài nguyên. Nên còn trống ít nhất 1,5 GB RAM (cột `available`) và 10 GB đĩa:
   ```bash
   free -h && df -h .
   ```
2. Tạo mật khẩu Grafana:
   ```bash
   openssl rand -hex 24
   ```
3. Sửa `.env`. Nếu các dòng này đã có thì sửa tại chỗ, không thêm dòng trùng:
   ```env
   COMPOSE_PROFILES=observability
   LOKI_URI=http://loki:3100
   OTEL_ENDPOINT=http://tempo:4317
   GRAFANA_ADMIN_USER=admin
   GRAFANA_ADMIN_PASSWORD=<mật khẩu ở bước 2>
   ```
4. Khởi động. Container `api` được tạo lại nên API gián đoạn trong lúc khởi động:
   ```bash
   docker compose -f docker-compose.vps.yml up -d
   ```
5. Kiểm tra trạng thái và RAM:
   ```bash
   docker compose -f docker-compose.vps.yml ps
   docker stats --no-stream
   ```

`GRAFANA_ADMIN_PASSWORD` chỉ có tác dụng ở lần khởi động đầu tiên. Muốn đổi về sau, dùng **Profile → Change password** trong Grafana.

### Mở Grafana

Grafana chỉ nghe ở localhost của VPS. Trên máy cá nhân, mở tunnel rồi vào `http://localhost:3001`:

```bash
ssh -L 3001:127.0.0.1:3001 <user>@<vps>
```

| Dashboard | Dùng khi |
|---|---|
| Tra cứu request | Có `traceId`, hoặc muốn xem một người dùng đã gọi những gì |
| Tổng quan lỗi | Xem lỗi 5xx, exception và job nền lỗi |
| Hiệu năng | Tìm endpoint hoặc use case chậm |

Dashboard nằm trong `ProjectCore/docker/grafana/provisioning/dashboards/`. Sửa trên giao diện sẽ bị ghi đè khi file trong Git thay đổi; muốn giữ thì export JSON và commit.

### Cảnh báo qua Telegram

Làm sau khi đã bật stack ở trên.

1. Trong Telegram, chat với **@BotFather**, gửi `/newbot` và lấy token của bot.
2. Tạo nhóm nhận cảnh báo, thêm bot vào nhóm rồi gửi một tin bất kỳ có nhắc tên bot (`@ten_bot`).
3. Lấy chat ID của nhóm (số âm ở trường `chat.id`). Chạy trên VPS; token không hiện ra và không lưu vào lịch sử lệnh:
   ```bash
   read -rs TOKEN && curl -s "https://api.telegram.org/bot$TOKEN/getUpdates"; unset TOKEN
   ```
4. Điền vào `.env` trên VPS. Không gửi token qua chat hay commit lên Git:
   ```env
   TELEGRAM_BOT_TOKEN=<token>
   TELEGRAM_CHAT_ID=<chat ID>
   ```
5. Áp dụng:
   ```bash
   docker compose -f docker-compose.vps.yml up -d grafana
   docker logs htc-grafana 2>&1 | grep "Telegram alerts"   # phải là: on
   ```
6. Gửi thử: trong Grafana, mở **Alerting → Contact points → Telegram → View → Test**.

| Cảnh báo | Điều kiện |
|---|---|
| API không phản hồi | Không đọc được `/metrics` của API trong 2 phút |
| Nhiều lỗi 5xx | Từ 5 request lỗi 5xx trong 5 phút |
| API phản hồi chậm | p95 trên 2 giây suốt 10 phút |
| Job nền lỗi liên tục | Từ 3 lỗi trong 15 phút |
| Job dọn dữ liệu lỗi | Có 1 lỗi (job chỉ chạy mỗi 6 hoặc 24 giờ) |
| Loki không phản hồi | Không đọc được log trong 5 phút |

- Mỗi sự cố gửi một tin khi bắt đầu, nhắc lại sau mỗi 4 giờ nếu chưa hết, và một tin khi hết.
- Tin nhắn chỉ có số đếm và hướng xử lý, không có nội dung log, đường dẫn hay thông tin người dùng.
- Rule nằm trong `ProjectCore/docker/grafana/alerting/rules.yaml`. Sửa file rồi deploy, không sửa được trên giao diện.
- Muốn tắt: để trống một trong hai biến rồi chạy lại bước 5. Cảnh báo khi đó chỉ hiện trong Grafana.

**VPS sập thì Grafana cũng sập, nên sẽ không có tin nào.** Cần thêm một dịch vụ uptime bên ngoài (ví dụ UptimeRobot) gọi vào trang chủ và `/health` của API.

### Nút "Xem log" trong admin

Nút nằm ở **Nhật ký hoạt động → Chi tiết**, mở dashboard **Tra cứu request** với `traceId` của bản ghi. Mặc định nút bị ẩn. Để bật, thêm vào `.env`:

```env
NEXT_PUBLIC_GRAFANA_URL=http://localhost:3001
```

Giá trị được đóng vào image lúc build nên phải build lại `web`:

```bash
docker compose -f docker-compose.vps.yml up -d --build web
```

Người bấm nút phải đang mở SSH tunnel ở trên và có tài khoản Grafana.

### Tắt

```bash
docker compose -f docker-compose.vps.yml stop grafana prometheus tempo loki
```

Sau đó comment `COMPOSE_PROFILES`, `LOKI_URI`, `OTEL_ENDPOINT` trong `.env` và chạy `docker compose -f docker-compose.vps.yml up -d api`. Dữ liệu cũ vẫn nằm trong volume.

### Sự cố thường gặp

| Triệu chứng | Cách xử lý |
|---|---|
| `htc-grafana` khởi động lại liên tục | `docker logs htc-grafana`; thường do thiếu `GRAFANA_ADMIN_PASSWORD` |
| Không nhận được tin Telegram | `docker logs htc-grafana 2>&1 \| grep -i telegram`; `off` là thiếu biến trong `.env`, lỗi 400/403 thường do sai chat ID hoặc bot chưa ở trong nhóm |
| Dashboard trống | Kiểm tra `LOKI_URI`, `OTEL_ENDPOINT` trong `.env`, rồi chạy lại `up -d api` |
| Container bị dừng với mã 137 | Vượt giới hạn RAM: tăng `mem_limit` (và `GOMEMLIMIT`) trong `docker-compose.vps.yml` |

---

## 10. Dọn nhật ký hoạt động (audit)

API tự xóa bản ghi audit cũ hơn 180 ngày: chạy 1 phút sau khi khởi động rồi mỗi 24 giờ. **Dữ liệu đã xóa chỉ lấy lại được từ bản sao lưu database.**

Đổi thời hạn bằng `AUDIT_LOG_RETENTION_DAYS` trong `.env` (Render: `AuditLog__RetentionDays`), giá trị `0` là giữ mãi. Áp dụng bằng `docker compose -f docker-compose.vps.yml up -d api`. Giá trị âm hoặc trên 36500 làm API không khởi động.
