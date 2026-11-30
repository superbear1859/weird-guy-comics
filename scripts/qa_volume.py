#!/usr/bin/env python3
"""Run Playwright QA checks on a Weird Guy volume and generate 4x2 panel contact sheets.

Usage:
  python3 scripts/qa_volume.py 12 --out /tmp/qa_vol12
  python3 scripts/qa_volume.py _template --out /tmp/qa_template
"""

import argparse
import functools
import http.server
import io
import json
import socketserver
import threading
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_server(root: Path):
    handler = functools.partial(QuietHandler, directory=str(root))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port


def make_contact_sheets(frames: list[Image.Image], out_dir: Path, prefix: str, cols: int = 4, rows: int = 2):
    per_sheet = cols * rows
    paths = []
    if not frames:
        return paths
    w, h = frames[0].size
    pad = 12
    for sheet_idx in range(0, len(frames), per_sheet):
        chunk = frames[sheet_idx:sheet_idx + per_sheet]
        sheet = Image.new("RGB", (cols * w + (cols + 1) * pad, rows * h + (rows + 1) * pad), (241, 245, 249))
        for i, im in enumerate(chunk):
            r, c = divmod(i, cols)
            sheet.paste(im, (pad + c * (w + pad), pad + r * (h + pad)))
        out_path = out_dir / f"{prefix}_sheet_{sheet_idx // per_sheet + 1}.png"
        sheet.save(out_path)
        paths.append(out_path)
    return paths


def main():
    parser = argparse.ArgumentParser(description="Run Playwright QA + generate 4x2 contact sheets for a Weird Guy volume.")
    parser.add_argument("volume_id", help="Volume ID (e.g. 12, 13, or _template)")
    parser.add_argument("--out", required=True, help="Output directory for contact sheets (keep outside git repo!)")
    parser.add_argument("--sample-frac", type=float, default=0.88, help="Scene showcase sample fraction (default: 0.88)")
    args = parser.parse_args()

    vol_id = args.volume_id if args.volume_id == "_template" else f"{int(args.volume_id):02d}"
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    manifest = json.loads((REPO_ROOT / "volumes.json").read_text(encoding="utf-8"))
    volumes = manifest.get("volumes", [])
    vol_meta = next((v for v in volumes if v["id"] == vol_id), None)

    httpd, port = start_server(REPO_ROOT)
    base_url = f"http://127.0.0.1:{port}"
    errors = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            page = browser.new_page(viewport={"width": 1280, "height": 900})

            def attach_error_listeners(tag: str):
                page.remove_listener("console", on_console) if False else None
                return tag

            current_tag = {"name": "index"}

            def on_console(msg):
                if msg.type == "error":
                    errors.append(f"[{current_tag['name']} console.error] {msg.text}")

            def on_pageerror(err):
                errors.append(f"[{current_tag['name']} pageerror] {err}")

            page.on("console", on_console)
            page.on("pageerror", on_pageerror)

            # 1. Verify Library Index `/`
            current_tag["name"] = "/"
            page.goto(f"{base_url}/", wait_until="networkidle")
            card_count = page.locator(".vol-card").count()
            assert card_count == len(volumes), f"Expected {len(volumes)} shelf cards on /, found {card_count}"
            print(f"[OK] / rendered {card_count} volume cards")

            # 2. Verify Previous Volume's bottom nav links to this volume (if registered & not vol 01)
            if vol_meta:
                idx = next(i for i, v in enumerate(volumes) if v["id"] == vol_id)
                if idx > 0:
                    prev_id = volumes[idx - 1]["id"]
                    current_tag["name"] = f"volumes/{prev_id}/"
                    page.goto(f"{base_url}/volumes/{prev_id}/", wait_until="networkidle")
                    next_link = page.locator(f"#bottomVolNav a[href='../{vol_id}/']").count()
                    assert next_link >= 1, f"Expected #bottomVolNav in Vol {prev_id} to link to ../{vol_id}/"
                    print(f"[OK] volumes/{prev_id}/ #bottomVolNav links to Vol {vol_id}")

            # 3. Verify Target Volume Page
            current_tag["name"] = f"volumes/{vol_id}/"
            page.goto(f"{base_url}/volumes/{vol_id}/", wait_until="networkidle")

            checks = page.evaluate("""() => {
              const svg = document.querySelector('#stage svg');
              const seriesNav = document.querySelector('#seriesNav');
              const btnFs = document.querySelector('#btnFullscreen');
              const printCard = document.querySelector('#wgPrintCard');
              const timeReadout = document.querySelector('#timeReadout')?.textContent?.trim() || '';
              const sceneBadge = document.querySelector('#sceneBadge')?.textContent?.trim() || '';
              const vol = window.WeirdGuyVolume || null;
              return {
                hasSvg: Boolean(svg && svg.getAttribute('viewBox') === '0 0 600 840'),
                hasSeriesNav: Boolean(seriesNav && seriesNav.children.length > 0),
                hasFullscreen: Boolean(btnFs),
                hasPrintCard: Boolean(printCard),
                hasVolumeHook: Boolean(vol && typeof vol.renderScene === 'function' && Array.isArray(vol.scenes)),
                sceneCount: vol ? vol.scenes.length : 0,
                timeReadout,
                sceneBadge
              };
            }""")
            for k in ("hasSvg", "hasSeriesNav", "hasFullscreen", "hasPrintCard", "hasVolumeHook"):
                assert checks[k], f"Failed check {k} on volumes/{vol_id}/: {checks}"

            if vol_meta:
                expected_dur = vol_meta["duration"]
                assert checks["timeReadout"].endswith(f"/ {expected_dur}"), (
                    f"Duration mismatch: timeReadout='{checks['timeReadout']}' vs volumes.json='{expected_dur}'"
                )
                assert checks["sceneCount"] == vol_meta["panels"], (
                    f"Scene count mismatch: {checks['sceneCount']} vs volumes.json panels={vol_meta['panels']}"
                )
            print(f"[OK] volumes/{vol_id}/ UI & hooks verified ({checks['sceneCount']} scenes, {checks['timeReadout']})")

            # 4. Smoke-test Play/Pause, Next, Mute controls
            page.click("#btnNext")
            next_badge = page.locator("#sceneBadge").inner_text().strip()
            assert "2 /" in next_badge, f"Expected Next button to move to scene 2, got '{next_badge}'"
            page.click("#btnMute")
            assert "Muted" in page.locator("#btnMute").inner_text(), "Expected Mute button to toggle to Muted"
            page.click("#btnMute")
            page.click("#btnRestart")
            page.wait_for_timeout(120)
            page.click("#btnPlay")  # Pause
            print(f"[OK] volumes/{vol_id}/ interactive controls (Next/Mute/Restart/Pause) passed")

            # 5. Render every scene at showcase timestamp & stitch 4x2 contact sheets
            stage = page.locator("#stage")
            page.set_viewport_size({"width": 520, "height": 900})
            frames = []
            for s_idx in range(checks["sceneCount"]):
                page.evaluate("""([idx, frac]) => {
                  const vol = window.WeirdGuyVolume;
                  const s = vol.scenes[idx];
                  const t = typeof s.printT === 'number' ? s.printT : s.duration * frac;
                  document.getElementById('playOverlay').style.opacity = '0';
                  document.getElementById('stage').innerHTML = vol.renderScene(idx, t);
                }""", [s_idx, args.sample_frac])
                png_bytes = stage.screenshot()
                im = Image.open(io.BytesIO(png_bytes)).convert("RGB")
                im.thumbnail((320, 448), Image.Resampling.LANCZOS)
                frames.append(im)

            sheets = make_contact_sheets(frames, out_dir, f"vol{vol_id}")
            for s in sheets:
                print(f"[SHEET] {s}")

            browser.close()
    finally:
        httpd.shutdown()

    if errors:
        print("\nFAIL — Browser errors detected:")
        for e in errors:
            print(" ", e)
        raise SystemExit(1)

    print(f"\nALL QA CHECKS PASSED (0 console/page errors) for volumes/{vol_id}/!")


if __name__ == "__main__":
    main()
