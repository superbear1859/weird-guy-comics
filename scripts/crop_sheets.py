#!/usr/bin/env python3
"""Crop hand-drawn comic sheet photos into high-resolution overlapping quadrants.

Usage:
  python3 scripts/crop_sheets.py photo1.jpg photo2.jpg --out /tmp/crops
  python3 scripts/crop_sheets.py photo1.jpg --cols 2 --rows 2 --margin 0.03 --out /tmp/crops
"""

import argparse
from pathlib import Path
from PIL import Image, ImageOps


def crop_sheet(img_path: Path, out_dir: Path, sheet_idx: int, cols: int, rows: int, margin: float, max_side: int):
    img = Image.open(img_path)
    img = ImageOps.exif_transpose(img).convert("RGB")
    w, h = img.size

    pad_x = int(w * margin)
    pad_y = int(h * margin)
    cell_w = w / cols
    cell_h = h / rows

    labels_2x2 = {
        (0, 0): "tl",
        (1, 0): "tr",
        (0, 1): "bl",
        (1, 1): "br",
    }

    written = []
    for r in range(rows):
        for c in range(cols):
            x0 = max(0, int(c * cell_w) - pad_x)
            y0 = max(0, int(r * cell_h) - pad_y)
            x1 = min(w, int((c + 1) * cell_w) + pad_x)
            y1 = min(h, int((r + 1) * cell_h) + pad_y)
            crop = img.crop((x0, y0, x1, y1))
            if max_side > 0 and max(crop.size) > max_side:
                crop.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
            tag = labels_2x2.get((c, r), f"r{r + 1}c{c + 1}") if (cols == 2 and rows == 2) else f"r{r + 1}c{c + 1}"
            out_path = out_dir / f"s{sheet_idx}_{tag}.jpg"
            crop.save(out_path, quality=92)
            written.append(out_path)
    return written


def main():
    parser = argparse.ArgumentParser(description="Crop comic sheet photos into overlapping grid tiles.")
    parser.add_argument("photos", nargs="+", help="Paths to comic sheet photos")
    parser.add_argument("--out", required=True, help="Output directory (store outside the git repo!)")
    parser.add_argument("--cols", type=int, default=2, help="Grid columns per sheet (default: 2)")
    parser.add_argument("--rows", type=int, default=2, help="Grid rows per sheet (default: 2)")
    parser.add_argument("--margin", type=float, default=0.03, help="Overlap margin fraction (default: 0.03)")
    parser.add_argument("--max-side", type=int, default=1600, help="Max pixel dimension per crop (default: 1600)")
    args = parser.parse_args()

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    all_paths = []
    for idx, p in enumerate(args.photos, start=1):
        img_path = Path(p)
        if not img_path.exists():
            raise SystemExit(f"Error: photo not found: {img_path}")
        crops = crop_sheet(img_path, out_dir, idx, args.cols, args.rows, args.margin, args.max_side)
        all_paths.extend(crops)

    for p in all_paths:
        print(p)


if __name__ == "__main__":
    main()
