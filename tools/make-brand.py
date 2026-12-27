#!/usr/bin/env python3
"""Draws the icons: an M set as steps on a 5x5 sequencer grid.  Needs: pip install cairosvg pillow"""
import io, pathlib
import cairosvg
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parent.parent
GRID = ['X...X', 'XX.XX', 'X.X.X', 'X...X', 'X...X']
def icon(k=1, bg=True):
    s, g = 8.4 * k, 1.6 * k
    o = 32 - (5 * s + 4 * g) / 2
    r = ''.join(f'<rect x="{o + x * (s + g):.2f}" y="{o + y * (s + g):.2f}" width="{s:.2f}" height="{s:.2f}" fill="#fff" fill-opacity="{1 if c == "X" else .22}"/>' for y, row in enumerate(GRID) for x, c in enumerate(row))
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#e0161f"/>{r}</svg>'
b = ROOT / 'static/brand'; b.mkdir(parents=True, exist_ok=True)
(b / 'icon.svg').write_text(icon())
png = lambda size, k: Image.open(io.BytesIO(cairosvg.svg2png(icon(k).encode(), output_width=size, output_height=size)))
for s in (192, 512): png(s, .86).save(b / f'icon-{s}.png')
png(180, .9).convert('RGB').save(ROOT / 'static/apple-touch-icon.png')
png(48, 1.05).save(ROOT / 'static/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
