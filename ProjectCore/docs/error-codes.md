# Bảng mã lỗi API

> Tệp này được sinh tự động từ `ProjectCore.Domain/Errors/ErrorCodes.*.cs` — không sửa tay.
> Sinh lại: `dotnet run --project ProjectCore.Presentation.API -- export-error-codes --out ../docs/error-codes.md`.

Mọi lỗi trả về cùng một dạng:

```json
{ "success": false, "data": null, "message": "…", "errorCode": 1202,
  "errors": [{ "field": "email", "code": 1007, "message": "…" }] }
```

- `errorCode`: mã lỗi chính. `errors`: chi tiết theo trường (lỗi validation, mã 1001), rỗng với lỗi khác.
- `{0}`, `{1}`… trong thông báo được thay bằng giá trị thực (tên trường, độ dài…).
- Log phía server ghi kèm `ErrorCode` để tra cứu.

| Loại | HTTP |
|---|---|
| Validation | 400 |
| BusinessRule | 400 |
| NotFound | 404 |
| Conflict | 409 |
| Unauthorized | 401 |
| Forbidden | 403 |
| TooManyRequests | 429 |
| BadGateway | 502 |
| ServiceUnavailable | 503 |
| GatewayTimeout | 504 |
| Internal | 500 |

## Mục lục

| Dải | Nhóm | Module |
|---|---|---|
| 1000–1099 | [Common](#common) | Chung |
| 1100–1199 | [Auth](#auth) | Xác thực |
| 1200–1299 | [User](#user) | Người dùng |
| 1300–1399 | [Role](#role) | Vai trò |
| 1400–1499 | [Permission](#permission) | Quyền |
| 2000–2099 | [Category](#category) | Danh mục |
| 2100–2199 | [Product](#product) | Sản phẩm |
| 2200–2299 | [Post](#post) | Bài viết |
| 2300–2399 | [Media](#media) | Media |
| 2400–2499 | [Download](#download) | Tài liệu tải về |
| 2500–2599 | [Banner](#banner) | Banner |
| 2600–2699 | [Video](#video) | Video |
| 2700–2799 | [Contact](#contact) | Liên hệ |
| 2800–2899 | [Import](#import) | Nhập dữ liệu |
| 2900–2999 | [Project](#project) | Dự án |
| 3000–3099 | [HomeContent](#homecontent) | Trang chủ & Giao diện |
| 3100–3199 | [Translation](#translation) | Dịch thuật |
| 3200–3299 | [Audit](#audit) | Nhật ký hoạt động |
| 3300–3399 | [Facebook](#facebook) | Facebook |

## Common

Chung — dải 1000–1099.

| Mã | Hằng số | Loại | HTTP | Thông báo |
|---|---|---|---|---|
| 1001 | `ErrorCodes.Common.ValidationFailed` | Validation | 400 | Dữ liệu không hợp lệ. |
| 1002 | `ErrorCodes.Common.Required` | Validation | 400 | {0} là bắt buộc. |
| 1003 | `ErrorCodes.Common.MaxLength` | Validation | 400 | {0} tối đa {1} ký tự. |
| 1004 | `ErrorCodes.Common.MinLength` | Validation | 400 | {0} tối thiểu {1} ký tự. |
| 1005 | `ErrorCodes.Common.LengthBetween` | Validation | 400 | {0} phải từ {1} đến {2} ký tự. |
| 1006 | `ErrorCodes.Common.InvalidFormat` | Validation | 400 | {0} không đúng định dạng. |
| 1007 | `ErrorCodes.Common.InvalidEmail` | Validation | 400 | {0} không phải địa chỉ email hợp lệ. |
| 1008 | `ErrorCodes.Common.OutOfRange` | Validation | 400 | {0} phải nằm trong khoảng {1} đến {2}. |
| 1009 | `ErrorCodes.Common.InvalidValue` | Validation | 400 | Giá trị của {0} không hợp lệ. |
| 1010 | `ErrorCodes.Common.MinItems` | Validation | 400 | {0} phải có ít nhất {1} mục. |
| 1011 | `ErrorCodes.Common.MalformedRequest` | Validation | 400 | Dữ liệu gửi lên không đúng định dạng. |
| 1012 | `ErrorCodes.Common.InvalidUrl` | Validation | 400 | {0} phải là đường dẫn đầy đủ (bắt đầu bằng http:// hoặc https://). |
| 1013 | `ErrorCodes.Common.MinValue` | Validation | 400 | {0} phải lớn hơn hoặc bằng {1}. |
| 1014 | `ErrorCodes.Common.InvalidSlug` | Validation | 400 | Đường dẫn (slug) '{0}' không hợp lệ: chỉ dùng chữ thường không dấu, chữ số và dấu gạch ngang đơn. |
| 1015 | `ErrorCodes.Common.InvalidLocale` | Validation | 400 | Ngôn ngữ '{0}' không được hỗ trợ. Chỉ chấp nhận 'vi' hoặc 'en'. |
| 1090 | `ErrorCodes.Common.TooManyRequests` | TooManyRequests | 429 | Bạn thao tác quá nhiều lần. Vui lòng thử lại sau ít phút. |
| 1099 | `ErrorCodes.Common.Internal` | Internal | 500 | Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau. |

## Auth

Xác thực — dải 1100–1199.

| Mã | Hằng số | Loại | HTTP | Thông báo |
|---|---|---|---|---|
| 1101 | `ErrorCodes.Auth.InvalidLogin` | Unauthorized | 401 | Tên đăng nhập/email hoặc mật khẩu không đúng. |
| 1102 | `ErrorCodes.Auth.Unauthenticated` | Unauthorized | 401 | Bạn chưa đăng nhập hoặc phiên đăng nhập đã hết hạn. |
| 1103 | `ErrorCodes.Auth.InvalidAccessToken` | Unauthorized | 401 | Mã truy cập (access token) không hợp lệ. |
| 1104 | `ErrorCodes.Auth.InvalidRefreshToken` | Unauthorized | 401 | Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại. |
| 1105 | `ErrorCodes.Auth.PermissionDenied` | Forbidden | 403 | Bạn không có quyền thực hiện thao tác này ({0}). |
| 1106 | `ErrorCodes.Auth.InvalidResetToken` | BusinessRule | 400 | Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu liên kết mới. |
| 1107 | `ErrorCodes.Auth.WrongCurrentPassword` | BusinessRule | 400 | Mật khẩu hiện tại không đúng. |
| 1108 | `ErrorCodes.Auth.SamePassword` | BusinessRule | 400 | Mật khẩu mới phải khác mật khẩu hiện tại. |
| 1109 | `ErrorCodes.Auth.RegistrationDisabled` | Forbidden | 403 | Chức năng đăng ký tài khoản đang tạm tắt. |

## User

Người dùng — dải 1200–1299.

| Mã | Hằng số | Loại | HTTP | Thông báo |
|---|---|---|---|---|
| 1201 | `ErrorCodes.User.NotFound` | NotFound | 404 | Không tìm thấy người dùng. |
| 1202 | `ErrorCodes.User.EmailExists` | Conflict | 409 | Email '{0}' đã được sử dụng. |
| 1203 | `ErrorCodes.User.UserNameExists` | Conflict | 409 | Tên đăng nhập '{0}' đã được sử dụng. |
| 1204 | `ErrorCodes.User.MustHaveRole` | BusinessRule | 400 | Người dùng phải có ít nhất một vai trò. |
| 1205 | `ErrorCodes.User.AlreadyHasRole` | BusinessRule | 400 | Người dùng đã có vai trò này. |
| 1206 | `ErrorCodes.User.DoesNotHaveRole` | BusinessRule | 400 | Người dùng không có vai trò này. |
| 1207 | `ErrorCodes.User.CannotRemoveOwnAdminRole` | BusinessRule | 400 | Bạn không thể tự bỏ vai trò quản trị viên của chính mình. |
| 1208 | `ErrorCodes.User.LastAdmin` | BusinessRule | 400 | Hệ thống phải còn ít nhất một người dùng có vai trò quản trị viên. |

## Role

Vai trò — dải 1300–1399.

| Mã | Hằng số | Loại | HTTP | Thông báo |
|---|---|---|---|---|
| 1301 | `ErrorCodes.Role.NotFound` | NotFound | 404 | Không tìm thấy vai trò. |
| 1302 | `ErrorCodes.Role.NameExists` | Conflict | 409 | Vai trò '{0}' đã tồn tại. |
| 1303 | `ErrorCodes.Role.InUse` | BusinessRule | 400 | Vai trò '{0}' đang được gán cho người dùng nên không thể xóa. |
| 1304 | `ErrorCodes.Role.AdminCannotBeDeleted` | BusinessRule | 400 | Không thể xóa vai trò quản trị viên. |
| 1305 | `ErrorCodes.Role.AdminLocked` | BusinessRule | 400 | Vai trò quản trị viên luôn có toàn quyền nên không thể sửa tên, mô tả hoặc quyền. |

## Permission

Quyền — dải 1400–1499.

| Mã | Hằng số | Loại | HTTP | Thông báo |
|---|---|---|---|---|
| 1401 | `ErrorCodes.Permission.NotFound` | Validation | 400 | Không tìm thấy quyền: {0}. |

## Category

Danh mục — dải 2000–2099.

| Mã | Hằng số | Loại | HTTP | Thông báo |
|---|---|---|---|---|
| 2001 | `ErrorCodes.Category.NotFound` | NotFound | 404 | Không tìm thấy {0}. |
| 2002 | `ErrorCodes.Category.SlugExists` | Conflict | 409 | Đường dẫn '{1}' đã được dùng cho một {0} khác. |
| 2003 | `ErrorCodes.Category.HasItems` | BusinessRule | 400 | Không thể xóa {0} '{1}' vì còn {2} mục thuộc danh mục này. |
| 2004 | `ErrorCodes.Category.HasChildren` | BusinessRule | 400 | Không thể xóa {0} '{1}' vì còn danh mục con. |
| 2005 | `ErrorCodes.Category.CircularParent` | BusinessRule | 400 | Không thể đặt danh mục vào chính nó hoặc vào danh mục con của nó. |
| 2006 | `ErrorCodes.Category.ParentNotFound` | Validation | 400 | Không tìm thấy {0} cha đã chọn. |
| 2007 | `ErrorCodes.Category.SelectedNotFound` | Validation | 400 | Một số {0} đã chọn không tồn tại. |

## Product

Sản phẩm — dải 2100–2199.

| Mã | Hằng số | Loại | HTTP | Thông báo |
|---|---|---|---|---|
| 2101 | `ErrorCodes.Product.NotFound` | NotFound | 404 | Không tìm thấy sản phẩm. |
| 2102 | `ErrorCodes.Product.SlugExists` | Conflict | 409 | Đường dẫn '{0}' đã được dùng cho một sản phẩm khác. |

## Post

Bài viết — dải 2200–2299.

| Mã | Hằng số | Loại | HTTP | Thông báo |
|---|---|---|---|---|
| 2201 | `ErrorCodes.Post.NotFound` | NotFound | 404 | Không tìm thấy bài viết. |
| 2202 | `ErrorCodes.Post.SlugExists` | Conflict | 409 | Đường dẫn '{0}' đã được dùng cho một bài viết khác. |
| 2203 | `ErrorCodes.Post.SlugReserved` | Conflict | 409 | Đường dẫn '{0}' trùng với một trang có sẵn của website. |
| 2204 | `ErrorCodes.Post.InvalidType` | Validation | 400 | Loại bài viết không hợp lệ. |

## Media

Media — dải 2300–2399.

| Mã | Hằng số | Loại | HTTP | Thông báo |
|---|---|---|---|---|
| 2301 | `ErrorCodes.Media.NotFound` | NotFound | 404 | Không tìm thấy tệp trong thư viện media. |
| 2302 | `ErrorCodes.Media.SelectedNotFound` | Validation | 400 | Một số tệp đã chọn không còn trong thư viện media. |
| 2303 | `ErrorCodes.Media.InUse` | BusinessRule | 400 | Không thể xóa tệp '{0}' vì đang được dùng ở nội dung khác. |
| 2304 | `ErrorCodes.Media.TypeNotAllowed` | Validation | 400 | Loại tệp không được phép. Chỉ chấp nhận: {0}. |
| 2305 | `ErrorCodes.Media.Empty` | Validation | 400 | Tệp rỗng. |
| 2306 | `ErrorCodes.Media.TooLarge` | Validation | 400 | Tệp vượt quá dung lượng cho phép ({0} MB). |
| 2307 | `ErrorCodes.Media.ContentMismatch` | Validation | 400 | Nội dung tệp không khớp với phần mở rộng. |
| 2308 | `ErrorCodes.Media.NotImage` | Validation | 400 | Tệp '{0}' không phải là ảnh. |
| 2309 | `ErrorCodes.Media.NotVideo` | Validation | 400 | Tệp '{0}' không phải là video. |

## Download

Tài liệu tải về — dải 2400–2499.

| Mã | Hằng số | Loại | HTTP | Thông báo |
|---|---|---|---|---|
| 2401 | `ErrorCodes.Download.NotFound` | NotFound | 404 | Không tìm thấy tài liệu. |
| 2402 | `ErrorCodes.Download.SlugExists` | Conflict | 409 | Đường dẫn '{0}' đã được dùng cho một tài liệu khác. |
| 2403 | `ErrorCodes.Download.FileAndUrl` | Validation | 400 | Chỉ chọn một trong hai: tệp trong thư viện hoặc đường dẫn ngoài. |
| 2404 | `ErrorCodes.Download.InvalidFileType` | Validation | 400 | Loại tệp của tài liệu không hợp lệ. |
| 2405 | `ErrorCodes.Download.FileMissing` | NotFound | 404 | Tài liệu chưa có tệp để tải về. |

## Banner

Banner — dải 2500–2599.

| Mã | Hằng số | Loại | HTTP | Thông báo |
|---|---|---|---|---|
| 2501 | `ErrorCodes.Banner.NotFound` | NotFound | 404 | Không tìm thấy banner. |
| 2502 | `ErrorCodes.Banner.InvalidLink` | Validation | 400 | Liên kết của banner không hợp lệ (dùng đường dẫn bắt đầu bằng / hoặc http(s)://). |

## Video

Video — dải 2600–2699.

| Mã | Hằng số | Loại | HTTP | Thông báo |
|---|---|---|---|---|
| 2601 | `ErrorCodes.Video.NotFound` | NotFound | 404 | Không tìm thấy video. |
| 2602 | `ErrorCodes.Video.InvalidSource` | Validation | 400 | Vui lòng chọn một tệp video hoặc nhập một liên kết video. |
| 2603 | `ErrorCodes.Video.InvalidExternalUrl` | Validation | 400 | Liên kết video YouTube hoặc Facebook không hợp lệ. |

## Contact

Liên hệ — dải 2700–2799.

| Mã | Hằng số | Loại | HTTP | Thông báo |
|---|---|---|---|---|
| 2701 | `ErrorCodes.Contact.NotFound` | NotFound | 404 | Không tìm thấy tin nhắn liên hệ. |
| 2702 | `ErrorCodes.Contact.InvalidStatus` | Validation | 400 | Trạng thái tin nhắn không hợp lệ. |

## Import

Nhập dữ liệu — dải 2800–2899.

| Mã | Hằng số | Loại | HTTP | Thông báo |
|---|---|---|---|---|
| 2801 | `ErrorCodes.Import.FolderNotFound` | Validation | 400 | Không tìm thấy thư mục dữ liệu '{0}'. |
| 2802 | `ErrorCodes.Import.FileNotFound` | Validation | 400 | Không tìm thấy tệp dữ liệu '{0}'. |
| 2803 | `ErrorCodes.Import.FileEmpty` | Validation | 400 | Tệp dữ liệu '{0}' rỗng. |

## Project

Dự án — dải 2900–2999.

| Mã | Hằng số | Loại | HTTP | Thông báo |
|---|---|---|---|---|
| 2901 | `ErrorCodes.Project.NotFound` | NotFound | 404 | Không tìm thấy dự án. |
| 2902 | `ErrorCodes.Project.SlugExists` | Conflict | 409 | Đường dẫn '{0}' đã được dùng cho một dự án khác. |
| 2903 | `ErrorCodes.Project.InvalidKind` | Validation | 400 | Phân loại dự án không hợp lệ. |
| 2904 | `ErrorCodes.Project.InvalidArea` | Validation | 400 | Diện tích dự án phải là số dương. |
| 2905 | `ErrorCodes.Project.TypeNotFound` | NotFound | 404 | Không tìm thấy loại dự án. |
| 2906 | `ErrorCodes.Project.TypeSlugExists` | Conflict | 409 | Đường dẫn loại dự án '{0}' đã tồn tại. |
| 2907 | `ErrorCodes.Project.TypeInUse` | BusinessRule | 400 | Không thể xóa loại dự án vì vẫn còn dự án hoặc khoảng diện tích đang liên kết. |
| 2908 | `ErrorCodes.Project.AreaRangeNotFound` | NotFound | 404 | Không tìm thấy khoảng diện tích. |
| 2909 | `ErrorCodes.Project.InvalidAreaRangeBounds` | Validation | 400 | Giới hạn diện tích phải là số dương. |
| 2910 | `ErrorCodes.Project.InvalidAreaRangeOrder` | Validation | 400 | Diện tích tối thiểu phải nhỏ hơn diện tích tối đa. |
| 2911 | `ErrorCodes.Project.InvalidFilter` | Validation | 400 | Tổ hợp bộ lọc dự án không hợp lệ. |
| 2912 | `ErrorCodes.Project.MigrationConflict` | Conflict | 409 | Phát hiện xung đột dữ liệu khi chuyển đổi dự án. |
| 2913 | `ErrorCodes.Project.AreaRangeTypeMismatch` | Validation | 400 | Khoảng diện tích không thuộc loại dự án đã chọn. |

## HomeContent

Trang chủ & Giao diện — dải 3000–3099.

| Mã | Hằng số | Loại | HTTP | Thông báo |
|---|---|---|---|---|
| 3001 | `ErrorCodes.HomeContent.PartnerNotFound` | NotFound | 404 | Không tìm thấy đối tác. |
| 3002 | `ErrorCodes.HomeContent.InvalidPartnerWebsite` | Validation | 400 | Liên kết website đối tác không hợp lệ (chỉ chấp nhận http:// hoặc https://). |
| 3003 | `ErrorCodes.HomeContent.TestimonialNotFound` | NotFound | 404 | Không tìm thấy nhận xét khách hàng. |
| 3004 | `ErrorCodes.HomeContent.InvalidColorHex` | Validation | 400 | Mã màu '{0}' không hợp lệ (cần định dạng #RRGGBB). |
| 3005 | `ErrorCodes.HomeContent.UnsupportedFont` | Validation | 400 | Phông chữ '{0}' không nằm trong danh sách được hỗ trợ. |

## Translation

Dịch thuật — dải 3100–3199.

| Mã | Hằng số | Loại | HTTP | Thông báo |
|---|---|---|---|---|
| 3101 | `ErrorCodes.Translation.UnsupportedResource` | Validation | 400 | Nhóm tài nguyên '{0}' không hỗ trợ dịch tự động. |
| 3102 | `ErrorCodes.Translation.UnsupportedField` | Validation | 400 | Trường '{0}' không được hỗ trợ dịch cho tài nguyên này. |
| 3103 | `ErrorCodes.Translation.NoSourceContent` | Validation | 400 | Vui lòng cung cấp ít nhất một trường văn bản nguồn cần dịch. |
| 3104 | `ErrorCodes.Translation.InputTooLarge` | Validation | 400 | Nội dung cần dịch vượt quá giới hạn cho phép ({0} ký tự). |
| 3105 | `ErrorCodes.Translation.NotConfigured` | ServiceUnavailable | 503 | Dịch vụ dịch tự động chưa được cấu hình trên máy chủ. |
| 3106 | `ErrorCodes.Translation.ProviderTimeout` | GatewayTimeout | 504 | Yêu cầu dịch đã quá thời gian chờ. Vui lòng thử lại hoặc nhập thủ công. |
| 3107 | `ErrorCodes.Translation.ProviderFailed` | BadGateway | 502 | Không thể kết nối nhà cung cấp dịch tự động. Vui lòng thử lại hoặc nhập thủ công. |
| 3108 | `ErrorCodes.Translation.IncompleteResult` | BadGateway | 502 | Kết quả dịch trả về chưa đầy đủ các trường yêu cầu. Vui lòng thử lại. |

## Audit

Nhật ký hoạt động — dải 3200–3299.

| Mã | Hằng số | Loại | HTTP | Thông báo |
|---|---|---|---|---|
| 3201 | `ErrorCodes.Audit.NotFound` | NotFound | 404 | Không tìm thấy bản ghi nhật ký hoạt động. |

## Facebook

Facebook — dải 3300–3399.

| Mã | Hằng số | Loại | HTTP | Thông báo |
|---|---|---|---|---|
| 3301 | `ErrorCodes.Facebook.NotConfigured` | ServiceUnavailable | 503 | Kết nối fanpage Facebook chưa được cấu hình trên máy chủ. |
| 3302 | `ErrorCodes.Facebook.InvalidVerifyToken` | Forbidden | 403 | Mã xác minh webhook Facebook không hợp lệ. |
| 3303 | `ErrorCodes.Facebook.InvalidSignature` | Forbidden | 403 | Chữ ký webhook Facebook không hợp lệ. |
| 3304 | `ErrorCodes.Facebook.ImportNotFound` | NotFound | 404 | Không tìm thấy bài viết Facebook. |
| 3305 | `ErrorCodes.Facebook.AlreadyImported` | Conflict | 409 | Bài viết Facebook này đã được tạo thành tin tức. |
