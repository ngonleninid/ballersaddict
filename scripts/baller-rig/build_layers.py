"""Cut the baller into the layers the hero rigs.

Codex image generation separated three crops of the baller (see prompts.json
and source/): the head into hair, a bald and eyeless underpaint, open eyes,
closed eyes, the tongue and the face without it; the legs into the front leg
and the whole back leg. This script turns those into the runtime sprites
without drawing anything itself:

- Moving pieces keep the original artwork's pixels inside the Codex mattes,
  so the resting pose matches the vector scene exactly.
- Codex's own drawing is used only where the original has nothing: the skin
  behind the eyes, the closed lids, what the tongue hides and the part of
  the back shoe behind the front leg.
- The hand needs no Codex layer: the ball, a separate layer, shows behind
  a moving finger.

It writes the sprites (WebP) and layers.ts to components/art/baller-rig/.

usage: python scripts/baller-rig/build_layers.py
"""

from __future__ import annotations

import json
import subprocess
import tempfile
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
SOURCE = Path(__file__).parent / "source"
OUT = ROOT / "components" / "art" / "baller-rig"

# Hand-placed geometry is in the 1024 px space the Codex prompts used.
GUIDE = 1024
# How far a sprite reaches past its root line, in guide pixels, so the raster
# overlaps the clipped vector edge instead of leaving a hairline seam.
OVERLAP = 2.5
# Antialiased edge pixels the coverage check lets through, per crop.
MAX_HOLES = 25


@dataclass(frozen=True)
class Crop:
    """A square of the artboard, rendered at `size` px (source/<name>.png)."""

    name: str
    x: float
    y: float
    side: float
    size: int

    def px(self, point: tuple[float, float]) -> tuple[float, float]:
        """Guide pixels to source pixels."""
        return point[0] * self.size / GUIDE, point[1] * self.size / GUIDE

    def art(self, point: tuple[float, float]) -> tuple[float, float]:
        """Source pixels to artboard units."""
        return self.x + point[0] * self.side / self.size, self.y + point[1] * self.side / self.size


# Must match CROPS in render_originals.mjs.
HEAD = Crop("head", 876, 736, 260, 1254)
HAND = Crop("hand", 1100, 380, 440, 2048)
LEGS = Crop("legs", 880, 1080, 360, 2508)

# Each spike is the hair beyond its root line. The polygon starts with that
# line (outline to outline) and then wraps the spike through empty canvas.
SPIKES = [
    ([(245, 588), (55, 679), (0, 679), (0, 380), (150, 480), (230, 560)], (38, 440)),
    ([(245, 588), (540, 375), (548, 0), (150, 0), (150, 480), (230, 560)], (400, 75)),
    ([(540, 375), (800, 305), (805, 0), (548, 0)], (755, 20)),
    ([(800, 305), (935, 381), (1024, 381), (1024, 0), (805, 0)], (995, 190)),
]
# Left and right eye sit either side of this x.
EYE_SPLIT = 663
# The tongue grows from the corner of the mouth.
TONGUE_ROOT = [(378, 893), (442, 941)]
TONGUE_TIP = (330, 975)

# The thumb, and the four fingers as one piece: their outlines touch, so
# moving them apart would open slivers.
THUMB = ([(256, 626), (176, 814), (0, 814), (0, 430), (210, 430)], (20, 520))
FINGERS = ([(480, 636), (870, 694), (1024, 694), (1024, 0), (380, 0), (380, 636)], (770, 95))
# Where the palm holds the ball: the grip squeezes the ball towards it.
PALM = (600, 780)

# Each leg grows from its opening in the shorts.
BACK_LEG = ([(585, 322), (597, 460)], (200, 600))
FRONT_LEG = ([(643, 512), (762, 626)], (160, 760))
# Both legs below the shorts, for the cutout and to bound the sprites. It
# turns where the two root lines meet, so all of it is on a leg's side.
LEGS_AREA = [(585, 322), (597, 460), (598, 469), (643, 512), (762, 626), (800, 665), (800, 1024), (0, 1024), (0, 480), (250, 480), (420, 330), (520, 310)]


def load(name: str, crop: Crop) -> np.ndarray:
    image = Image.open(SOURCE / name).convert("RGBA")
    if image.size != (crop.size, crop.size):
        image = image.resize((crop.size, crop.size), Image.LANCZOS)
    return np.asarray(image).astype(np.float32) / 255


def polygon_mask(points: list[tuple[float, float]], size: int) -> np.ndarray:
    """Antialiased polygon coverage."""
    ss = 4
    canvas = Image.new("L", (size * ss, size * ss))
    ImageDraw.Draw(canvas).polygon([(x * ss, y * ss) for x, y in points], fill=255)
    canvas = canvas.resize((size, size), Image.BOX)
    return np.asarray(canvas).astype(np.float32) / 255


def morph(mask: np.ndarray, radius: int) -> np.ndarray:
    """Grow a mask by `radius` pixels (or shrink it, if negative)."""
    image = Image.fromarray((mask * 255).astype(np.uint8))
    size = abs(radius) * 2 + 1
    image = image.filter(ImageFilter.MaxFilter(size) if radius > 0 else ImageFilter.MinFilter(size))
    return np.asarray(image).astype(np.float32) / 255


def feather(mask: np.ndarray, radius: float) -> np.ndarray:
    image = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius))
    return np.asarray(image).astype(np.float32) / 255


def regions(original: np.ndarray, votes: dict[str, np.ndarray], area: np.ndarray, crop: Crop, reach: float = 14) -> dict[str, np.ndarray]:
    """Split the original's flat-colour regions between Codex layers.

    Each region inside `area` goes to the layer that covers most of it, if
    any covers half; each layer then takes the ink within `reach` guide
    pixels of its regions. The edges stay the original's, however loosely Codex placed
    its layer.
    """
    alpha = original[..., 3]
    inside = (alpha > 0.5) & (original[..., :3].max(-1) > 0.3)
    labels, count = ndimage.label(inside)
    index = np.arange(1, count + 1)
    in_area = ndimage.mean(area, labels, index)
    cover = {name: ndimage.mean(vote, labels, index) for name, vote in votes.items()}
    ink = (alpha > 0.02) & ~inside
    steps = round(reach * crop.size / GUIDE)
    out = {}
    for name in votes:
        rivals = [cover[other] for other in votes if other != name]
        mine = (in_area > 0.5) & (cover[name] > 0.5)
        for rival in rivals:
            mine &= cover[name] >= rival
        chosen = np.isin(labels, index[mine])
        grown = ndimage.binary_dilation(chosen, iterations=steps) if chosen.any() else chosen
        out[name] = (chosen | (ink & grown)).astype(np.float32)
    return out


def with_alpha(rgba: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    out = rgba.copy()
    out[..., 3] = rgba[..., 3] * alpha
    return out


def unit(vector: np.ndarray) -> np.ndarray:
    return vector / np.linalg.norm(vector)


def sprite(name: str, rgba: np.ndarray, crop: Crop) -> dict:
    """Crop to the visible pixels, save as WebP and describe the placement."""
    ys, xs = np.nonzero(rgba[..., 3] > 1 / 255)
    x0, y0 = max(0, xs.min() - 2), max(0, ys.min() - 2)
    x1, y1 = min(crop.size, xs.max() + 3), min(crop.size, ys.max() + 3)
    image = Image.fromarray((rgba[y0:y1, x0:x1] * 255 + 0.5).astype(np.uint8), "RGBA")
    with tempfile.TemporaryDirectory() as tmp:
        png = Path(tmp) / "sprite.png"
        image.save(png)
        subprocess.run(
            ["cwebp", "-quiet", "-q", "92", "-alpha_q", "100", "-exact", str(png), "-o", str(OUT / f"{name}.webp")],
            check=True,
        )
    left, top = crop.art((x0, y0))
    right, bottom = crop.art((x1, y1))
    return {"name": name, "x": left, "y": top, "width": right - left, "height": bottom - top}


class Root:
    """A piece's root line, in source pixels, with its normal towards the tip."""

    def __init__(self, line: list[tuple[float, float]], tip: tuple[float, float], crop: Crop):
        self.crop = crop
        self.a, self.b = (np.array(crop.px(p)) for p in line)
        along = unit(self.b - self.a)
        self.normal = np.array([-along[1], along[0]])
        if np.dot(np.array(crop.px(tip)) - self.a, self.normal) < 0:
            self.normal = -self.normal
        self.length = float(np.dot(np.array(crop.px(tip)) - self.a, self.normal))

    def shifted(self) -> list[tuple[float, float]]:
        """The root line pushed past itself into the static side."""
        reach = OVERLAP * self.crop.size / GUIDE
        return [tuple(self.a - self.normal * reach), tuple(self.b - self.normal * reach)]

    def side(self) -> np.ndarray:
        """Antialiased half-plane on the tip side, reaching OVERLAP past the line."""
        size = self.crop.size
        ys, xs = np.mgrid[0:size, 0:size].astype(np.float32) + 0.5
        reach = OVERLAP * size / GUIDE
        distance = (xs - self.a[0]) * self.normal[0] + (ys - self.a[1]) * self.normal[1]
        return np.clip(distance + reach + 0.5, 0, 1)

    def describe(self, rgba: np.ndarray, name: str) -> dict:
        return {
            "sprite": sprite(name, rgba, self.crop),
            "root": [self.crop.art(tuple(self.a)), self.crop.art(tuple(self.b))],
            "normal": self.normal.tolist(),
            "length": self.length * self.crop.side / self.crop.size,
        }


def polygon_piece(name: str, original: np.ndarray, guide: list, tip: tuple, crop: Crop, matte=None):
    """A piece cut by a polygon whose first edge is its root line.

    Returns the piece, its cutout outline, and the cut and the sprite's alpha
    for `check_covered`.
    """
    root = Root(guide[:2], tip, crop)
    points = [crop.px(p) for p in guide]
    coverage = polygon_mask([*root.shifted(), *points[2:]], crop.size)
    if matte is not None:
        coverage = coverage * matte
    rgba = with_alpha(original, coverage)
    return root.describe(rgba, name), [crop.art(p) for p in points], polygon_mask(points, crop.size), rgba[..., 3]


def check_covered(crop: Crop, original: np.ndarray, cut: np.ndarray, alphas: list[np.ndarray]) -> None:
    """Fail if the cutout removes artwork that no sprite redraws at rest."""
    holes = (cut > 0.5) & (original[..., 3] > 0.5) & (np.max(alphas, axis=0) < 0.5)
    count = int(holes.sum())
    print(f"{crop.name}: {count} uncovered px")
    if count > MAX_HOLES:
        ys, xs = np.nonzero(holes)
        box = [round(v * GUIDE / crop.size) for v in (xs.min(), ys.min(), xs.max(), ys.max())]
        raise SystemExit(f"{crop.name}: the cutout leaves {count} px of artwork uncovered, in guide box {box}")


def convex_hull(mask: np.ndarray) -> list[tuple[float, float]]:
    """Convex hull of a mask's pixels (monotone chain), in source pixels."""
    ys, xs = np.nonzero(mask > 0.5)
    points = sorted(set(zip(xs.tolist(), ys.tolist())))

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lower, upper = [], []
    for p in points:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    for p in reversed(points):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    # Pixel centres to pixel edges: grow by half a pixel all round.
    hull = lower[:-1] + upper[:-1]
    cx, cy = np.mean(hull, axis=0)
    return [(x + 0.5 + 0.5 * np.sign(x - cx), y + 0.5 + 0.5 * np.sign(y - cy)) for x, y in hull]


def lid_line(closed: np.ndarray, crop: Crop) -> dict:
    """Where an eye closes: the centre and normal of the closed lid stroke."""
    ys, xs = np.nonzero(closed[..., 3] > 0.5)
    points = np.stack([xs, ys], axis=1).astype(np.float64)
    centre = points.mean(axis=0)
    _, _, vt = np.linalg.svd(points - centre, full_matrices=False)
    along = vt[0] if vt[0][0] > 0 else -vt[0]
    normal = np.array([-along[1], along[0]])
    if normal[1] > 0:
        normal = -normal  # point up, towards the open lid
    return {"centre": crop.art(tuple(centre)), "normal": normal.tolist()}


def build_head() -> tuple[dict, list]:
    crop = HEAD
    original = load("head.png", crop)
    hair = morph((load("codex-hair.png", crop)[..., 3] > 0.5).astype(np.float32), 4)
    spikes, cutout, cuts, alphas = [], [], [], []
    for index, (guide, tip) in enumerate(SPIKES, start=1):
        piece, outline, cut, alpha = polygon_piece(f"spike-{index}", original, guide, tip, crop, hair)
        spikes.append(piece)
        cutout.append(outline)
        cuts.append(cut)
        alphas.append(alpha)

    base = load("codex-base.png", crop)
    opened = load("codex-eyes-open.png", crop)
    closed = load("codex-eyes-closed.png", crop)
    split = int(EYE_SPLIT * crop.size / GUIDE)
    eyes = []
    for side, columns in (("left", slice(0, split)), ("right", slice(split, crop.size))):
        keep = np.zeros((crop.size, crop.size), np.float32)
        keep[:, columns] = 1
        eye = morph((opened[..., 3] > 0.25).astype(np.float32) * keep, 5)
        lids = with_alpha(closed, keep)
        # The underpaint only needs to hide the vector eye while it blinks.
        skin = feather(morph(eye, 4), 2) * keep
        eyes.append(
            {
                "open": sprite(f"eye-{side}-open", with_alpha(original, feather(eye, 0.6)), crop),
                "closed": sprite(f"eye-{side}-closed", lids, crop),
                "skin": sprite(f"eye-{side}-skin", with_alpha(base, skin), crop),
                "lid": lid_line(lids, crop),
            }
        )

    # The tongue is cut out of the vector by its hull. Behind it the hull is
    # refilled with the original, except where the tongue was: there the
    # face Codex drew without it shows as the tongue moves.
    root = Root(TONGUE_ROOT, TONGUE_TIP, crop)
    near = feather(morph((load("codex-tongue.png", crop)[..., 3] > 0.5).astype(np.float32), 24), 1)
    tongue = regions(original, {"tongue": load("codex-tongue.png", crop)[..., 3]}, near, crop, reach=10)["tongue"] * root.side()
    hull = convex_hull(morph(tongue, 2))
    cutout.append([crop.art(p) for p in hull])
    under = (morph(tongue, -2) > 0.5)[..., None]
    behind = with_alpha(np.where(under, load("codex-no-tongue.png", crop), original), morph(polygon_mask(hull, crop.size), 2))
    tongue_rgba = with_alpha(original, tongue)
    tongue_piece = root.describe(tongue_rgba, "tongue")
    tongue_piece["skin"] = sprite("tongue-skin", behind, crop)
    cuts.append(polygon_mask(hull, crop.size))
    check_covered(crop, original, np.max(cuts, axis=0), [*alphas, tongue_rgba[..., 3], behind[..., 3]])
    return {"spikes": spikes, "eyes": eyes, "tongue": tongue_piece}, cutout


def build_hand() -> tuple[dict, list]:
    crop = HAND
    original = load("hand.png", crop)
    thumb, thumb_outline, thumb_cut, thumb_alpha = polygon_piece("thumb", original, *THUMB, crop)
    fingers, fingers_outline, fingers_cut, fingers_alpha = polygon_piece("fingers", original, *FINGERS, crop)
    check_covered(crop, original, np.maximum(thumb_cut, fingers_cut), [thumb_alpha, fingers_alpha])
    palm = crop.art(crop.px(PALM))
    return {"thumb": thumb, "fingers": fingers, "palm": palm}, [thumb_outline, fingers_outline]


def build_legs() -> tuple[list, list]:
    crop = LEGS
    original = load("legs.png", crop)
    area = polygon_mask([crop.px(p) for p in LEGS_AREA], crop.size)
    whole_back = load("codex-back-leg.png", crop)
    # The leg outlines swell like brush strokes, so they need a long reach.
    split = regions(original, {"back": whole_back[..., 3], "front": load("codex-front-leg.png", crop)[..., 3]}, area, crop, reach=28)
    front = split["front"] * area
    # Codex's drawing only where the front leg hides the back one.
    hidden = (whole_back[..., 3] > 0.5) & (front > 0.5)
    back = np.maximum(split["back"], hidden.astype(np.float32)) * area
    back_pixels = np.where(hidden[..., None], whole_back, original)

    legs, alphas = [], []
    for name, (line, tip), pixels, matte in (
        ("leg-back", BACK_LEG, back_pixels, back),
        ("leg-front", FRONT_LEG, original, front),
    ):
        root = Root(line, tip, crop)
        rgba = with_alpha(pixels, matte * root.side())
        legs.append(root.describe(rgba, name))
        alphas.append(rgba[..., 3])
    check_covered(crop, original, area, alphas)
    return legs, [[crop.art(crop.px(p)) for p in LEGS_AREA]]


# --- layers.ts ----------------------------------------------------------------


def number(value: float, digits: int = 2) -> str:
    return f"{value:.{digits}f}".rstrip("0").rstrip(".")


def point(p, digits: int = 2) -> str:
    return f"{{ x: {number(p[0], digits)}, y: {number(p[1], digits)} }}"


def ident(name: str) -> str:
    return "".join(part.capitalize() if i else part for i, part in enumerate(name.split("-")))


def sprite_ts(s: dict) -> str:
    return (
        f"{{ src: {ident(s['name'])}, x: {number(s['x'])}, y: {number(s['y'])}, "
        f"width: {number(s['width'])}, height: {number(s['height'])} }}"
    )


def piece_ts(p: dict, indent: str = "  ") -> str:
    inner = indent + "  "
    extra = f"\n{inner}skin: {sprite_ts(p['skin'])}," if "skin" in p else ""
    return (
        f"{{\n{inner}sprite: {sprite_ts(p['sprite'])},{extra}\n"
        f"{inner}root: [{point(p['root'][0])}, {point(p['root'][1])}],\n"
        f"{inner}normal: {point(p['normal'], 4)},\n"
        f"{inner}length: {number(p['length'])},\n{indent}}}"
    )


def eye_ts(e: dict) -> str:
    return f"""  {{
    open: {sprite_ts(e["open"])},
    closed: {sprite_ts(e["closed"])},
    skin: {sprite_ts(e["skin"])},
    lid: {{ centre: {point(e["lid"]["centre"])}, normal: {point(e["lid"]["normal"], 4)} }},
  }}"""


def write_ts(head: dict, hand: dict, legs: list, cutout: list) -> None:
    names = sorted(p.stem for p in OUT.glob("*.webp"))
    imports = "\n".join(f'import {ident(n)} from "./{n}.webp";' for n in names)
    outline = "M-2560 -1440H5120V2880H-2560Z" + "".join(
        "M" + "L".join(f"{number(x)} {number(y)}" for x, y in poly) + "Z" for poly in cutout
    )
    spikes = ",\n".join("  " + piece_ts(s) for s in head["spikes"])
    eyes = ",\n".join(eye_ts(e) for e in head["eyes"])
    leg_list = ",\n".join("  " + piece_ts(l) for l in legs)
    (OUT / "layers.ts").write_text(
        f"""// Generated by scripts/baller-rig/build_layers.py from the layers in
// scripts/baller-rig/source. Do not edit by hand.
import type {{ StaticImageData }} from "next/image";

{imports}

type Point = {{ x: number; y: number }};
/** A raster sprite placed in artboard units. */
export type RigSprite = {{ src: StaticImageData; x: number; y: number; width: number; height: number }};
/** A piece that moves about its root line: hair spike, finger, leg or tongue. */
export type RigPiece = {{
  sprite: RigSprite;
  /** The line the piece grows from; it never moves. */
  root: [Point, Point];
  /** Unit normal of the root line, towards the tip. */
  normal: Point;
  /** Root line to tip, in artboard units. */
  length: number;
}};
export type RigEye = {{
  open: RigSprite;
  closed: RigSprite;
  /** Bald skin from the underpaint, shown only while the eye blinks. */
  skin: RigSprite;
  /** The closed lid stroke: where the open eye folds to. */
  lid: {{ centre: Point; normal: Point }};
}};

export const HEAD_SPIKES: RigPiece[] = [
{spikes},
];

export const HEAD_EYES: RigEye[] = [
{eyes},
];

/** The tongue, over the face Codex drew without it. */
export const TONGUE: RigPiece & {{ skin: RigSprite }} = {piece_ts(head["tongue"], "")};

export const THUMB: RigPiece = {piece_ts(hand["thumb"], "")};

/** Index to little finger, as one piece. */
export const FINGERS: RigPiece = {piece_ts(hand["fingers"], "")};

/** Where the palm holds the ball. */
export const PALM: Point = {point(hand["palm"])};

/** Back leg, then front leg. */
export const LEGS: RigPiece[] = [
{leg_list},
];

/**
 * Clips the rigged pieces out of the vector baller layer (even-odd), so only
 * their raster copies remain.
 */
export const RIG_CUTOUT = "{outline}";
"""
    )


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*.webp"):
        old.unlink()
    head, head_cutout = build_head()
    hand, hand_cutout = build_hand()
    legs, legs_cutout = build_legs()
    write_ts(head, hand, legs, head_cutout + hand_cutout + legs_cutout)
    sizes = {p.name: p.stat().st_size for p in sorted(OUT.glob("*.webp"))}
    print(json.dumps(sizes, indent=2))


if __name__ == "__main__":
    main()
