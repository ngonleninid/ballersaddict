"""Trace the Halloween hoodie and crewneck mockups into catalog SVGs.

Asset katalog.ai has no Halloween artboards, so these pieces start from the
transparent 2000 px mockups in scripts/artwork/source/halloween/. The crewneck
mockups use the same garment as courtside-icon-white-crewneck-*.svg, so that
garment keeps its original paths and only the print is traced onto it. The
hoodie has no vector garment, so its whole mockup is traced.

Every pixel is snapped to one of the art's flat colours before tracing, so
WebP noise and anti-aliasing don't become slivers of in-between colour.

Usage: python scripts/artwork/trace_apparel.py
Uses the same environment as export_apparel.py (requirements.txt).
"""
from __future__ import annotations

import hashlib
import json
import re
from importlib.metadata import version
from pathlib import Path

import numpy as np
import vtracer
from lxml import etree
from PIL import Image, ImageFilter

from encode import flatten, join, num, rdp, subpaths

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "scripts/artwork/source/halloween"
TARGET = ROOT / "public/art/apparel"
SVG = "{http://www.w3.org/2000/svg}"

# Output file, mockup, and the existing vector whose garment it shares.
VIEWS = [
    ("halloween-hoodie-front", "hoodie-front.webp", None),
    ("halloween-hoodie-back", "hoodie-back.webp", None),
    ("halloween-crewneck-front", "crewneck-front.webp", "courtside-icon-white-crewneck-front.svg"),
    ("halloween-crewneck-back", "crewneck-back.webp", "courtside-icon-white-crewneck-back.svg"),
]
# Traced at twice the mockup's size, so curves follow the edge instead of its pixel steps.
UPSCALE = 2
# A pixel takes a palette colour outright when it is within SEED of it (per
# channel) and its 3x3 neighbourhood spreads by at most FLAT, or when it is
# within EXACT of it anyway. Blended edges spread by 60 to 190, the cores of
# thin lines by 10 to 35; thin black strokes on white are never flat, but are
# black.
SEED = 32
FLAT = 40
EXACT = 12
# snap() clears speckle; a bigger vtracer filter blends small shapes into their neighbours.
TRACE = dict(colormode="color", hierarchical="stacked", mode="spline", filter_speckle=4,
             color_precision=8, layer_difference=1, corner_threshold=60, length_threshold=4.0,
             max_iterations=10, splice_threshold=45, path_precision=2)
# vtracer writes thousands of tiny curves. Simplified polylines are a third of
# the size and look the same: a template unit is about two mockup pixels, so
# the 0.3 unit tolerance and 0.1 unit grid are well under one.
EPS = 0.3
NUMBER = re.compile(r"-?\d*\.?\d+(?:e-?\d+)?")


def load(name: str) -> np.ndarray:
    with Image.open(SOURCE / name) as im:
        return np.asarray(im.convert("RGBA")).astype(np.int32)


def spread(rgb: np.ndarray) -> np.ndarray:
    """How far each pixel's 3x3 neighbourhood spreads, in its widest channel."""
    im = Image.fromarray(rgb.astype(np.uint8), "RGB")
    hi = np.asarray(im.filter(ImageFilter.MaxFilter(3))).astype(np.int16)
    lo = np.asarray(im.filter(ImageFilter.MinFilter(3))).astype(np.int16)
    return (hi - lo).max(axis=2)


def palette(images: list[np.ndarray]) -> np.ndarray:
    """The flat colours shared by all mockups, most common first."""
    flat = [a[(spread(a[..., :3]) <= 12) & (a[..., 3] == 255)][:, :3] for a in images]
    colours, counts = np.unique(np.concatenate(flat), axis=0, return_counts=True)
    groups: list[list[int]] = []
    for i in np.argsort(-counts):
        for group in groups:
            if np.abs(colours[group[0]] - colours[i]).max() <= 10:
                group.append(i)
                break
        else:
            groups.append([i])
    # A colour has to cover some area to count; smaller groups are edge noise.
    return np.array([colours[g[0]] for g in groups if counts[g].sum() >= 60])


def snap(a: np.ndarray, mask: np.ndarray, colours: np.ndarray) -> np.ndarray:
    """Label each masked pixel with a palette index, or -1.

    Pixels close to a palette colour, away from any edge, take it. The rest,
    anti-aliased edges, take the closest colour among their already labelled
    neighbours, so an edge between orange and black never turns brown.
    """
    rgb = a[..., :3]
    dist = np.stack([np.abs(rgb - c).max(axis=2).astype(np.uint8) for c in colours])
    # Blending drains colour, so a pixel much greyer than a pastel is an edge
    # (black on white), not that pastel.
    chroma = np.ptp(rgb, axis=2)
    seedable = np.stack([np.where(np.ptp(c) - chroma <= 10, d, 255) for c, d in zip(colours, dist)])
    closest = seedable.min(axis=0)
    seed = mask & (((spread(rgb) <= FLAT) & (closest <= SEED)) | (closest <= EXACT))
    labels = np.where(seed, seedable.argmin(axis=0), -1)
    for _ in range(12):
        todo = mask & (labels < 0)
        if not todo.any():
            break
        best = np.full(labels.shape, 256)
        pick = labels.copy()
        pad = np.pad(labels, 1, constant_values=-1)
        for dy in range(3):
            for dx in range(3):
                near = pad[dy:dy + labels.shape[0], dx:dx + labels.shape[1]]
                d = np.where(near >= 0, np.take_along_axis(dist, np.maximum(near, 0)[None], 0)[0].astype(np.int16), 256)
                better = todo & (d < best)
                best[better], pick[better] = d[better], near[better]
        labels = pick
    # Anything still unlabelled (nowhere near a seed) takes its closest colour.
    labels = np.where(mask & (labels < 0), dist.argmin(axis=0), labels)
    # A 3x3 majority vote clears the specks WebP noise leaves in flat areas.
    voted = Image.fromarray((labels + 1).astype(np.uint8), "L").filter(ImageFilter.ModeFilter(3))
    return np.where(mask, np.asarray(voted).astype(np.int32) - 1, -1)


def upscale(a: np.ndarray) -> np.ndarray:
    im = Image.fromarray(a.astype(np.uint8), "RGBA")
    size = (im.width * UPSCALE, im.height * UPSCALE)
    rgb = im.convert("RGB").resize(size, Image.Resampling.LANCZOS)
    alpha = im.getchannel("A").resize(size, Image.Resampling.BILINEAR)
    return np.dstack([np.asarray(rgb), np.asarray(alpha)]).astype(np.int32)


def trace(labels: np.ndarray, colours: np.ndarray, transform) -> list[str]:
    """vtracer shapes for the labelled pixels, mapped by `transform`, as polyline paths."""
    px = np.zeros((*labels.shape, 4), dtype=np.uint8)
    px[labels >= 0, :3] = colours[labels[labels >= 0]]
    px[labels >= 0, 3] = 255
    svg = vtracer.convert_pixels_to_svg([tuple(p) for p in px.reshape(-1, 4).tolist()],
                                        size=(labels.shape[1], labels.shape[0]), **TRACE)
    paths = []
    for el in etree.fromstring(svg.encode()).iter(SVG + "path"):
        tx, ty = (float(v) for v in NUMBER.findall(el.get("transform", "translate(0,0)")))
        tokens = re.findall(r"[MLCZ]|" + NUMBER.pattern, el.get("d"))
        out, pending = [], []
        for t in tokens:
            if t.isalpha():
                out.append(t)
                continue
            pending.append(float(t))
            if len(pending) == 2:
                x, y = transform(pending[0] + tx, pending[1] + ty)
                out.append(f"{x:.4f} {y:.4f}")
                pending = []
        # vtracer fills a shape with its pixels' mean colour; put back the flat colour it came from.
        rgb = np.array([int(el.get("fill")[k:k + 2], 16) for k in (1, 3, 5)])
        fill = "#%02x%02x%02x" % tuple(colours[np.abs(colours - rgb).sum(axis=1).argmin()])
        paths.append(f'<path d="{polyline(" ".join(out))}" fill="{fill}"/>')
    return paths


def polyline(d: str) -> str:
    """Absolute M/L/C/Z data as relative polylines on a 0.1 unit grid."""
    parts = []
    for sp, closed in subpaths(d):
        pts = flatten(sp, tol=0.1)
        if len(pts) > 2:
            pts = rdp(pts, EPS)
        q = np.round(pts * 10).astype(int)
        steps = [f"{num(dx / 10)} {num(dy / 10)}" for dx, dy in np.diff(q, axis=0) if dx or dy]
        if steps:
            parts.append(f"M{num(q[0][0] / 10)} {num(q[0][1] / 10)}l" + join(steps) + ("z" if closed else ""))
    return "".join(parts)


def silhouette(a: np.ndarray) -> tuple[float, float, float, float]:
    ys, xs = np.where(a[..., 3] >= 128)
    return xs.min(), ys.min(), xs.max() + 1.0, ys.max() + 1.0


def garment(template: Path):
    """The template's viewBox, clip defs, garment paths and outer bounds.

    The garment is everything up to its last seam stroke; the print follows.
    """
    root = etree.parse(template).getroot()
    inner = root.find(SVG + "svg")
    kept, defs = [], ""
    for el in inner:
        if el.tag == SVG + "defs":
            defs = etree.tostring(el, encoding="unicode", with_tail=False).replace(' xmlns="http://www.w3.org/2000/svg"', "")
        else:
            kept.append(el)
    last = max(i for i, el in enumerate(kept) if el.xpath(".//@stroke") or el.get("stroke"))
    kept = kept[: last + 1]
    # Outer bounds: the body fill, plus half of the outline's stroke.
    body = kept[0]
    points = np.concatenate([flatten(sp) for sp, _ in subpaths(absolute_d(body.get("d")))])
    half = max(float(w) for el in kept for w in el.xpath("descendant-or-self::*/@stroke-width")) / 2
    bounds = (*(points.min(axis=0) - half), *(points.max(axis=0) + half))
    paths = [etree.tostring(el, encoding="unicode", with_tail=False).replace(' xmlns="http://www.w3.org/2000/svg"', "") for el in kept]
    return inner.get("viewBox"), defs, paths, bounds


def absolute_d(d: str) -> str:
    """Relative M/l/c/z data, as encode_bezier writes it, back to absolute M/L/C/Z."""
    tokens = re.findall(r"[MlcLCZz]|-?\d*\.?\d+", d)
    out, x, y, i, cmd = [], 0.0, 0.0, 0, ""
    while i < len(tokens):
        if tokens[i].isalpha():
            cmd = tokens[i]
            i += 1
            if cmd in "Zz":
                out.append("Z")
                continue
        n = 6 if cmd in "cC" else 2
        v = [float(t) for t in tokens[i:i + n]]
        i += n
        if cmd in "lc":
            v = [v[k] + (x if k % 2 == 0 else y) for k in range(n)]
        out.append({"M": "M", "l": "L", "L": "L", "c": "C", "C": "C"}[cmd] + " ".join(f"{t:.4f}" for t in v))
        x, y = v[-2], v[-1]
        if cmd == "M":
            cmd = "L"
    return " ".join(out)


def wrap(view: str, defs: str, paths: list[str]) -> str:
    svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900">'
    svg += f'<svg x="20" y="20" width="860" height="860" viewBox="{view}" preserveAspectRatio="xMidYMid meet">'
    return svg + defs + "".join(paths) + "</svg></svg>\n"


def main() -> None:
    mockups = {name: load(name) for _, name, _ in VIEWS}
    colours = palette(list(mockups.values()))
    print(len(colours), "colours")
    manifest = {"exporter": "scripts/artwork/trace_apparel.py", "vtracer": version("vtracer"),
                "upscale": UPSCALE, "seed": SEED, "flat": FLAT, "exact": EXACT, "eps": EPS, "trace": TRACE, "views": []}
    scale = None
    # Crewnecks first: fitting their garment gives the template units per mockup pixel.
    for slug, name, template in sorted(VIEWS, key=lambda v: v[2] is None):
        a = mockups[name]
        x0, y0, x1, y1 = silhouette(a)
        # Only the garment (and a margin) is traced, which keeps the 2x arrays small.
        ox, oy = int(x0) - 4, int(y0) - 4
        big = upscale(a[oy:int(y1) + 4, ox:int(x1) + 4])
        mask = big[..., 3] >= 128
        if template:
            view, defs, paths, (bx0, by0, bx1, by1) = garment(TARGET / template)
            s = ((bx1 - bx0) / (x1 - x0) + (by1 - by0) / (y1 - y0)) / 2
            scale = s if scale is None else scale
            cx, cy, mx, my = (bx0 + bx1) / 2, (by0 + by1) / 2, (x0 + x1) / 2, (y0 + y1) / 2
            labels = snap(big, mask, colours)
            # The print is everything but the body colour, inside the box of the print's colours.
            body = np.bincount(labels[labels >= 0]).argmax()
            vivid = (np.ptp(big[..., :3], axis=2) > 48) & mask
            ys, xs = np.where(vivid)
            box = np.zeros_like(mask)
            pad = 8 * UPSCALE
            box[ys.min() - pad:ys.max() + pad, xs.min() - pad:xs.max() + pad] = True
            labels = np.where(box & (labels != body), labels, -1)
            transform = lambda x, y: (cx + (ox + x / UPSCALE - mx) * s, cy + (oy + y / UPSCALE - my) * s)
            paths += trace(labels, colours, transform)
            bounds = [float(v) for v in view.split()]
            bounds = [bounds[0], bounds[1], bounds[0] + bounds[2], bounds[1] + bounds[3]]
        else:
            # Same units as the crewnecks, padded like export_apparel.py pads a silhouette.
            transform = lambda x, y: ((ox + x / UPSCALE) * scale, (oy + y / UPSCALE) * scale)
            bounds = [x0 * scale - 4, y0 * scale - 32, x1 * scale + 4, y1 * scale + 4]
            view = " ".join(num(v, 3) for v in [bounds[0], bounds[1], bounds[2] - bounds[0], bounds[3] - bounds[1]])
            defs, paths = "", trace(snap(big, mask, colours), colours, transform)
        svg = wrap(view, defs, paths)
        (TARGET / f"{slug}.svg").write_text(svg)
        manifest["views"].append({"file": f"{slug}.svg", "mockup": name,
                                  "sha256": hashlib.sha256((SOURCE / name).read_bytes()).hexdigest(),
                                  "garment": template, "bounds": [round(v, 4) for v in bounds]})
        print(f"{slug}.svg", len(svg), "bytes")
    manifest["views"].sort(key=lambda v: [s for s, _, _ in VIEWS].index(v["file"][:-4]))
    (TARGET / "traced.json").write_text(json.dumps(manifest, indent=2) + "\n")


if __name__ == "__main__":
    main()
