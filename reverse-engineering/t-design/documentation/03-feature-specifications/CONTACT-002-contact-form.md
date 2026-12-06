# CONTACT-001…CONTACT-005 — Liên hệ

## Overview
- Module: CONTACT · Actor: Visitor · Priority: P0 (001–003), P1 (004), P2 (005) · Access: PUBLIC
- Pages: PAGE-003 + toàn site
- Status: CONTACT-002 OBSERVED (validation phía client VERIFIED, xử lý sau khi gửi UNKNOWN); CONTACT-005 VERIFIED; còn lại OBSERVED
- Confidence: Medium cho CONTACT-002 (form không được gửi)

## CONTACT-001 — Khối thông tin liên hệ (EV-0103, ảnh [1440 full](../../raw/screenshots/public/t-design-vn-lien-he-cc50acb3__1440x900__full.png))
- Cột trái 5 mục: Địa chỉ nhà máy, Văn phòng bán hàng, Điện thoại, Liên hệ Email, Hỗ trợ kỹ thuật.
- Cột phải thẻ "Contact Us" (nền be): số điện thoại, email, địa chỉ.
- Giá trị cụ thể là thông tin doanh nghiệp, cần lấy từ nguồn chính thức khi rebuild (không chép vào tài liệu này).

## CONTACT-002 — Form liên hệ "LIÊN HỆ"

### Description
Form `#contactForm` (`method=post`, `action=""` → gửi về chính URL `/lien-he/`), không có JavaScript inline xử lý submit, không thấy script AJAX riêng cho form (EV-0214). Bên trái là ảnh đội ngũ.

### Preconditions
Không.

### Trigger
Bấm "Gửi tin nhắn".

### Main Flow (đến bước có thể quan sát)
1. Visitor nhập Họ và tên, Email (bắt buộc) và tùy chọn Số điện thoại, Tên công ty, Tin nhắn.
2. Bấm "Gửi tin nhắn".
3. Trình duyệt chặn nếu thiếu trường bắt buộc / email sai định dạng (VERIFIED, thông báo mặc định của trình duyệt).
4. Nếu hợp lệ: gửi POST tới `/lien-he/` — **không thực hiện**. Kết quả (thông báo thành công, email cho admin, lưu DB, chống spam) **UNKNOWN**.

### Alternative / Exception Flows
- E1 Thiếu Họ và tên/Email → "Please fill out this field." (ngôn ngữ theo trình duyệt).
- E2 Email sai → "Please include an '@' in the email address…".
- E3 Lỗi server / spam: UNKNOWN.

### Inputs
| Field | Type | Required | Validation (client: OBSERVED/VERIFIED · server: UNKNOWN) | Evidence |
|---|---|---|---|---|
| fullname | text | Có (`required`) | Không trống (VERIFIED) | EV-0214 |
| email | email | Có (`required`) | Định dạng email của trình duyệt (VERIFIED) | EV-0214 |
| phone | tel | Không | Không ràng buộc client | EV-0214 |
| company | text | Không | Không ràng buộc client | EV-0214 |
| message | textarea | **Nhãn có "*" nhưng không có `required`** | Không ràng buộc client (OBSERVED lệch) | EV-0103, EV-0214 |

Không có CAPTCHA, checkbox đồng ý xử lý dữ liệu cá nhân, hay trường ẩn chống spam quan sát được (OBSERVED; cơ chế phía server UNKNOWN).

### Outputs / Visible Result
UNKNOWN.

### Business Rules
BR-001, BR-002, BR-003, BR-004, BR-005

## CONTACT-003 — Nút liên hệ nổi (EV-0207)
4 nút tròn cố định góc phải dưới trên mọi trang (plugin `dynamic-contact-buttons`, vị trí right, offset 30 px, có animation): Facebook (fanpage), Zalo (`zalo.me/{số}`), Gọi (`tel:`), Email (`mailto:`). Mobile: đè lên nội dung và menu overlay (OBSERVED).

## CONTACT-004 — HOTLINE header
Nút vàng bo tròn "HOTLINE {số}" → `tel:` (EV-0101). Ẩn trên header mobile (OBSERVED ảnh 390).

## CONTACT-005 — Bản đồ
Iframe Google Maps embed theo địa chỉ nhà máy (`maps.google.com/maps?q=…&output=embed`) ở trang Liên hệ và cột footer; render khi vào viewport (VERIFIED EV-0305).

## UI States
| State | Observed? | Description | Evidence |
|---|---|---|---|
| Default | Có | Ô nhập nền #111, viền xám, placeholder | EV-0103 |
| Validation error | Có | Bong bóng lỗi trình duyệt | EV-0214 |
| Submitting / Success / System error | Không | Không gửi form | — |

## Evidence
EV-0101, EV-0103, EV-0207, EV-0214, EV-0305

## Open Questions
- Q-002 Xử lý sau khi gửi form: lưu ở đâu, ai nhận, thông báo thành công, chống spam, đồng ý dữ liệu cá nhân (Nghị định 13/2023/NĐ-CP)?
- Q-023 "Tin nhắn" có bắt buộc không?
