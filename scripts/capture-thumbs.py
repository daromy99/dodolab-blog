"""서비스 카드 썸네일용 실제 화면 캡처 (2026-12-14).

각 서비스의 공개 첫 화면을 1280x800 으로 찍어 16:10 비율로 잘라 720x450 webp 로 저장한다.
썸네일은 '그 서비스의 실제 화면'이어야 하므로 이미지 생성 도구가 아니라 브라우저로 캡처한다.
다시 돌릴 때는 카드의 '최근 업데이트' 날짜(services.ts 의 updated)도 같이 확인한다.

    pip install playwright pillow
    PW_CHROME=/path/to/chromium python3 scripts/capture-thumbs.py
"""

import io
import os
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "service-thumbs"
CARD = (720, 450)  # 카드 16:10, 2x 화면 대비

SITES = [
    ("benefit-radar", "https://mybenefitradar.com/"),
    ("auto-recipe", "https://myautorecipe.com/"),
    ("ai-card", "https://getaicard.com/"),
    ("haruread", "https://haruread.com/"),
]


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        # 로컬에 미리 받아 둔 크로미움이 있으면 그걸 쓴다(공유 라이브러리가 없는 환경).
        exe = os.environ.get("PW_CHROME")
        browser = p.chromium.launch(executable_path=exe) if exe else p.chromium.launch()
        for slug, url in SITES:
            page = browser.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
            page.goto(url, wait_until="networkidle", timeout=45000)
            page.wait_for_timeout(1200)
            # 쿠키/배너가 있으면 첫 화면을 가리므로 숨긴다(서비스 화면 자체는 그대로).
            page.add_style_tag(
                content="*{animation:none !important;transition:none !important;}"
                "[class*=cookie],[id*=cookie],[class*=banner]{display:none !important;}"
            )
            page.wait_for_timeout(300)
            raw = page.screenshot(clip={"x": 0, "y": 0, "width": 1280, "height": 800})
            page.close()

            image = Image.open(io.BytesIO(raw)).convert("RGB").resize(CARD, Image.LANCZOS)
            target = OUT / f"{slug}.webp"
            image.save(target, "WEBP", quality=82, method=6)
            print(target.relative_to(ROOT), target.stat().st_size)
        browser.close()


if __name__ == "__main__":
    main()
