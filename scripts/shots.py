"""첫 화면 검수용 스크린샷 (375 / 1280). 로컬 빌드(dist)를 http 로 띄운 뒤 찍는다.

전체 화면 캡처는 이미지가 모두 디코드된 뒤에 찍는다(스크롤로 지연 로딩을 먼저 깨운다).
"""

import os
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE", "http://127.0.0.1:4399")
OUT = Path(os.environ.get("OUT", "/workspace/dnx-firstscreen/shots")).resolve()
OUT.mkdir(parents=True, exist_ok=True)

PAGES = [("home", "/"), ("en", "/en.html"), ("about", "/about.html")]


def settle(page) -> None:
    height = page.evaluate("document.body.scrollHeight")
    step = 600
    for y in range(0, height, step):
        page.evaluate(f"window.scrollTo(0, {y})")
        page.wait_for_timeout(60)
    page.evaluate("window.scrollTo(0, 0)")
    page.evaluate("Promise.all([...document.images].map(i => i.decode().catch(() => 0)))")
    page.wait_for_timeout(400)


with sync_playwright() as p:
    exe = os.environ.get("PW_CHROME")
    browser = p.chromium.launch(executable_path=exe) if exe else p.chromium.launch()
    for name, path in PAGES:
        for label, w, h in [("375", 375, 812), ("1280", 1280, 800)]:
            page = browser.new_page(viewport={"width": w, "height": h}, device_scale_factor=2)
            page.goto(BASE + path, wait_until="networkidle")
            settle(page)
            page.screenshot(path=str(OUT / f"{name}-{label}-first.png"))
            page.screenshot(path=str(OUT / f"{name}-{label}-full.png"), full_page=True)
            if page.locator("#services").count():
                page.locator("#services").screenshot(path=str(OUT / f"{name}-{label}-services.png"))
            page.close()
    browser.close()
print("shots in", OUT)
