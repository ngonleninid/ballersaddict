"""Path data encoders: lossless relative beziers, or simplified polylines."""

from __future__ import annotations

import re

import numpy as np

TOKEN = re.compile(r"[MLCZ]|-?\d+\.?\d*")


def subpaths(d: str):
    """Split an absolute M/L/C/Z path into (segments, closed) subpaths.

    Each segment is a (cmd, values) pair. Open subpaths (strokes such as ball
    seams) must stay open, or they gain a closing chord.
    """
    tokens = TOKEN.findall(d)
    out, cur, cmd, i = [], [], None, 0
    while i < len(tokens):
        if tokens[i] in "MLCZ":
            cmd = tokens[i]
            i += 1
        if cmd == "Z":
            if cur:
                out.append((cur, True))
            cur = []
            continue
        n = 2 if cmd in "ML" else 6
        values = [float(t) for t in tokens[i : i + n]]
        i += n
        if cmd == "M" and cur:
            out.append((cur, False))
            cur = []
        cur.append((cmd, values))
    if cur:
        out.append((cur, False))
    return out


def num(v: float, digits: int = 1) -> str:
    s = f"{v:.{digits}f}"
    if digits:
        s = s.rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def join(values: list[str]) -> str:
    return re.sub(r" -", "-", " ".join(values))


def encode_bezier(d: str, origin=(0.0, 0.0), digits: int = 1) -> str:
    """Relative path data that keeps every curve, rounded to `digits`."""
    ox, oy = origin
    parts = []
    px = py = 0.0
    for sp, closed in subpaths(d):
        for cmd, v in sp:
            q = [round(v[k] - (ox if k % 2 == 0 else oy), digits) for k in range(len(v))]
            if cmd == "M":
                parts.append("M" + join([num(q[0], digits), num(q[1], digits)]))
            elif cmd == "L":
                parts.append("l" + join([num(q[0] - px, digits), num(q[1] - py, digits)]))
            else:
                parts.append("c" + join([num(q[k] - (px if k % 2 == 0 else py), digits) for k in range(6)]))
            px, py = q[-2], q[-1]
        if closed:
            parts.append("z")
    return "".join(parts)


def flatten(sp, tol: float = 0.2) -> np.ndarray:
    pts: list[np.ndarray] = []
    for cmd, v in sp:
        if cmd in "ML":
            pts.append(np.array(v))
            continue
        p0 = pts[-1]
        p1, p2, p3 = np.array(v[0:2]), np.array(v[2:4]), np.array(v[4:6])
        length = np.linalg.norm(p1 - p0) + np.linalg.norm(p2 - p1) + np.linalg.norm(p3 - p2)
        steps = max(1, int(np.ceil(np.sqrt(length / tol) * 0.6)))
        for t in np.linspace(0, 1, steps + 1)[1:]:
            pts.append((1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t**2 * p2 + t**3 * p3)
    return np.array(pts)


def rdp(points: np.ndarray, eps: float) -> np.ndarray:
    """Ramer–Douglas–Peucker, iterative to stay clear of the recursion limit."""
    keep = np.zeros(len(points), dtype=bool)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        a, b = stack.pop()
        if b - a < 2:
            continue
        seg = points[b] - points[a]
        rel = points[a + 1 : b] - points[a]
        length = np.hypot(*seg)
        if length > 1e-9:
            dist = np.abs(seg[0] * rel[:, 1] - seg[1] * rel[:, 0]) / length
        else:
            dist = np.hypot(rel[:, 0], rel[:, 1])
        k = int(np.argmax(dist))
        if dist[k] > eps:
            keep[a + 1 + k] = True
            stack += [(a, a + 1 + k), (a + 1 + k, b)]
    return points[keep]


def encode_polyline(d: str, origin, scale: float, eps: float) -> str:
    """Flatten, simplify and snap to an integer grid of 1/scale units."""
    ox, oy = origin
    parts = []
    for sp, closed in subpaths(d):
        pts = flatten(sp)
        if len(pts) > 2:
            pts = rdp(pts, eps)
        q = np.round((pts - [ox, oy]) * scale).astype(int)
        steps = [f"{dx} {dy}" for dx, dy in np.diff(q, axis=0) if dx or dy]
        if steps:
            parts.append(f"M{q[0][0]} {q[0][1]}l" + join(steps) + ("z" if closed else ""))
    return "".join(parts)
