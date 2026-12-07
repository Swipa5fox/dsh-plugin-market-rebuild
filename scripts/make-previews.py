#!/usr/bin/env python3
"""Generate the README preview images (WebP) from the raw screenshots.

Source screenshots live in docs/screenshots/ and are never modified;
output goes to docs/preview/ and is what README.md embeds.

Usage: python3 scripts/make-previews.py   (requires Pillow)
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "docs" / "screenshots"
OUT = ROOT / "docs" / "preview"
OUT.mkdir(parents=True, exist_ok=True)

# output name: (source screenshot, target width, webp quality)
JOBS = {
    "list": ("ui-trend.png", 1180, 90),
    "detail": ("ui-lang-after.png", 1600, 88),
    "viewer": ("ui-viewer.png", 1600, 88),
    "dark": ("ui-dark-list.png", 1600, 88),
    "dark-detail": ("ui-dark-detail.png", 1600, 88),
    "installed": ("ui-installed.png", 1600, 88),
    "narrow": ("ui-narrow.png", 1200, 88),
    "lang-before": ("ui-lang-before.png", 1200, 86),
    "lang-after": ("ui-lang-after.png", 1200, 86),
    "catalog-sync": ("ui-catalog-sync.png", 1200, 86),
    "icons": ("ui-icons.png", 1180, 90),
}

for name, (src, width, quality) in JOBS.items():
    src_path = SRC / src
    if not src_path.exists():
        print(f"skip {name}: docs/screenshots/{src} missing")
        continue
    im = Image.open(src_path).convert("RGB")
    if im.width > width:
        height = round(im.height * width / im.width)
        im = im.resize((width, height), Image.LANCZOS)
    dest = OUT / f"{name}.webp"
    im.save(dest, "WEBP", quality=quality, method=6)
    print(f"{dest.relative_to(ROOT)}  {im.width}x{im.height}  {dest.stat().st_size // 1024} KB")
