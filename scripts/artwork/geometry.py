"""Affine transforms and absolute path data, as emitted by MuPDF's SVG writer."""

from __future__ import annotations

import re

Matrix = tuple[float, float, float, float, float, float]
IDENTITY: Matrix = (1, 0, 0, 1, 0, 0)


# --- geometry -----------------------------------------------------------------


def mul(m: Matrix, n: Matrix) -> Matrix:
    """Return m·n, i.e. apply n first, then m."""
    a, b, c, d, e, f = m
    a2, b2, c2, d2, e2, f2 = n
    return (
        a * a2 + c * b2,
        b * a2 + d * b2,
        a * c2 + c * d2,
        b * c2 + d * d2,
        a * e2 + c * f2 + e,
        b * e2 + d * f2 + f,
    )


def parse_transform(value: str | None) -> Matrix:
    if not value:
        return IDENTITY
    match = re.fullmatch(r"\s*matrix\(([^)]*)\)\s*", value)
    if not match:
        raise ValueError(f"unsupported transform: {value}")
    nums = [float(v) for v in re.split(r"[\s,]+", match.group(1).strip())]
    return tuple(nums)  # type: ignore[return-value]


def apply(m: Matrix, x: float, y: float) -> tuple[float, float]:
    a, b, c, d, e, f = m
    return a * x + c * y + e, b * x + d * y + f


TOKEN = re.compile(r"[MLHVCZ]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?", re.I)
ARITY = {"M": 2, "L": 2, "H": 1, "V": 1, "C": 6, "Z": 0}


def fmt(v: float) -> str:
    s = f"{v:.1f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def bake_path(d: str, m: Matrix) -> tuple[str, tuple[float, float, float, float]]:
    """Apply `m` to an absolute M/L/H/V/C/Z path; return (d, bbox)."""
    tokens = TOKEN.findall(d)
    out: list[str] = []
    xs: list[float] = []
    ys: list[float] = []
    cmd = ""
    cx = cy = 0.0
    i = 0

    def point(x: float, y: float) -> str:
        tx, ty = apply(m, x, y)
        xs.append(tx)
        ys.append(ty)
        return f"{fmt(tx)} {fmt(ty)}"

    while i < len(tokens):
        tok = tokens[i]
        if tok.isalpha():
            cmd = tok
            i += 1
            if cmd in "Zz":
                out.append("Z")
                continue
        elif cmd == "M":
            cmd = "L"  # implicit lineto after a moveto
        n = ARITY[cmd.upper()]
        args = [float(t) for t in tokens[i : i + n]]
        i += n
        if cmd == "M":
            cx, cy = args
            out.append("M" + point(cx, cy))
        elif cmd == "L":
            cx, cy = args
            out.append("L" + point(cx, cy))
        elif cmd == "H":
            cx = args[0]
            out.append("L" + point(cx, cy))
        elif cmd == "V":
            cy = args[0]
            out.append("L" + point(cx, cy))
        elif cmd == "C":
            p = [point(args[k], args[k + 1]) for k in (0, 2, 4)]
            cx, cy = args[4], args[5]
            out.append("C" + " ".join(p))
        else:
            raise ValueError(f"unsupported path command {cmd}")
    bbox = (min(xs), min(ys), max(xs), max(ys)) if xs else (0, 0, 0, 0)
    return "".join(out), bbox


def is_rect(d: str) -> tuple[float, float, float, float] | None:
    """Return the bbox of a path that is a plain axis-aligned rectangle."""
    pts = [tuple(map(float, p.split())) for p in re.findall(r"[ML]([^MLCZ]+)", d)]
    if "C" in d or len(pts) not in (4, 5):
        return None
    xs = {round(p[0], 1) for p in pts}
    ys = {round(p[1], 1) for p in pts}
    if len(xs) != 2 or len(ys) != 2:
        return None
    return min(xs), min(ys), max(xs), max(ys)
