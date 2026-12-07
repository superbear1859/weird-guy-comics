# The Weird Guy — Animated Comic Series

Hand-drawn animated SVG comics with Web Audio cartoon sound effects, by superbear1859.

Hosted on GitHub Pages with a zero-build static volume browser, reading progress tracking, clean per-volume URLs, and offline browser printing for Fold & Staple booklets and physical thumb-flipbooks.

## Project Structure

```text
weird-guy-comics/
├── index.html             # Volume browser & Continue Reading shelf
├── volumes.json           # Manifest listing all volumes (single source of truth)
├── .nojekyll              # Serves files directly on GitHub Pages without Jekyll
├── AGENTS.md              # Agent guide, comic authoring workflow & print spec
├── .agents/
│   └── skills/
│       └── add-weird-guy-volume/
│           └── SKILL.md   # Repo-level Agent Skill for fast-track volume authoring
├── assets/
│   ├── reader.css         # Shared warm paper / comic theme
│   ├── nav.js             # Shared top/bottom volume nav, fullscreen + wake-lock & localStorage progress
│   ├── comic-kit.js       # Shared SVG primitives, recurring characters/props, Web Audio SFX & player mounter
│   └── print.js           # Zero-build browser print helpers (booklet, reading PDF & thumb-flipbook)
├── scripts/
│   ├── crop_sheets.py     # Crop hand-drawn sheet photos into high-res quadrants
│   ├── new_volume.py      # Scaffold a new volume & register it in volumes.json + README.md
│   └── qa_volume.py       # Playwright QA checks + 4×2 visual contact sheets
└── volumes/
    ├── _template/         # Starter template for new volumes (uses assets/comic-kit.js)
    ├── 01/index.html      # Volume #1: The Weird Guy
    ├── 02/index.html      # Volume #2: We Are in a Book!
    ├── 03/index.html      # Volume #3: It's a Bird, No, It's a Plane, No, It's the Weird Guy!
    ├── 04/index.html      # Volume #4: Don't Try New Things
    ├── 05/index.html      # Volume #5: Poop is Yummy!!!
    ├── 06/index.html      # Volume #6: I Don't Know What to Name the Title...
    ├── 07/index.html      # Volume #7: Folding Chairs Are Weird Too!
    ├── 08/index.html      # Volume #8: I Once Saw a Poop and Found a Guy Who Said...
    ├── 09/index.html      # Volume #9: Poop!!!
    ├── 10/index.html      # Volume #10: Let's Time Travel!!!
    ├── 11/index.html      # Volume #11: Is He Dead in the Future??
    ├── 12/index.html      # Volume #12: Let's Blast to the Past!!!
    ├── 13/index.html      # Volume #13: Will He Poop???!!!
    ├── 14/index.html      # Volume #14: Uh-oh, The Interrupting Guy Is Here Too!!!
    ├── 15/index.html      # Volume #15: Wrong Page Numbers!!!
    ├── 16/index.html      # Volume #16: Invisibility!!!
    └── 17/index.html      # Volume #17: This Book Will Have No Title!!!
```

## Adding a New Volume (Fast-Track)

1. **Scaffold the volume and register it in `volumes.json` & `README.md`**:
   ```bash
   python3 scripts/new_volume.py \
     --id 13 \
     --title "Your Volume Title" \
     --edition "Blank Edition!!!" \
     --description "Short summary shown on the library shelf." \
     --paper blank
   ```
2. **Author the scenes in `volumes/13/index.html`**:
   - Edit `SCENES`, `AUDIO_CUES`, and `renderScene(sceneIdx, localT)` using the shared helpers in `assets/comic-kit.js` (`weirdGuy`, `prankster`, `foldingChair`, `poopPile`, `poofCloud`, `rayGun`, `speechBubble`, `wrapPanel`, plus 30+ built-in Web Audio SFX).
3. **Run automated Playwright QA & visual inspection**:
   ```bash
   python3 scripts/qa_volume.py 13 --out /tmp/qa_vol13
   ```
4. **Commit & push to `main`** — GitHub Pages updates automatically, and the library shelf + Previous/Next volume navigation on all existing volumes pick up the new volume automatically.

## Local Preview

Because `index.html` and `assets/nav.js` load `volumes.json` via `fetch`, preview locally with any static server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.
