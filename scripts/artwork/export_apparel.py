"""Export the catalog's tee/crewneck vectors, without labels or rasterization.

Usage: python scripts/artwork/export_apparel.py 'Asset katalog.ai'
Uses the same PyMuPDF/lxml/numpy/Pillow environment as convert_ai.py.
"""
from __future__ import annotations

import hashlib
import json
import sys
from html import escape
from pathlib import Path

import pymupdf

from convert_ai import convert_page
from encode import encode_bezier, num

# Zero-based artboard and the front/back silhouette ops in its paint order.
PRODUCTS = [
    ("pink-logo-tee", 0, 81, 45),
    ("black-logo-tee", 0, 36, 0),
    ("blue-curve-tee", 1, 33, 0),
    ("green-curve-tee", 1, 78, 45),
    ("courtside-icon-crewneck", 3, 323, 337),
    ("courtside-icon-white-crewneck", 3, 252, 268),
    ("courtside-icon-lowback-crewneck", 3, 118, 132),
    ("courtside-icon-lowback-white-crewneck", 3, 180, 196),
    ("courtside-icon-sleeve-crewneck", 3, 42, 80),
]


def export(ops: list[dict], silhouette: int) -> tuple[str, list[float]]:
    x, y, right, bottom = ops[silhouette]["bbox"]
    bounds = [x - 4, y - 32, right + 4, bottom + 4]
    paths = []
    clips = {}
    for op in ops:
        a, b, c, d = op["bbox"]
        if c < bounds[0] or a > bounds[2] or d < bounds[1] or b > bounds[3]:
            continue
        # Fail rather than quietly include a neighboring mockup or crop a logo.
        if not op.get("clips") and not (a >= bounds[0] and b >= bounds[1] and c <= bounds[2] and d <= bounds[3]):
            raise ValueError(f"Path crosses garment bounds: {op['bbox']}")
        if op.get("gradient") or op.get("multiply"):
            raise ValueError("Unexpected compositing in this flat catalog artwork")
        attrs = {"d": encode_bezier(op["d"], digits=2), "fill": op.get("fill", "none")}
        for field, attr in [("stroke", "stroke"), ("stroke_width", "stroke-width"),
                            ("linecap", "stroke-linecap"), ("linejoin", "stroke-linejoin"),
                            ("miterlimit", "stroke-miterlimit")]:
            if field in op:
                attrs[attr] = num(op[field], 3) if isinstance(op[field], float) else str(op[field])
        path = "<path " + " ".join(f'{k}="{escape(v, quote=True)}"' for k, v in attrs.items()) + "/>"
        for clip in op.get("clips", []):
            if clip not in clips:
                clips[clip] = f"c{len(clips)}"
            path = f'<g clip-path="url(#{clips[clip]})">{path}</g>'
        paths.append(path)
    view = " ".join(num(v, 3) for v in [bounds[0], bounds[1], bounds[2] - bounds[0], bounds[3] - bounds[1]])
    svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900">'
    svg += f'<svg x="20" y="20" width="860" height="860" viewBox="{view}" preserveAspectRatio="xMidYMid meet">'
    defs = "<defs>" + "".join(f'<clipPath id="{cid}"><path d="{encode_bezier(d, digits=2)}"/></clipPath>' for d, cid in clips.items()) + "</defs>"
    return svg + defs + "".join(paths) + "</svg></svg>\n", bounds


def main() -> None:
    source = Path(sys.argv[1])
    root = Path(__file__).resolve().parents[2]
    target = root / "public/art/apparel"
    target.mkdir(parents=True, exist_ok=True)
    doc = pymupdf.open(source)
    pages = {n: convert_page(doc[n].get_svg_image(text_as_path=True))["ops"] for n in {0, 1, 3}}
    manifest = {"source": source.name, "sha256": hashlib.sha256(source.read_bytes()).hexdigest(),
                "pymupdf": pymupdf.VersionBind,
                "exporter": "scripts/artwork/export_apparel.py", "views": []}
    for slug, page, front, back in PRODUCTS:
        for side, silhouette in [("front", front), ("back", back)]:
            svg, bounds = export(pages[page], silhouette)
            filename = f"{slug}-{side}.svg"
            (target / filename).write_text(svg)
            manifest["views"].append({"file": filename, "artboard": page + 1, "bounds": bounds})
            print(filename, len(svg), "bytes")
    (target / "source.json").write_text(json.dumps(manifest, indent=2) + "\n")


if __name__ == "__main__":
    main()
