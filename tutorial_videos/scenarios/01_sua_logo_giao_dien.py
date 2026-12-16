"""
Sample Tutorial 01: Cấu hình Logo & Giao diện Website (/admin/appearance/)
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from recorder import TutorialRecorder, prewarm_tts

NARRATIONS = {
    "intro": (
        "Chào mừng bạn đến với video hướng dẫn thay đổi logo và cấu hình giao diện website "
        "trên hệ thống quản trị."
    ),
    "s1": "Bước một: Tại thanh menu bên trái, trong nhóm Trang chủ, bạn nhấn chọn mục Giao diện.",
    "s2": "Bước hai: Nếu muốn đổi nhanh phong cách màu sắc, bạn có thể nhấn chọn một trong các bộ màu gợi ý sẵn ở đầu trang.",
    "s3": "Bước ba: Để thay đổi logo, tại khung Logo và Font chữ, bạn nhấn nút Đổi hoặc Chọn ảnh ở mục Logo chế độ Sáng hoặc chế độ Tối.",
    "s4": "Bước bốn: Trong cửa sổ Thư viện media, bạn có thể nhấn Tải lên để thêm ảnh logo mới từ máy tính, hoặc chọn trực tiếp ảnh có sẵn rồi nhấn nút Chọn.",
    "s5": "Bước năm: Bạn có thể chọn font chữ hỗ trợ tiếng Việt ở bên trái và quan sát ngay kết quả hiển thị cho cả hai chế độ Sáng và Tối ở khung Xem trước nhanh bên phải.",
    "s6": "Bước sáu: Nếu cần tùy chỉnh chi tiết theo nhận diện thương hiệu, bạn có thể chọn màu hoặc nhập trực tiếp mã màu cho từng chế độ Sáng và Tối ở bên dưới.",
    "s7": "Bước bảy: Sau khi hoàn tất các thiết lập, nhấn nút Lưu cấu hình ở góc dưới bên phải để áp dụng thay đổi lên toàn bộ website.",
    "done": "Như vậy là bạn đã hoàn tất hướng dẫn sửa logo và cấu hình giao diện website. Chúc bạn thao tác thành công!",
}


def run() -> None:
    prewarm_tts(list(NARRATIONS.values()))

    with TutorialRecorder(
        slug="01-sua-logo-va-giao-dien",
        title="Cấu hình Logo & Giao diện Website",
        subtitle="Hướng dẫn thay đổi logo sáng/tối, chọn font chữ và bảng màu thương hiệu",
    ) as rec:
        rec.show_intro(
            narration=NARRATIONS["intro"],
            initial_url="/admin/",
        )

        # Bước 1: Mở trang Giao diện từ sidebar
        def open_appearance(page):
            nav_link = page.locator('aside a[href="/admin/appearance/"]').first
            rec.move_and_click(nav_link, pause_before=0.45)
            page.wait_for_selector("text=Logo & Font chữ", timeout=15000)
            page.wait_for_load_state("networkidle")

        rec.step(
            badge="Bước 1",
            caption="Tại thanh menu bên trái, nhóm Trang chủ, nhấn chọn mục Giao diện.",
            narration="Bước một: Tại thanh menu bên trái, trong nhóm Trang chủ, bạn nhấn chọn mục Giao diện.",
            action=open_appearance,
        )

        # Bước 2: Chọn bộ màu gợi ý nhanh
        def pick_preset(page):
            presets_panel = page.locator("section, div").filter(has_text="Bộ màu gợi ý nhanh").first
            preset_btns = page.locator("button").filter(has=page.locator("span.rounded-full"))
            if preset_btns.count() >= 2:
                rec.move_and_click(preset_btns.nth(1), pause_before=0.45)
                rec.wait(0.4)
                rec.move_and_click(preset_btns.nth(0), pause_before=0.35)
            else:
                rec.highlight(presets_panel)

        rec.step(
            badge="Bước 2",
            caption="Chọn nhanh một bộ màu gợi ý sẵn tại khung Bộ màu gợi ý nhanh.",
            narration="Bước hai: Nếu muốn đổi nhanh phong cách màu sắc, bạn có thể nhấn chọn một trong các bộ màu gợi ý sẵn ở đầu trang.",
            action=pick_preset,
        )

        # Bước 3: Mở thư viện media để đổi Logo chế độ Sáng
        def open_logo_picker(page):
            logo_btn = page.locator('button:has-text("Đổi"), button:has-text("Chọn ảnh")').first
            rec.move_and_click(logo_btn, pause_before=0.45)
            page.wait_for_selector("text=Chọn một tệp từ thư viện", timeout=10000)
            page.wait_for_load_state("networkidle")
            rec.wait(0.4)

        rec.step(
            badge="Bước 3",
            caption="Tại khung Logo & Font chữ, nhấn nút Đổi hoặc Chọn ảnh ở mục Logo chế độ Sáng.",
            narration="Bước ba: Để thay đổi logo, tại khung Logo và Font chữ, bạn nhấn nút Đổi hoặc Chọn ảnh ở mục Logo chế độ Sáng hoặc chế độ Tối.",
            action=open_logo_picker,
        )

        # Bước 4: Chọn ảnh trong MediaPicker
        def pick_media_item(page):
            upload_btn = page.locator('button:has-text("Tải lên")').first
            if upload_btn.is_visible():
                rec.highlight(upload_btn)
                rec.wait(0.8)
            media_cards = page.locator("div.grid button.aspect-square")
            if media_cards.count() > 0:
                rec.move_and_click(media_cards.first, pause_before=0.4, keep_highlight=True)
                rec.wait(0.3)
                confirm_btn = page.get_by_role("button", name="Chọn", exact=True)
                rec.move_and_click(confirm_btn, pause_before=0.35)
            else:
                close_btn = page.locator('button[aria-label="Đóng"], button:has-text("Đóng")').first
                if close_btn.is_visible():
                    rec.move_and_click(close_btn, pause_before=0.3)
                else:
                    page.keyboard.press("Escape")

        rec.step(
            badge="Bước 4",
            caption="Tải logo mới từ máy tính bằng nút Tải lên, hoặc chọn ảnh có sẵn rồi nhấn Chọn.",
            narration="Bước bốn: Trong cửa sổ Thư viện media, bạn có thể nhấn Tải lên để thêm ảnh logo mới từ máy tính, hoặc chọn trực tiếp ảnh có sẵn rồi nhấn nút Chọn.",
            action=pick_media_item,
        )

        # Bước 5: Chọn Font chữ & xem trước nhanh
        def select_font_and_preview(page):
            font_select = page.locator("#sa-font")
            rec.highlight(font_select)
            options = font_select.locator("option").all_text_contents()
            current_val = font_select.input_value()
            if len(options) >= 2:
                alt = next((o for o in options if o != current_val), options[0])
                rec.move_and_select(font_select, alt, pause_before=0.35)
                rec.wait(0.4)
                rec.move_and_select(font_select, current_val, pause_before=0.3)

            preview_heading = page.locator("text=Xem trước nhanh").first
            preview_panel = preview_heading.locator("xpath=ancestor::div[1]")
            rec.highlight(preview_panel)

        rec.step(
            badge="Bước 5",
            caption="Chọn Font chữ tiếng Việt và kiểm tra ngay kết quả ở khung Xem trước nhanh bên phải.",
            narration="Bước năm: Bạn có thể chọn font chữ hỗ trợ tiếng Việt ở bên trái và quan sát ngay kết quả hiển thị cho cả hai chế độ Sáng và Tối ở khung Xem trước nhanh bên phải.",
            action=select_font_and_preview,
        )

        # Bước 6: Tùy chỉnh bảng màu chi tiết
        def highlight_colors(page):
            rec.clear_highlight()
            light_primary = page.locator("#l-primary")
            rec.highlight(light_primary)
            rec.wait(0.8)
            dark_primary = page.locator("#d-primary")
            rec.highlight(dark_primary)

        rec.step(
            badge="Bước 6",
            caption="Tinh chỉnh mã màu chủ đạo, màu nền và màu chữ cho chế độ Sáng và chế độ Tối.",
            narration="Bước sáu: Nếu cần tùy chỉnh chi tiết theo nhận diện thương hiệu, bạn có thể chọn màu hoặc nhập trực tiếp mã màu cho từng chế độ Sáng và Tối ở bên dưới.",
            action=highlight_colors,
        )

        # Bước 7: Lưu cấu hình
        def save_settings(page):
            save_btn = page.locator('button[type="submit"]:has-text("Lưu cấu hình")')
            rec.move_and_click(save_btn, pause_before=0.45)
            page.wait_for_selector("text=Đã lưu cấu hình giao diện", timeout=10000)

        rec.step(
            badge="Bước 7",
            caption="Nhấn Lưu cấu hình và chờ thông báo lưu thành công xuất hiện.",
            narration="Bước bảy: Sau khi hoàn tất các thiết lập, nhấn nút Lưu cấu hình ở góc dưới bên phải để áp dụng thay đổi lên toàn bộ website.",
            action=save_settings,
            post_pause=0.6,
        )

        # Kết thúc
        rec.step(
            badge="Hoàn tất",
            caption="Bạn đã hoàn tất việc cấu hình logo và giao diện website!",
            narration="Như vậy là bạn đã hoàn tất hướng dẫn sửa logo và cấu hình giao diện website. Chúc bạn thao tác thành công!",
            action=lambda p: rec.clear_highlight(),
            post_pause=0.8,
        )


if __name__ == "__main__":
    run()
