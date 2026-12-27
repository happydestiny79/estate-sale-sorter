#!/usr/bin/env python3
"""Render the brand mark to PNG icons for the PWA manifest.

Draws the same house glyph as index.html at high resolution, then downsamples
so the edges stay clean. Usage: python3 make_icons.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).parent / "icons"
OUT.mkdir(exist_ok=True)

BG = (201, 150, 78, 255)       # #c9964e
INK = (246, 234, 212, 255)     # #f6ead4


def rounded(draw, box, r, fill):
    draw.rounded_rectangle(box, radius=r, fill=fill)


def house(draw, box, stroke_w, color, scale=1.0):
    """House outline + knob, in a normalized 0..100 coordinate space."""
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    # work in the 48x48 viewBox units, then map
    def p(u, v):
        return (x0 + (u / 48.0) * w, y0 + (v / 48.0) * h)

    pts = [p(14, 33), p(14, 19), p(24, 12), p(34, 19), p(34, 33)]
    draw.line(pts, fill=color, width=max(1, int(stroke_w * min(w, h) / 48)), joint="curve")
    # roof overhang handled by the polyline above; draw roof line too
    draw.line([p(11, 19), p(37, 19)], fill=color, width=max(1, int(stroke_w * min(w, h) / 48)))
    draw.ellipse([p(24 - 3.2, 27 - 3.2), p(24 + 3.2, 27 + 3.2)], fill=color)


def render(size, maskable=False):
    # Supersample for clean anti-aliasing, then downsample.
    SS = 4
    img = Image.new("RGBA", (size * SS, size * SS), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if maskable:
        # Full-bleed background, glyph shrunk into the 80% safe zone.
        rounded(d, (0, 0, size * SS, size * SS), int(size * SS * 0.22), BG)
        box = (size * SS * 0.16, size * SS * 0.16, size * SS * 0.84, size * SS * 0.84)
    else:
        rounded(d, (0, 0, size * SS, size * SS), int(size * SS * 0.25), BG)
        box = (0, 0, size * SS, size * SS)
    house(d, box, stroke_w=3.2, color=INK, scale=1.0)
    img = img.resize((size, size), Image.LANCZOS)
    return img


def main():
    for name, size, maskable in [
        ("icon-192.png", 192, False),
        ("icon-512.png", 512, False),
        ("icon-180.png", 180, False),
        ("maskable-512.png", 512, True),
    ]:
        render(size, maskable).save(OUT / name, "PNG", optimize=True)
        print("wrote", OUT / name)


if __name__ == "__main__":
    main()