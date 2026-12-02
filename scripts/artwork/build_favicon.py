"""Build the site icons from the loading screen's head (components/art/dizzy-head.tsx).

The head keeps its spiral eyes, drawn as they are at rest (white, without the
loading screen's colour cycling), on the site's ink black. It is
false-centred: halfway between centring the whole drawing and centring the face
(left cheek to right ear), since the hair sweeps far to the left.

Writes app/icon.svg (rounded tile), app/favicon.ico (16, 32 and 48 px) and
app/apple-icon.png (180 px, square: iOS rounds it). Next.js links all three.

Usage: python scripts/artwork/build_favicon.py
Uses PyMuPDF and Pillow from requirements.txt.
"""
from __future__ import annotations

import io
import re
from pathlib import Path

import pymupdf
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
HEAD = ROOT / "components/art/dizzy-head.tsx"
APP = ROOT / "app"

BACKGROUND = "#0b0b0c"  # --ink
# Measured in the head's viewBox: the whole drawing, and the face without the hair.
VIEW_WIDTH = 1253.3
DRAWING = (9, 9, 1243, 1075)
FACE_X = (229 + 1243) / 2
# 0 centres the drawing, 1 centres the face.
SHIFT = 0.5
# The tile is 1.2x the drawing's width, or wider if the hair's left tip would come within this of the edge.
EDGE = 60
ROUNDING = 0.22


def head() -> str:
    """The head's paths in paint order, as plain SVG."""
    source = HEAD.read_text()
    paths = []
    for tag in re.findall(r"<path\b.*?/>", source, re.S):
        d = re.search(r'\bd="([^"]+)"', tag).group(1)
        fill = re.search(r'\bfill="([^"]+)"', tag).group(1)
        paths.append(f'<path d="{d}" fill="{fill}"/>')
    if len(paths) != 6:
        raise ValueError(f"Expected the head's 6 paths, found {len(paths)}; check dizzy-head.tsx")
    return "".join(paths)


def icon(rounded: bool, size: int | None = None) -> str:
    middle = (DRAWING[0] + DRAWING[2]) / 2
    cx = middle + SHIFT * (FACE_X - middle)
    cy = (DRAWING[1] + DRAWING[3]) / 2
    half = max(VIEW_WIDTH * 0.6, FACE_X - DRAWING[0] + EDGE)
    x, y, side = cx - half, cy - half, 2 * half
    radius = f' rx="{side * ROUNDING:.1f}"' if rounded else ""
    dims = f' width="{size}" height="{size}"' if size else ""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg"{dims} viewBox="{x:.1f} {y:.1f} {side:.1f} {side:.1f}">'
        f'<rect x="{x:.1f}" y="{y:.1f}" width="{side:.1f}" height="{side:.1f}"{radius} fill="{BACKGROUND}"/>'
        f"{head()}</svg>\n"
    )


def raster(svg: str, size: int) -> Image.Image:
    page = pymupdf.open(stream=svg.encode(), filetype="svg")[0]
    zoom = size / page.rect.width
    pixmap = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=True)
    return Image.open(io.BytesIO(pixmap.tobytes("png"))).convert("RGBA").resize((size, size))


def main() -> None:
    (APP / "icon.svg").write_text(icon(rounded=True))
    frames = [raster(icon(rounded=True, size=s), s) for s in (16, 32, 48)]
    frames[-1].save(APP / "favicon.ico", format="ICO", sizes=[f.size for f in frames], append_images=frames[:-1])
    raster(icon(rounded=False, size=180), 180).convert("RGB").save(APP / "apple-icon.png", optimize=True)
    for name in ("icon.svg", "favicon.ico", "apple-icon.png"):
        print(name, (APP / name).stat().st_size, "bytes")


if __name__ == "__main__":
    main()
