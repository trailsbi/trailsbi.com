# Makes the site's one font, src/assets/fonts/outfit-latin-wght.woff2, from the full Outfit file in
# tools/fonts (Outfit[wght].ttf from github.com/google/fonts, ofl/outfit; licence in tools/fonts/OFL.txt).
# Usage: python tools/subset-fonts.py   (needs fonttools: pip install fonttools brotli)
#
# The full file holds weights 100 to 900; the site uses 400 to 700, so that range is kept, with Latin,
# Latin-1, Latin Extended-A and common punctuation.
import io
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "tools" / "fonts" / "Outfit[wght].ttf"
OUT = ROOT / "src" / "assets" / "fonts" / "outfit-latin-wght.woff2"
TEXT = [*range(0x20, 0x7F), *range(0xA0, 0x180), 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D,
        0x2022, 0x2026, 0x20AC, 0x2122, 0x2190, 0x2192, 0x2212]
FEATURES = ["kern", "liga", "calt", "ccmp", "locl", "mark", "mkmk", "tnum", "pnum", "lnum"]

font = instancer.instantiateVariableFont(TTFont(SRC), {"wght": (400, 700)})
options = subset.Options()
options.layout_features = FEATURES
options.name_IDs = ["*"]
options.notdef_outline = True
sub = subset.Subsetter(options)
sub.populate(unicodes=TEXT)
sub.subset(font)
font.flavor = "woff2"
data = io.BytesIO()
font.save(data)
OUT.write_bytes(data.getvalue())
print(f"{OUT.name}: {len(data.getvalue()) // 1024} KB")
