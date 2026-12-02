"""Export a collection's photos for the site.

Each photo is decoded (HEIC too), turned upright, converted to sRGB, scaled
down to at most 2000 px on its long edge (never up) and encoded as WebP with
no metadata, so no EXIF, GPS or camera details ship. next/image makes the
smaller sizes from this one file.

usage: python scripts/collections/export_photos.py OUT_DIR NAME=PHOTO [NAME=PHOTO ...]

example:
    python scripts/collections/export_photos.py content/collections/drop-02 \\
        01-lime-front=~/Downloads/IMG_1234.HEIC 02-grape-back=~/Downloads/IMG_1240.JPG
"""

from __future__ import annotations

import io
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageCms, ImageOps
from pillow_heif import register_heif_opener

register_heif_opener()

LONG_EDGE = 2000
QUALITY = 80
SRGB = ImageCms.createProfile("sRGB")


def upright_srgb(path: Path) -> Image.Image:
    with Image.open(path) as photo:
        # Phones store some shots sideways with a rotate tag, which WebP drops.
        im = ImageOps.exif_transpose(photo)
    icc = im.info.get("icc_profile")
    if icc:
        # Without its profile, a Display P3 photo would look washed out.
        im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)), SRGB, outputMode="RGB")
    return im.convert("RGB")


def export(src: Path, out: Path) -> None:
    im = upright_srgb(src)
    scale = LONG_EDGE / max(im.size)
    if scale < 1:
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.Resampling.LANCZOS)
    with tempfile.TemporaryDirectory() as tmp:
        png = Path(tmp) / "photo.png"
        im.save(png)
        subprocess.run(
            ["cwebp", "-quiet", "-q", str(QUALITY), "-m", "6", "-sharp_yuv", "-metadata", "none", str(png), "-o", str(out)],
            check=True,
        )
    print(f"{out}  {im.width}x{im.height}  {out.stat().st_size // 1024} KiB")


def main() -> None:
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    for arg in sys.argv[2:]:
        name, _, src = arg.partition("=")
        export(Path(src).expanduser(), out / f"{name}.webp")


if __name__ == "__main__":
    main()
