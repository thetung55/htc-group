"""
Batch 3: Admin Tutorial Videos 11 - 15
- 11-quan-ly-nhan-xet-khach-hang.mp4
- 12-quan-ly-tin-nhan-lien-he.mp4
- 13-quan-ly-nguoi-dung.mp4
- 14-quan-ly-vai-tro-phan-quyen.mp4
- 15-nhat-ky-hoat-dong-va-ho-so.mp4
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from recorder import TutorialRecorder, prewarm_tts


# =====================================================================
# VIDEO 11: Quản lý Nhận xét khách hàng
# =====================================================================
def video_11_testimonials() -> None:
    narrs = {
        "intro": "Chào mừng bạn đến với video hướng dẫn quản lý Nhận xét và đánh giá từ khách hàng hiển thị trên trang chủ.",
        "s1": "Bước một: Tại nhóm Trang chủ bên trái, bạn nhấn chọn mục Nhận xét khách hàng.",
        "s2": "Bước hai: Nhấn nút Thêm nhận xét ở góc trên bên phải để thêm phản hồi mới.",
        "s3": "Bước ba: Nhập tên khách hàng, công ty hoặc chức danh, và chọn ảnh đại diện nếu có.",
        "s4": "Bước bốn: Nhập nội dung nhận xét bằng tiếng Việt và tiếng Anh, sau đó kiểm tra thứ tự và nhấn Lưu để hoàn tất.",
        "done": "Bạn đã hoàn tất hướng dẫn quản lý Nhận xét khách hàng. Chúc bạn thao tác thành công!",
    }
    prewarm_tts(list(narrs.values()))

    with TutorialRecorder(
        slug="11-quan-ly-nhan-xet-khach-hang",
        title="Quản lý Nhận xét Khách hàng",
        subtitle="Hướng dẫn thêm và biên tập đánh giá khách hàng hiển thị trên trang chủ",
    ) as rec:
        rec.show_intro(narrs["intro"], initial_url="/admin/")

        def open_testimonials(p):
            rec.move_and_click(p.locator('aside a[href="/admin/testimonials/"]').first, pause_before=0.4)
            p.wait_for_selector("text=Thêm nhận xét", timeout=15000)
            p.wait_for_load_state("networkidle")

        rec.step("Bước 1", "Tại nhóm Trang chủ bên trái, nhấn chọn mục Nhận xét khách hàng.", narrs["s1"], action=open_testimonials)
        rec.step(
            "Bước 2",
            "Nhấn nút Thêm nhận xét ở góc trên bên phải để mở biểu mẫu.",
            narrs["s2"],
            action=lambda p: rec.move_and_click(p.get_by_role("button", name="Thêm nhận xét"), pause_before=0.4),
        )

        def fill_author(p):
            rec.move_and_fill(p.locator("#t-author"), "Nguyễn Minh Tuấn", delay_ms=35)
            if p.locator("#t-role").is_visible():
                rec.move_and_fill(p.locator("#t-role"), "Giám đốc điều hành — Skyline Lounge", delay_ms=25)

        rec.step("Bước 3", "Nhập Tên người nhận xét, Công ty / chức danh và chọn Ảnh đại diện.", narrs["s3"], action=fill_author)

        def fill_quote(p):
            if p.locator("#t-quote").is_visible():
                rec.move_and_fill(p.locator("#t-quote"), "Đội ngũ thiết kế thi công rất chuyên nghiệp, đúng tiến độ và ánh sáng cực kỳ ấn tượng.", delay_ms=18)
            save_btn = p.locator('button[type="submit"]').last
            rec.highlight(save_btn)
            rec.wait(0.7)
            cancel_btn = p.get_by_role("button", name="Hủy").first
            if cancel_btn.is_visible():
                rec.move_and_click(cancel_btn, pause_before=0.3)
            else:
                p.keyboard.press("Escape")

        rec.step("Bước 4", "Nhập Nội dung nhận xét, chọn thứ tự hiển thị và nhấn Lưu.", narrs["s4"], action=fill_quote)
        rec.step("Hoàn tất", "Hoàn tất hướng dẫn quản lý Nhận xét khách hàng!", narrs["done"], action=lambda p: rec.clear_highlight(), post_pause=0.7)


# =====================================================================
# VIDEO 12: Quản lý Tin nhắn liên hệ
# =====================================================================
def video_12_contacts() -> None:
    narrs = {
        "intro": "Chào mừng bạn đến với video hướng dẫn theo dõi và xử lý Tin nhắn liên hệ từ khách hàng gửi qua website.",
        "s1": "Bước một: Tại nhóm Khách hàng bên trái, bạn nhấn chọn mục Tin nhắn liên hệ.",
        "s2": "Bước hai: Màn hình hiển thị danh sách tất cả yêu cầu tư vấn kèm bộ lọc theo trạng thái như Mới, Đã đọc hoặc Đã xử lý.",
        "s3": "Bước ba: Nhấn nút Xem chi tiết ở một tin nhắn để đọc đầy đủ thông tin liên hệ và nội dung yêu cầu của khách hàng.",
        "s4": "Bước bốn: Sau khi liên hệ hỗ trợ khách hàng, bạn cập nhật trạng thái xử lý tương ứng để đội ngũ dễ dàng theo dõi.",
        "done": "Bạn đã hoàn tất hướng dẫn quản lý Tin nhắn liên hệ. Chúc bạn thao tác thành công!",
    }
    prewarm_tts(list(narrs.values()))

    with TutorialRecorder(
        slug="12-quan-ly-tin-nhan-lien-he",
        title="Quản lý Tin nhắn Liên hệ",
        subtitle="Hướng dẫn xem chi tiết yêu cầu tư vấn và cập nhật trạng thái xử lý khách hàng",
    ) as rec:
        rec.show_intro(narrs["intro"], initial_url="/admin/")

        def open_contacts(p):
            rec.move_and_click(p.locator('aside a[href="/admin/contacts/"]').first, pause_before=0.4)
            p.wait_for_selector("text=Tin nhắn liên hệ", timeout=15000)
            p.wait_for_load_state("networkidle")

        rec.step("Bước 1", "Tại nhóm Khách hàng bên trái, nhấn chọn mục Tin nhắn liên hệ.", narrs["s1"], action=open_contacts)

        def highlight_filter(p):
            sel = p.locator("main select, main input[type='search']").first
            if sel.is_visible():
                rec.highlight(sel)

        rec.step("Bước 2", "Dùng bộ lọc trạng thái hoặc ô tìm kiếm để lọc các tin nhắn cần xử lý.", narrs["s2"], action=highlight_filter)

        def open_detail(p):
            btn = p.locator('button[title="Xem chi tiết"], button:has-text("Xem")').first
            if btn.is_visible():
                rec.move_and_click(btn, pause_before=0.4)
                rec.wait(0.6)

        rec.step("Bước 3", "Nhấn Xem chi tiết để đọc thông tin khách hàng và nội dung yêu cầu.", narrs["s3"], action=open_detail)

        def close_detail(p):
            rec.clear_highlight()
            rec.wait(0.5)
            p.keyboard.press("Escape")

        rec.step("Bước 4", "Cập nhật trạng thái xử lý sau khi đã phản hồi khách hàng.", narrs["s4"], action=close_detail)
        rec.step("Hoàn tất", "Hoàn tất hướng dẫn quản lý Tin nhắn liên hệ!", narrs["done"], action=lambda p: rec.clear_highlight(), post_pause=0.7)


# =====================================================================
# VIDEO 13: Quản lý Người dùng
# =====================================================================
def video_13_users() -> None:
    narrs = {
        "intro": "Chào mừng bạn đến với video hướng dẫn quản lý tài khoản Người dùng trên hệ thống quản trị.",
        "s1": "Bước một: Tại nhóm Hệ thống bên trái, bạn nhấn chọn mục Người dùng.",
        "s2": "Bước hai: Danh sách toàn bộ tài khoản quản trị sẽ hiển thị tại đây. Nhấn nút Thêm người dùng để tạo tài khoản mới.",
        "s3": "Bước ba: Nhập Tên đăng nhập, địa chỉ Email và Mật khẩu cho tài khoản mới.",
        "s4": "Bước bốn: Nhấn nút Tạo người dùng để lưu tài khoản. Sau đó bạn có thể vào mục Sửa để gán vai trò phân quyền phù hợp.",
        "done": "Bạn đã hoàn tất hướng dẫn quản lý Người dùng. Chúc bạn thao tác thành công!",
    }
    prewarm_tts(list(narrs.values()))

    with TutorialRecorder(
        slug="13-quan-ly-nguoi-dung",
        title="Quản lý Người dùng",
        subtitle="Hướng dẫn tạo tài khoản quản trị viên mới và quản lý danh sách người dùng",
    ) as rec:
        rec.show_intro(narrs["intro"], initial_url="/admin/")

        def open_users(p):
            rec.move_and_click(p.locator('aside a[href="/admin/users/"]').first, pause_before=0.4)
            p.wait_for_selector("text=Thêm người dùng", timeout=15000)
            p.wait_for_load_state("networkidle")

        rec.step("Bước 1", "Tại nhóm Hệ thống bên trái, nhấn chọn mục Người dùng.", narrs["s1"], action=open_users)

        def open_create_user(p):
            rec.move_and_click(p.locator('a[href="/admin/users/create/"], button:has-text("Thêm người dùng")').first, pause_before=0.4)
            p.wait_for_selector('input[name="userName"]', timeout=15000)
            p.wait_for_load_state("networkidle")

        rec.step("Bước 2", "Nhấn nút Thêm người dùng ở góc trên bên phải.", narrs["s2"], action=open_create_user)

        def fill_user(p):
            rec.move_and_fill(p.locator('input[name="userName"]'), "editor_content", delay_ms=35)
            rec.move_and_fill(p.locator('input[name="email"]'), "editor@ravenblack.vn", delay_ms=30)
            rec.move_and_fill(p.locator('input[name="password"]'), "Editor@2026!", delay_ms=30)

        rec.step("Bước 3", "Nhập Tên đăng nhập, Email và Mật khẩu cho tài khoản mới.", narrs["s3"], action=fill_user)
        rec.step(
            "Bước 4",
            "Nhấn Tạo người dùng để hoàn tất, sau đó có thể nhấn Sửa để gán vai trò.",
            narrs["s4"],
            action=lambda p: rec.highlight(p.locator('button[type="submit"]').first),
        )
        rec.step("Hoàn tất", "Hoàn tất hướng dẫn quản lý Người dùng!", narrs["done"], action=lambda p: rec.clear_highlight(), post_pause=0.7)


# =====================================================================
# VIDEO 14: Quản lý Vai trò & Phân quyền
# =====================================================================
def video_14_roles() -> None:
    narrs = {
        "intro": "Chào mừng bạn đến với video hướng dẫn tạo Vai trò và phân quyền chi tiết cho từng nhóm nhân sự quản trị.",
        "s1": "Bước một: Tại nhóm Hệ thống bên trái, bạn nhấn chọn mục Vai trò.",
        "s2": "Bước hai: Nhấn nút Thêm vai trò ở góc trên bên phải để thiết lập một nhóm quyền mới.",
        "s3": "Bước ba: Nhập Tên vai trò và Mô tả ngắn gọn phạm vi công việc của vai trò này.",
        "s4": "Bước bốn: Trong ma trận phân quyền bên dưới, tích chọn chính xác các quyền xem, thêm, sửa, xóa cho từng chức năng.",
        "s5": "Bước năm: Cuối cùng, nhấn nút Tạo vai trò để lưu lại. Bạn luôn có thể chỉnh sửa lại phân quyền bất cứ lúc nào.",
        "done": "Bạn đã hoàn tất hướng dẫn quản lý Vai trò và Phân quyền. Chúc bạn thao tác thành công!",
    }
    prewarm_tts(list(narrs.values()))

    with TutorialRecorder(
        slug="14-quan-ly-vai-tro-phan-quyen",
        title="Quản lý Vai trò & Phân quyền",
        subtitle="Hướng dẫn tạo nhóm vai trò và cấu hình ma trận phân quyền chi tiết",
    ) as rec:
        rec.show_intro(narrs["intro"], initial_url="/admin/")

        def open_roles(p):
            rec.move_and_click(p.locator('aside a[href="/admin/roles/"]').first, pause_before=0.4)
            p.wait_for_selector("text=Thêm vai trò", timeout=15000)
            p.wait_for_load_state("networkidle")

        rec.step("Bước 1", "Tại nhóm Hệ thống bên trái, nhấn chọn mục Vai trò.", narrs["s1"], action=open_roles)

        def open_create_role(p):
            rec.move_and_click(p.locator('a[href="/admin/roles/create/"], button:has-text("Thêm vai trò")').first, pause_before=0.4)
            p.wait_for_selector('input[name="roleName"]', timeout=15000)
            p.wait_for_load_state("networkidle")

        rec.step("Bước 2", "Nhấn nút Thêm vai trò ở góc trên bên phải.", narrs["s2"], action=open_create_role)

        def fill_role(p):
            rec.move_and_fill(p.locator('input[name="roleName"]'), "Biên tập viên nội dung", delay_ms=35)
            desc = p.locator('input[name="description"], textarea[name="description"]').first
            if desc.is_visible():
                rec.move_and_fill(desc, "Quản lý bài viết, dự án, banner và thư viện media.", delay_ms=22)

        rec.step("Bước 3", "Nhập Tên vai trò và Mô tả phạm vi công việc.", narrs["s3"], action=fill_role)

        def tick_perms(p):
            cbs = p.locator('input[type="checkbox"]')
            if cbs.count() >= 2:
                rec.move_and_click(cbs.nth(0), pause_before=0.35)
                rec.move_and_click(cbs.nth(1), pause_before=0.3)

        rec.step("Bước 4", "Tích chọn các quyền tương ứng trong bảng ma trận phân quyền bên dưới.", narrs["s4"], action=tick_perms)
        rec.step(
            "Bước 5",
            "Nhấn nút Tạo vai trò để lưu cấu hình phân quyền.",
            narrs["s5"],
            action=lambda p: rec.highlight(p.locator('button[type="submit"]').first),
        )
        rec.step("Hoàn tất", "Hoàn tất hướng dẫn quản lý Vai trò và Phân quyền!", narrs["done"], action=lambda p: rec.clear_highlight(), post_pause=0.7)


# =====================================================================
# VIDEO 15: Nhật ký hoạt động & Hồ sơ cá nhân
# =====================================================================
def video_15_audit_profile() -> None:
    narrs = {
        "intro": "Chào mừng bạn đến với video cuối cùng hướng dẫn tra cứu Nhật ký hoạt động hệ thống và cập nhật Hồ sơ cá nhân.",
        "s1": "Bước một: Tại nhóm Hệ thống bên trái, bạn nhấn chọn mục Nhật ký hoạt động.",
        "s2": "Bước hai: Tại đây bạn có thể lọc lịch sử thao tác theo loại hành động, đối tượng hoặc khoảng thời gian để kiểm soát bảo mật.",
        "s3": "Bước ba: Nhấn vào biểu tượng xem chi tiết trên mỗi dòng nhật ký để so sánh chính xác dữ liệu trước và sau khi thay đổi.",
        "s4": "Bước bốn: Để cập nhật thông tin tài khoản của chính mình, bạn nhấn vào tên tài khoản ở góc dưới thanh menu bên trái để mở trang Hồ sơ cá nhân.",
        "s5": "Bước năm: Tại đây bạn có thể cập nhật họ tên, số điện thoại, địa chỉ hoặc đổi mật khẩu đăng nhập một cách an toàn.",
        "done": "Chúc mừng bạn đã hoàn tất toàn bộ chuỗi video hướng dẫn quản trị hệ thống Raven Black!",
    }
    prewarm_tts(list(narrs.values()))

    with TutorialRecorder(
        slug="15-nhat-ky-hoat-dong-va-ho-so",
        title="Nhật ký Hoạt động & Hồ sơ Cá nhân",
        subtitle="Hướng dẫn kiểm tra lịch sử thao tác hệ thống và cập nhật thông tin tài khoản",
    ) as rec:
        rec.show_intro(narrs["intro"], initial_url="/admin/")

        def open_audit(p):
            rec.move_and_click(p.locator('aside a[href="/admin/audit-logs/"]').first, pause_before=0.4)
            p.wait_for_selector("text=Nhật ký hoạt động", timeout=15000)
            p.wait_for_load_state("networkidle")

        rec.step("Bước 1", "Tại nhóm Hệ thống bên trái, nhấn chọn mục Nhật ký hoạt động.", narrs["s1"], action=open_audit)

        def highlight_audit_filters(p):
            filt = p.locator("main select, main input").first
            if filt.is_visible():
                rec.highlight(filt)

        rec.step("Bước 2", "Lọc lịch sử thao tác theo Hành động, Đối tượng hoặc Từ ngày / Đến ngày.", narrs["s2"], action=highlight_audit_filters)

        def view_diff(p):
            btn = p.locator('button[title="Xem chi tiết trước/sau"]').first
            if btn.is_visible():
                rec.move_and_click(btn, pause_before=0.4)
                rec.wait(0.8)
                p.keyboard.press("Escape")

        rec.step("Bước 3", "Nhấn xem chi tiết trên từng dòng để so sánh dữ liệu trước và sau thay đổi.", narrs["s3"], action=view_diff)

        def open_profile(p):
            rec.clear_highlight()
            prof_link = p.locator('aside a[href="/admin/profile/"]').first
            if prof_link.is_visible():
                rec.move_and_click(prof_link, pause_before=0.4)
            else:
                p.goto(f"{rec.base_url}/admin/profile/", wait_until="networkidle")
            p.wait_for_selector("text=Hồ sơ cá nhân", timeout=15000)
            p.wait_for_load_state("networkidle")

        rec.step("Bước 4", "Nhấn vào tài khoản ở góc dưới thanh menu để mở trang Hồ sơ cá nhân.", narrs["s4"], action=open_profile)

        def highlight_profile_forms(p):
            if p.locator('input[name="fullName"]').is_visible():
                rec.highlight(p.locator('input[name="fullName"]'))
                rec.wait(0.7)
            if p.locator('input[name="currentPassword"]').is_visible():
                rec.highlight(p.locator('input[name="currentPassword"]'))

        rec.step("Bước 5", "Cập nhật thông tin cá nhân rồi nhấn Lưu thay đổi, hoặc đổi mật khẩu ở khung bên dưới.", narrs["s5"], action=highlight_profile_forms)
        rec.step("Hoàn tất", "Hoàn tất toàn bộ chuỗi video hướng dẫn quản trị hệ thống!", narrs["done"], action=lambda p: rec.clear_highlight(), post_pause=0.8)


if __name__ == "__main__":
    targets = sys.argv[1:]
    all_jobs = [
        ("11", video_11_testimonials),
        ("12", video_12_contacts),
        ("13", video_13_users),
        ("14", video_14_roles),
        ("15", video_15_audit_profile),
    ]
    for code, fn in all_jobs:
        if targets and code not in targets:
            continue
        print(f"\n========== RECORDING VIDEO {code} ==========", flush=True)
        fn()
