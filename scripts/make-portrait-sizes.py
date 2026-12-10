#!/usr/bin/env python3
"""Regenerate the portrait files used by the hero from the two master images.

    pip install pillow numpy
    python3 scripts/make-portrait-sizes.py            # rewrites the files in images/

The masters live in images/source/ and are the same drawing, the same size, 2:3:

  ataullha-cutout.webp       the figure alone, on a transparent background
  ataullha-background.webp   the figure on its own soft background

From them this script writes, next to the page's other images:

  ataullha-480.webp, -800.webp, -1024.webp
      The whole figure, transparent. Used from 960px up, where the frame is a tall
      3:4 card (440px wide at most): 480 for ordinary screens, 800 and 1024 for
      sharper ones.

  ataullha-wide-512.webp, -768.webp, -1024.webp
      A head-and-shoulders window (rows 65 to 934 of a 1024 x 1536 master), also
      transparent. Used below 960px, where the frame is a short 5:4 card, so phones
      download a smaller file than the full figure. The window is a little taller
      than 5:4; the stylesheet picks the exact crop with object-position.

  ataullha-bg-light.webp, ataullha-bg-dark.webp
      The drawing's own background, one for each colour scheme. The page paints
      one of them behind the transparent figure, so the avatar keeps its
      background in light mode and blends into the page in dark mode, and switching
      the theme needs no second copy of the figure.
        light  the real background, taken from ataullha-background.webp and
               continued smoothly behind the figure.
        dark   the same background re-toned: the light one's variation (the soft
               glow behind the head, the darker corners) laid over DARK_BASE.
      Both are stretched over the frame with the same background-size/position as
      the figure, so the glow stays behind the head.

Keep srcset/sizes in index.html and the background rules in style.css in step if
you change the sizes or the crop. After changing DARK_BASE, DARK_GAIN or the
masters, copy the average colours this script prints into --panel (light and dark)
in style.css: that plain colour shows for a moment before a background arrives.
"""
import argparse
import os
import sys

try:
    import numpy as np
    from PIL import Image, ImageFilter
except ImportError:
    sys.exit("This script needs Pillow and NumPy: pip install pillow numpy")

HERE = os.path.dirname(os.path.abspath(__file__))
IMAGES = os.path.join(HERE, "..", "images")
SOURCE = os.path.join(IMAGES, "source")

# Head-and-shoulders window, measured on a 1024 x 1536 master; scaled for other sizes.
WIDE_TOP, WIDE_HEIGHT, REF_WIDTH = 65, 869, 1024
QUALITY, ALPHA_QUALITY = 84, 90

# Backgrounds are smooth, so a small raster is enough; the browser scales it up. They
# are saved losslessly: a lossy file adds faint blocks to a flat dark gradient.
BG_SIZE = (240, 360)
BG_MARGIN = 0.006          # share of the width kept clear around the figure when sampling
DARK_BASE = (42, 52, 48)   # mid-tone of the dark background (sage, like the light one)
DARK_GAIN = 0.45           # how much of the light background's variation is kept


def report(path, size):
    print(f"  {os.path.relpath(path)}  {size[0]}x{size[1]}  {os.path.getsize(path):,} bytes")


def save_figure(img, path):
    img.save(path, "WEBP", quality=QUALITY, alpha_quality=ALPHA_QUALITY, method=6)
    report(path, img.size)


def fill_unknown(values, known):
    """Continue the known pixels smoothly into the unknown ones (diffusion fill)."""
    h, w = known.shape
    if min(h, w) <= 24:
        out = values.copy()
        out[~known] = values[known].mean(axis=0)
        return out
    h2, w2 = (h + 1) // 2, (w + 1) // 2

    def halve(a):
        pad = ((0, h2 * 2 - h), (0, w2 * 2 - w)) + ((0, 0),) * (a.ndim - 2)
        return np.pad(a, pad, mode="edge").reshape(h2, 2, w2, 2, *a.shape[2:]).mean(axis=(1, 3))

    k = known.astype(np.float64)
    coarse_k = halve(k)
    coarse = fill_unknown(halve(values * k[..., None]) / np.maximum(coarse_k[..., None], 1e-9), coarse_k > 0.5)
    out = np.where(known[..., None], values, np.repeat(np.repeat(coarse, 2, 0), 2, 1)[:h, :w])
    for _ in range(200):
        p = np.pad(out, ((1, 1), (1, 1), (0, 0)), mode="edge")
        out = np.where(known[..., None], values, (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4.0)
    return out


def backgrounds(cutout, scene):
    """Return (light, dark) background rasters as uint8 arrays."""
    w, h = cutout.size
    # Pixels that are background and not next to the figure (its edge is anti-aliased).
    reach = max(1, round(w * BG_MARGIN))
    near = cutout.getchannel("A").point(lambda v: 255 if v else 0).filter(ImageFilter.MaxFilter(2 * reach + 1))
    away = near.point(lambda v: 0 if v else 255)

    values = np.asarray(scene.resize(BG_SIZE, Image.BOX), dtype=np.float64)
    known = np.asarray(away.resize(BG_SIZE, Image.BOX), dtype=np.float64) > 254.5 / 255
    light = fill_unknown(values, known)
    mean = values[known].mean(axis=0)
    dark = np.array(DARK_BASE, dtype=np.float64) + DARK_GAIN * (light - mean)
    to8 = lambda a: np.clip(np.rint(a), 0, 255).astype(np.uint8)
    return to8(light), to8(dark)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--cutout", default=os.path.join(SOURCE, "ataullha-cutout.webp"))
    ap.add_argument("--background", default=os.path.join(SOURCE, "ataullha-background.webp"))
    ap.add_argument("--out", default=IMAGES, help="directory to write the WebP files to")
    args = ap.parse_args()

    cutout = Image.open(args.cutout).convert("RGBA")
    scene = Image.open(args.background).convert("RGB")
    w, h = cutout.size
    if scene.size != cutout.size:
        sys.exit(f"The two masters must be the same size: {cutout.size} and {scene.size}.")
    if abs(w * 3 - h * 2) > 3:
        sys.exit(f"The masters must be 2:3 (portrait); these are {w}x{h}.")
    os.makedirs(args.out, exist_ok=True)

    print("Whole figure (2:3, transparent):")
    for width in (480, 800, 1024):
        save_figure(cutout.resize((width, round(width * h / w)), Image.LANCZOS), os.path.join(args.out, f"ataullha-{width}.webp"))

    scale = w / REF_WIDTH
    top, height = round(WIDE_TOP * scale), round(WIDE_HEIGHT * scale)
    window = cutout.crop((0, top, w, top + height))
    print("Head-and-shoulders window (transparent):")
    for width in (512, 768, 1024):
        save_figure(window.resize((width, round(width * height / w)), Image.LANCZOS), os.path.join(args.out, f"ataullha-wide-{width}.webp"))

    print("Backgrounds:")
    light, dark = backgrounds(cutout, scene)
    for name, arr in (("light", light), ("dark", dark)):
        path = os.path.join(args.out, f"ataullha-bg-{name}.webp")
        Image.fromarray(arr).save(path, "WEBP", lossless=True, quality=100, method=6)
        report(path, BG_SIZE)
        r, g, b = (int(round(v)) for v in arr.reshape(-1, 3).mean(axis=0))
        print(f"    average colour #{r:02x}{g:02x}{b:02x}  (keep --panel in style.css, {name} theme, within a few levels of this)")


if __name__ == "__main__":
    main()
