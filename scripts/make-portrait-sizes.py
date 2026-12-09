#!/usr/bin/env python3
"""Regenerate the web sizes of the illustrated portrait from the master image.

    pip install pillow
    python3 scripts/make-portrait-sizes.py            # rewrites the files in images/

The master, images/ataullha.png, is a 2:3 PNG with a transparent background
(1024 x 1536 today). Two sets of WebP files are written next to it:

  ataullha-480.webp, -800.webp, -1024.webp
      The whole portrait. Used from 960px up, where the frame is a tall 3:4 card
      (440px wide at most): 480 for ordinary screens, 800 and 1024 for sharper ones.

  ataullha-wide-512.webp, -768.webp, -1024.webp
      A head-and-shoulders window (rows 65 to 934 of a 1024 x 1536 master). Used
      below 960px, where the frame is a short 5:4 card, so phones download a
      smaller file than the full portrait. The window is a little taller than 5:4;
      the stylesheet picks the exact crop with object-position.

Keep srcset/sizes in index.html in step if you change the sizes or the crop.
"""
import argparse
import os
import sys

try:
    from PIL import Image
except ImportError:
    sys.exit("This script needs Pillow: pip install pillow")

HERE = os.path.dirname(os.path.abspath(__file__))
IMAGES = os.path.join(HERE, "..", "images")

# Crop rows, measured on a 1024 x 1536 master; scaled if the master is another size.
WIDE_TOP, WIDE_HEIGHT, REF_WIDTH = 65, 869, 1024
QUALITY, ALPHA_QUALITY = 84, 90


def save(img, path):
    img.save(path, "WEBP", quality=QUALITY, alpha_quality=ALPHA_QUALITY, method=6)
    print(f"  {os.path.relpath(path)}  {img.size[0]}x{img.size[1]}  {os.path.getsize(path):,} bytes")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--master", default=os.path.join(IMAGES, "ataullha.png"))
    ap.add_argument("--out", default=IMAGES, help="directory to write the WebP files to")
    args = ap.parse_args()

    master = Image.open(args.master).convert("RGBA")
    w, h = master.size
    if abs(w * 3 - h * 2) > 3:
        sys.exit(f"The master must be 2:3 (portrait); this one is {w}x{h}.")
    os.makedirs(args.out, exist_ok=True)

    print("Whole portrait (2:3):")
    for width in (480, 800, 1024):
        save(master.resize((width, round(width * h / w)), Image.LANCZOS), os.path.join(args.out, f"ataullha-{width}.webp"))

    scale = w / REF_WIDTH
    top, height = round(WIDE_TOP * scale), round(WIDE_HEIGHT * scale)
    window = master.crop((0, top, w, top + height))
    print("Head-and-shoulders window:")
    for width in (512, 768, 1024):
        save(window.resize((width, round(width * height / w)), Image.LANCZOS), os.path.join(args.out, f"ataullha-wide-{width}.webp"))


if __name__ == "__main__":
    main()
