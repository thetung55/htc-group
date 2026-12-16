"""
Batch 2: Admin Tutorial Videos 06 - 10
- 06-quan-ly-danh-muc.mp4
- 07-quan-ly-tai-lieu-tai-ve.mp4
- 08-quan-ly-thu-vien-media.mp4
- 09-quan-ly-video.mp4
- 10-quan-ly-doi-tac.mp4
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from recorder import TutorialRecorder, prewarm_tts


# =====================================================================
# VIDEO 06: Quản lý Danh mục
# =====================================================================
def video_06_categories() -> None:
    narrs = {
        "intro": "Chào mừng bạn đến với video hướng dẫn quản lý Danh mục cho bài viết và tài liệu tải về.",
        "s1": "Bước một: Tại nhóm Nội dung trên thanh menu bên trái, bạn nhấn chọn mục Danh mục.",
        "s2": "Bước hai: Bạn có thể chuyển đổi giữa các tab loại danh mục như Danh mục bài viết hoặc Danh mục tài liệu.",
        "s3": "Bước ba: Nhấn nút Thêm danh mục ở góc trên bên phải để tạo một danh mục mới.",
        "s4": "Bước bốn: Nhập tên danh mục tiếng Việt, tên tiếng Anh nếu có, chọn danh mục cha và nhập mô tả ngắn.",
        "s5": "Bước năm: Kiểm tra thứ tự sắp xếp rồi nhấn Lưu để hoàn tất. Bạn có thể Sửa hoặc Xóa danh mục ngay trên bảng danh sách.",
        "done": "Bạn đã hoàn tất hướng dẫn quản lý Danh mục. Chúc bạn thao tác thành công!",
    }
    prewarm_tts(list(narrs.values()))

    with TutorialRecorder(
        slug="06-quan-ly-danh-muc",
        title="Quản lý Danh mục",
        subtitle="Hướng dẫn phân loại và thêm mới danh mục cho Bài viết & Tài liệu",
    ) as rec:
        rec.show_intro(narrs["intro"], initial_url="/admin/")

        def open_cats(p):
            rec.move_and_click(p.locator('aside a[href="/admin/categories/"]').first, pause_before=0.4)
            p.wait_for_selector("text=Thêm danh mục", timeout=15000)
            p.wait_for_load_state("networkidle")

        rec.step("Bước 1", "Tại nhóm Nội dung bên trái, nhấn chọn mục Danh mục.", narrs["s1"], action=open_cats)

        def switch_tabs(p):
            tabs = p.locator("main button").filter(has_text="Tài liệu")
            if tabs.count() > 0 and tabs.first.is_visible():
                rec.move_and_click(tabs.first, pause_before=0.35)
                rec.wait(0.5)
                post_tabs = p.locator("main button").filter(has_text="Bài viết")
                if post_tabs.count() > 0:
                    rec.move_and_click(post_tabs.first, pause_before=0.3)

        rec.step("Bước 2", "Chuyển đổi giữa các tab Danh mục bài viết và Danh mục tài liệu.", narrs["s2"], action=switch_tabs)
        rec.step(
            "Bước 3",
            "Nhấn nút Thêm danh mục ở góc trên bên phải để mở biểu mẫu tạo mới.",
            narrs["s3"],
            action=lambda p: rec.move_and_click(p.get_by_role("button", name="Thêm danh mục"), pause_before=0.4),
        )

        def fill_cat(p):
            rec.move_and_fill(p.locator("#cat-name"), "Thiết kế nội thất Bar", delay_ms=30)
            if p.locator("#cat-name-en").is_visible():
                rec.move_and_fill(p.locator("#cat-name-en"), "Bar Interior Design", delay_ms=25)
            if p.locator("#cat-desc").is_visible():
                rec.move_and_fill(p.locator("#cat-desc"), "Tổng hợp các bài viết chuyên sâu về thiết kế không gian Bar.", delay_ms=20)

        rec.step("Bước 4", "Nhập Tên danh mục, chọn Danh mục cha (nếu có) và nhập Mô tả.", narrs["s4"], action=fill_cat)

        def highlight_save(p):
            save_btn = p.locator('button[type="submit"]').last
            rec.highlight(save_btn)
            rec.wait(0.8)
            cancel_btn = p.get_by_role("button", name="Hủy").first
            if cancel_btn.is_visible():
                rec.move_and_click(cancel_btn, pause_before=0.3)
            else:
                p.keyboard.press("Escape")

        rec.step("Bước 5", "Nhấn Lưu để hoàn tất, hoặc Sửa / Xóa trực tiếp trên danh sách.", narrs["s5"], action=highlight_save)
        rec.step("Hoàn tất", "Hoàn tất hướng dẫn quản lý Danh mục!", narrs["done"], action=lambda p: rec.clear_highlight(), post_pause=0.7)


# =====================================================================
# VIDEO 07: Quản lý Tài liệu tải về
# =====================================================================
def video_07_downloads() -> None:
    narrs = {
        "intro": "Chào mừng bạn đến với video hướng dẫn quản lý Tài liệu tải về như hồ sơ năng lực, catalogue hoặc bảng thông số kỹ thuật.",
        "s1": "Bước một: Tại nhóm Nội dung bên trái, bạn nhấn chọn mục Tài liệu tải về.",
        "s2": "Bước hai: Nhấn nút Thêm tài liệu ở góc trên bên phải để tải lên tài liệu mới.",
        "s3": "Bước ba: Nhập tên tài liệu tiếng Việt và tiếng Anh, hệ thống sẽ tự tạo đường dẫn tương ứng.",
        "s4": "Bước bốn: Chọn nguồn tệp từ Thư viện media hoặc dán trực tiếp đường dẫn tải bên ngoài như Google Drive.",
        "s5": "Bước năm: Chọn danh mục tài liệu, ảnh bìa minh họa và thứ tự hiển thị, sau đó nhấn Lưu để hoàn tất.",
        "done": "Bạn đã hoàn tất hướng dẫn quản lý Tài liệu tải về. Chúc bạn thao tác thành công!",
    }
    prewarm_tts(list(narrs.values()))

    with TutorialRecorder(
        slug="07-quan-ly-tai-lieu-tai-ve",
        title="Quản lý Tài liệu Tải về",
        subtitle="Hướng dẫn đăng tải hồ sơ năng lực, catalogue và tài liệu PDF cho khách hàng",
    ) as rec:
        rec.show_intro(narrs["intro"], initial_url="/admin/")

        def open_downloads(p):
            rec.move_and_click(p.locator('aside a[href="/admin/downloads/"]').first, pause_before=0.4)
            p.wait_for_selector("text=Thêm tài liệu", timeout=15000)
            p.wait_for_load_state("networkidle")

        rec.step("Bước 1", "Tại nhóm Nội dung bên trái, nhấn chọn mục Tài liệu tải về.", narrs["s1"], action=open_downloads)

        def open_new_dl(p):
            rec.move_and_click(p.locator('a[href="/admin/downloads/new/"], button:has-text("Thêm tài liệu")').first, pause_before=0.4)
            p.wait_for_selector("#title", timeout=15000)
            p.wait_for_load_state("networkidle")

        rec.step("Bước 2", "Nhấn nút Thêm tài liệu để mở trang tạo tài liệu mới.", narrs["s2"], action=open_new_dl)

        def fill_dl_title(p):
            rec.move_and_fill(p.locator("#title"), "Hồ sơ năng lực Raven Black 2026", delay_ms=30)
            if p.locator("#titleEn").is_visible():
                rec.move_and_fill(p.locator("#titleEn"), "Raven Black Company Profile 2026", delay_ms=25)

        rec.step("Bước 3", "Nhập Tên tài liệu tiếng Việt và tiếng Anh.", narrs["s3"], action=fill_dl_title)

        def highlight_source(p):
            src = p.locator('button:has-text("Chọn tệp"), #externalUrl').first
            if src.is_visible():
                rec.highlight(src)

        rec.step("Bước 4", "Chọn tệp PDF từ Thư viện media hoặc nhập đường dẫn tải ngoài.", narrs["s4"], action=highlight_source)
        rec.step(
            "Bước 5",
            "Chọn Danh mục, Thứ tự hiển thị và nhấn Lưu để đăng tài liệu.",
            narrs["s5"],
            action=lambda p: rec.highlight(p.locator('button[type="submit"]').first),
        )
        rec.step("Hoàn tất", "Hoàn tất hướng dẫn quản lý Tài liệu tải về!", narrs["done"], action=lambda p: rec.clear_highlight(), post_pause=0.7)


# =====================================================================
# VIDEO 08: Quản lý Thư viện Media
# =====================================================================
def video_08_media() -> None:
    narrs = {
        "intro": "Chào mừng bạn đến với video hướng dẫn sử dụng Thư viện Media để lưu trữ và quản lý toàn bộ hình ảnh, video và tài liệu trên website.",
        "s1": "Bước một: Tại nhóm Nội dung bên trái, bạn nhấn chọn mục Thư viện media.",
        "s2": "Bước hai: Bạn có thể lọc nhanh theo loại tệp như Ảnh, Video, Tài liệu hoặc tìm kiếm theo tên tệp ở thanh công cụ phía trên.",
        "s3": "Bước ba: Để tải tệp mới từ máy tính lên hệ thống, bạn nhấn nút Tải lên ở góc trên bên phải.",
        "s4": "Bước bốn: Nhấn vào bất kỳ hình ảnh hoặc tệp nào trong lưới để xem chi tiết, sao chép đường dẫn hoặc cập nhật mô tả ảnh giúp tối ưu SEO.",
        "s5": "Bước năm: Sau khi chỉnh sửa mô tả ảnh, nhấn Lưu để cập nhật, hoặc nhấn Xóa tệp nếu không còn sử dụng.",
        "done": "Bạn đã hoàn tất hướng dẫn sử dụng Thư viện Media. Chúc bạn thao tác thành công!",
    }
    prewarm_tts(list(narrs.values()))

    with TutorialRecorder(
        slug="08-quan-ly-thu-vien-media",
        title="Quản lý Thư viện Media",
        subtitle="Hướng dẫn tải lên, lọc tìm kiếm, sao chép đường dẫn và cập nhật mô tả SEO cho ảnh",
    ) as rec:
        rec.show_intro(narrs["intro"], initial_url="/admin/")

        def open_media(p):
            rec.move_and_click(p.locator('aside a[href="/admin/media/"]').first, pause_before=0.4)
            p.wait_for_selector("text=Thư viện media", timeout=15000)
            p.wait_for_load_state("networkidle")

        rec.step("Bước 1", "Tại nhóm Nội dung bên trái, nhấn chọn mục Thư viện media.", narrs["s1"], action=open_media)

        def filter_media(p):
            search = p.locator('main input[type="search"], main input[placeholder*="Tìm"]').first
            if search.is_visible():
                rec.highlight(search)

        rec.step("Bước 2", "Dùng bộ lọc loại tệp hoặc ô tìm kiếm để tra cứu nhanh tệp đã tải lên.", narrs["s2"], action=filter_media)
        rec.step(
            "Bước 3",
            "Nhấn nút Tải lên ở góc trên bên phải để thêm ảnh, video hoặc tài liệu mới.",
            narrs["s3"],
            action=lambda p: rec.highlight(p.locator('button:has-text("Tải lên")').first),
        )

        def open_first_media(p):
            card = p.locator("main button.aspect-square, main .grid button").first
            if card.is_visible():
                rec.move_and_click(card, pause_before=0.4)
                p.wait_for_selector("text=Chi tiết tệp", timeout=8000)
                rec.wait(0.3)

        rec.step("Bước 4", "Nhấn vào một tệp để xem chi tiết, sao chép URL hoặc sửa mô tả ảnh (Alt).", narrs["s4"], action=open_first_media)

        def highlight_media_actions(p):
            if p.locator("#media-alt").is_visible():
                rec.highlight(p.locator("#media-alt"))
                rec.wait(0.7)
            save_btn = p.get_by_role("button", name="Lưu").first
            if save_btn.is_visible():
                rec.highlight(save_btn)
                rec.wait(0.6)
            p.keyboard.press("Escape")

        rec.step("Bước 5", "Nhấn Lưu sau khi cập nhật mô tả, hoặc nhấn Xóa tệp nếu muốn gỡ bỏ.", narrs["s5"], action=highlight_media_actions)
        rec.step("Hoàn tất", "Hoàn tất hướng dẫn quản lý Thư viện Media!", narrs["done"], action=lambda p: rec.clear_highlight(), post_pause=0.7)


# =====================================================================
# VIDEO 09: Quản lý Video trang chủ
# =====================================================================
def video_09_videos() -> None:
    narrs = {
        "intro": "Chào mừng bạn đến với video hướng dẫn quản lý danh sách Video giới thiệu hiển thị trên trang chủ website.",
        "s1": "Bước một: Tại nhóm Trang chủ bên trái, bạn nhấn chọn mục Video.",
        "s2": "Bước hai: Nhấn nút Thêm video ở góc trên bên phải để thêm một video mới.",
        "s3": "Bước ba: Nhập tiêu đề video tiếng Việt và tiếng Anh để hiển thị cho khách hàng.",
        "s4": "Bước bốn: Chọn tệp video từ Thư viện media và chọn ảnh đại diện thumbnail bắt mắt cho video.",
        "s5": "Bước năm: Thiết lập thứ tự hiển thị, bật trạng thái Hiển thị trên trang chủ rồi nhấn Lưu để hoàn tất.",
        "done": "Bạn đã hoàn tất hướng dẫn quản lý Video trang chủ. Chúc bạn thao tác thành công!",
    }
    prewarm_tts(list(narrs.values()))

    with TutorialRecorder(
        slug="09-quan-ly-video",
        title="Quản lý Video Trang chủ",
        subtitle="Hướng dẫn thêm video giới thiệu, chọn ảnh đại diện và sắp xếp thứ tự hiển thị",
    ) as rec:
        rec.show_intro(narrs["intro"], initial_url="/admin/")

        def open_videos(p):
            rec.move_and_click(p.locator('aside a[href="/admin/videos/"]').first, pause_before=0.4)
            p.wait_for_selector("text=Thêm video", timeout=15000)
            p.wait_for_load_state("networkidle")

        rec.step("Bước 1", "Tại nhóm Trang chủ bên trái, nhấn chọn mục Video.", narrs["s1"], action=open_videos)
        rec.step(
            "Bước 2",
            "Nhấn nút Thêm video ở góc trên bên phải để mở biểu mẫu thêm mới.",
            narrs["s2"],
            action=lambda p: rec.move_and_click(p.get_by_role("button", name="Thêm video"), pause_before=0.4),
        )

        def fill_video(p):
            rec.move_and_fill(p.locator("#v-title"), "Giới thiệu không gian Bar & Beer Garden", delay_ms=30)
            if p.locator("#v-title-en").is_visible():
                rec.move_and_fill(p.locator("#v-title-en"), "Bar & Beer Garden Showcase", delay_ms=25)

        rec.step("Bước 3", "Nhập Tiêu đề video tiếng Việt và tiếng Anh.", narrs["s3"], action=fill_video)

        def highlight_media(p):
            btn = p.locator('button:has-text("Chọn video"), button:has-text("Chọn ảnh")').first
            if btn.is_visible():
                rec.highlight(btn)

        rec.step("Bước 4", "Chọn tệp video và ảnh đại diện (thumbnail) từ Thư viện media.", narrs["s4"], action=highlight_media)

        def close_video_modal(p):
            if p.locator("#v-sort").is_visible():
                rec.highlight(p.locator("#v-sort"))
                rec.wait(0.6)
            save_btn = p.locator('button[type="submit"]').last
            rec.highlight(save_btn)
            rec.wait(0.7)
            cancel_btn = p.get_by_role("button", name="Hủy").first
            if cancel_btn.is_visible():
                rec.move_and_click(cancel_btn, pause_before=0.3)
            else:
                p.keyboard.press("Escape")

        rec.step("Bước 5", "Chỉnh thứ tự hiển thị, bật Hiển thị trên trang chủ và nhấn Lưu.", narrs["s5"], action=close_video_modal)
        rec.step("Hoàn tất", "Hoàn tất hướng dẫn quản lý Video trang chủ!", narrs["done"], action=lambda p: rec.clear_highlight(), post_pause=0.7)


# =====================================================================
# VIDEO 10: Quản lý Đối tác
# =====================================================================
def video_10_partners() -> None:
    narrs = {
        "intro": "Chào mừng bạn đến với video hướng dẫn quản lý danh sách Đối tác và thương hiệu đồng hành trên trang chủ.",
        "s1": "Bước một: Tại nhóm Trang chủ bên trái, bạn nhấn chọn mục Đối tác.",
        "s2": "Bước hai: Nhấn nút Thêm đối tác ở góc trên bên phải để thêm một đơn vị đối tác mới.",
        "s3": "Bước ba: Nhập tên đối tác, chọn ảnh logo từ Thư viện media và nhập đường dẫn website đối tác nếu có.",
        "s4": "Bước bốn: Chọn thứ tự sắp xếp, bật hiển thị trên trang chủ rồi nhấn Lưu để hoàn tất.",
        "done": "Bạn đã hoàn tất hướng dẫn quản lý Đối tác. Chúc bạn thao tác thành công!",
    }
    prewarm_tts(list(narrs.values()))

    with TutorialRecorder(
        slug="10-quan-ly-doi-tac",
        title="Quản lý Đối tác",
        subtitle="Hướng dẫn thêm logo đối tác, gắn liên kết website và sắp xếp thứ tự hiển thị",
    ) as rec:
        rec.show_intro(narrs["intro"], initial_url="/admin/")

        def open_partners(p):
            rec.move_and_click(p.locator('aside a[href="/admin/partners/"]').first, pause_before=0.4)
            p.wait_for_selector("text=Thêm đối tác", timeout=15000)
            p.wait_for_load_state("networkidle")

        rec.step("Bước 1", "Tại nhóm Trang chủ bên trái, nhấn chọn mục Đối tác.", narrs["s1"], action=open_partners)
        rec.step(
            "Bước 2",
            "Nhấn nút Thêm đối tác ở góc trên bên phải để mở biểu mẫu thêm mới.",
            narrs["s2"],
            action=lambda p: rec.move_and_click(p.get_by_role("button", name="Thêm đối tác"), pause_before=0.4),
        )

        def fill_partner(p):
            rec.move_and_fill(p.locator("#p-name"), "Heineken Việt Nam", delay_ms=35)
            if p.locator("#p-url").is_visible():
                rec.move_and_fill(p.locator("#p-url"), "https://heineken-vietnam.com.vn", delay_ms=25)
            logo_btn = p.locator('button:has-text("Chọn ảnh")').first
            if logo_btn.is_visible():
                rec.highlight(logo_btn)

        rec.step("Bước 3", "Nhập Tên đối tác, Liên kết website và chọn Logo đối tác.", narrs["s3"], action=fill_partner)

        def finish_partner(p):
            save_btn = p.locator('button[type="submit"]').last
            rec.highlight(save_btn)
            rec.wait(0.7)
            cancel_btn = p.get_by_role("button", name="Hủy").first
            if cancel_btn.is_visible():
                rec.move_and_click(cancel_btn, pause_before=0.3)
            else:
                p.keyboard.press("Escape")

        rec.step("Bước 4", "Thiết lập thứ tự hiển thị, bật Hiển thị trên trang chủ và nhấn Lưu.", narrs["s4"], action=finish_partner)
        rec.step("Hoàn tất", "Hoàn tất hướng dẫn quản lý Đối tác!", narrs["done"], action=lambda p: rec.clear_highlight(), post_pause=0.7)


if __name__ == "__main__":
    targets = sys.argv[1:]
    all_jobs = [
        ("06", video_06_categories),
        ("07", video_07_downloads),
        ("08", video_08_media),
        ("09", video_09_videos),
        ("10", video_10_partners),
    ]
    for code, fn in all_jobs:
        if targets and code not in targets:
            continue
        print(f"\n========== RECORDING VIDEO {code} ==========", flush=True)
        fn()
