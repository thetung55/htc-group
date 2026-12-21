import base64
import io
import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import uuid
from pathlib import Path

import requests
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright, expect

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
ROOT = Path(__file__).resolve().parents[1]
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
YT = "https://youtu.be/M7lc1UVf-VE"
FB = "https://www.facebook.com/facebook/videos/10153231379946729/"
SHARE = "https://fb.watch/abc123/"
PASSWORD = "E2e-Local-Test!2026"
steps = []


def passed(label):
    steps.append(label)
    print(f"PASS {len(steps):02d}: {label}", flush=True)


def port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def wait_http(url, processes=(), timeout=120):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        assert all(p.poll() is None for p in processes), f"Process exited before {url}"
        try:
            if requests.get(url, timeout=2).status_code == 200:
                return
        except requests.RequestException:
            pass
        time.sleep(0.5)
    raise RuntimeError(f"Timeout waiting for {url}")


def request_json(method, url, expected=(200, 201), **kwargs):
    res = requests.request(method, url, timeout=20, **kwargs)
    assert res.status_code in expected, f"{method} {url} -> {res.status_code}: {res.text[:500]}"
    envelope = res.json()
    assert envelope.get("success"), f"{method} {url}: {envelope.get('message')}"
    return envelope.get("data")


def stop_process(process, listen_port):
    if not process:
        return
    subprocess.run(["taskkill", "/PID", str(process.pid), "/T", "/F"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        process.wait(timeout=5)
    except subprocess.TimeoutExpired:
        process.kill()
        process.wait(timeout=5)
    # The Next.js dev child may outlive the CLI process on Windows.
    records = subprocess.check_output(["netstat", "-ano"], text=True, errors="replace")
    for line in records.splitlines():
        fields = line.split()
        if len(fields) == 5 and fields[1].endswith(f":{listen_port}") and fields[3] == "LISTENING":
            subprocess.run(["powershell", "-NoProfile", "-Command", "Stop-Process -Id " + fields[4] + " -ErrorAction SilentlyContinue"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def record_mp4(page):
    return base64.b64decode(page.evaluate("""async () => {
      const mime = ['video/mp4;codecs=avc1.42001E', 'video/mp4'].find(t => MediaRecorder.isTypeSupported(t));
      if (!mime) throw new Error('Chrome cannot record MP4');
      const canvas = document.createElement('canvas'); canvas.width = 320; canvas.height = 180;
      document.body.appendChild(canvas);
      const ctx = canvas.getContext('2d');
      let i = 0; const draw = () => { ctx.fillStyle = '#08212c'; ctx.fillRect(0,0,320,180); ctx.fillStyle = '#02cdfa'; ctx.fillRect(i++ % 240,65,80,50); };
      draw(); const timer = setInterval(draw, 60);
      const stream = canvas.captureStream(15); const recorder = new MediaRecorder(stream, {mimeType:mime});
      const chunks = []; recorder.ondataavailable = e => chunks.push(e.data);
      const done = new Promise(resolve => recorder.onstop = resolve);
      recorder.start(); await new Promise(r => setTimeout(r, 1800)); recorder.stop(); await done;
      clearInterval(timer); stream.getTracks().forEach(track => track.stop());
      return await new Promise(resolve => { const reader = new FileReader(); reader.onload = () => resolve(reader.result.split(',')[1]); reader.readAsDataURL(new Blob(chunks, {type:'video/mp4'})); });
    }"""))


def main():
    api_port, fe_port = port(), port()
    api = f"http://127.0.0.1:{api_port}"
    front = f"http://localhost:{fe_port}"
    name = "raven-e2e-" + uuid.uuid4().hex[:10]
    api_proc = fe_proc = None
    container = None
    with tempfile.TemporaryDirectory(prefix=".raven-e2e-", dir=ROOT) as temp:
        work = Path(temp).resolve()
        be = work / "backend"
        fe = work / "frontend"
        be.mkdir()
        fe.mkdir()
        api_log = work / "api.log"
        fe_log = work / "next.log"
        junction = fe / "node_modules"
        try:
            container = subprocess.check_output(["docker", "run", "--rm", "-d", "--name", name, "-e", "POSTGRES_USER=e2e", "-e", "POSTGRES_PASSWORD=e2e-local", "-e", "POSTGRES_DB=e2e", "-p", "127.0.0.1::5432", "postgres:16-alpine"], text=True).strip()
            mapping = subprocess.check_output(["docker", "port", container, "5432/tcp"], text=True).strip()
            db_port = int(mapping.splitlines()[0].rsplit(":", 1)[1])
            for _ in range(60):
                if subprocess.run(["docker", "exec", container, "pg_isready", "-U", "e2e", "-d", "e2e"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0:
                    break
                time.sleep(0.5)

            shutil.copyfile(ROOT / "ProjectCore/ProjectCore.Presentation.API/appsettings.example.json", be / "appsettings.json")
            env = dict(os.environ, DATABASE_URL=f"postgres://e2e:e2e-local@127.0.0.1:{db_port}/e2e", ASPNETCORE_ENVIRONMENT="Development", DOTNET_ENVIRONMENT="Development", ASPNETCORE_URLS=api.replace("localhost", "127.0.0.1"), ASPNETCORE_CONTENTROOT=str(be), DatabaseMigration__RunOnStartup="true", JwtSettings__SecretKey="local-e2e-only-secret-key-2026-long-enough", ADMIN_USERNAME="e2eadmin", ADMIN_EMAIL="e2e@example.test", ADMIN_PASSWORD=PASSWORD, STORAGE_PROVIDER="Local", Storage__UploadsPath=str(be / "uploads"), Smtp__Host="", Facebook__PageId="", Facebook__AppSecret="", Facebook__VerifyToken="", Facebook__PageAccessToken="", Translation__Endpoint="", Translation__ApiKey="", Loki__Uri="", Otel__Endpoint="", Cors__AllowedOrigins__0=front, AuthFlow__RegistrationEnabled="true", DOTNET_CLI_TELEMETRY_OPTOUT="1")
            assembly = ROOT / "ProjectCore/ProjectCore.Presentation.API/bin/Debug/net9.0/ProjectCore.Presentation.API.dll"
            with api_log.open("w", encoding="utf-8") as log:
                api_proc = subprocess.Popen(["dotnet", str(assembly)], cwd=be, env=env, stdout=log, stderr=subprocess.STDOUT, creationflags=subprocess.CREATE_NO_WINDOW)
            wait_http(api + "/health", (api_proc,))
            passed("Real PostgreSQL startup, migrations and API health")

            login = request_json("POST", api + "/api/auth/login", json={"userNameOrEmail": "e2eadmin", "password": PASSWORD})
            headers = {"Authorization": "Bearer " + login["accessToken"]}
            def adm(method, path, **kw):
                return request_json(method, api + "/api/admin/" + path, headers=headers, **kw)
            def public(path):
                return request_json("GET", api + "/api/public/" + path)
            types = adm("GET", "project-types")
            covers = {}
            for group, name_label, color in [("bar", "Bar", "#0876a4"), ("beer-garden", "Beer Garden", "#6d841d")]:
                item = next((t for t in types if t["slug"] == group), None)
                type_id = item["id"] if item else adm("POST", "project-types", json={"name": name_label, "nameEn": name_label, "slug": group, "isActive": True})["id"]
                existing = adm("GET", "project-area-ranges", params={"projectTypeId": type_id})
                same = next((r for r in existing if r["minSqm"] == 100 and r["maxSqm"] == 120), None)
                area_id = same["id"] if same else adm("POST", "project-area-ranges", json={"projectTypeId": type_id, "minSqm":100, "maxSqm":120, "isActive":True})["id"]
                pic = Image.new("RGB", (640, 400), color)
                ImageDraw.Draw(pic).text((30, 30), f"E2E {name_label}", fill="white")
                image = io.BytesIO(); pic.save(image, format="JPEG")
                cover = adm("POST", "media", files={"file": (f"e2e-{group}.jpg", image.getvalue(), "image/jpeg")})["id"]
                covers[group] = cover
                for i in range(1, 7):
                    adm("POST", "projects", json={"title": f"E2E {name_label} {i}", "titleEn": f"E2E {name_label} EN {i}", "slug": f"e2e-{group}-{i}", "kind": "Project", "excerpt": "End-to-end fixture", "contentHtml":"<p>E2E project detail</p>", "coverMediaId": cover, "projectTypeId":type_id,"projectAreaRangeId":area_id,"areaSqm":110,"publish":True})
                if group == "bar":
                    adm("POST", "projects", json={"title":"E2E Draft (private)", "slug":"e2e-draft", "kind":"Project", "projectTypeId":type_id, "publish":False})
            assert public("projects")["totalCount"] == 12
            passed("Seeded 12 published projects and one draft through the real API")

            # The isolated copy avoids reusing development data caches and .env settings.
            frontend = ROOT / "fe_nextjs"
            for child in frontend.iterdir():
                if child.name.startswith(".") or child.name in ("node_modules", "__tests__", "tsconfig.tsbuildinfo"):
                    continue
                target = fe / child.name
                if child.is_dir():
                    shutil.copytree(child, target)
                elif child.suffix in (".json", ".ts", ".mjs", ".js"):
                    shutil.copyfile(child, target)
            subprocess.run(["cmd.exe", "/d", "/c", "mklink", "/J", str(junction), str(frontend / "node_modules")], check=True, stdout=subprocess.DEVNULL)
            fe_env = dict(os.environ, API_URL=api, NEXT_PUBLIC_API_URL=api, NEXT_PUBLIC_SITE_URL=front, NEXT_TELEMETRY_DISABLED="1")
            with fe_log.open("w", encoding="utf-8") as log:
                fe_proc = subprocess.Popen(["node", str(junction / "next/dist/bin/next"), "dev", "--webpack", "--port", str(fe_port), "--hostname", "localhost"], cwd=fe, env=fe_env, stdout=log, stderr=subprocess.STDOUT, creationflags=subprocess.CREATE_NO_WINDOW)
            wait_http(front + "/favicon.ico", (api_proc, fe_proc), timeout=120)

            with sync_playwright() as pw:
                browser = pw.chromium.launch(headless=True, executable_path=CHROME, args=["--autoplay-policy=no-user-gesture-required"])
                admin = browser.new_page(viewport={"width":1440,"height":900})
                admin.route("https://fonts.googleapis.com/**", lambda route: route.fulfill(status=200, content_type="text/css", body=""))
                admin.on("pageerror", lambda error: print(f"Admin browser error: {error}", flush=True))
                admin.on("console", lambda message: print(f"Admin console error: {message.text[:300]}", flush=True) if message.type == "error" else None)
                media_bytes = record_mp4(admin)
                assert media_bytes[4:8] == b"ftyp" and len(media_bytes) > 200
                local_mp4 = work / "e2e-video.mp4"
                local_mp4.write_bytes(media_bytes)

                admin.goto(front + "/admin/videos/", wait_until="domcontentloaded", timeout=90000)
                expect(admin.locator('input[autocomplete="username"]')).to_be_visible(timeout=30000)
                assert "/login/" in admin.url and "returnUrl" in admin.url
                expect(admin.locator("form")).to_have_attribute("method", "post")
                expect(admin.locator('input[autocomplete="username"]')).to_be_enabled(timeout=30000)
                admin.locator('input[autocomplete="username"]').fill("e2eadmin")
                admin.locator('input[autocomplete="current-password"]').fill(PASSWORD)
                admin.get_by_role("button", name="Đăng nhập", exact=True).click()
                try:
                    expect(admin.get_by_role("heading", name="Video trang chủ")).to_be_visible(timeout=60000)
                except Exception:
                    print("Admin navigation state:", admin.evaluate("""() => ({ path: location.pathname, hasCookie: document.cookie.includes('auth-token='), signedIn: JSON.parse(localStorage.getItem('auth-storage') || '{}').state?.isAuthenticated === true })"""), flush=True)
                    raise
                passed("Browser protected route redirect, login and return to video admin")

                def new_video(title, url=None, active=True, invalid=False):
                    admin.get_by_role("button",name="Thêm video",exact=True).click()
                    dialog = admin.get_by_role("dialog",name="Thêm video")
                    dialog.locator("#v-title").fill(title)
                    if url:
                        dialog.locator("#v-source").select_option("link")
                        if invalid:
                            dialog.locator("#v-link").fill("https://example.com/fake")
                            dialog.get_by_role("button",name="Lưu",exact=True).click()
                            expect(dialog.get_by_text("Vui lòng nhập liên kết video YouTube hoặc Facebook hợp lệ")).to_be_visible()
                            passed("Invalid URL rejected in admin before saving")
                        dialog.locator("#v-link").fill(url)
                    else:
                        dialog.get_by_role("button",name="Chọn video",exact=True).click()
                        picker = admin.get_by_role("dialog",name="Chọn một tệp từ thư viện")
                        picker.locator('input[type="file"]').set_input_files(str(local_mp4))
                        picker.locator('button[title="e2e-video.mp4"]').wait_for(timeout=30000)
                        expect(picker.get_by_role("button",name="Chọn",exact=True)).to_be_enabled()
                        search = picker.get_by_placeholder("Tìm theo tên tệp…")
                        search.fill("e2e-video")
                        search.press("Enter")
                        expect(picker.locator('button[title="e2e-video.mp4"]')).to_be_visible()
                        expect(dialog).to_be_visible()
                        picker.get_by_role("button",name="Chọn",exact=True).click()
                        expect(dialog.locator("video")).to_be_visible()
                    if not active:
                        dialog.get_by_text("Hiển thị trên trang chủ",exact=True).click()
                    with admin.expect_response(lambda r: r.request.method == "POST" and r.url.endswith("/api/admin/videos")) as save:
                        dialog.get_by_role("button",name="Lưu",exact=True).click()
                    assert save.value.status == 200, save.value.text()[:300]
                    expect(dialog).not_to_be_visible()
                    expect(admin.get_by_role("row").filter(has_text=title)).to_be_visible()
                    return save.value.json()["data"]["id"]

                uploaded_id = new_video("E2E Uploaded")
                yt_id = new_video("E2E YouTube", YT, invalid=True)
                fb_id = new_video("E2E Facebook", FB)
                share_id = new_video("E2E Facebook Share", SHARE)
                hidden_id = new_video("E2E Hidden", YT, active=False)
                rows = adm("GET", "videos")
                by_id = {v["id"]:v for v in rows}
                assert by_id[uploaded_id]["videoMediaId"] and by_id[yt_id].get("videoMediaId") is None
                assert by_id[yt_id]["videoUrl"]==YT and by_id[fb_id]["videoUrl"]==FB
                assert not by_id[hidden_id]["isActive"]
                assert hidden_id not in {v["id"] for v in public("videos")}
                passed("Real admin upload, YouTube/Facebook/share creation, persisted source and hidden filtering")

                def edit(title):
                    admin.get_by_role("row").filter(has_text=title).get_by_role("button",name="Sửa",exact=True).click()
                    return admin.get_by_role("dialog",name="Sửa video")
                edited = edit("E2E Uploaded")
                expect(edited.locator("#v-source")).to_have_value("file")
                edited.locator("#v-source").select_option("link")
                edited.locator("#v-link").fill(YT)
                edited.get_by_role("button",name="Lưu",exact=True).click()
                expect(edited).not_to_be_visible()
                edited = edit("E2E Uploaded")
                expect(edited.locator("#v-link")).to_have_value(YT)
                edited.locator("#v-source").select_option("file")
                edited.get_by_role("button",name="Chọn video",exact=True).click()
                picker=admin.get_by_role("dialog",name="Chọn một tệp từ thư viện")
                picker.locator('button[title="e2e-video.mp4"]').click()
                picker.get_by_role("button",name="Chọn",exact=True).click()
                edited.get_by_role("button",name="Lưu",exact=True).click()
                expect(edited).not_to_be_visible()
                restored=next(v for v in adm("GET","videos") if v["id"]==uploaded_id)
                assert restored["videoMediaId"]==by_id[uploaded_id]["videoMediaId"] and restored["videoUrl"].endswith(".mp4")
                bad=requests.put(api+f"/api/admin/videos/{uploaded_id}", headers=headers,json={"title":"E2E Uploaded", "videoMediaId":restored["videoMediaId"], "externalUrl":YT}, timeout=10)
                assert bad.status_code==400
                passed("Edit file → link → original file, and API rejects conflicting sources")

                site=browser.new_page(viewport={"width":1440,"height":900})
                site.route("https://fonts.googleapis.com/**", lambda route: route.fulfill(status=200, content_type="text/css", body=""))
                site.goto(front+"/",wait_until="domcontentloaded",timeout=90000)
                bar=site.get_by_test_id("projects-row-bar"); beer=site.get_by_test_id("projects-row-beer-garden")
                expect(bar).to_be_visible(timeout=30000); expect(beer).to_be_visible()
                assert bar.locator("article").count()==6 and beer.locator("article").count()==6
                expect(site.get_by_text("E2E Draft (private)")).to_have_count(0)
                passed("Homepage shows both live database project groups; draft is excluded")

                def check_carousel(row):
                    row.scroll_into_view_if_needed(); site.mouse.move(5, 5)
                    track=row.locator('[data-desktop-columns="2"]')
                    row.get_by_role("button",name="Tạm dừng tự chuyển dự án").wait_for()
                    track.evaluate("el => el.scrollTo({left:0,behavior:'instant'})")
                    start=track.evaluate("el => el.scrollLeft")
                    pitch=track.evaluate("el=>el.children[1].offsetLeft-el.children[0].offsetLeft")
                    deadline=time.monotonic()+12
                    while abs(track.evaluate("el=>el.scrollLeft")-start)<20 and time.monotonic()<deadline:
                        site.wait_for_timeout(100)
                    site.wait_for_timeout(800)
                    moved=track.evaluate("el=>el.scrollLeft")
                    assert abs(moved-start-pitch)<15, (moved,start,pitch)
                    row.hover(); site.wait_for_timeout(600); left=track.evaluate("el=>el.scrollLeft")
                    site.wait_for_timeout(4500)
                    assert abs(track.evaluate("el=>el.scrollLeft")-left)<2
                    row.get_by_role("button",name="Tạm dừng tự chuyển dự án").click(); site.mouse.move(5,5)
                    site.evaluate("document.activeElement.blur()")
                    site.wait_for_timeout(4500)
                    assert abs(track.evaluate("el=>el.scrollLeft")-left)<2
                    row.get_by_role("button",name="Tiếp tục tự chuyển dự án").click(); site.mouse.move(5,5)
                    site.evaluate("document.activeElement.blur()")
                    deadline=time.monotonic()+10
                    while abs(track.evaluate("el=>el.scrollLeft")-left)<20 and time.monotonic()<deadline:
                        site.wait_for_timeout(100)
                    assert abs(track.evaluate("el=>el.scrollLeft")-left)>20
                    return track
                track=check_carousel(bar)
                passed("Bar carousel: single card autoplay, hover pause, manual pause/resume")
                beer_track=beer.locator('[data-desktop-columns="2"]'); beer.scroll_into_view_if_needed(); site.mouse.move(5,5)
                beer_track.evaluate("el=>el.scrollTo({left:0,behavior:'instant'})")
                site.wait_for_function("document.querySelector('[data-testid=projects-row-beer-garden] [data-desktop-columns]').scrollLeft > 20", timeout=10000)
                passed("Beer Garden carousel automatically moves")
                site.emulate_media(reduced_motion="reduce"); site.wait_for_timeout(700)
                position=beer_track.evaluate("el=>el.scrollLeft"); site.wait_for_timeout(4500)
                assert abs(beer_track.evaluate("el=>el.scrollLeft")-position)<2
                passed("Reduced-motion preference stops autoplay")

                expect(site.get_by_role("button",name="Xem video E2E Uploaded")).to_be_attached()
                expect(site.get_by_role("button",name="Xem video E2E Hidden")).to_have_count(0)
                expect(site.locator('iframe[src*="youtube-nocookie"]')).to_have_count(0)
                site.get_by_role("button",name="Xem video E2E Uploaded").click()
                dialog=site.get_by_role("dialog",name="E2E Uploaded"); native=dialog.locator("video")
                expect(native).to_be_visible()
                site.wait_for_function("document.querySelector('[role=dialog] video').readyState >= 2",timeout=20000)
                site.wait_for_function("document.querySelector('[role=dialog] video').currentTime > 0",timeout=10000)
                dialog.get_by_role("button",name="Đóng").click(); expect(dialog).not_to_be_visible()
                passed("Real uploaded MP4 served by API and played in browser modal")
                site.get_by_role("button",name="Xem video E2E YouTube").click()
                dialog=site.get_by_role("dialog",name="E2E YouTube")
                expect(dialog.locator("iframe")).to_have_attribute("src","https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?autoplay=1&playsinline=1")
                expect(dialog.get_by_role("link",name="Xem trên YouTube")).to_have_attribute("href",YT)
                site.wait_for_timeout(6000)
                provider_frame=site.frame_locator('iframe[title="E2E YouTube"]')
                try:
                    actual=provider_frame.locator("video").first.evaluate("el => ({ready:el.readyState, time:el.currentTime})",timeout=5000)
                    print("YouTube provider playback observation:",actual,flush=True)
                except Exception:
                    print("YouTube provider playback could not be confirmed (remote player/network availability).",flush=True)
                site.keyboard.press("Escape"); expect(dialog).not_to_be_visible()
                passed("YouTube iframe on demand, source link and Escape close")
                site.get_by_role("button",name="Xem video E2E Facebook",exact=True).click()
                dialog=site.get_by_role("dialog",name="E2E Facebook")
                assert "facebook.com/plugins/video.php?href=" in dialog.locator("iframe").get_attribute("src")
                expect(dialog.get_by_role("link",name="Xem trên Facebook")).to_have_attribute("href",FB)
                site.wait_for_timeout(4000)
                try:
                    actual=site.frame_locator('iframe[title="E2E Facebook"]').locator("video").first.evaluate("el=>({ready:el.readyState,time:el.currentTime})",timeout=5000)
                    print("Facebook provider playback observation:",actual,flush=True)
                except Exception:
                    print("Facebook provider playback could not be confirmed (remote player/network availability).",flush=True)
                dialog.get_by_role("button",name="Đóng").click()
                expect(site.get_by_role("link",name="Xem video E2E Facebook Share")).to_have_attribute("href",SHARE)
                expect(site.get_by_role("link",name="Xem video E2E Facebook Share")).to_have_attribute("target","_blank")
                passed("Facebook iframe, source fallback and share link behavior")

                admin.bring_to_front()
                dialog=edit("E2E YouTube")
                dialog.get_by_text("Hiển thị trên trang chủ",exact=True).click(); dialog.get_by_role("button",name="Lưu",exact=True).click(); expect(dialog).not_to_be_visible()
                admin.get_by_role("row").filter(has_text="E2E Facebook Share").get_by_role("button",name="Xóa",exact=True).click()
                confirm=admin.get_by_role("dialog")
                confirm.get_by_role("button",name="Đồng ý",exact=True).click()
                expect(admin.get_by_role("row").filter(has_text="E2E Facebook Share")).to_have_count(0)
                assert yt_id not in {v["id"] for v in public("videos")}
                assert share_id not in {v["id"] for v in adm("GET","videos")}
                changed_at=time.monotonic()
                passed("Admin hide/delete and real public API reflects changed data")

                site.bring_to_front(); site.goto(front+"/du-an/",wait_until="domcontentloaded",timeout=60000)
                expect(site.locator("main h1")).to_have_text("Dự án")
                expect(site.locator("main article")).to_have_count(12)
                assert site.locator("main header").evaluate("el=>el.getBoundingClientRect().height")<125
                site.locator("main nav").get_by_role("link",name="Bar",exact=True).click()
                expect(site.locator("main h1")).to_contain_text("Bar",timeout=30000)
                expect(site.locator("main article")).to_have_count(6)
                site.locator("main article").first.get_by_role("heading").get_by_role("link").click()
                expect(site.get_by_text("E2E project detail")).to_be_visible(timeout=30000)
                passed("Project listing compact header, category filtering and actual detail navigation")
                site.goto(front+"/en/du-an/",wait_until="domcontentloaded",timeout=60000)
                expect(site.locator("main h1")).to_have_text("Projects")
                expect(site.locator("main article")).to_have_count(12)
                passed("English project listing and localized data")
                mobile=browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,reduced_motion="reduce")
                mobile.route("https://fonts.googleapis.com/**", lambda route: route.fulfill(status=200, content_type="text/css", body=""))
                mobile.goto(front+"/",wait_until="domcontentloaded",timeout=60000)
                expect(mobile.get_by_test_id("projects-row-bar")).to_be_visible()
                assert mobile.evaluate("document.documentElement.scrollWidth")==390
                mobile_track=mobile.get_by_test_id("projects-row-bar").locator('[data-desktop-columns="2"]')
                assert mobile_track.evaluate("el=>el.scrollWidth>el.clientWidth")
                mobile_track.evaluate("el=>el.scrollTo({left:el.children[1].offsetLeft-el.children[0].offsetLeft,behavior:'instant'})")
                assert mobile_track.evaluate("el=>el.scrollLeft")>0
                mobile.goto(front+"/du-an/",wait_until="domcontentloaded",timeout=60000)
                expect(mobile.locator("main h1")).to_have_text("Dự án")
                assert mobile.evaluate("document.documentElement.scrollWidth")==390
                passed("Responsive mobile homepage, track scroll and compact project listing")

                # The public site uses a 60-second revalidation cache; confirm the UI converges after mutation.
                expiry=changed_at+66
                if time.monotonic()<expiry:
                    print("Waiting for the 60-second public content revalidation window...",flush=True)
                    time.sleep(expiry-time.monotonic())
                site.goto(front+"/",wait_until="domcontentloaded",timeout=60000)
                for _ in range(5):
                    if site.get_by_role("button",name="Xem video E2E YouTube").count()==0 and site.get_by_role("link",name="Xem video E2E Facebook Share").count()==0:
                        break
                    site.wait_for_timeout(1000); site.reload(wait_until="domcontentloaded")
                expect(site.get_by_role("button",name="Xem video E2E YouTube")).to_have_count(0)
                expect(site.get_by_role("link",name="Xem video E2E Facebook Share")).to_have_count(0)
                expect(site.get_by_role("button",name="Xem video E2E Uploaded")).to_be_attached()
                passed("Homepage reflects hide/delete after cache revalidation; uploaded video remains")
                browser.close()
            print(f"E2E PASS: {len(steps)} scenarios",flush=True)
        except Exception:
            for log in (api_log,fe_log):
                if log.exists():
                    print(f"{log.name} tail: {log.read_text(encoding='utf-8', errors='replace')[-5000:]}",flush=True)
            raise
        finally:
            stop_process(fe_proc, fe_port)
            stop_process(api_proc, api_port)
            if container:
                subprocess.run(["docker", "stop", container], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            if junction.exists():
                os.rmdir(junction)


if __name__ == "__main__":
    main()
