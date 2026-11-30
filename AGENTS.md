# AGENTS.md — The Weird Guy Comics

Instructions and conventions for AI coding agents working in `superbear1859/weird-guy-comics`.

## 1. Strict Privacy & Git Identity Rules

- **Author attribution**: Always credit **`superbear1859`** everywhere — HTML `<title>`, subtitles, SVG cover signatures, end credits, code comments, `volumes.json`, `README.md`, and printables.
- **No real names or raw photos**: Never commit the author's real name, personal email address, local absolute home paths, or raw handwritten paper sheet photos (which may contain real names or personal handwriting metadata) into this repository.
- **Git identity**: Always commit with the public GitHub handle and GitHub no-reply email:
  - `user.name = "superbear1859"`
  - `user.email = "<id>+<login>@users.noreply.github.com"` (for this repo: `275353669+superbear1859@users.noreply.github.com`)
  - Verify `git config user.name` and `git config user.email` before committing.

## 2. Repository Structure

```text
weird-guy-comics/
├── index.html                 # Static volume browser, shelf cards & Continue Reading banner
├── volumes.json               # Single source of truth manifest for all volumes
├── .nojekyll                  # Disables Jekyll on GitHub Pages
├── AGENTS.md                  # Agent guide, comic authoring workflow & QA rules
├── README.md                  # Repo overview & adding-volumes guide
├── .agents/
│   └── skills/
│       └── add-weird-guy-volume/
│           └── SKILL.md       # Repo-level Agent Skill for fast-track volume creation
├── assets/
│   ├── reader.css             # Shared warm paper / comic theme & fullscreen styles
│   ├── nav.js                 # Shared top/bottom series nav, fullscreen + wake-lock & localStorage progress
│   ├── comic-kit.js           # Shared SVG primitives, recurring characters/props, Web Audio SFX & player mounter
│   └── print.js               # Zero-build browser print helpers (booklet, reading PDF & thumb-flipbook)
├── scripts/
│   ├── crop_sheets.py         # Crop hand-drawn sheet photos into high-res overlapping quadrants
│   ├── new_volume.py          # Scaffold volumes/<NN>/index.html + update volumes.json & README.md
│   └── qa_volume.py           # Playwright QA suite + 4×2 visual contact-sheet generator
└── volumes/
    ├── _template/index.html   # Starter template using assets/comic-kit.js?v=1
    └── 01/ .. 12/index.html   # Published volumes (manifested in volumes.json)
```

## 3. Fast-Track Workflow: Adding Vol. #13+ from Hand-Drawn Photos

When the user provides photos of a new hand-drawn comic volume, use the repo-level **`.agents/skills/add-weird-guy-volume/SKILL.md`** skill (along with `scripts/` helpers and `assets/comic-kit.js?v=1`) to move straight to implementation in ~5 turns without asking redundant setup questions:

1. **Crop & transcribe carefully**:
   - Run `python3 scripts/crop_sheets.py <photo1> [photo2 ...] --out <scratch_dir>/crops` (always write crops outside the git repo) and inspect all quadrants in parallel.
   - If the panels are legible, proceed directly to building the volume and list 1–2 tiny handwriting double-checks at the end of your reply rather than blocking upfront.
   - Gently fix clear spelling typos (e.g., `Finaly` → `Finally`, `firey` → `fiery`), while preserving signature comic SFX and capitalization (`zoing!!!`, `Arggh!!!`, `CLONK!!!`, `POOOOP!!!!`, `Bleh!!!`, `Blek!!!`).
2. **Scaffold & register in one command**:
   - Run `python3 scripts/new_volume.py --id <NN> --title "..." --edition "..." --description "..." --paper blank|notebook` to generate `volumes/<NN>/index.html` using `assets/reader.css?v=2`, `assets/nav.js?v=3`, `assets/comic-kit.js?v=1`, and `assets/print.js?v=2`, and automatically register it in `volumes.json` and `README.md`.
   - Do **not** include external Tailwind or font CDNs.
3. **Author only scene-specific art & cues using `window.WeirdGuyKit`**:
   - Match the source paper style via `PAPER_STYLE = 'blank'` (subtle halftone dots) or `'notebook'` (ruled blue lines, red margin, optional binder hole).
   - Standard stage geometry & palette: SVG `viewBox="0 0 600 840"`, Paper `#FFFEFA`, Ink `#1E1B24`.
   - Use `WeirdGuyKit` helpers (`weirdGuy`, `prankster`, `stickFriend`, `foldingChair`, `chairStack`, `poopPile`, `stinkLines`, `poofCloud`, `rayGun`, `bucket`, `explosionBurst`, `speechBubble`, `thoughtBubble`, `handArrow`, `wrapPanel`) and add custom helpers only for brand-new volume-specific gags.
   - Preserve visual consistency for **The Weird Guy** (oval head, iconic V-shaped **angry eyebrows** extending above his forehead — *not* hair, so never add a second set of eyebrows on top of them, bean torso, expressive vertical eyes & open oval mouth), the off-screen **Narrator** (blue/red top captions), and the smirking **Prankster**.
4. **Deterministic animation engine & synthesized SFX**:
   - Implement a pure, deterministic `renderScene(sceneIdx, localT)` function and pass `{ id, number, title, edition, author: 'superbear1859', scenes, audioCues, customSfx, renderScene }` into `window.WeirdGuyKit.mountVolume(...)`.
   - Target ~55–65 seconds total runtime across the Cover + story panels. If the final rounded runtime differs from the initial `--duration`, run `python3 scripts/new_volume.py --id <NN> ... --duration "M:SS" --register-only`.
   - `mountVolume` automatically handles the Cover showcase frame, `#scene=N` hash jumping, scrubber/keyboard/speed/mute controls, Web Audio SFX cues (`intro_jingle`, `outro_jingle`, `weird_talk`, `narrator_talk`, `weird_yell`, `giggle`, `evil_laugh`, `rage_arggh`, `thud`, `zoing`, `boing`, `whip_crack`, `kick_whack`, `chair_clatter`, `poop_horn`, `barf_blek`, `lava_sizzle`, `fire_roar`, `water_splash`, `ocean_wave`, `underwater_bubbles`, `magic_poof`, `time_blast`, `zap_grow`, `zap_shrink`, `pop_human`, `ding`, `mega_boom`, `dino_roar`, `book_fwoom`, `pluck_pop`, `relax_sigh`, `ash_puff`, `jetpack_whoosh`), `window.WeirdGuyProgress.save(...)`, and `window.WeirdGuyVolume` for `assets/print.js`.

## 4. Technical Guardrails & QA Checklist

- **Zero external CDNs**: Everything (CSS, JS, SVG, audio, printing) must work 100% offline and on static GitHub Pages.
- **SVG sizing selector**: Always target `#stage svg` in CSS — never `.comic-stage-shell svg`, which would blow up the small play-icon SVG inside `#overlayPlayBtn`.
- **Cache busting**: GitHub Pages serves static files with `max-age=600`. `volumes.json` is fetched with `{ cache: 'no-cache' }`, and whenever you modify `assets/reader.css`, `assets/nav.js`, `assets/comic-kit.js`, or `assets/print.js`, bump the `?v=N` query parameter across every HTML file that loads it.
- **Local verification before pushing**:
  - Run `python3 scripts/qa_volume.py <NN> --out <scratch_dir>/qa_<NN>` to verify `/` card count, previous volume's `#bottomVolNav`, `#stage svg`, `#seriesNav`, `#btnFullscreen`, `#wgPrintCard`, duration match vs `volumes.json`, interactive controls, and 0 console/page errors.
  - Visually inspect the generated 4×2 contact sheets (`vol<NN>_sheet_1.png`, `vol<NN>_sheet_2.png`) to catch overlapping speech bubbles, clipped text, or layout regressions.

## 5. Printable Comics & Physical Thumb-Flipbooks

- **Skip MP4/GIF exports**: Keep the repo zero-build and vector-first; use browser Print → Save as PDF via `assets/print.js`.
- **Volume hook contract**: Every volume must define:
  ```js
  window.WeirdGuyVolume = {
    id: '04',
    number: 4,
    title: "Don't Try New Things",
    edition: 'Big, Blank Edition!',
    author: 'superbear1859',
    scenes: SCENES,
    renderScene: renderScene
  };
  ```
  and load `<script src="../../assets/print.js?v=2"></script>` before `</body>`.
- **Booklet PDFs (`buildBookletDocument(vol, imposed)`)**:
  - **No bonus sketch pages**: For standard 16-scene volumes (Cover + Panels 1–15), the booklet is an exact **16-page** book (Page 1 = Cover, Pages 2–16 = Panels 1–15 ending with "The End" on the back). If a volume's scene count is not a multiple of 4, only the minimal 1–2 credits/back-cover pages needed to reach a multiple of 4 are added — never filler sketch pages.
  - **Fold & Staple Booklet (`imposed = true`)**: US Letter Landscape (`11in × 8.5in`), saddle-stitch imposed spreads (**16 pages = 8 sides / 4 double-sided sheets** for 16-scene volumes) — print double-sided (Flip on Short Edge), fold in half, and staple along the center marks with **zero cutting required**.
  - **Reading PDF (`imposed = false`)**: Sequential Half-Letter (`5.5in × 8.5in`) vector PDF ready for FedEx Office or Mixam.
- **Physical Thumb-Flipbooks (`buildFlipbookDocument(vol, opts)`)**:
  - US Letter Portrait (`8.5in × 11in`), 8-up grid of `3.86in × 2.46in` cut-out cards.
  - **Card 00 (Cover Card)** sits first on Sheet 1 with a yellow-tinted left bind zone and warm cream cover preview.
  - **Scene Flipbook**: 32 cards (4 sheets; Cover + 31 frames sampled across the selected scene).
  - **Full Flipbook**: 48 cards (6 sheets; Cover + 47 frames sampled evenly across the entire episode).
  - Artwork is right-aligned at the thumb-flip edge (`.art-zone`), leaving a `0.96in` left `.bind-zone` for staples or binder clips so no art is covered.
