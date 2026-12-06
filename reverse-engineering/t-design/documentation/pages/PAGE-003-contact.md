# PAGE-003 — Liên hệ

| Item | Value |
|---|---|
| URL pattern | /lien-he |
| Access level | PUBLIC |
| Template | page-contact |
| Purpose | Cung cấp kênh liên hệ và nhận yêu cầu qua form |
| Status | OBSERVED · validation client VERIFIED · gửi form UNKNOWN |
| Screenshots | [1440](../../raw/screenshots/public/t-design-vn-lien-he-cc50acb3__1440x900__full.png) · [768](../../raw/screenshots/public/t-design-vn-lien-he-cc50acb3__768x1024__full.png) · [390](../../raw/screenshots/public/t-design-vn-lien-he-cc50acb3__390x844__full.png) · [form](../../raw/screenshots/public/interactions/contact-form.png) |
| Observation | EV-0103, EV-0214 |

## Layout and sections
| # | Section | Content | Components |
|---|---|---|---|
| 1 | Banner | ảnh đèn sân khấu + logo HTC LIGHT | UI-004 |
| 2 | Thông tin | trái: 5 mục liên hệ; phải: thẻ "Contact Us" | UI-018 |
| 3 | Form | trái: ảnh đội ngũ; phải: tiêu đề "LIÊN HỆ", lời mời, form 5 trường | UI-017 |
| 4 | Bản đồ | iframe full-width | UI-026 |
| 5 | Footer | | UI-023 |

## Forms, validation and states
| Form / field | Rules (OBSERVED client-side) | Messages | States seen | Evidence |
|---|---|---|---|---|
| fullname | required | "Please fill out this field." | lỗi | EV-0214 |
| email | required, type=email | "Please include an '@'…" | lỗi | EV-0214 |
| phone | type=tel, không bắt buộc | — | — | EV-0214 |
| company | không bắt buộc | — | — | EV-0214 |
| message | nhãn có "*", không required | — | — | EV-0214 |
| Submit | POST /lien-he/ | UNKNOWN | không gửi | — |

## Responsive behavior
| Viewport | Changes | Evidence |
|---|---|---|
| 1440 | 2 cột | EV-0301 |
| 768 / 390 | các khối xếp dọc (xem ảnh) | EV-0301 |

## Related features
CONTACT-001…005 · Unknowns: Q-002, Q-023
