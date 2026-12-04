#!/usr/bin/env python3
"""Scaffold a new Weird Guy comic volume and register it in volumes.json & README.md.

Usage:
  python3 scripts/new_volume.py \
    --id 13 \
    --title "My New Adventure!!!" \
    --edition "Blank Edition!!!" \
    --description "Short shelf summary..." \
    --badge "#F59E0B" \
    --accent "#B45309" \
    --duration "0:59" \
    --paper blank

  # Update volumes.json + README.md only (without touching volumes/13/index.html):
  python3 scripts/new_volume.py --id 13 --title "..." --edition "..." --description "..." --duration "1:00" --register-only
"""

import argparse
import html
import json
import re
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent

DEFAULT_PALETTE = [
    ("#FACC15", "#2563EB"),
    ("#38BDF8", "#EA580C"),
    ("#FB923C", "#DC2626"),
    ("#4ADE80", "#0284C7"),
    ("#F472B6", "#92400E"),
    ("#A78BFA", "#7C3AED"),
    ("#2DD4BF", "#0F766E"),
    ("#FDE047", "#CA8A04"),
    ("#FB7185", "#BE123C"),
    ("#22D3EE", "#0891B2"),
    ("#818CF8", "#4F46E5"),
    ("#A3E635", "#4D7C0F"),
    ("#F59E0B", "#B45309"),
    ("#EC4899", "#9D174D"),
    ("#34D399", "#047857"),
    ("#60A5FA", "#1D4ED8"),
]


def build_volume_html(vol_id: str, number: int, title: str, edition: str, badge_color: str,
                      accent_color: str, paper: str, panels: int, duration: str) -> str:
    esc_title = html.escape(title)
    esc_edition = html.escape(edition)
    js_title = json.dumps(title)
    js_edition = json.dumps(edition)
    js_accent = json.dumps(accent_color)
    js_badge = json.dumps(badge_color)

    scene_lines = ["        { id: 'cover',   panelNum: null, title: 'Cover',    duration: 3.9 },"]
    for i in range(1, panels):
        comma = "," if i < panels - 1 else ""
        label = "The End" if i == panels - 1 else f"Panel {i}"
        dur = 4.1 if i == panels - 1 else 3.7
        scene_lines.append(f"        {{ id: 'panel{i}',  panelNum: {i:<2},   title: {json.dumps(label):<10}, duration: {dur} }}{comma}")
    scenes_block = "\n".join(scene_lines)

    case_blocks = []
    for i in range(1, panels):
        case_blocks.append(f"""          case {i}: {{
            out += svgText(300, 100, 'Panel {i}', {{ size: 34, fill: '#2563EB' }});
            out += weirdGuy({{ x: 300, y: 550, scale: 1.15, eyes: 'normal', mouth: 'open', t }});
            break;
          }}""")
    cases_block = "\n".join(case_blocks)

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>The Weird Guy #{vol_id}: {esc_title} — Animated Comic by superbear1859</title>
  <link rel="stylesheet" href="../../assets/reader.css?v=2" />
</head>
<body>
  <div class="wrap">
    <nav id="seriesNav" class="series-nav" aria-label="Series navigation"></nav>

    <div class="topbar">
      <div>
        <div class="title-row">
          <span class="badge-num" style="background: {badge_color};">#{number}</span>
          <h1>The Weird Guy: {esc_title}</h1>
        </div>
        <div class="subtitle">{esc_edition} &bull; By superbear1859 &bull; Animated Comic with Cartoon SFX</div>
      </div>
      <div class="meta-row">
        <span id="sceneBadge" class="pill-badge">Cover &bull; 1 / {panels}</span>
        <span id="timeReadout" class="time-txt">0:00 / {duration}</span>
      </div>
    </div>

    <div class="card stage-wrap">
      <div class="comic-stage-shell" id="stageContainer" title="Click to Play / Pause">
        <div id="stage" style="width:100%;height:100%;"></div>
        <div id="playOverlay">
          <button id="overlayPlayBtn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg>
            Watch Animated Comic #{number} (with Sound!)
          </button>
          <span class="overlay-hint">Click anywhere or press Space</span>
        </div>
      </div>

      <div class="controls">
        <input id="scrubber" type="range" min="0" max="1000" value="0" step="1" aria-label="Animation timeline" />
        <div class="btn-bar">
          <div class="btn-group">
            <button id="btnPlay" class="btn-primary"><span id="playIcon">&#9654;</span><span id="playLabel">Play</span></button>
            <button id="btnRestart" class="btn-sec" title="Restart from Cover">&#8634; Restart</button>
            <button id="btnPrev" class="btn-sec" title="Previous Panel (Left Arrow)">&#9664; Prev</button>
            <button id="btnNext" class="btn-sec" title="Next Panel (Right Arrow)">Next &#9654;</button>
          </div>
          <div class="btn-group">
            <label class="speed-lbl">Speed
              <select id="speedSelect">
                <option value="0.75">0.75x</option>
                <option value="1" selected>1.0x</option>
                <option value="1.25">1.25x</option>
              </select>
            </label>
            <button id="btnMute" class="btn-sec" title="Toggle Sound Effects (M)">&#128266; Sound On</button>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="grid-head">
        <span>Jump to Panel</span>
        <span>Shortcuts: Space (Play) &bull; &larr;/&rarr; (Panels) &bull; M (Mute)</span>
      </div>
      <div id="sceneGrid"></div>
    </div>

    <div id="bottomVolNav" class="bottom-vol-nav"></div>
  </div>

  <script src="../../assets/nav.js?v=3" data-volume-id="{vol_id}"></script>
  <script src="../../assets/comic-kit.js?v=1"></script>
  <script>
    (function () {{
      'use strict';

      const K = window.WeirdGuyKit;
      const {{
        INK, PAPER, clamp, lerp, invLerp, easeOutCubic, easeInOutCubic, easeOutBack, easeOutBounce,
        svgText, svgMultiText, speechBubble, thoughtBubble, handArrow, wrapPanel,
        weirdGuy, prankster, stickFriend, foldingChair, chairStack, poopPile, stinkLines, poofCloud, rayGun, bucket, explosionBurst
      }} = K;

      const VOLUME_ID = '{vol_id}';
      const PAPER_STYLE = '{paper}';

      const SCENES = [
{scenes_block}
      ];

      const AUDIO_CUES = [
        {{ sceneIdx: 0, localT: 0.08, type: 'intro_jingle' }},
        {{ sceneIdx: 0, localT: 1.25, type: 'weird_talk', count: 4, pitch: 580 }},
        {{ sceneIdx: {panels - 1}, localT: 0.90, type: 'outro_jingle' }}
      ];

      function renderScene(sceneIdx, localT) {{
        const s = SCENES[sceneIdx];
        const t = clamp(localT, 0, s.duration);
        let out = '', shakeX = 0, shakeY = 0, bg = PAPER;

        switch (sceneIdx) {{
          case 0: {{
            const bS = easeOutBack(invLerp(0.05, 0.45, t));
            const tOp = invLerp(0.18, 0.55, t);
            const gY = lerp(695, 565, easeOutBack(invLerp(0.4, 1.0, t))) + Math.sin(t * 5) * 3;
            const bubS = easeOutBack(invLerp(1.25, 1.75, t));
            const aOp = invLerp(2.1, 2.6, t);

            out += `<g transform="translate(76 68) scale(${{bS.toFixed(3)}})"><circle cx="0" cy="0" r="36" fill=${{{js_badge}}} stroke="${{INK}}" stroke-width="3.6"/>${{svgText(0, 11, '#{number}', {{ size: 30 }})}}</g>`;
            out += `<g transform="translate(338 68) scale(${{bS.toFixed(3)}})"><ellipse cx="0" cy="0" rx="176" ry="33" fill="#FEF9C3" stroke="${{INK}}" stroke-width="3.4"/>${{svgText(0, 10, {js_edition}, {{ size: 28 }})}}</g>`;
            out += `<g opacity="${{tOp.toFixed(3)}}">${{svgText(300, 178, 'The weird guy:', {{ size: 54 }})}}${{svgText(300, 250, {js_title}, {{ size: 44, fill: {js_accent} }})}}</g>`;
            out += weirdGuy({{ x: 252, y: gY, scale: 1.2, eyes: 'angry', mouth: 'open', t }});
            out += speechBubble({{ cx: 452, cy: 405, rx: 108, ry: 70, tailX: 312, tailY: 482, lines: ['Uh-oh!'], fontSize: 36, scale: bubS, fill: '#FEF9C3' }});
            out += `<g opacity="${{aOp.toFixed(3)}}">${{svgText(205, 775, 'By: superbear1859', {{ size: 30, rot: -1.5 }})}}</g>`;
            break;
          }}
{cases_block}
        }}

        return wrapPanel(out, {{
          panelNum: s.panelNum,
          shakeX,
          shakeY,
          bg,
          paper: PAPER_STYLE,
          idPrefix: 'v' + VOLUME_ID
        }});
      }}

      K.mountVolume({{
        id: VOLUME_ID,
        number: {number},
        title: {js_title},
        edition: {js_edition},
        author: 'superbear1859',
        scenes: SCENES,
        audioCues: AUDIO_CUES,
        renderScene
      }});
    }})();
  </script>
  <script src="../../assets/print.js?v=3"></script>
</body>
</html>
"""


def update_volumes_json(vol_id: str, number: int, title: str, edition: str, description: str,
                        panels: int, duration: str, badge_color: str, accent_color: str):
    manifest_path = REPO_ROOT / "volumes.json"
    data = json.loads(manifest_path.read_text(encoding="utf-8"))
    entry = {
        "id": vol_id,
        "number": number,
        "title": title,
        "edition": edition,
        "description": description,
        "panels": panels,
        "duration": duration,
        "path": f"volumes/{vol_id}/",
        "badgeColor": badge_color,
        "coverAccent": accent_color,
        "coverTag": f"Vol. {number}",
    }

    volumes = data.get("volumes", [])
    existing_idx = next((i for i, v in enumerate(volumes) if v.get("id") == vol_id), None)
    if existing_idx is not None:
        volumes[existing_idx] = entry
    else:
        volumes.append(entry)
        volumes.sort(key=lambda v: int(v.get("number", 0)))
    data["volumes"] = volumes
    manifest_path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    return manifest_path


def update_readme(vol_id: str, number: int, title: str):
    readme_path = REPO_ROOT / "README.md"
    if not readme_path.exists():
        return None
    text = readme_path.read_text(encoding="utf-8")
    short_title = title if len(title) <= 58 else title[:55].rstrip() + "..."
    line_pattern = re.compile(rf"^(\s*[├└]── ){re.escape(vol_id)}/index\.html\s+#.*$", re.MULTILINE)
    if line_pattern.search(text):
        new_text = line_pattern.sub(rf"\g<1>{vol_id}/index.html      # Volume #{number}: {short_title}", text)
        readme_path.write_text(new_text, encoding="utf-8")
        return readme_path

    # Replace the last └── NN/index.html line with ├── and append our new └── line
    last_vol_pat = re.compile(r"^(    )└── (\d+/index\.html[^\n]*)$", re.MULTILINE)
    matches = list(last_vol_pat.finditer(text))
    if matches:
        m = matches[-1]
        replacement = f"{m.group(1)}├── {m.group(2)}\n{m.group(1)}└── {vol_id}/index.html      # Volume #{number}: {short_title}"
        new_text = text[:m.start()] + replacement + text[m.end():]
        readme_path.write_text(new_text, encoding="utf-8")
    return readme_path


def main():
    parser = argparse.ArgumentParser(description="Scaffold a new Weird Guy volume & register in volumes.json + README.md")
    parser.add_argument("--id", required=True, help="Volume number or zero-padded ID (e.g. 13)")
    parser.add_argument("--title", required=True, help="Volume title")
    parser.add_argument("--edition", default="Blank Edition!!!", help="Edition label (default: Blank Edition!!!)")
    parser.add_argument("--description", required=True, help="Short summary for the shelf card")
    parser.add_argument("--panels", type=int, default=16, help="Total scenes including Cover (default: 16)")
    parser.add_argument("--duration", default="0:59", help="Displayed duration string M:SS (default: 0:59)")
    parser.add_argument("--badge", default=None, help="Hex badgeColor (defaults to next palette color)")
    parser.add_argument("--accent", default=None, help="Hex coverAccent (defaults to next palette color)")
    parser.add_argument("--paper", choices=["blank", "notebook"], default="blank", help="Paper style (default: blank)")
    parser.add_argument("--register-only", action="store_true", help="Only update volumes.json and README.md")
    parser.add_argument("--force", action="store_true", help="Overwrite existing volumes/<NN>/index.html if present")
    args = parser.parse_args()

    number = int(args.id)
    vol_id = f"{number:02d}"
    default_badge, default_accent = DEFAULT_PALETTE[(number - 1) % len(DEFAULT_PALETTE)]
    badge = args.badge or default_badge
    accent = args.accent or default_accent

    if not args.register_only:
        vol_dir = REPO_ROOT / "volumes" / vol_id
        vol_file = vol_dir / "index.html"
        if vol_file.exists() and not args.force:
            raise SystemExit(f"Error: {vol_file} already exists (use --force to overwrite or --register-only).")
        vol_dir.mkdir(parents=True, exist_ok=True)
        html_text = build_volume_html(vol_id, number, args.title, args.edition, badge, accent, args.paper, args.panels, args.duration)
        vol_file.write_text(html_text, encoding="utf-8")
        print(f"Created {vol_file}")

    manifest_path = update_volumes_json(vol_id, number, args.title, args.edition, args.description, args.panels, args.duration, badge, accent)
    print(f"Updated {manifest_path}")

    readme_path = update_readme(vol_id, number, args.title)
    if readme_path:
        print(f"Updated {readme_path}")


if __name__ == "__main__":
    main()
