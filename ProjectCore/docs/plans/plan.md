# Kế hoạch: Mã lỗi tiếng Việt + Phân quyền đầy đủ

> Ngày lập: 2026-12-07. Trạng thái từng bước cập nhật ở mục "Tiến độ" cuối file.

## Quyết định đã chốt
| # | Nội dung | Quyết định |
|---|---|---|
| D1 | Dạng mã lỗi | Số theo dải, mỗi module một dải |
| D2 | Lỗi validation | Chi tiết theo trường: `errors: [{ field, code, message }]` |
| D3 | Thời điểm quyền mới có hiệu lực | Khi refresh token (đọc lại quyền từ DB, tối đa 15 phút) |
| D4 | Vai trò gốc | ADMIN khóa (luôn toàn quyền, không sửa/xóa); EDITOR chỉ seed quyền mặc định 1 lần |
| D5 | Ngôn ngữ | Đồng nhất tiếng Việt cho mọi message trả về (lỗi và thành công). Log giữ tiếng Anh + mã lỗi |

## Phần 1 — Lỗi tiếng Việt kèm mã lỗi

### Dải mã lỗi
| Dải | Module |
|---|---|
| 1000–1099 | COMMON (chung, validation, hệ thống, 429, 500) |
| 1100–1199 | AUTH (đăng nhập, token, 401, 403) |
| 1200–1299 | USER |
| 1300–1399 | ROLE |
| 1400–1499 | PERMISSION |
| 2000–2099 | CATEGORY (danh mục sản phẩm/bài viết/tài liệu) |
| 2100–2199 | PRODUCT |
| 2200–2299 | POST |
| 2300–2399 | MEDIA |
| 2400–2499 | DOWNLOAD |
| 2500–2599 | BANNER |
| 2600–2699 | VIDEO |
| 2700–2799 | CONTACT |
| 2800–2899 | IMPORT |

### Thiết kế
- **Domain** `Errors/ErrorCodes.cs`: hằng số theo module (lớp lồng nhau). `ErrorCatalog`: mã → loại lỗi (NotFound, Conflict, Validation, BusinessRule, Unauthorized, Forbidden, TooManyRequests, Internal) + mẫu thông báo tiếng Việt.
- `DomainException` mang `ErrorCode` + tham số; message dựng từ catalog. Các `ArgumentException`/`InvalidOperationException` mang nghĩa nghiệp vụ chuyển sang exception có mã; guard lập trình (`ArgumentNullException`) → 1099.
- **Presentation**: `ExceptionMiddleware` map loại lỗi → HTTP; `ApiResponse` thêm `errorCode`; validation theo trường (tên trường tiếng Việt qua `[Display]`); lỗi JSON/sai kiểu → 1011; 401/403 (JWT + filter quyền) và 429 cùng cấu trúc.
- Message thành công cũng Việt hóa (D5).
- **FE**: đọc `errorCode`, hiện mã trong toast; gắn lỗi theo trường vào form; bỏ phần tự dịch 429.
- **Tra cứu**: `docs/error-codes.md` sinh từ catalog; unit test: mã không trùng, đúng dải, có thông báo.

## Phần 2 — Phân quyền
### Backend
1. `GET /api/permissions`: quyền gom theo module, tên tiếng Việt (`PermissionCatalog`: tên module + tên hành động; ghi vào `Permission.Description` khi đồng bộ; unit test bắt thiếu tên).
2. `PUT /api/roles/{id}/permissions { permissionIds }` (thay toàn bộ); tạo vai trò kèm quyền; `GET /api/roles/{id}` trả danh sách quyền.
3. Bảo vệ: ADMIN không sửa tên/quyền/xóa; không bỏ ADMIN của admin cuối cùng; giữ quy tắc cũ (không tự bỏ ADMIN, không xóa vai trò đang dùng).
4. Seed: ADMIN nhận đủ quyền mỗi lần khởi động; EDITOR chỉ seed khi tạo vai trò lần đầu.
5. Refresh token đọc lại quyền từ DB; user không còn tồn tại → refresh thất bại.
6. Lọc user theo vai trò; số user của mỗi vai trò.

### FE admin
- Ma trận quyền theo module (chọn cả module, gợi ý quyền phụ thuộc); ADMIN chỉ xem.
- Danh sách vai trò: số quyền, số user (liên kết sang danh sách user đã lọc).
- Danh sách user: lọc theo vai trò; màn sửa user xem trước quyền.
- Sau khi đổi quyền: tự refresh token để người đang đăng nhập nhận quyền mới.

## Thứ tự & kiểm thử
1. Khung mã lỗi + unit test catalog.
2. Chuyển từng module sang mã lỗi (AUTH → USER → ROLE → PERMISSION → nội dung); validation theo trường; 401/403/429; message thành công tiếng Việt.
3. FE đọc mã lỗi / lỗi theo trường.
4. Backend phân quyền.
5. FE phân quyền.
6. Kiểm thử trên DB thử nghiệm `ProjectCore_ContentTest`: chạy lại bộ test cũ + test mới.
7. Cập nhật tài liệu (09-api-proposal, 12-roadmap, `docs/error-codes.md`, CLAUDE.md mục Exceptions/ApiResponse).

Thay đổi hợp đồng API: `errors` từ `string[]` → mảng object; thêm `errorCode`; quyền trong token có thể đổi khi refresh.

## Tiến độ
| Bước | Trạng thái |
|---|---|
| 1. Khung mã lỗi | Xong — catalog + kiểm tra khi khởi động + `docs/error-codes.md` + `ProjectCore.Tests` (24 test: catalog, tài liệu khớp code, validation theo trường, mọi request có `[Display]`) |
| 2. Chuyển module + validation + message | Xong — smoke 59/59, roles 11/11 trên DB test |
| 3. FE mã lỗi | Xong — toast hiện "(mã N)", lỗi theo trường gắn vào form (admin + form liên hệ), bỏ tự dịch 429; tsc/eslint sạch, kiểm thử UI ở bước 6 |
| 4. Backend phân quyền | Xong — `GET /api/permissions`, `PUT /api/roles/{id}/permissions`, khóa ADMIN (1304/1305), admin cuối cùng (1208), vai trò đang dùng (1303), EDITOR chỉ seed khi DB mới, refresh đọc lại quyền; perms-test 37/37, unit test 30/30 |
| 5. FE phân quyền | Xong — ma trận quyền (chọn cả module, gợi ý + nút thêm quyền phụ thuộc, ADMIN chỉ xem), tạo vai trò kèm quyền, cột số quyền/người dùng, lọc user theo vai trò, xem trước quyền, `refreshSession()` |
| 6. Kiểm thử | Xong trên `ProjectCore_ContentTest` — unit 30, smoke 59, roles 11, perms 37, fe-smoke 57, fe-ui 16, admin-ui 100, perms-ui 24 (chưa thử seed trên DB mới hoàn toàn) |
| 7. Tài liệu | Xong — CLAUDE.md, `docs/error-codes.md`, 09-api-proposal (API-111…114), 12-roadmap |
