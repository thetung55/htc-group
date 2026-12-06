# SEARCH-001…003 — Tìm kiếm toàn site

## Overview
- Module: SEARCH · Actor: Visitor · Priority: P1 · Access: PUBLIC
- Status: VERIFIED (GET, read-only) · Confidence: High
- Pages: header mọi trang → PAGE-023

## Description
Form tìm kiếm WordPress chuẩn: `form[role=search] method=get action=/`, input `s` (placeholder "Tìm kiếm …", nhãn ẩn "Tìm kiếm cho:"), nút submit ẩn — gửi bằng Enter (EV-0208). Mobile: icon `#searchBtn` mở popup `#searchPopup` chứa cùng form (EV-0222).

## Preconditions
Không.

## Trigger
Nhập từ khóa và nhấn Enter.

## Main Flow
1. Visitor nhập từ khóa vào ô tìm kiếm.
2. Trình duyệt chuyển tới `/?s={từ khóa}`.
3. Trang kết quả hiển thị: breadcrumb "Trang chủ / Tìm kiếm", ô tìm kiếm, tiêu đề "Kết quả tìm kiếm cho: "{từ khóa}"", dòng "Có {N} kết quả", danh sách item (tiêu đề, trích đoạn ~100 ký tự kết thúc "…", link "Xem chi tiết") — EV-0209.

## Alternative / Exception Flows
- E1 Không có kết quả: "Có 0 kết quả", "Không tìm thấy kết quả phù hợp", "Hãy thử lại với từ khóa khác hoặc quay về trang chủ.", ô tìm kiếm và nút "Về trang chủ" (EV-0210).
- E2 Từ khóa rỗng: UNKNOWN (chưa thử).
- E3 Nhiều trang kết quả (35 kết quả, 10 hiển thị): phân trang kết quả UNKNOWN.

## Inputs
| Field | Type | Required | Validation | Evidence |
|---|---|---|---|---|
| s | search | Không (HTML) | Không có ràng buộc client-side | EV-0208 |

## Outputs / Visible Result
Danh sách kết quả; với "moving head" mọi kết quả đầu là sản phẩm (CPT `sanpham`).

## Business Rules
- BR-006 (10 kết quả/trang — OBSERVED), BR-007 (phạm vi tìm kiếm), BR-034 (trạng thái rỗng)

## Permissions
Không áp dụng (public).

## UI States
| State | Observed? | Description | Evidence |
|---|---|---|---|
| Default | Có | Ô tìm kiếm viền bo tròn trên header | EV-0101 |
| Loading | Không | Full page reload | — |
| Empty | Có | Thông điệp + "Về trang chủ" | EV-0210 |
| Success | Có | Danh sách kết quả | EV-0209 |

## Evidence
EV-0208, EV-0209, EV-0210, EV-0222

## Open Questions
- Q-012 Phạm vi tìm kiếm (sản phẩm, bài viết, file download?), thứ tự xếp hạng, phân trang kết quả.
