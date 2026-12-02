"""Convert the Illustrator hero artwork into flat vector data.

The source `.ai` file embeds a PDF. Its gradients are drawn the Illustrator
"grain" way: a flat base shape, then the same shape in a second colour behind
a dithered bitmap mask. Shipping those bitmaps would cost megabytes, so this
script keeps the vector paths, reads each dither mask, fits it to a linear
gradient and folds the overlay colour into the base shape's fill. The grain
itself is re-created in CSS at runtime.

Usage:
    python scripts/artwork/convert_ai.py <file.ai> <out-dir>

Writes one `page-<n>.json` per artboard: a list of drawing ops in paint order,
plus the gradients and clip paths they reference.
"""
from __future__ import annotations

import json
import sys
from dataclasses import dataclass, field
from pathlib import Path

import pymupdf
from lxml import etree

from geometry import IDENTITY, Matrix, bake_path, is_rect, mul, parse_transform
from grain import SVG, MaskReader, hex_rgb, rgb_hex


@dataclass
class Op:
    d: str
    bbox: tuple[float, float, float, float]
    key: str  # untransformed path data, used to pair overlays with bases
    fill: str | None
    stroke: str | None = None
    stroke_width: float | None = None
    linecap: str | None = None
    linejoin: str | None = None
    miterlimit: str | None = None
    clips: list[str] = field(default_factory=list)
    mask: str | None = None
    multiply: bool = False
    gradient: dict | None = None


def collect_ops(root: etree._Element) -> tuple[list[Op], dict[str, str]]:
    ids = {el.get("id"): el for el in root.iter() if el.get("id")}
    clips: dict[str, str] = {}
    ops: list[Op] = []
    skip = {"defs", "clipPath", "mask", "filter", "linearGradient", "radialGradient"}

    def clip_path(clip_id: str, m: Matrix) -> str:
        el = ids[clip_id].find(f"{SVG}path")
        d, _ = bake_path(el.get("d"), mul(m, parse_transform(el.get("transform"))))
        return d

    def walk(el, m: Matrix, clip_stack: list[str], mask: str | None, multiply: bool):
        for child in el:
            tag = child.tag.replace(SVG, "")
            if tag in skip or (child.get("id") or "").endswith("_contents"):
                continue
            cm = mul(m, parse_transform(child.get("transform")))
            stack = clip_stack
            if child.get("clip-path"):
                cid = child.get("clip-path")[5:-1]
                stack = [*clip_stack, clip_path(cid, cm)]
            child_mask = mask
            if child.get("mask"):
                if mask:
                    raise ValueError("nested masks are not supported")
                child_mask = child.get("mask")[5:-1]
            child_multiply = multiply or "multiply" in (child.get("style") or "")
            if tag == "g":
                walk(child, cm, stack, child_mask, child_multiply)
            elif tag == "path":
                d, bbox = bake_path(child.get("d"), cm)
                scale = abs(cm[0] * cm[3] - cm[1] * cm[2]) ** 0.5
                stroke = child.get("stroke")
                fill = child.get("fill", "#000000")
                ops.append(
                    Op(
                        d=d,
                        bbox=bbox,
                        key=child.get("d"),
                        fill=None if fill == "none" else fill,
                        stroke=stroke,
                        stroke_width=float(child.get("stroke-width", 1)) * scale if stroke else None,
                        linecap=child.get("stroke-linecap") if stroke else None,
                        linejoin=child.get("stroke-linejoin") if stroke else None,
                        miterlimit=child.get("stroke-miterlimit") if stroke else None,
                        clips=list(stack),
                        mask=child_mask,
                        multiply=child_multiply,
                    )
                )
            elif tag == "use" and child.get("data-text") is not None:
                # A glyph of live text: artboard labels, not artwork.
                continue
            elif tag in ("image", "use"):
                raise ValueError(f"unexpected <{tag}> outside a mask")

    walk(root, IDENTITY, [], None, False)
    return ops, clips


def prune_clips(op: Op, page: tuple[float, float]) -> list[str]:
    """Drop rectangular clips that don't cut into the op, and the page edge.

    The artboard edge only matters for the flat composition; the components
    are reused outside it, so shapes that bleed off the page stay whole.
    """
    kept = []
    x0, y0, x1, y1 = op.bbox
    pad = (op.stroke_width or 0) / 2
    for d in op.clips:
        rect = is_rect(d)
        if rect and rect[0] <= 0.5 and rect[1] <= 0.5 and rect[2] >= page[0] - 0.5 and rect[3] >= page[1] - 0.5:
            continue
        if rect and rect[0] <= x0 - pad + 0.5 and rect[1] <= y0 - pad + 0.5 and rect[2] >= x1 + pad - 0.5 and rect[3] >= y1 + pad - 0.5:
            continue
        kept.append(d)
    return kept


def same_shape(a: Op, b: Op) -> bool:
    if a.key == b.key:
        return True
    # Illustrator sometimes nudges the duplicated overlay by a fraction of a point.
    ba, bb = a.bbox, b.bbox
    size_match = all(abs((ba[k + 2] - ba[k]) - (bb[k + 2] - bb[k])) < 0.5 for k in (0, 1))
    return size_match and abs(ba[0] - bb[0]) < 1 and abs(ba[1] - bb[1]) < 1 and len(a.key) == len(b.key)


def convert_page(svg: str) -> dict:
    root = etree.fromstring(svg.encode(), etree.XMLParser(huge_tree=True))
    reader = MaskReader(root)
    ops, _ = collect_ops(root)
    page = (float(root.get("width")), float(root.get("height")))
    result: list[Op] = []
    report = []
    for op in ops:
        op.clips = prune_clips(op, page)
        if not op.mask:
            result.append(op)
            continue
        grad = reader.gradient(op.mask, op.bbox)
        overlay = hex_rgb(op.fill or "#000000")
        base = next((b for b in reversed(result) if b.fill and not b.gradient and same_shape(b, op)), None)
        if base is None:
            # No flat base to fold into: keep a translucent overlay.
            op.gradient = {
                "x1": grad.x1, "y1": grad.y1, "x2": grad.x2, "y2": grad.y2,
                "stops": [(o, op.fill, a) for o, a in grad.alphas],
            }
            op.mask = None
            result.append(op)
            report.append((op.fill, "overlay", round(grad.r2, 2)))
            continue
        under = hex_rgb(base.fill)
        top = under * overlay / 255 if op.multiply else overlay
        base.gradient = {
            "x1": grad.x1, "y1": grad.y1, "x2": grad.x2, "y2": grad.y2,
            "stops": [(o, rgb_hex(under * (1 - a) + top * a), 1) for o, a in grad.alphas],
        }
        report.append((base.fill, rgb_hex(top), round(grad.r2, 2)))
    for line in report:
        print("  gradient", *line, file=sys.stderr)
    return {
        "width": float(root.get("width")),
        "height": float(root.get("height")),
        "ops": [
            {k: v for k, v in op.__dict__.items() if v not in (None, [], False) and k not in ("key", "mask")}
            for op in result
        ],
    }


def main() -> None:
    src, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    doc = pymupdf.open(src)
    for index, page in enumerate(doc):
        print(f"page {index}", file=sys.stderr)
        data = convert_page(page.get_svg_image(text_as_path=True))
        (out / f"page-{index}.json").write_text(json.dumps(data))
        print(f"  {len(data['ops'])} ops", file=sys.stderr)


if __name__ == "__main__":
    main()
