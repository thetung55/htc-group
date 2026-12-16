"""
Batch 1: Admin Tutorial Videos 01 - 05
- 01-dang-nhap-va-tong-quan.mp4
- 02-sua-logo-va-giao-dien.mp4
- 03-quan-ly-banner.mp4
- 04-quan-ly-du-an.mp4
- 05-quan-ly-bai-viet.mp4
"""

import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from recorder import (
    DEFAULT_ADMIN_PASS,
    DEFAULT_ADMIN_USER,
    TutorialRecorder,
    prewarm_tts,
)


def pick_first_media_in_modal(rec: TutorialRecorder, page) -> bool:
    """Select first item in open MediaPicker modal and confirm, or close if empty."""
    page.wait_for_selector("text=Chọn một tệp từ thư viện", timeout=10000)
    page.wait_for_load_state("networkidle")
    rec.wait(0.4)
    cards = page.locator("div.grid button.aspect-square")
    if cards.count() > 0:
        rec.move_and_click(cards.first, pause_before=0.35, keep_highlight=True)
        rec.wait(0.25)
        confirm_btn = page.get_by_role("button", name="Chọn", exact=True)
        rec.move_and_click(confirm_btn, pause_before=0.3)
        return True
    page.keyboard.press("Escape")
    return False


# =====================================================================
# VIDEO 01: Đăng nhập & Tổng quan Bảng điều khiển
# =====================================================================
def video_01_login_dashboard() -> None:
    narrs = {
        "intro": "Chào mừng bạn đến với chuỗi video hướng dẫn sử dụng trang quản trị website Raven Black. Trong video đầu tiên này, chúng ta sẽ tìm hiểu cách đăng nhập và làm quen với bảng điều khiển tổng quan.",
        "s1": "Bước một: Truy cập đường dẫn đăng nhập của hệ thống quản trị, nhập tên đăng nhập hoặc địa chỉ email vào ô đầu tiên.",
        "s2": "Bước hai: Nhập mật khẩu tài khoản quản trị vào ô Mật khẩu. Nếu quên mật khẩu, bạn có thể nhấn liên kết Quên mật khẩu ở bên dưới.",
        "s3": "Bước ba: Nhấn nút Đăng nhập để truy cập vào hệ thống quản trị.",
        "s4": "Bước bốn: Sau khi đăng nhập thành công, màn hình Bảng điều khiển hiển thị các thẻ thống kê nhanh và danh sách cập nhật gần nhất.",
        "s5": "Bước năm: Thanh menu bên trái được chia thành các nhóm rõ ràng gồm Nội dung, Trang chủ, Khách hàng và Hệ thống giúp bạn dễ dàng thao tác.",
        "done": "Bạn đã hoàn tất làm quen với màn hình đăng nhập và bảng điều khiển. Hẹn gặp lại bạn ở video tiếp theo!",
    }
    prewarm_tts(list(narrs.values()))

    with TutorialRecorder(
        slug="01-dang-nhap-va-tong-quan",
        title="Đăng nhập & Tổng quan Quản trị",
        subtitle="Hướng dẫn đăng nhập hệ thống và làm quen với Bảng điều khiển",
        use_auth=False,
    ) as rec:
        rec.show_intro(narrs["intro"], initial_url="/login/")

        rec.step(
            "Bước 1",
            "Nhập tên đăng nhập hoặc email quản trị vào ô Tên đăng nhập.",
            narrs["s1"],
            action=lambda p: rec.move_and_fill(p.locator('input[name="userNameOrEmail"]'), DEFAULT_ADMIN_USER, delay_ms=55),
        )
        rec.step(
            "Bước 2",
            "Nhập mật khẩu tài khoản vào ô Mật khẩu.",
            narrs["s2"],
            action=lambda p: rec.move_and_fill(p.locator('input[name="password"]'), DEFAULT_ADMIN_PASS, delay_ms=45),
        )

        def do_login(p):
            rec.move_and_click(p.locator('button[type="submit"]'), pause_before=0.35)
            p.wait_for_url(re.compile(r".*/admin/?$"), timeout=20000)
            p.wait_for_load_state("networkidle")
            rec.wait(0.5)

        rec.step(
            "Bước 3",
            "Nhấn nút Đăng nhập để vào trang quản trị.",
            narrs["s3"],
            action=do_login,
        )
        rec.step(
            "Bước 4",
            "Xem nhanh số liệu thống kê tổng quan trên Bảng điều khiển.",
            narrs["s4"],
            action=lambda p: rec.highlight(p.locator("main h1, main .grid").first),
        )
        rec.step(
            "Bước 5",
            "Sử dụng thanh menu bên trái để chuyển nhanh giữa các nhóm tính năng quản trị.",
            narrs["s5"],
            action=lambda p: rec.highlight(p.locator("aside nav").first),
        )
        rec.step(
            "Hoàn tất",
            "Hoàn tất hướng dẫn đăng nhập và tổng quan hệ thống quản trị!",
            narrs["done"],
            action=lambda p: rec.clear_highlight(),
            post_pause=0.7,
        )


# =====================================================================
# VIDEO 02: Sửa Logo & Cấu hình Giao diện
# =====================================================================
def video_02_appearance() -> None:
    narrs = {
        "intro": "Chào mừng bạn đến với video hướng dẫn thay đổi logo và cấu hình giao diện website trên hệ thống quản trị.",
        "s1": "Bước một: Tại thanh menu bên trái, trong nhóm Trang chủ, bạn nhấn chọn mục Giao diện.",
        "s2": "Bước hai: Nếu muốn đổi nhanh phong cách màu sắc, bạn có thể nhấn chọn một trong các bộ màu gợi ý sẵn ở đầu trang.",
        "s3": "Bước ba: Để thay đổi logo, tại khung Logo và Font chữ, bạn nhấn nút Đổi hoặc Chọn ảnh ở mục Logo chế độ Sáng hoặc chế độ Tối.",
        "s4": "Bước bốn: Trong cửa sổ Thư viện media, bạn có thể nhấn Tải lên để thêm ảnh logo mới, hoặc chọn ảnh có sẵn rồi nhấn nút Chọn.",
        "s5": "Bước năm: Chọn font chữ hỗ trợ tiếng Việt ở bên trái và xem ngay kết quả hiển thị cho cả hai chế độ Sáng và Tối ở khung Xem trước nhanh.",
        "s6": "Bước sáu: Bạn cũng có thể tinh chỉnh mã màu chủ đạo, màu nền và màu chữ riêng cho từng chế độ ở bên dưới.",
        "s7": "Bước bảy: Cuối cùng, nhấn nút Lưu cấu hình ở góc dưới bên phải để áp dụng thay đổi lên toàn bộ website.",
        "done": "Như vậy là bạn đã hoàn tất hướng dẫn sửa logo và cấu hình giao diện website. Chúc bạn thao tác thành công!",
    }
    prewarm_tts(list(narrs.values()))

    with TutorialRecorder(
        slug="02-sua-logo-va-giao-dien",
        title="Sửa Logo & Cấu hình Giao diện",
        subtitle="Thay đổi logo chế độ sáng/tối, chọn font chữ tiếng Việt và bảng màu thương hiệu",
    ) as rec:
        rec.show_intro(narrs["intro"], initial_url="/admin/")

        def open_page(p):
            rec.move_and_click(p.locator('aside a[href="/admin/appearance/"]').first, pause_before=0.4)
            p.wait_for_selector("text=Logo & Font chữ", timeout=15000)
            p.wait_for_load_state("networkidle")

        rec.step("Bước 1", "Tại menu Trang chủ bên trái, nhấn chọn mục Giao diện.", narrs["s1"], action=open_page)

        def pick_preset(p):
            btns = p.locator("button").filter(has=p.locator("span.rounded-full"))
            if btns.count() >= 2:
                rec.move_and_click(btns.nth(1), pause_before=0.4)
                rec.wait(0.35)
                rec.move_and_click(btns.nth(0), pause_before=0.35)

        rec.step("Bước 2", "Chọn nhanh một bộ màu gợi ý sẵn tại khung Bộ màu gợi ý nhanh.", narrs["s2"], action=pick_preset)

        def open_picker(p):
            logo_btn = p.locator('button:has-text("Đổi"), button:has-text("Chọn ảnh")').first
            rec.move_and_click(logo_btn, pause_before=0.4)
            p.wait_for_selector("text=Chọn một tệp từ thư viện", timeout=10000)

        rec.step("Bước 3", "Tại khung Logo & Font chữ, nhấn Đổi hoặc Chọn ảnh để đổi logo.", narrs["s3"], action=open_picker)
        rec.step("Bước 4", "Tải ảnh mới hoặc chọn ảnh có sẵn trong Thư viện media rồi nhấn Chọn.", narrs["s4"], action=lambda p: pick_first_media_in_modal(rec, p))

        def font_preview(p):
            font_sel = p.locator("#sa-font")
            rec.highlight(font_sel)
            opts = font_sel.locator("option").all_text_contents()
            cur = font_sel.input_value()
            if len(opts) >= 2:
                alt = next((o for o in opts if o != cur), opts[0])
                rec.move_and_select(font_sel, alt, pause_before=0.35)
                rec.wait(0.35)
                rec.move_and_select(font_sel, cur, pause_before=0.3)
            rec.highlight(p.locator("text=Xem trước nhanh").first.locator("xpath=ancestor::div[1]"))

        rec.step("Bước 5", "Chọn Font chữ tiếng Việt và quan sát kết quả ở khung Xem trước nhanh.", narrs["s5"], action=font_preview)

        def colors(p):
            rec.clear_highlight()
            rec.highlight(p.locator("#l-primary"))
            rec.wait(0.6)
            rec.highlight(p.locator("#d-primary"))

        rec.step("Bước 6", "Tinh chỉnh chi tiết mã màu cho chế độ Sáng và chế độ Tối.", narrs["s6"], action=colors)

        def save(p):
            rec.move_and_click(p.locator('button[type="submit"]:has-text("Lưu cấu hình")'), pause_before=0.4)
            p.wait_for_selector("text=Đã lưu cấu hình giao diện", timeout=10000)

        rec.step("Bước 7", "Nhấn Lưu cấu hình để áp dụng thay đổi lên toàn bộ website.", narrs["s7"], action=save, post_pause=0.6)
        rec.step("Hoàn tất", "Đã hoàn tất hướng dẫn sửa logo và cấu hình giao diện website!", narrs["done"], action=lambda p: rec.clear_highlight(), post_pause=0.7)


# =====================================================================
# VIDEO 03: Quản lý Banner trang chủ
# =====================================================================
def video_03_banners() -> None:
    narrs = {
        "intro": "Chào mừng bạn đến với video hướng dẫn quản lý Banner hiển thị trên trang chủ website.",
        "s1": "Bước một: Tại thanh menu bên trái, trong nhóm Trang chủ, bạn nhấn chọn mục Banner.",
        "s2": "Bước hai: Danh sách các banner hiện có sẽ hiển thị tại đây. Để thêm mới, bạn nhấn nút Thêm banner ở góc trên bên phải.",
        "s3": "Bước ba: Nhấn nút Chọn ảnh để chọn hình ảnh banner từ Thư viện media hoặc tải ảnh mới từ máy tính.",
        "s4": "Bước bốn: Nhập tiêu đề tiếng Việt, tiêu đề tiếng Anh nếu có, và đường dẫn liên kết khi khách hàng bấm vào banner.",
        "s5": "Bước năm: Điều chỉnh số thứ tự hiển thị và đảm bảo ô Hiển thị trên trang chủ được bật.",
        "s6": "Bước sáu: Nhấn nút Lưu để tạo banner mới. Ngoài ra bạn có thể nhấn biểu tượng Sửa hoặc Xóa ở từng dòng để quản lý banner.",
        "done": "Như vậy là bạn đã nắm được cách thêm và quản lý banner trang chủ. Chúc bạn thao tác thành công!",
    }
    prewarm_tts(list(narrs.values()))

    with TutorialRecorder(
        slug="03-quan-ly-banner",
        title="Quản lý Banner Trang chủ",
        subtitle="Hướng dẫn thêm mới, chỉnh sửa hình ảnh, liên kết và thứ tự hiển thị banner",
    ) as rec:
        rec.show_intro(narrs["intro"], initial_url="/admin/")

        def open_banners(p):
            rec.move_and_click(p.locator('aside a[href="/admin/banners/"]').first, pause_before=0.4)
            p.wait_for_selector("text=Banner trang chủ", timeout=15000)
            p.wait_for_load_state("networkidle")

        rec.step("Bước 1", "Tại nhóm Trang chủ trên thanh menu, nhấn chọn mục Banner.", narrs["s1"], action=open_banners)
        rec.step(
            "Bước 2",
            "Nhấn nút Thêm banner ở góc trên bên phải để mở biểu mẫu tạo mới.",
            narrs["s2"],
            action=lambda p: rec.move_and_click(p.get_by_role("button", name="Thêm banner"), pause_before=0.45),
        )

        def pick_banner_img(p):
            btn = p.locator('button:has-text("Chọn ảnh")').first
            rec.move_and_click(btn, pause_before=0.35)
            pick_first_media_in_modal(rec, p)

        rec.step("Bước 3", "Nhấn Chọn ảnh để chọn hình ảnh banner từ Thư viện media.", narrs["s3"], action=pick_banner_img)

        def fill_banner_info(p):
            rec.move_and_fill(p.locator("#b-title"), "Không gian Bar & Lounge Đẳng Cấp", delay_ms=30)
            rec.move_and_fill(p.locator("#b-title-en"), "Premium Bar & Lounge Design", delay_ms=25)
            rec.move_and_fill(p.locator("#b-link"), "/du-an/", delay_ms=35)

        rec.step("Bước 4", "Nhập Tiêu đề banner (tiếng Việt/Anh) và Liên kết khi bấm.", narrs["s4"], action=fill_banner_info)
        rec.step(
            "Bước 5",
            "Thiết lập thứ tự hiển thị và bật trạng thái Hiển thị trên trang chủ.",
            narrs["s5"],
            action=lambda p: rec.highlight(p.locator("#b-sort")),
        )

        def close_or_save(p):
            save_btn = p.locator('button[type="submit"]').last
            rec.highlight(save_btn)
            rec.wait(0.8)
            cancel_btn = p.get_by_role("button", name="Hủy").first
            if cancel_btn.is_visible():
                rec.move_and_click(cancel_btn, pause_before=0.35)
            else:
                p.keyboard.press("Escape")

        rec.step(
            "Bước 6",
            "Nhấn Lưu để hoàn tất thêm banner, hoặc dùng nút Sửa / Xóa trên từng dòng danh sách.",
            narrs["s6"],
            action=close_or_save,
        )
        rec.step("Hoàn tất", "Hoàn tất hướng dẫn quản lý Banner trang chủ!", narrs["done"], action=lambda p: rec.clear_highlight(), post_pause=0.7)


# =====================================================================
# VIDEO 04: Quản lý Dự án, Loại dự án & Khoảng diện tích (Logic mới)
# =====================================================================
def video_04_projects() -> None:
    narrs = {
        "intro": (
            "Chào mừng bạn đến với video hướng dẫn quản lý Dự án, Loại dự án và Khoảng diện tích "
            "theo quy trình mới trên hệ thống quản trị."
        ),
        "s1": (
            "Bước một: Tại nhóm Nội dung bên trái, bạn nhấn chọn mục Loại dự án. "
            "Mỗi loại dự án nay sẽ quản lý trực tiếp danh sách các khoảng diện tích riêng ngay tại đây."
        ),
        "s2": (
            "Bước hai: Để cấu hình khoảng diện tích cho một loại dự án, bạn nhấn vào nút số khoảng "
            "hoặc biểu tượng thước kẻ ở cột Thao tác trên dòng loại dự án tương ứng."
        ),
        "s3": (
            "Bước ba: Trong cửa sổ Khoảng diện tích của loại dự án, nhấn nút Thêm khoảng diện tích, "
            "nhập giới hạn Từ và Đến theo mét vuông, thứ tự sắp xếp rồi nhấn Tạo khoảng diện tích để lưu."
        ),
        "s4": (
            "Bước bốn: Sau khi đã có loại dự án và khoảng diện tích, bạn chuyển sang mục Dự án bên trái "
            "và nhấn nút Thêm dự án ở góc trên bên phải để tạo dự án mới."
        ),
        "s5": (
            "Bước năm: Nhập Tiêu đề dự án, đoạn Tóm tắt ngắn và nội dung chi tiết. "
            "Đường dẫn thân thiện SEO sẽ tự động được tạo theo tiêu đề."
        ),
        "s6": (
            "Bước sáu: Ở khung Phân loại và diện tích bên phải, chọn Phân loại dự án và Loại dự án. "
            "Ngay sau khi chọn loại dự án, ô Khoảng diện tích sẽ tự động nạp các khoảng thuộc loại đó để bạn chọn."
        ),
        "s7": (
            "Bước bảy: Bạn có thể nhập thêm diện tích thực tế theo mét vuông, chọn Ảnh đại diện, "
            "bổ sung nội dung tiếng Anh nếu cần rồi nhấn nút Tạo dự án để hoàn tất."
        ),
        "done": "Bạn đã hoàn tất hướng dẫn quản lý Loại dự án, Khoảng diện tích và tạo mới Dự án. Chúc bạn thao tác thành công!",
    }
    prewarm_tts(list(narrs.values()))

    with TutorialRecorder(
        slug="04-quan-ly-du-an",
        title="Quản lý Dự án & Loại dự án",
        subtitle="Hướng dẫn cấu hình Khoảng diện tích trong Loại dự án và tạo mới Dự án",
    ) as rec:
        rec.show_intro(narrs["intro"], initial_url="/admin/")

        def open_project_types(p):
            rec.move_and_click(p.locator('aside a[href="/admin/projects/types/"]').first, pause_before=0.4)
            p.wait_for_selector("text=Thêm loại dự án", timeout=15000)
            p.wait_for_load_state("networkidle")

        rec.step(
            "Bước 1",
            "Tại nhóm Nội dung bên trái, chọn mục Loại dự án (nơi quản lý các khoảng diện tích riêng).",
            narrs["s1"],
            action=open_project_types,
        )

        def open_area_ranges_modal(p):
            range_btn = p.locator('button[title^="Quản lý khoảng diện tích"], button[title="Khoảng diện tích"]').first
            if range_btn.is_visible():
                rec.move_and_click(range_btn, pause_before=0.45)
                p.wait_for_selector("text=Thêm khoảng diện tích", timeout=10000)
                p.wait_for_load_state("networkidle")

        rec.step(
            "Bước 2",
            "Nhấn vào nút số khoảng hoặc biểu tượng thước kẻ để mở Khoảng diện tích của loại dự án.",
            narrs["s2"],
            action=open_area_ranges_modal,
        )

        def show_add_area_range(p):
            add_btn = p.get_by_role("button", name="Thêm khoảng diện tích").first
            if add_btn.is_visible():
                rec.move_and_click(add_btn, pause_before=0.4)
                p.wait_for_selector("#scoped-ar-min", timeout=10000)
                rec.move_and_fill(p.locator("#scoped-ar-min"), "100", delay_ms=45)
                rec.move_and_fill(p.locator("#scoped-ar-max"), "200", delay_ms=45)
                rec.highlight(p.locator('button[type="submit"]').last)
                rec.wait(0.7)
                # Close nested dialog and parent modal cleanly
                p.keyboard.press("Escape")
                rec.wait(0.25)
                p.keyboard.press("Escape")
                rec.wait(0.25)

        rec.step(
            "Bước 3",
            "Nhấn Thêm khoảng diện tích, nhập giới hạn Từ (m²) — Đến (m²) rồi nhấn Tạo khoảng diện tích.",
            narrs["s3"],
            action=show_add_area_range,
        )

        def open_new_project(p):
            rec.clear_highlight()
            rec.move_and_click(p.locator('aside a[href="/admin/projects/"]').first, pause_before=0.35)
            p.wait_for_selector("text=Thêm dự án", timeout=15000)
            p.wait_for_load_state("networkidle")
            rec.wait(0.35)
            rec.move_and_click(p.locator('a[href="/admin/projects/new/"], button:has-text("Thêm dự án")').first, pause_before=0.4)
            p.wait_for_selector("#title", timeout=15000)
            p.wait_for_load_state("networkidle")

        rec.step(
            "Bước 4",
            "Chuyển sang mục Dự án ở menu bên trái và nhấn nút Thêm dự án để tạo mới.",
            narrs["s4"],
            action=open_new_project,
        )

        def fill_project_content(p):
            rec.move_and_fill(p.locator("#title"), "Skyline Beer Garden Quận 1", delay_ms=30)
            rec.move_and_fill(
                p.locator("#excerpt"),
                "Thiết kế và thi công trọn gói không gian Beer Garden ngoài trời hiện đại.",
                delay_ms=18,
            )

        rec.step(
            "Bước 5",
            "Nhập Tiêu đề dự án, Tóm tắt ngắn và nội dung chi tiết dự án.",
            narrs["s5"],
            action=fill_project_content,
        )

        def select_type_and_range(p):
            type_sel = p.locator("#projectTypeId")
            rec.highlight(type_sel)
            opts = type_sel.locator("option").evaluate_all(
                "els => els.map(e => ({ value: e.value, text: e.textContent })).filter(o => o.value)"
            )
            if opts:
                rec.move_and_select(type_sel, opts[0]["value"], pause_before=0.35)
                rec.wait(0.6)
                range_sel = p.locator("#projectAreaRangeId")
                rec.highlight(range_sel)
                r_opts = range_sel.locator("option").evaluate_all(
                    "els => els.map(e => ({ value: e.value, text: e.textContent })).filter(o => o.value)"
                )
                if r_opts:
                    rec.move_and_select(range_sel, r_opts[0]["value"], pause_before=0.35)

        rec.step(
            "Bước 6",
            "Chọn Loại dự án → chọn Khoảng diện tích tương ứng tự động nạp theo loại vừa chọn.",
            narrs["s6"],
            action=select_type_and_range,
        )

        def fill_area_and_highlight_save(p):
            if p.locator("#areaSqm").is_visible():
                rec.move_and_fill(p.locator("#areaSqm"), "180", delay_ms=45)
            save_btn = p.locator('button[type="submit"]').first
            if save_btn.is_visible():
                rec.highlight(save_btn)

        rec.step(
            "Bước 7",
            "Nhập Diện tích (m²) tùy chọn, chọn Ảnh đại diện và nhấn Tạo dự án để hoàn tất.",
            narrs["s7"],
            action=fill_area_and_highlight_save,
        )
        rec.step(
            "Hoàn tất",
            "Hoàn tất hướng dẫn quản lý Loại dự án, Khoảng diện tích và tạo mới Dự án!",
            narrs["done"],
            action=lambda p: rec.clear_highlight(),
            post_pause=0.7,
        )


# =====================================================================
# VIDEO 05: Quản lý Bài viết / Tin tức
# =====================================================================
def video_05_posts() -> None:
    narrs = {
        "intro": "Chào mừng bạn đến với video hướng dẫn quản lý và đăng tải Bài viết tin tức trên trang quản trị.",
        "s1": "Bước một: Tại nhóm Nội dung bên trái, bạn nhấn chọn mục Bài viết.",
        "s2": "Bước hai: Màn hình hiển thị danh sách toàn bộ bài viết kèm bộ lọc tìm kiếm. Nhấn nút Thêm bài viết để soạn bài mới.",
        "s3": "Bước ba: Nhập Tiêu đề bài viết và đoạn Tóm tắt ngắn hiển thị ở trang danh sách tin tức.",
        "s4": "Bước bốn: Soạn nội dung chi tiết bài viết trong khung soạn thảo, hỗ trợ định dạng chữ, tiêu đề và chèn hình ảnh trực tiếp.",
        "s5": "Bước năm: Chọn danh mục bài viết, ảnh đại diện và tùy chọn Ghim lên đầu nếu muốn nổi bật bài viết.",
        "s6": "Bước sáu: Kiểm tra lại thông tin rồi nhấn nút Lưu để đăng bài viết lên website.",
        "done": "Như vậy là bạn đã hoàn tất hướng dẫn tạo và quản lý Bài viết. Chúc bạn thao tác thành công!",
    }
    prewarm_tts(list(narrs.values()))

    with TutorialRecorder(
        slug="05-quan-ly-bai-viet",
        title="Quản lý Bài viết & Tin tức",
        subtitle="Hướng dẫn soạn thảo, chèn ảnh, phân loại và xuất bản bài viết mới",
    ) as rec:
        rec.show_intro(narrs["intro"], initial_url="/admin/")

        def open_posts(p):
            rec.move_and_click(p.locator('aside a[href="/admin/posts/"]').first, pause_before=0.4)
            p.wait_for_selector("text=Thêm bài viết", timeout=15000)
            p.wait_for_load_state("networkidle")

        rec.step("Bước 1", "Tại nhóm Nội dung bên trái, nhấn chọn mục Bài viết.", narrs["s1"], action=open_posts)

        def click_new_post(p):
            rec.move_and_click(p.locator('a[href="/admin/posts/new/"], button:has-text("Thêm bài viết")').first, pause_before=0.45)
            p.wait_for_selector("#title", timeout=15000)
            p.wait_for_load_state("networkidle")

        rec.step("Bước 2", "Nhấn nút Thêm bài viết ở góc trên bên phải để tạo bài viết mới.", narrs["s2"], action=click_new_post)

        def fill_post_head(p):
            rec.move_and_fill(p.locator("#title"), "Xu hướng thiết kế ánh sáng Bar & Lounge 2026", delay_ms=30)
            rec.move_and_fill(p.locator("#excerpt"), "Tổng hợp các giải pháp chiếu sáng nghệ thuật giúp nâng tầm trải nghiệm không gian giải trí.", delay_ms=20)

        rec.step("Bước 3", "Nhập Tiêu đề bài viết và đoạn Tóm tắt ngắn.", narrs["s3"], action=fill_post_head)

        def fill_editor(p):
            editor = p.locator(".ProseMirror, [contenteditable='true']").first
            if editor.is_visible():
                rec.move_and_click(editor, pause_before=0.35, keep_highlight=True)
                p.keyboard.type("Ánh sáng là yếu tố cốt lõi tạo nên cảm xúc và bản sắc riêng cho mỗi không gian Bar.", delay=20)

        rec.step("Bước 4", "Soạn nội dung chi tiết bài viết trong khung soạn thảo văn bản.", narrs["s4"], action=fill_editor)

        def highlight_options(p):
            rec.clear_highlight()
            img_btn = p.locator('button:has-text("Chọn ảnh")').first
            if img_btn.is_visible():
                rec.highlight(img_btn)

        rec.step("Bước 5", "Chọn Danh mục, Ảnh đại diện và bật Ghim lên đầu nếu cần.", narrs["s5"], action=highlight_options)
        rec.step(
            "Bước 6",
            "Nhấn nút Lưu để xuất bản bài viết lên website.",
            narrs["s6"],
            action=lambda p: rec.highlight(p.locator('button[type="submit"]').first),
        )
        rec.step("Hoàn tất", "Hoàn tất hướng dẫn quản lý và đăng Bài viết!", narrs["done"], action=lambda p: rec.clear_highlight(), post_pause=0.7)


if __name__ == "__main__":
    targets = sys.argv[1:]
    all_jobs = [
        ("01", video_01_login_dashboard),
        ("02", video_02_appearance),
        ("03", video_03_banners),
        ("04", video_04_projects),
        ("05", video_05_posts),
    ]
    for code, fn in all_jobs:
        if targets and code not in targets:
            continue
        print(f"\n========== RECORDING VIDEO {code} ==========", flush=True)
        fn()
