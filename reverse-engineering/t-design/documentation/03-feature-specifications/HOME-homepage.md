# HOME-001…HOME-009 — Trang chủ

## Overview
- Module: HOME · Actor: Visitor · Priority: P1/P2 · Access: PUBLIC · Page: PAGE-001
- Status: HOME-001, 002, 009 VERIFIED; còn lại OBSERVED
- Evidence chính: EV-0101 (DOM), EV-0203 (danh sách section), ảnh [1440 full](../../raw/screenshots/public/t-design-vn-9fe9bfb2__1440x900__full.png)

## Cấu trúc section (theo thứ tự, EV-0203)
| # | Section (class) | Feature | Nội dung | Tương tác |
|---|---|---|---|---|
| 1 | banner-home | HOME-001 | 4 slide ảnh banner (logo HTC Light + sản phẩm) | Mũi tên ‹ › tròn trắng, 4 chấm; click "›" chuyển slide (VERIFIED EV-0201). Autoplay: UNKNOWN |
| 2 | du-an-home "Dự án đã thi công" | HOME-002 | Thẻ dự án: ảnh, tiêu đề, trích đoạn, nút "Xem thêm"; desktop 2 hàng × 4 | Tự chạy (VERIFIED EV-0202), mũi tên; nút "Xem tất cả →" → `/du-an` **404** (EV-0219) |
| 3 | category-home "Danh mục sản phẩm" | HOME-003 | Thẻ danh mục: ảnh, tên, "{N} Sản phẩm" (Effect Light 8, KTV 24, Moving Head Light 21, Moving Head Wash Light 5) | Carousel, mũi tên |
| 4 | product-home "Sản phẩm nổi bật" | HOME-004 | Thẻ sản phẩm: ảnh, tên, trích thông số, nút "Xem chi tiết"; 2 hàng × 4 | Carousel; "Xem tất cả →" → `/san-pham` |
| 5 | about-htc-section "Về HTC Light" | HOME-005 | Đoạn giới thiệu, chỉ số "30+ Patents", "70+ Công ty hợp tác", logo chứng nhận (ISO, RoHS, CE, FC, BIS), ảnh nhà máy | Nút "Tìm hiểu thêm" → `/ve-htc-light` **404** (EV-0219) |
| 6 | htc-vs-section "Vì sao lựa chọn chúng tôi" | HOME-006 | Trái: slide-fade ảnh "TƯ VẤN GIẢI PHÁP PHÙ HỢP" + nút "Learn More" (→ `#`); phải: 4 lý do có icon (Tư vấn giải pháp phù hợp, Giải quyết nỗi lo về sản phẩm, Sản phẩm chính hãng chất lượng cao, Hỗ trợ kỹ thuật 24/7) | Mũi tên ‹ ›, 4 chấm |
| 7 | bd-home | HOME-007 | 4 chỉ số: "4+ Năm kinh nghiệm", "2 125+ Khách hàng", "850+ Dự án", "42+ Đối tác" | Hiệu ứng đếm số: UNKNOWN |
| 8 | container-hsct-home / hdct-home "Hoạt động của chúng tôi" | HOME-008 | Thẻ bài tin tức (ảnh + tiêu đề) | Carousel, mũi tên |
| 9 | htc-video-section "Video HTC Light" | HOME-009 | 4 thẻ video (Bar Phi thuyền 250m, Phi thuyền TPT club, Video 3D Bar 400m, Video 3D nâng hạ) | Click thẻ → modal phát `<video>` MP4 tự host; nút "Đóng" (VERIFIED EV-0204, EV-0205) |
| 10 | footer | NAV-005 | | |

## HOME-009 — Main flow (VERIFIED)
1. Visitor bấm một thẻ video (`.htc-video-card`, `role=button`, `aria-label="Phát video: {tên}"`, `data-video-src={mp4}`).
2. Modal `#htc-video-modal` hiện (display flex) với phần tử `<video>` nguồn từ `data-video-src`.
3. Bấm "Đóng" → modal ẩn.
- Tự phát khi mở, đóng bằng phím Esc / bấm nền: UNKNOWN.
- Ảnh thumbnail video trống trong ảnh chụp (OBSERVED) — Q-013.

## Business Rules
BR-022, BR-023, BR-024, BR-025, BR-033

## UI States
| State | Observed? | Description | Evidence |
|---|---|---|---|
| Default | Có | 10 section trên nền đen | EV-0101 |
| Carousel đang chạy | Có | Dịch ngang theo độ rộng khung | EV-0201, EV-0202 |
| Modal video mở | Có | Overlay + video | EV-0204 |
| Lỗi tải video | Không | — | — |

## Evidence
EV-0101, EV-0201…EV-0205, EV-0219, EV-0301

## Open Questions
- Q-007 Link hỏng "Xem tất cả" / "Tìm hiểu thêm" / "Learn More" — đích mong muốn?
- Q-008 Nguồn số liệu chỉ số (nhập tay hay tính tự động?).
- Q-009 Tiêu chí "Sản phẩm nổi bật" và "Dự án đã thi công" trên trang chủ.
- Q-013 Thumbnail video.
