# Writes an 800 px wide copy (name-800.jpg) of every screenshot in src/img and src/samples/img that
# is 1200 px wide or more, for phones. The site's pages offer it in each <img>'s srcset.
# Usage: python tools/phone-images.py   (needs Pillow). Run it again after adding or changing a screenshot.
from pathlib import Path

from PIL import Image

SRC = Path(__file__).resolve().parents[1] / "src"
WIDTH = 800

for folder in (SRC / "img", SRC / "samples" / "img"):
    for f in sorted(folder.rglob("*.jpg")):
        if f.stem.endswith(f"-{WIDTH}") or f.stem.startswith("og"):
            continue
        out = f.with_name(f"{f.stem}-{WIDTH}.jpg")
        if out.exists() and out.stat().st_mtime >= f.stat().st_mtime:
            continue
        with Image.open(f) as im:
            if im.width < 1200:
                continue
            small = im.convert("RGB").resize((WIDTH, round(im.height * WIDTH / im.width)), Image.LANCZOS)
            small.save(out, "JPEG", quality=82, optimize=True, progressive=True)
        print(f"{out.relative_to(SRC)}: {out.stat().st_size // 1024} KB")
