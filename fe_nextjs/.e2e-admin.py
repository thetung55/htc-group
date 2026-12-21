"""Browser check of the admin lists, detail views and media deletion.

Runs on an isolated stack (own PostgreSQL container, ports and front-end copy), next to .e2e-local.py whose helpers it uses.
Needs Docker, Chrome, Python with playwright/requests/Pillow, and a built API (dotnet build ProjectCore/ProjectCore.Presentation.API).
Run: python fe_nextjs/.e2e-admin.py. Screenshots and logs go to a temp folder printed at the end.
"""
import importlib.util, io, os, re, shutil, subprocess, sys, tempfile, time, uuid
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(tempfile.mkdtemp(prefix="admin-e2e-"))
spec = importlib.util.spec_from_file_location("base", ROOT / "fe_nextjs/.e2e-local.py")
sys.dont_write_bytecode = True
base = importlib.util.module_from_spec(spec); spec.loader.exec_module(base)
ok = base.passed

api_port, fe_port = base.port(), base.port()
api, front = f"http://127.0.0.1:{api_port}", f"http://localhost:{fe_port}"
api_proc = fe_proc = container = None
problems = []
with tempfile.TemporaryDirectory(prefix=".claude-e2e-", dir=ROOT, ignore_cleanup_errors=True) as temp:
    work = Path(temp).resolve(); be = work / "backend"; fe = work / "frontend"; be.mkdir(); fe.mkdir()
    junction = fe / "node_modules"
    api_log, fe_log = OUT / "api.log", OUT / "next.log"
    try:
        container = subprocess.check_output(["docker", "run", "--rm", "-d", "--name", "claude-e2e-" + uuid.uuid4().hex[:8], "-e", "POSTGRES_USER=e2e", "-e", "POSTGRES_PASSWORD=e2e-local", "-e", "POSTGRES_DB=e2e", "-p", "127.0.0.1::5432", "postgres:16-alpine"], text=True).strip()
        db = subprocess.check_output(["docker", "port", container, "5432/tcp"], text=True).split(":")[-1].strip()

        front_src = ROOT / "fe_nextjs"
        for child in front_src.iterdir():
            if child.name.startswith(".") or child.name in ("node_modules", "__tests__", "tsconfig.tsbuildinfo"): continue
            if child.is_dir(): shutil.copytree(child, fe / child.name)
            elif child.suffix in (".json", ".ts", ".mjs", ".js"): shutil.copyfile(child, fe / child.name)
        subprocess.run(["cmd.exe", "/d", "/c", "mklink", "/J", str(junction), str(front_src / "node_modules")], check=True, stdout=subprocess.DEVNULL)
        fe_proc = subprocess.Popen(["node", str(junction / "next/dist/bin/next"), "dev", "--webpack", "--port", str(fe_port), "--hostname", "localhost"], cwd=fe,
            env=dict(os.environ, API_URL=api, NEXT_PUBLIC_API_URL=api, NEXT_PUBLIC_SITE_URL=front, NEXT_TELEMETRY_DISABLED="1"), stdout=fe_log.open("w"), stderr=subprocess.STDOUT, creationflags=subprocess.CREATE_NO_WINDOW)

        for _ in range(60):
            if subprocess.run(["docker", "exec", container, "pg_isready", "-U", "e2e", "-d", "e2e"], capture_output=True).returncode == 0: break
            time.sleep(0.5)
        time.sleep(1.5)
        shutil.copyfile(ROOT / "ProjectCore/ProjectCore.Presentation.API/appsettings.example.json", be / "appsettings.json")
        env = dict(os.environ, DATABASE_URL=f"postgres://e2e:e2e-local@127.0.0.1:{db}/e2e", ASPNETCORE_ENVIRONMENT="Development", DOTNET_ENVIRONMENT="Development", ASPNETCORE_URLS=api, ASPNETCORE_CONTENTROOT=str(be), DatabaseMigration__RunOnStartup="true", JwtSettings__SecretKey="local-e2e-only-secret-key-2026-long-enough", ADMIN_USERNAME="e2eadmin", ADMIN_EMAIL="e2e@example.test", ADMIN_PASSWORD=base.PASSWORD, STORAGE_PROVIDER="Local", Storage__UploadsPath=str(be / "uploads"), Smtp__Host="", Facebook__PageId="", Facebook__AppSecret="", Facebook__VerifyToken="", Facebook__PageAccessToken="", Translation__Endpoint="", Translation__ApiKey="", Loki__Uri="", Otel__Endpoint="", Cors__AllowedOrigins__0=front)
        api_proc = subprocess.Popen(["dotnet", str(ROOT / "ProjectCore/ProjectCore.Presentation.API/bin/Debug/net9.0/ProjectCore.Presentation.API.dll")], cwd=be, env=env, stdout=api_log.open("w"), stderr=subprocess.STDOUT, creationflags=subprocess.CREATE_NO_WINDOW)
        base.wait_http(api + "/health", (api_proc,), 60)

        login = base.request_json("POST", api + "/api/auth/login", json={"userNameOrEmail": "e2eadmin", "password": base.PASSWORD})
        H = {"Authorization": "Bearer " + login["accessToken"]}
        adm = lambda m, p, **k: base.request_json(m, api + "/api/admin/" + p, headers=H, **k)
        def upload(name, color):
            b = io.BytesIO(); Image.new("RGB", (640, 360), color).save(b, "JPEG")
            return adm("POST", "media", files={"file": (name, b.getvalue(), "image/jpeg")})["id"]
        cover, ban = upload("cover.jpg", "#0876a4"), upload("banner.jpg", "#6d841d")
        for i in range(5): upload(f"free-{i}.jpg", (40 * i, 60, 90))
        for i in range(1, 25):
            adm("POST", "projects", json={"title": f"Dự án {i:02d}", "titleEn": f"Project {i}", "slug": f"du-an-{i}", "kind": "Project" if i % 2 else "Design", "excerpt": "Tóm tắt dự án", "contentHtml": "<h2>Giới thiệu</h2><p>Nội dung <strong>chi tiết</strong> dự án.</p><ul><li>Đèn</li><li>Âm thanh</li></ul>", "coverMediaId": cover, "areaSqm": 100 + i, "publish": i > 3})
        adm("POST", "banners", json={"mediaId": ban, "title": "Banner A", "sortOrder": 1, "isActive": True})
        adm("POST", "posts", json={"title": "Bài viết 1", "slug": "bai-viet-1", "type": "News", "excerpt": "x", "contentHtml": "<p>Hello</p>", "categoryIds": [], "publish": True})
        adm("POST", "download-files", json={"title": "Catalogue", "externalUrl": "https://example.com/c.pdf", "fileType": "Pdf", "categoryIds": [], "publish": True})
        adm("POST", "post-categories", json={"name": "Danh mục A", "sortOrder": 1})
        base.request_json("POST", api + "/api/public/contact-messages", json={"fullName": "Khách A", "email": "khach@example.com", "message": "Xin báo giá"})
        role = base.request_json("POST", api + "/api/roles", headers=H, json={"roleName": "VIEWER", "permissionIds": [p["id"] for m in base.request_json("GET", api + "/api/permissions", headers=H) for p in m["permissions"] if p["code"] in ("PROJECTS.GETALL", "PROJECTS.GETBYID", "MEDIA.GETALL")]})["id"]
        viewer = base.request_json("POST", api + "/api/users", headers=H, json={"userName": "viewer", "email": "viewer@example.test", "password": base.PASSWORD})["id"]
        base.request_json("PUT", api + f"/api/users/{viewer}/roles", headers=H, json={"roleIds": [role]})
        base.wait_http(front + "/favicon.ico", (api_proc, fe_proc), 90)
        ok("Stack up and seeded")

        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True, executable_path=base.CHROME)
            pg = browser.new_page(viewport={"width": 1440, "height": 900})
            pg.set_default_timeout(45000); expect.set_options(timeout=45000)
            pg.route("https://fonts.googleapis.com/**", lambda r: r.fulfill(status=200, content_type="text/css", body=""))
            pg.on("pageerror", lambda e: problems.append(f"pageerror {pg.url}: {str(e)[:300]}"))
            pg.on("console", lambda m: problems.append(f"console {pg.url}: {m.text[:300]}") if m.type == "error" else None)
            shot = lambda n: (pg.wait_for_timeout(500), pg.screenshot(path=str(OUT / f"{n}.png")))
            rows = pg.locator("tbody tr")
            title = lambda n=0: rows.nth(n).locator("a").first

            def sign_in(p, name):
                p.goto(front + "/admin/projects/", wait_until="domcontentloaded")
                box = p.locator('input[autocomplete="username"]'); expect(box).to_be_enabled(); box.fill(name)
                p.locator('input[autocomplete="current-password"]').fill(base.PASSWORD)
                p.get_by_role("button", name="Đăng nhập", exact=True).click()
                expect(p.get_by_role("heading", name="Dự án", exact=True)).to_be_visible(); expect(p.locator("tbody tr")).to_have_count(20)
            sign_in(pg, "e2eadmin")

            pg.get_by_role("button", name="Diện tích", exact=True).click(); expect(title()).to_have_text("Dự án 01")
            pg.get_by_role("button", name="Diện tích", exact=True).click(); expect(title()).to_have_text("Dự án 24")
            ok("Server sorting by a column, both directions")
            pg.get_by_role("button", name="Lọc nâng cao").click()
            pg.get_by_label("Diện tích (m²) từ").fill("104"); pg.get_by_label("Diện tích (m²) đến").fill("110")
            pg.get_by_label("Phân loại", exact=True).select_option("Design"); shot("projects-filter")
            pg.get_by_role("button", name="Áp dụng").click(); expect(rows).to_have_count(4)
            assert "areaFrom=104" in pg.url and "sort=AreaSqm" in pg.url, pg.url
            shot("projects-filtered"); ok("Advanced filter by several columns, kept in the URL")

            rows.nth(1).locator("td").nth(4).click()
            pg.wait_for_url(re.compile(r"/admin/projects/[0-9a-f-]+/view/")); expect(pg.get_by_role("heading", name="Dự án 08")).to_be_visible()
            expect(pg.get_by_text("Tiêu đề (EN)")).to_be_visible(); shot("project-view"); ok("Row click opens the detail page")
            pg.go_back(); expect(rows).to_have_count(4); expect(title()).to_have_text("Dự án 10"); ok("Back restores filters and sorting")
            pg.reload(); expect(rows).to_have_count(4); ok("Reload keeps the filters")

            for path in ["posts", "downloads", "users", "roles"]:
                pg.goto(front + f"/admin/{path}/", wait_until="domcontentloaded"); expect(rows.first.locator("[data-open-row]")).to_be_visible()
                rows.first.locator("td").nth(1).click(); pg.wait_for_url(re.compile(rf"/admin/{path}/[0-9a-f-]+/view/"))
                expect(pg.get_by_role("heading", name="Thông tin")).to_be_visible(); shot(f"{path}-view")
            ok("Detail pages of posts, downloads, users and roles")
            for path in ["contacts", "facebook-posts", "audit-logs", "videos", "partners", "testimonials", "categories", "projects/types", "projects/area-ranges"]:
                pg.goto(front + f"/admin/{path}/", wait_until="domcontentloaded"); expect(pg.get_by_role("button", name="Lọc nâng cao")).to_be_visible(); pg.wait_for_timeout(700); shot("list-" + path.replace("/", "-"))
            ok("Every other list renders with the shared table")

            pg.goto(front + "/admin/banners/", wait_until="domcontentloaded"); pg.get_by_text("Banner A").click()
            drawer = pg.get_by_role("dialog", name="Chi tiết banner"); expect(drawer.locator("img")).to_be_visible(); shot("banner-drawer")
            pg.keyboard.press("Escape"); expect(drawer).not_to_be_visible(); ok("Banner drawer opens and closes")

            pg.goto(front + "/admin/categories/", wait_until="domcontentloaded"); pg.get_by_text("Danh mục A", exact=True).click()
            expect(pg.get_by_role("dialog", name="Danh mục A")).to_be_visible(); pg.keyboard.press("Escape")
            pg.goto(front + "/admin/contacts/", wait_until="domcontentloaded"); pg.get_by_text("Khách A").click()
            expect(pg.get_by_role("dialog").get_by_role("button", name="Đánh dấu mới")).to_be_visible(); pg.keyboard.press("Escape")
            expect(rows.first.get_by_text("Đã xem")).to_be_visible(); ok("Category drawer; opening a contact message marks it as read")

            guest = browser.new_context(viewport={"width": 1440, "height": 900}).new_page(); sign_in(guest, "viewer")
            expect(guest.get_by_role("button", name="Xóa")).to_have_count(0); expect(guest.get_by_role("link", name="Sửa")).to_have_count(0)
            guest.locator("tbody tr").first.locator("td").nth(3).click(); guest.wait_for_url(re.compile("/view/"))
            expect(guest.get_by_role("heading", name="Thông tin")).to_be_visible(); expect(guest.get_by_role("link", name="Sửa")).to_have_count(0)
            guest.goto(front + "/admin/media/", wait_until="domcontentloaded"); expect(guest.get_by_title("cover.jpg")).to_be_visible(); expect(guest.get_by_role("checkbox")).to_have_count(0)
            ok("A view-only user sees details but no edit or delete control")

            pg.goto(front + "/admin/media/", wait_until="domcontentloaded")
            tile = pg.get_by_title("free-0.jpg"); expect(tile).to_be_visible(); tile.hover(); shot("media-hover")
            confirm = pg.get_by_role("dialog", name="Xác nhận")
            pg.get_by_role("button", name="Xóa free-0.jpg").click(); confirm.get_by_role("button", name="Đồng ý").click(); expect(tile).to_have_count(0)
            ok("Quick delete from a tile")
            for f in ["free-1.jpg", "free-2.jpg", "banner.jpg", "cover.jpg"]: pg.get_by_role("checkbox", name=f"Chọn {f}").check()
            shot("media-selected"); pg.get_by_role("button", name="Xóa 4 tệp").click(); confirm.get_by_role("button", name="Đồng ý").click()
            expect(confirm.get_by_text("2 tệp đang được dùng")).to_be_visible(); shot("media-in-use")
            confirm.get_by_role("button", name="Đồng ý").click(); expect(pg.get_by_title("cover.jpg")).to_have_count(0); expect(pg.get_by_title("free-3.jpg")).to_be_visible()
            b = adm("GET", "banners")[0]; assert b["mediaId"] is None and not b["isActive"], b
            assert adm("GET", "projects")["items"][0]["coverUrl"] is None
            ok("Bulk delete, forced for files in use; banner hidden, covers cleared")
            pg.goto(front + "/admin/banners/", wait_until="domcontentloaded"); expect(pg.get_by_text("Chưa có ảnh")).to_be_visible(); shot("banner-without-image")
            pg.set_viewport_size({"width": 390, "height": 800}); pg.goto(front + "/admin/projects/", wait_until="domcontentloaded"); expect(rows).to_have_count(20); shot("mobile-projects")
    finally:
        base.stop_process(fe_proc, fe_port); base.stop_process(api_proc, api_port)
        if container: subprocess.run(["docker", "stop", container], capture_output=True)
        if junction.exists(): os.rmdir(junction)
# 400 is the API refusing to delete a file in use before the second confirmation.
unexpected = [p for p in dict.fromkeys(problems) if not ("/admin/media/" in p and "status of 400" in p)]
print("Screenshots and logs:", OUT)
assert not unexpected, "Browser errors:\n" + "\n".join(unexpected)
print(f"ALL {len(base.steps)} STEPS PASSED")
