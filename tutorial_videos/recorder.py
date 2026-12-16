"""
Reusable Tutorial Video Recorder & AI Narration Engine.
Records smooth Playwright browser interactions on localhost with:
- Vietnamese AI voiceover (Microsoft Edge Neural TTS - vi-VN-HoaiMyNeural)
- Synchronized on-screen step caption bar
- Smooth virtual cursor, click ripples, and element highlight frames
- Clean H.264 MP4 output with muxed audio via bundled FFmpeg
"""

from __future__ import annotations

import asyncio
import json
import os
import re
import shutil
import subprocess
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Callable, Optional

import edge_tts
import imageio_ffmpeg
from playwright.sync_api import Locator, Page, sync_playwright

ROOT_DIR = Path(__file__).resolve().parent
OUTPUT_DIR = ROOT_DIR / "output"
TMP_DIR = ROOT_DIR / ".tmp"
AUTH_STATE_PATH = TMP_DIR / "admin_auth_state.json"

DEFAULT_BASE_URL = os.environ.get("TUTORIAL_BASE_URL", "http://localhost:3000")
DEFAULT_ADMIN_USER = os.environ.get("TUTORIAL_ADMIN_USER", "admin")
DEFAULT_ADMIN_PASS = os.environ.get("TUTORIAL_ADMIN_PASS", "tungpt@2026")
DEFAULT_VOICE = os.environ.get("TUTORIAL_VOICE", "vi-VN-HoaiMyNeural")
DEFAULT_RATE = os.environ.get("TUTORIAL_RATE", "+6%")

OVERLAY_INIT_SCRIPT = r"""
(() => {
  if (window.__tutInstalled) return;
  window.__tutInstalled = true;

  const ensureElements = () => {
    if (!document.body) return false;
    if (document.getElementById('tut-root')) return true;

    const style = document.createElement('style');
    style.id = 'tut-style';
    style.textContent = `
      nextjs-portal, #__next-build-watcher, [data-nextjs-toast] {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
      }
      #tut-root {
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 2147483640;
        font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      }
      #tut-highlight {
        position: fixed;
        border: 2.5px solid #f5b942;
        border-radius: 10px;
        box-shadow: 0 0 0 4px rgba(245, 185, 66, 0.22), 0 0 24px rgba(245, 185, 66, 0.35);
        background: rgba(245, 185, 66, 0.06);
        transition: all 0.28s cubic-bezier(0.22, 1, 0.36, 1);
        opacity: 0;
        pointer-events: none;
      }
      #tut-cursor {
        position: fixed;
        width: 24px;
        height: 24px;
        left: 640px;
        top: 360px;
        transform: translate(-3px, -2px);
        transition: left 0.42s cubic-bezier(0.22, 1, 0.36, 1), top 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease;
        opacity: 0;
        filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.45));
      }
      #tut-ripple {
        position: fixed;
        width: 34px;
        height: 34px;
        border-radius: 999px;
        border: 3px solid #f5b942;
        background: rgba(245, 185, 66, 0.25);
        transform: translate(-50%, -50%) scale(0.3);
        opacity: 0;
        pointer-events: none;
      }
      #tut-ripple.active {
        animation: tutRippleAnim 0.55s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }
      @keyframes tutRippleAnim {
        0% { transform: translate(-50%, -50%) scale(0.35); opacity: 0.95; }
        100% { transform: translate(-50%, -50%) scale(1.85); opacity: 0; }
      }
      #tut-caption-wrap {
        position: fixed;
        left: 50%;
        bottom: 22px;
        transform: translateX(-50%) translateY(10px);
        max-width: 960px;
        width: max-content;
        min-width: 420px;
        opacity: 0;
        transition: opacity 0.28s ease, transform 0.28s ease;
      }
      #tut-caption-wrap.visible {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
      #tut-caption-box {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 13px 22px;
        border-radius: 14px;
        background: rgba(10, 14, 24, 0.90);
        border: 1px solid rgba(245, 185, 66, 0.48);
        box-shadow: 0 14px 38px rgba(0, 0, 0, 0.50), 0 0 0 1px rgba(255, 255, 255, 0.06) inset;
        backdrop-filter: blur(12px);
        color: #f8fafc;
      }
      #tut-badge {
        flex-shrink: 0;
        padding: 4px 11px;
        border-radius: 999px;
        background: linear-gradient(135deg, #f5b942, #e0911f);
        color: #0b101b;
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.02em;
        text-transform: uppercase;
      }
      #tut-text {
        font-size: 16px;
        line-height: 1.45;
        font-weight: 500;
        color: #f1f5f9;
        max-width: 820px;
      }
      #tut-title-card {
        position: fixed;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        background: radial-gradient(circle at 30% 20%, rgba(245, 185, 66, 0.14), transparent 55%),
                    linear-gradient(135deg, rgba(8, 12, 22, 0.97), rgba(15, 23, 42, 0.96));
        color: #f8fafc;
        opacity: 0;
        transition: opacity 0.4s ease;
        text-align: center;
        padding: 48px;
      }
      #tut-title-card.visible {
        opacity: 1;
      }
      #tut-title-eyebrow {
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        color: #f5b942;
        margin-bottom: 16px;
      }
      #tut-title-main {
        font-size: 40px;
        font-weight: 700;
        line-height: 1.25;
        max-width: 900px;
        margin-bottom: 14px;
        color: #ffffff;
      }
      #tut-title-sub {
        font-size: 18px;
        line-height: 1.5;
        color: #cbd5e1;
        max-width: 720px;
      }
    `;
    document.head.appendChild(style);

    const root = document.createElement('div');
    root.id = 'tut-root';
    root.innerHTML = `
      <div id="tut-highlight"></div>
      <div id="tut-ripple"></div>
      <div id="tut-cursor">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none">
          <path d="M4 2.5L19.5 11.5L12.6 13.4L9.2 20.5L4 2.5Z"
                fill="#ffffff" stroke="#0f172a" stroke-width="1.8" stroke-linejoin="round"/>
        </svg>
      </div>
      <div id="tut-caption-wrap">
        <div id="tut-caption-box">
          <span id="tut-badge"></span>
          <span id="tut-text"></span>
        </div>
      </div>
      <div id="tut-title-card">
        <div id="tut-title-eyebrow">HƯỚNG DẪN QUẢN TRỊ HỆ THỐNG</div>
        <div id="tut-title-main"></div>
        <div id="tut-title-sub"></div>
      </div>
    `;
    document.body.appendChild(root);
    return true;
  };

  window.__tut = {
    ensure: ensureElements,
    showCaption(badge, text) {
      if (!ensureElements()) return;
      document.getElementById('tut-badge').textContent = badge || 'Hướng dẫn';
      document.getElementById('tut-text').textContent = text || '';
      document.getElementById('tut-caption-wrap').classList.add('visible');
    },
    hideCaption() {
      if (!ensureElements()) return;
      document.getElementById('tut-caption-wrap').classList.remove('visible');
    },
    moveCursor(x, y) {
      if (!ensureElements()) return;
      const c = document.getElementById('tut-cursor');
      c.style.opacity = '1';
      c.style.left = `${x}px`;
      c.style.top = `${y}px`;
    },
    ripple(x, y) {
      if (!ensureElements()) return;
      const r = document.getElementById('tut-ripple');
      r.style.left = `${x}px`;
      r.style.top = `${y}px`;
      r.classList.remove('active');
      void r.offsetWidth;
      r.classList.add('active');
    },
    highlightRect(x, y, w, h) {
      if (!ensureElements()) return;
      const hl = document.getElementById('tut-highlight');
      const pad = 5;
      hl.style.left = `${Math.max(0, x - pad)}px`;
      hl.style.top = `${Math.max(0, y - pad)}px`;
      hl.style.width = `${w + pad * 2}px`;
      hl.style.height = `${h + pad * 2}px`;
      hl.style.opacity = '1';
    },
    clearHighlight() {
      if (!ensureElements()) return;
      document.getElementById('tut-highlight').style.opacity = '0';
    },
    showTitleCard(title, subtitle) {
      if (!ensureElements()) return;
      document.getElementById('tut-title-main').textContent = title || '';
      document.getElementById('tut-title-sub').textContent = subtitle || '';
      document.getElementById('tut-title-card').classList.add('visible');
    },
    hideTitleCard() {
      if (!ensureElements()) return;
      document.getElementById('tut-title-card').classList.remove('visible');
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureElements, { once: true });
  } else {
    ensureElements();
  }
})();
"""


@dataclass
class AudioCue:
    path: Path
    start_sec: float
    duration_sec: float


def get_ffmpeg_exe() -> str:
    return imageio_ffmpeg.get_ffmpeg_exe()


TTS_CACHE_DIR = TMP_DIR / "_tts_cache"


def _tts_cache_key(text: str, voice: str, rate: str) -> str:
    import hashlib
    return hashlib.sha1(f"{voice}|{rate}|{text}".encode("utf-8")).hexdigest()[:16]


def synthesize_tts(text: str, out_mp3: Path, voice: str = DEFAULT_VOICE, rate: str = DEFAULT_RATE) -> float:
    """Synthesize Vietnamese narration MP3 strictly using ONE consistent voice (gTTS vi + 1.12x tempo)."""
    from gtts import gTTS

    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    TTS_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cached = TTS_CACHE_DIR / f"gtts112_{_tts_cache_key(text, 'gtts-vi', '1.12')}.mp3"
    if cached.exists() and cached.stat().st_size > 100:
        shutil.copyfile(cached, out_mp3)
        return probe_duration(out_mp3)

    raw_mp3 = TTS_CACHE_DIR / f"_raw_{_tts_cache_key(text, 'gtts-vi', 'raw')}.mp3"
    last_err: Optional[Exception] = None
    for attempt in range(4):
        try:
            gTTS(text=text, lang="vi").save(str(raw_mp3))
            ffmpeg = get_ffmpeg_exe()
            proc = subprocess.run(
                [
                    ffmpeg, "-y", "-i", str(raw_mp3),
                    "-filter:a", "atempo=1.12",
                    "-c:a", "libmp3lame", "-b:a", "128k",
                    str(cached),
                ],
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="ignore",
            )
            raw_mp3.unlink(missing_ok=True)
            if proc.returncode == 0 and cached.exists() and cached.stat().st_size > 100:
                shutil.copyfile(cached, out_mp3)
                return probe_duration(out_mp3)
            raise RuntimeError(f"ffmpeg atempo failed: {proc.stderr[-300:]}")
        except Exception as err:
            last_err = err
            print(f"[TTS] gTTS attempt {attempt+1}/4 failed: {err}", flush=True)
            time.sleep(1.0 * (attempt + 1))

    raise RuntimeError(f"gTTS failed after 4 attempts: {last_err}")


def prewarm_tts(texts: list[str], voice: str = DEFAULT_VOICE, rate: str = DEFAULT_RATE) -> None:
    """Pre-synthesize all narration clips before opening the browser so video recording has zero network stalls."""
    print(f"[TTS] Pre-synthesizing {len(texts)} narration clips ({voice})...", flush=True)
    tmp_probe = TMP_DIR / "_prewarm.mp3"
    for i, t in enumerate(texts, start=1):
        dur = synthesize_tts(t, tmp_probe, voice=voice, rate=rate)
        print(f"  [{i}/{len(texts)}] {dur:.2f}s ready", flush=True)
    if tmp_probe.exists():
        tmp_probe.unlink(missing_ok=True)


def probe_duration(media_path: Path) -> float:
    """Read exact duration of an audio or video file using ffmpeg."""
    ffmpeg = get_ffmpeg_exe()
    proc = subprocess.run(
        [ffmpeg, "-i", str(media_path)],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="ignore",
    )
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", proc.stderr)
    if not m:
        raise RuntimeError(f"Could not parse duration for {media_path}: {proc.stderr[-300:]}")
    hours, mins, secs = int(m.group(1)), int(m.group(2)), float(m.group(3))
    return hours * 3600 + mins * 60 + secs


def ensure_admin_auth_state(
    base_url: str = DEFAULT_BASE_URL,
    username: str = DEFAULT_ADMIN_USER,
    password: str = DEFAULT_ADMIN_PASS,
    force: bool = False,
) -> Path:
    """Log into the admin portal once and cache Playwright storage_state (auto-refreshes every 10 min)."""
    AUTH_STATE_PATH.parent.mkdir(parents=True, exist_ok=True)
    if AUTH_STATE_PATH.exists() and not force:
        age_sec = time.time() - AUTH_STATE_PATH.stat().st_mtime
        if age_sec < 600:
            return AUTH_STATE_PATH

    with sync_playwright() as p:
        browser = _launch_browser(p)
        context = browser.new_context(viewport={"width": 1280, "height": 720})
        page = context.new_page()
        page.goto(f"{base_url}/login/", wait_until="networkidle")
        page.locator('input[name="userNameOrEmail"]').fill(username)
        page.locator('input[name="password"]').fill(password)
        page.locator('button[type="submit"]').click()
        page.wait_for_url(re.compile(r".*/admin/?$"), timeout=20000)
        page.wait_for_load_state("networkidle")
        context.storage_state(path=str(AUTH_STATE_PATH))
        context.close()
        browser.close()
    return AUTH_STATE_PATH


def _launch_browser(p):
    for channel in ("msedge", "chrome"):
        try:
            return p.chromium.launch(channel=channel, headless=True)
        except Exception:
            continue
    return p.chromium.launch(headless=True)


class TutorialRecorder:
    """Context manager for recording a single narrated tutorial video."""

    def __init__(
        self,
        slug: str,
        title: str,
        subtitle: str = "",
        base_url: str = DEFAULT_BASE_URL,
        voice: str = DEFAULT_VOICE,
        rate: str = DEFAULT_RATE,
        use_auth: bool = True,
    ):
        self.slug = slug
        self.title = title
        self.subtitle = subtitle
        self.base_url = base_url.rstrip("/")
        self.voice = voice
        self.rate = rate
        self.use_auth = use_auth

        self.work_dir = TMP_DIR / slug
        self.video_dir = self.work_dir / "video"
        self.audio_dir = self.work_dir / "audio"
        self.output_mp4 = OUTPUT_DIR / f"{slug}.mp4"

        self._pw = None
        self._browser = None
        self._context = None
        self.page: Optional[Page] = None

        self._video_start_t: float = 0.0
        self._last_audio_end_t: float = 0.0
        self._step_idx: int = 0
        self._cues: list[AudioCue] = []
        self._raw_video_path: Optional[Path] = None

    def __enter__(self) -> "TutorialRecorder":
        if self.work_dir.exists():
            shutil.rmtree(self.work_dir, ignore_errors=True)
        self.video_dir.mkdir(parents=True, exist_ok=True)
        self.audio_dir.mkdir(parents=True, exist_ok=True)
        OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

        storage_state = None
        if self.use_auth:
            storage_state = str(ensure_admin_auth_state(self.base_url))

        self._pw = sync_playwright().start()
        self._browser = _launch_browser(self._pw)
        context_kwargs = {
            "viewport": {"width": 1280, "height": 720},
            "record_video_dir": str(self.video_dir),
            "record_video_size": {"width": 1280, "height": 720},
            "locale": "vi-VN",
        }
        if storage_state:
            context_kwargs["storage_state"] = storage_state

        self._context = self._browser.new_context(**context_kwargs)
        self._context.add_init_script(OVERLAY_INIT_SCRIPT)
        self.page = self._context.new_page()
        self._video_start_t = time.monotonic()
        return self

    def __exit__(self, exc_type, exc, tb) -> None:
        try:
            if self.page:
                video = self.page.video
                self.page.close()
                if video:
                    self._raw_video_path = Path(video.path())
        finally:
            if self._context:
                self._context.close()
            if self._browser:
                self._browser.close()
            if self._pw:
                self._pw.stop()

        if exc_type is None and self._raw_video_path and self._raw_video_path.exists():
            self._render_final_mp4()

    # ---------- Visual Overlay & Action Helpers ----------

    def _now(self) -> float:
        return time.monotonic() - self._video_start_t

    def show_intro(self, narration: str, initial_url: str = "/admin/") -> None:
        """Load initial page behind a clean intro title card while speaking the introduction."""
        assert self.page is not None
        self._step_idx += 1
        audio_path = self.audio_dir / f"step_{self._step_idx:02d}.mp3"
        dur = synthesize_tts(narration, audio_path, self.voice, self.rate)

        self.page.goto(f"{self.base_url}{initial_url}", wait_until="networkidle")
        self.page.evaluate(
            "([t, s]) => window.__tut && window.__tut.showTitleCard(t, s)",
            [self.title, self.subtitle],
        )
        t_start = max(self._now(), self._last_audio_end_t + 0.15)
        self._cues.append(AudioCue(audio_path, t_start, dur))
        self._last_audio_end_t = t_start + dur

        self.wait(dur + 0.35)
        self.page.evaluate("() => window.__tut && window.__tut.hideTitleCard()")
        self.wait(0.45)

    def step(
        self,
        badge: str,
        caption: str,
        narration: Optional[str] = None,
        action: Optional[Callable[[Page], None]] = None,
        post_pause: float = 0.45,
    ) -> None:
        """Display on-screen caption, play synced AI voiceover, and execute UI action."""
        assert self.page is not None
        self._step_idx += 1
        print(f"[{self.slug}] Step {self._step_idx} ({badge}): {caption}", flush=True)
        spoken = narration if narration is not None else caption
        audio_path = self.audio_dir / f"step_{self._step_idx:02d}.mp3"
        dur = synthesize_tts(spoken, audio_path, self.voice, self.rate)

        # Ensure previous audio clip has finished before starting this step
        now = self._now()
        if now < self._last_audio_end_t + 0.15:
            self.wait((self._last_audio_end_t + 0.15) - now)

        t_start = self._now()
        self._cues.append(AudioCue(audio_path, t_start, dur))
        self._last_audio_end_t = t_start + dur

        self.page.evaluate(
            "([b, c]) => window.__tut && window.__tut.showCaption(b, c)",
            [badge, caption],
        )

        if action:
            action(self.page)

        elapsed = self._now() - t_start
        remaining = (dur + post_pause) - elapsed
        if remaining > 0:
            self.wait(remaining)

    def wait(self, seconds: float) -> None:
        assert self.page is not None
        if seconds > 0:
            self.page.wait_for_timeout(int(seconds * 1000))

    def highlight(self, locator: Locator) -> None:
        assert self.page is not None
        locator.scroll_into_view_if_needed()
        self.wait(0.18)
        box = locator.bounding_box()
        if box:
            self.page.evaluate(
                "([x, y, w, h]) => window.__tut && window.__tut.highlightRect(x, y, w, h)",
                [box["x"], box["y"], box["width"], box["height"]],
            )

    def clear_highlight(self) -> None:
        assert self.page is not None
        self.page.evaluate("() => window.__tut && window.__tut.clearHighlight()")

    def move_and_click(self, locator: Locator, pause_before: float = 0.35, keep_highlight: bool = False) -> None:
        assert self.page is not None
        locator.scroll_into_view_if_needed()
        self.wait(0.18)
        box = locator.bounding_box()
        if box:
            cx = box["x"] + box["width"] / 2
            cy = box["y"] + box["height"] / 2
            self.page.evaluate(
                "([x, y, w, h]) => { window.__tut.highlightRect(x, y, w, h); window.__tut.moveCursor(x + w/2, y + h/2); }",
                [box["x"], box["y"], box["width"], box["height"]],
            )
            self.wait(pause_before)
            self.page.evaluate("([x, y]) => window.__tut.ripple(x, y)", [cx, cy])
            self.wait(0.12)
        locator.click()
        if not keep_highlight:
            self.wait(0.25)
            self.clear_highlight()

    def move_and_select(self, locator: Locator, value: str, pause_before: float = 0.35) -> None:
        assert self.page is not None
        locator.scroll_into_view_if_needed()
        self.wait(0.18)
        box = locator.bounding_box()
        if box:
            self.page.evaluate(
                "([x, y, w, h]) => { window.__tut.highlightRect(x, y, w, h); window.__tut.moveCursor(x + w/2, y + h/2); }",
                [box["x"], box["y"], box["width"], box["height"]],
            )
            self.wait(pause_before)
        locator.select_option(value)
        self.wait(0.35)
        self.clear_highlight()

    def move_and_fill(self, locator: Locator, text: str, delay_ms: int = 35) -> None:
        assert self.page is not None
        self.move_and_click(locator, pause_before=0.25, keep_highlight=True)
        locator.fill("")
        locator.type(text, delay=delay_ms)
        self.wait(0.2)
        self.clear_highlight()

    def scroll_to(self, y: int) -> None:
        assert self.page is not None
        self.page.evaluate("(top) => window.scrollTo({ top, behavior: 'smooth' })", y)
        self.wait(0.45)

    # ---------- FFmpeg Final Render ----------

    def _render_final_mp4(self) -> None:
        assert self._raw_video_path is not None
        ffmpeg = get_ffmpeg_exe()
        video_dur = probe_duration(self._raw_video_path)

        cmd = [ffmpeg, "-y", "-i", str(self._raw_video_path)]
        for cue in self._cues:
            cmd.extend(["-i", str(cue.path)])

        if self._cues:
            filter_parts = []
            mix_inputs = []
            for idx, cue in enumerate(self._cues, start=1):
                delay_ms = max(0, int(round(cue.start_sec * 1000)))
                filter_parts.append(f"[{idx}:a]adelay={delay_ms}|{delay_ms},aresample=48000[a{idx}]")
                mix_inputs.append(f"[a{idx}]")

            if len(mix_inputs) == 1:
                filter_parts.append(f"{mix_inputs[0]}apad=whole_dur={video_dur:.2f}[aout]")
            else:
                joined = "".join(mix_inputs)
                filter_parts.append(
                    f"{joined}amix=inputs={len(mix_inputs)}:duration=longest:dropout_transition=0:normalize=0,"
                    f"apad=whole_dur={video_dur:.2f}[aout]"
                )
            filter_complex = ";".join(filter_parts)

            cmd.extend([
                "-filter_complex", filter_complex,
                "-map", "0:v:0",
                "-map", "[aout]",
                "-c:v", "libx264",
                "-preset", "medium",
                "-crf", "20",
                "-pix_fmt", "yuv420p",
                "-c:a", "aac",
                "-b:a", "192k",
                "-shortest",
                "-movflags", "+faststart",
                str(self.output_mp4),
            ])
        else:
            cmd.extend([
                "-c:v", "libx264",
                "-preset", "medium",
                "-crf", "20",
                "-pix_fmt", "yuv420p",
                "-movflags", "+faststart",
                str(self.output_mp4),
            ])

        proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="ignore")
        if proc.returncode != 0:
            raise RuntimeError(f"FFmpeg failed ({proc.returncode}):\n{proc.stderr[-1000:]}")
        print(f"Rendered: {self.output_mp4} ({self.output_mp4.stat().st_size / 1024 / 1024:.2f} MB)")
