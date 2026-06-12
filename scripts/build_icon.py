#!/usr/bin/env python3
"""Build a path-based (font-free) SVG of the 하산각 app icon.

Extracts the 하 and 산 glyphs from Apple SD Gothic Neo Heavy
and writes them as <path> elements so the SVG renders identically
on any system regardless of installed fonts.
"""
from fontTools.ttLib import TTFont, TTCollection
from fontTools.pens.svgPathPen import SVGPathPen
from pathlib import Path

FONT_TTC = "/System/Library/Fonts/AppleSDGothicNeo.ttc"
PREFERRED_WEIGHTS = ["Heavy", "ExtraBold", "Bold"]
OUT = Path("/Users/hime/nalsee/icon-hasangak-stable.svg")

ttc = TTCollection(FONT_TTC)
chosen = None
chosen_weight = None
for w in PREFERRED_WEIGHTS:
    target = f"AppleSDGothicNeo-{w}"
    for face in ttc.fonts:
        ps = face["name"].getDebugName(6) or ""
        if ps == target:
            chosen = face
            chosen_weight = (w, ps)
            break
    if chosen:
        break

if chosen is None:
    raise SystemExit("No suitable heavy weight found in AppleSDGothicNeo.ttc")

print(f"Using face: {chosen_weight[1]}")

cmap = chosen.getBestCmap()
glyph_set = chosen.getGlyphSet()
units_per_em = chosen["head"].unitsPerEm
ascender = chosen["hhea"].ascent
descender = chosen["hhea"].descent


def glyph_to_path(char: str) -> tuple[str, int]:
    gid = cmap[ord(char)]
    glyph = glyph_set[gid]
    pen = SVGPathPen(glyph_set)
    glyph.draw(pen)
    return pen.getCommands(), glyph.width


ha_d, ha_w = glyph_to_path("하")
san_d, san_w = glyph_to_path("산")

print(f"units/em={units_per_em} asc={ascender} desc={descender}")
print(f"하 width={ha_w}  산 width={san_w}")

CANVAS = 1024
# Reproduce the original CSS layout from scripts/reference-a.html:
#   font-size: 470px, line-height: 0.85, centered vertically,
#   orange bar at bottom: 18%, height 60px, left/right inset 22%.
# Glyphs intentionally overlap each other (line-height < 1.0) and the bar
# crosses through 산's lower portion — matches the look the user approved.
scale = 0.47                          # 470 / 1000 upm
EM = 470
LINE = EM * 0.85                      # 399.5
ASCENT_RATIO = 900 / 1000             # Apple SD Gothic Neo hhea.ascent
EM_TOP_TO_LINE_TOP = (EM - LINE) / 2  # leading distributed half-above

# Baseline offset from top of CSS line box
baseline_in_line = ASCENT_RATIO * EM - EM_TOP_TO_LINE_TOP

block_h = 2 * LINE
block_top = (CANVAS - block_h) / 2
HA_BASELINE = block_top + baseline_in_line
SAN_BASELINE = HA_BASELINE + LINE

BAR_HEIGHT = 60
BAR_Y = CANVAS - int(CANVAS * 0.18) - BAR_HEIGHT   # bottom: 18%
BAR_INSET = int(CANVAS * 0.22)                     # left/right: 22%


def row(d: str, width: int, baseline_y: float) -> str:
    # Center on glyph advance; Apple SD Gothic Neo Hangul glyphs sit centered
    # within their advance width, so this is visually accurate.
    tx = (CANVAS - width * scale) / 2
    return (
        f'<g transform="translate({tx:.2f} {baseline_y:.2f}) '
        f'scale({scale:.5f} -{scale:.5f})">'
        f'<path d="{d}"/>'
        f'</g>'
    )

svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {CANVAS} {CANVAS}" width="{CANVAS}" height="{CANVAS}">
  <rect width="{CANVAS}" height="{CANVAS}" fill="#ffffff"/>
  <g fill="#000000">
    {row(ha_d, ha_w, HA_BASELINE)}
    {row(san_d, san_w, SAN_BASELINE)}
  </g>
  <rect x="{BAR_INSET}" y="{BAR_Y}" width="{CANVAS - 2 * BAR_INSET}" height="{BAR_HEIGHT}" fill="#FF6600"/>
</svg>
'''

OUT.write_text(svg, encoding="utf-8")
print(f"Wrote {OUT} ({len(svg)} bytes)")
