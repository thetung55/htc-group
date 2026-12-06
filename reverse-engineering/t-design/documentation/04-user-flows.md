# User Flows — t-design.vn

Actor duy nhất quan sát được: **Visitor** (khách tham khảo thiết bị/dự án, chủ quán bar/club/KTV, đối tác). Không có luồng đăng nhập.
Ký hiệu Mermaid: nét liền = đã thực hiện/quan sát; nét đứt `-.->` = INFERRED/UNKNOWN.

| ID | Tên | Actor | Status | Pages |
|---|---|---|---|---|
| FLOW-001 | Duyệt sản phẩm theo danh mục → chi tiết → liên hệ | Visitor | VERIFIED tới bước liên hệ; liên hệ OBSERVED | 001, 004, 005, 006 |
| FLOW-002 | Tìm kiếm sản phẩm | Visitor | VERIFIED | mọi trang, 023, 006 |
| FLOW-003 | Xem dự án tham khảo | Visitor | VERIFIED (điều hướng), có nhánh lỗi 404 | 001, 007, 009, 020 |
| FLOW-004 | Gửi yêu cầu liên hệ qua form | Visitor | VERIFIED tới validation; gửi UNKNOWN | 003 |
| FLOW-005 | Tìm & tải tài liệu kỹ thuật | Visitor | VERIFIED tới lọc; tải INFERRED | 012 |
| FLOW-006 | Điều hướng trên mobile | Visitor | VERIFIED | mọi trang |
| FLOW-007 | Liên hệ nhanh qua nút nổi / hotline | Visitor | OBSERVED (rời site) | mọi trang |
| FLOW-008 | Xem video giới thiệu | Visitor | VERIFIED | 001 |

---

# FLOW-001 — Duyệt sản phẩm theo danh mục

| Item | Value |
|---|---|
| Actor | Visitor |
| Start | PAGE-001 (hoặc bất kỳ trang nào có menu) |
| Preconditions | Không |
| End state | Visitor xem thông số sản phẩm và chọn kênh liên hệ |
| Status | VERIFIED (bước 1–5), OBSERVED (bước 6) |
| Evidence | EV-0101, EV-0104, EV-0105, EV-0106, EV-0215, EV-0217, EV-0218 |

## Steps
| # | Page | Action | System response | Feature | Status | Evidence |
|---|---|---|---|---|---|---|
| 1 | PAGE-001 | Bấm "Sản phẩm" (menu) hoặc thẻ danh mục ở khối "Danh mục sản phẩm" | Mở `/san-pham` hoặc `/danh-muc-san-pham/{slug}` | NAV-001, HOME-003 | VERIFIED (điều hướng GET) | EV-0104, EV-0105 |
| 2 | PAGE-004 | Bấm danh mục ở sidebar | Lưới lọc theo danh mục, mục active nền vàng | PROD-002 | VERIFIED | EV-0105 |
| 3 | PAGE-005 | Bấm "Sau →" / số trang | Trang kế tiếp, 16 SP/trang | NAV-006 | VERIFIED | EV-0218 |
| 4 | PAGE-005 | Bấm thẻ sản phẩm | Trang chi tiết | PROD-003 | VERIFIED | EV-0106 |
| 5 | PAGE-006 | Bấm thumbnail | Đổi ảnh lớn | PROD-004 | VERIFIED | EV-0215 |
| 6 | PAGE-006 | Bấm nút nổi Zalo/Gọi/Email hoặc HOTLINE | Mở ứng dụng ngoài | CONTACT-003/004 | OBSERVED | EV-0207 |

## Decision points
- Danh mục có sản phẩm hay không.
- Visitor xem sản phẩm liên quan (carousel) hay liên hệ.

## Alternate paths
- A1: Từ trang chủ "Sản phẩm nổi bật" → "Xem chi tiết" → PAGE-006.
- A2: Từ carousel "Sản phẩm khác của {danh mục}" → sản phẩm khác.

## Failure paths
- F1: Danh mục rỗng (Laser Light) → thông điệp + "Xem tất cả sản phẩm" (EV-0217).
- F2: Không có nút "Yêu cầu báo giá" trên trang sản phẩm → visitor phải tự chọn kênh liên hệ chung (OBSERVED; khoảng trống UX).

```mermaid
flowchart TD
  S([Visitor]) --> H[PAGE-001 Trang chủ]
  H -->|menu Sản phẩm| L[PAGE-004 Tất cả sản phẩm]
  H -->|thẻ danh mục| C[PAGE-005 Danh mục]
  L -->|sidebar| C
  C -->|0 sản phẩm| E[Thông điệp rỗng] --> L
  C -->|phân trang| C
  C -->|thẻ SP| D[PAGE-006 Chi tiết SP]
  L -->|thẻ SP| D
  D -->|thumbnail| D
  D -->|SP liên quan| D
  D -.->|nút nổi / hotline - rời site| X([Zalo / Gọi / Email / Facebook])
```

---

# FLOW-002 — Tìm kiếm sản phẩm

| Item | Value |
|---|---|
| Actor | Visitor |
| Start | Header mọi trang |
| End state | Mở trang chi tiết từ kết quả |
| Status | VERIFIED |
| Evidence | EV-0208, EV-0209, EV-0210, EV-0222 |

## Steps
| # | Page | Action | System response | Feature | Status | Evidence |
|---|---|---|---|---|---|---|
| 1 | Bất kỳ (desktop) | Gõ từ khóa vào ô "Tìm kiếm …", Enter | GET `/?s=` | SEARCH-001 | VERIFIED | EV-0209 |
| 1' | Bất kỳ (mobile) | Bấm icon kính lúp | Popup tìm kiếm | SEARCH-002 | VERIFIED | EV-0222 |
| 2 | PAGE-023 | Xem kết quả | "Có N kết quả", danh sách | SEARCH-003 | VERIFIED | EV-0209 |
| 3 | PAGE-023 | Bấm "Xem chi tiết" | Trang chi tiết | PROD-003 | OBSERVED (link) | EV-0209 |

## Failure paths
- F1: 0 kết quả → thông điệp gợi ý + "Về trang chủ" (VERIFIED EV-0210).
- F2: Nhiều hơn 10 kết quả → phân trang UNKNOWN.

```mermaid
flowchart TD
  A[Header] -->|desktop: nhập + Enter| R[PAGE-023 Kết quả]
  M[Header mobile] -->|icon kính lúp| P[Popup tìm kiếm] -->|Enter| R
  R -->|N > 0| D[Chi tiết SP / bài viết]
  R -->|N = 0| Z[Không tìm thấy] -->|Về trang chủ| H[PAGE-001]
  R -.->|N > 10, UNKNOWN| R2[Trang kết quả 2]
```

---

# FLOW-003 — Xem dự án tham khảo

| Item | Value |
|---|---|
| Actor | Visitor |
| Start | PAGE-001 khối "Dự án đã thi công" hoặc menu "Thi công"/"Thiết kế" |
| End state | Đọc chi tiết dự án; chuyển bài kế |
| Status | VERIFIED (điều hướng) |
| Evidence | EV-0107, EV-0109, EV-0202, EV-0219, EV-0220 |

## Steps
| # | Page | Action | System response | Feature | Status | Evidence |
|---|---|---|---|---|---|---|
| 1 | PAGE-001 | Bấm "Xem thêm" trên thẻ dự án | Chi tiết dự án | HOME-002 | VERIFIED (link GET) | EV-0101 |
| 1' | Menu | Bấm "Thi công" | `/category/du-an/` lưới 12 dự án | PROJ-001 | VERIFIED | EV-0107 |
| 2 | PAGE-009 | Đọc nội dung, xem lượt xem | — | PROJ-003, STAT-001 | OBSERVED | EV-0220 |
| 3 | PAGE-009 | Bấm "Bài tiếp" | Bài kế tiếp (có thể không phải dự án) | PROJ-003 | OBSERVED | EV-0220 |

## Failure paths
- F1: Bấm "Xem tất cả →" ở trang chủ → `/du-an` **404** (VERIFIED EV-0219). Visitor phải dùng menu "Thi công".

```mermaid
flowchart TD
  H[PAGE-001] -->|Xem thêm| D[PAGE-009 Chi tiết dự án]
  H -->|Xem tất cả| E404[PAGE-020 404]
  N[Menu Thi công] --> L[PAGE-007 Danh mục dự án] -->|Xem dự án| D
  L -->|phân trang 1-3| L
  D -->|Bài trước / Bài tiếp| D2[Bài khác - có thể là chính sách]
```

---

# FLOW-004 — Gửi yêu cầu liên hệ qua form

| Item | Value |
|---|---|
| Actor | Visitor |
| Start | PAGE-003 |
| Preconditions | Không |
| End state | UNKNOWN (form không được gửi trong khảo sát) |
| Status | VERIFIED tới bước 3; bước 4–5 UNKNOWN |
| Evidence | EV-0103, EV-0214 |

## Steps
| # | Page | Action | System response | Feature | Status | Evidence |
|---|---|---|---|---|---|---|
| 1 | Menu/nút "Liên hệ với chúng tôi" | Mở `/lien-he/` | Trang liên hệ | NAV-001 | VERIFIED | EV-0103 |
| 2 | PAGE-003 | Nhập thông tin | — | CONTACT-002 | — | — |
| 3 | PAGE-003 | Bấm "Gửi tin nhắn" khi thiếu/sai trường | Trình duyệt hiện lỗi, không gửi | CONTACT-002 | VERIFIED | EV-0214 |
| 4 | PAGE-003 | Gửi form hợp lệ | POST `/lien-he/` | CONTACT-002 | UNKNOWN | — |
| 5 | ? | — | Thông báo kết quả / email | CONTACT-002 | UNKNOWN | — |

```mermaid
flowchart TD
  A[PAGE-003 Liên hệ] --> F[Điền form]
  F --> V{Họ tên & Email hợp lệ?}
  V -->|Không| ERR[Lỗi validation trình duyệt] --> F
  V -->|Có| P[POST /lien-he/]
  P -.->|UNKNOWN| OK[Thông báo thành công?]
  P -.->|UNKNOWN| FAIL[Lỗi / spam?]
```

---

# FLOW-005 — Tìm & tải tài liệu kỹ thuật

| Item | Value |
|---|---|
| Actor | Visitor (kỹ thuật viên, khách hàng) |
| Start | Menu "Download" |
| End state | Tải file (INFERRED) |
| Status | VERIFIED bước 1–2; bước 3 INFERRED |
| Evidence | EV-0211, EV-0212, EV-0213 |

## Steps
| # | Page | Action | System response | Feature | Status | Evidence |
|---|---|---|---|---|---|---|
| 1 | PAGE-012 | Mở `/download/` | 10 file, tab "Tất cả" | DL-001 | VERIFIED | EV-0211 |
| 2 | PAGE-012 | Bấm tab danh mục | Lọc tại chỗ, URL `?category=` | DL-001 | VERIFIED | EV-0212 |
| 3 | PAGE-012 | Bấm "Tải xuống" | AJAX ghi lượt tải + tải file | DL-003 | INFERRED | EV-0213 |

```mermaid
flowchart TD
  M[Menu Download] --> D[PAGE-012 Tất cả]
  D -->|tab danh mục| F[Danh sách đã lọc ?category=slug]
  F -->|tab Tất cả| D
  F -.->|Tải xuống - INFERRED| X[admin-ajax.php ghi lượt tải → file PDF/MP4]
```

---

# FLOW-006 — Điều hướng trên mobile

| Item | Value |
|---|---|
| Actor | Visitor dùng điện thoại/tablet |
| Status | VERIFIED |
| Evidence | EV-0221, EV-0222, EV-0223 |

## Steps
1. Header mobile: logo, icon tìm kiếm; thanh dưới "Home | Về chúng tôi | Xem thêm ☰" (VERIFIED).
2. Bấm "Xem thêm" → overlay 8 mục; bấm ✕ để đóng (đóng: OBSERVED nút, chưa bấm).
3. Bấm một mục → trang tương ứng.
- Failure: nút liên hệ nổi đè lên overlay, có thể che mục "Liên hệ"/"Download" (OBSERVED ảnh).

```mermaid
flowchart TD
  H[Header mobile] -->|Xem thêm| O[Overlay menu 8 mục]
  O -->|chọn mục| P[Trang đích]
  O -.->|✕| H
  H -->|kính lúp| S[Popup tìm kiếm]
```

---

# FLOW-007 — Liên hệ nhanh

Từ mọi trang, visitor bấm: HOTLINE (header desktop) → `tel:`; nút nổi Facebook (fanpage, tab mới?), Zalo (`zalo.me`), Gọi (`tel:`), Email (`mailto:`). Kết thúc ngoài website. Status OBSERVED (EV-0101, EV-0207). Không có tracking chuyển đổi quan sát được (UNKNOWN).

---

# FLOW-008 — Xem video giới thiệu

Trang chủ → khối "Video HTC Light" → bấm thẻ → modal phát MP4 → "Đóng". Status VERIFIED (EV-0204, EV-0205).

```mermaid
flowchart LR
  H[PAGE-001 khối Video] -->|bấm thẻ| M[Modal video MP4] -->|Đóng| H
```

## FLOW-009 — Admin cập nhật sản phẩm và hiển thị trang chủ
| Mục | Giá trị |
|---|---|
| Actor | Admin ("Quản lý") |
| Status | OBSERVED (màn hình đã khảo sát; bước Lưu **không thực hiện**) |
| Evidence | EV-0402, EV-0404 |

```mermaid
flowchart TD
  A[Đăng nhập /wp-login.php] --> B[Sản phẩm > Tất cả sản phẩm]
  B --> C{Thêm mới hay sửa?}
  C -->|Sửa| D[Mở sản phẩm]
  C -->|Thêm| D2[Thêm sản phẩm mới - không khảo sát]
  D --> E[Sửa tiêu đề, thông số trong nội dung, mô tả ngắn]
  E --> F[Chọn danh mục, ảnh đại diện, album ảnh]
  F --> G[Tích 'Hiển thị trên trang chủ' nếu muốn hiện ở khối sản phẩm trang chủ]
  G --> H[Cập nhật / Lưu nháp]
  H --> I[Trang public cập nhật - kết quả lưu: UNKNOWN, chưa thực hiện]
```
Nhánh lỗi: validation phía server khi lưu UNKNOWN; mất phiên → quay về wp-login (OBSERVED cơ chế WP chuẩn).

## FLOW-010 — Admin quản lý file download
Download Files > sửa file → chọn file từ thư viện (File URL), nhập kích thước, chọn loại, chọn danh mục → Cập nhật. Lượt tải có thể sửa tay. Status: OBSERVED (EV-0411); không lưu.
