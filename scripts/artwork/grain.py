"""Read Illustrator's dithered "grain" masks and fit them to linear gradients.

A grain gradient is a flat shape with a second colour on top, shown through a
mask of two images: a silhouette and a dithered ramp. Inside the silhouette
the mask value is the ramp passed through the mask's transfer function, so
blurring the dither away and fitting a plane gives the gradient direction and
its opacity stops.
"""

from __future__ import annotations

import base64
import io
from dataclasses import dataclass, field

import numpy as np
from lxml import etree
from PIL import Image, ImageFilter

from geometry import IDENTITY, apply, mul, parse_transform

SVG = "{http://www.w3.org/2000/svg}"
XLINK = "{http://www.w3.org/1999/xlink}href"


def hex_rgb(value: str) -> np.ndarray:
    value = value.lstrip("#")
    return np.array([int(value[k : k + 2], 16) for k in (0, 2, 4)], dtype=float)


def rgb_hex(rgb: np.ndarray) -> str:
    r, g, b = (int(round(min(255, max(0, v)))) for v in rgb)
    return f"#{r:02x}{g:02x}{b:02x}"


def decode_image(el: etree._Element) -> np.ndarray:
    data = base64.b64decode(el.get(XLINK).split(",", 1)[1])
    return np.asarray(Image.open(io.BytesIO(data)).convert("L"), dtype=float) / 255


@dataclass
class Gradient:
    x1: float
    y1: float
    x2: float
    y2: float
    alphas: list[tuple[float, float]]  # (offset, overlay opacity)
    r2: float


@dataclass
class MaskReader:
    """Reads Illustrator's dithered grain masks and fits them to gradients."""

    root: etree._Element
    ids: dict[str, etree._Element] = field(default_factory=dict)

    def __post_init__(self) -> None:
        for el in self.root.iter():
            if el.get("id"):
                self.ids[el.get("id")] = el

    def transfer(self, filter_id: str | None):
        """Return the feFuncR table of a mask filter as a callable."""
        if not filter_id:
            return lambda v: v
        func = self.ids[filter_id].find(f".//{SVG}feFuncR")
        table = np.array([float(v) for v in func.get("tableValues").split()])
        grid = np.linspace(0, 1, len(table))
        return lambda v: np.interp(v, grid, table)

    def alpha_fields(self, mask_id: str):
        """Yield (alpha, silhouette, image→user matrix) per grain image pair.

        Inside a silhouette the backdrop (white rect, or a black cover path)
        is hidden, so the mask value there is just the transferred grain.
        """
        mask = self.ids[mask_id]
        use = mask.find(f"{SVG}use")
        if use is not None:
            contents = self.ids[use.get(XLINK).lstrip("#")]
            filter_id = (use.get("filter") or "").removeprefix("url(#").rstrip(")")
        else:
            contents, filter_id = mask, None
        images = contents.findall(f".//{SVG}image")
        if not images or len(images) % 2:
            raise ValueError(f"{mask_id}: expected silhouette + grain image pairs")
        transfer = self.transfer(filter_id)
        for sil_el, grain_el in zip(images[::2], images[1::2]):
            sil, grain = decode_image(sil_el), decode_image(grain_el)
            if sil.shape != grain.shape:
                raise ValueError(f"{mask_id}: silhouette and grain sizes differ")
            m = IDENTITY
            for anc in [grain_el, *grain_el.iterancestors()]:
                if anc is contents:
                    break
                m = mul(parse_transform(anc.get("transform")), m)
            h, w = grain.shape
            scale = (float(grain_el.get("width")) / w, float(grain_el.get("height")) / h)
            yield transfer(grain), sil, mul(m, (scale[0], 0, 0, scale[1], 0, 0))

    def gradient(self, mask_id: str, bbox, stops: int = 7) -> Gradient:
        """Fit the grain pair that best overlaps `bbox` to a linear gradient."""

        def overlap(field) -> float:
            _, sil, m = field
            h, w = sil.shape
            x0, y0 = apply(m, 0, 0)
            x1, y1 = apply(m, w, h)
            ix = min(max(x0, x1), bbox[2]) - max(min(x0, x1), bbox[0])
            iy = min(max(y0, y1), bbox[3]) - max(min(y0, y1), bbox[1])
            return max(ix, 0) * max(iy, 0)

        alpha, sil, m = max(self.alpha_fields(mask_id), key=overlap)
        h, w = alpha.shape
        # Blur away the dither so the regression sees the underlying ramp.
        radius = max(2, int(min(h, w) * 0.04))
        smooth = Image.fromarray((alpha * 255).astype(np.uint8))
        smooth = np.asarray(smooth.filter(ImageFilter.GaussianBlur(radius)), float) / 255
        weight = Image.fromarray((sil * 255).astype(np.uint8))
        weight = np.asarray(weight.filter(ImageFilter.GaussianBlur(radius)), float) / 255
        smooth = np.where(weight > 0.05, smooth / np.maximum(weight, 1e-6), 0)
        step = max(1, int(np.sqrt(h * w / 40000)))
        jj, ii = np.mgrid[0:h:step, 0:w:step]
        inside = sil[::step, ::step] > 0.5
        if inside.sum() < 10:
            raise ValueError(f"{mask_id}: empty silhouette")
        a, b, c, d, e, f = m
        ux = a * (ii + 0.5) + c * (jj + 0.5) + e
        uy = b * (ii + 0.5) + d * (jj + 0.5) + f
        x, y, v = ux[inside], uy[inside], smooth[::step, ::step][inside]
        design = np.column_stack([np.ones_like(x), x, y])
        coef, *_ = np.linalg.lstsq(design, v, rcond=None)
        pred = design @ coef
        r2 = 1 - ((v - pred) ** 2).sum() / max(((v - v.mean()) ** 2).sum(), 1e-9)
        direction = np.array(coef[1:])
        if np.linalg.norm(direction) < 1e-9:
            direction = np.array([0.0, 1.0])
        direction /= np.linalg.norm(direction)
        t = x * direction[0] + y * direction[1]
        t0, t1 = np.percentile(t, 1), np.percentile(t, 99)
        edges = np.linspace(t0, t1, stops)
        alphas = []
        for k, at in enumerate(edges):
            near = np.abs(t - at) <= (t1 - t0) / (stops - 1) * 0.6
            level = float(v[near].mean()) if near.any() else float(coef[0] + np.linalg.norm(coef[1:]) * at)
            alphas.append((k / (stops - 1), round(min(1.0, max(0.0, level)), 3)))
        cx, cy = x.mean(), y.mean()
        # Anchor the gradient line on the shape's centroid, perpendicular offset removed.
        base = np.array([cx, cy]) - direction * (np.array([cx, cy]) @ direction)
        p1, p2 = base + direction * t0, base + direction * t1
        return Gradient(float(p1[0]), float(p1[1]), float(p2[0]), float(p2[1]), alphas, float(r2))
