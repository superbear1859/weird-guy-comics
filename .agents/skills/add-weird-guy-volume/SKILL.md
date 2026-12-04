---
name: add-weird-guy-volume
description: Fast-track workflow for adding a new Weird Guy animated comic volume from hand-drawn photos to superbear1859/weird-guy-comics using assets/comic-kit.js and automated cropping, scaffolding, registration, and Playwright QA scripts.
---

# Add Weird Guy Comic Volume (Fast-Track)

Use this skill whenever the user uploads photos of a new hand-drawn *The Weird Guy* comic volume and asks to add it to `superbear1859/weird-guy-comics`. Move straight into execution without asking redundant setup questions.

## Hard Rules (Always Enforce)
- **Author attribution**: Credit **`superbear1859`** everywhere (HTML `<title>`, subtitle, SVG cover signature, `volumes.json`, `README.md`).
- **Strict privacy**: Never commit real names, personal emails, local absolute home paths, or raw comic sheet photos / temp QA PNGs into the git repo. Always put crops and QA PNGs in a scratch/temp directory outside the repo.
- **Git identity**: Verify `git config user.name` (`superbear1859`) and `git config user.email` (`275353669+superbear1859@users.noreply.github.com`) before committing.
- **Canonical Weird Guy**: Oval head, iconic V-shaped **angry eyebrows** extending above his forehead (*not* hair — never add a second set of eyebrows!), bean torso, vertical eyes, open oval mouth.
- **Zero external CDNs**: Rely only on local `../../assets/reader.css?v=2`, `../../assets/nav.js?v=3`, `../../assets/comic-kit.js?v=1`, and `../../assets/print.js?v=3`.

## 5-Step Fast-Track Workflow (~5 Turns Total)

### Step 1 — Crop & Read All Panels (1–2 Turns)
1. Crop all uploaded photos into high-res overlapping quadrants outside the git repo:
   ```bash
   python3 scripts/crop_sheets.py /path/to/photo1.jpg /path/to/photo2.jpg --out <SCRATCH>/vol<NN>_crops
   ```
   *(Default is 2×2 quadrants with 3% overlap; pass `--cols`/`--rows` if a sheet has a different layout.)*
2. Inspect **all** returned crops in parallel.
3. Transcribe every panel faithfully: gently fix obvious spelling typos (`Finaly` → `Finally`, `firey` → `fiery`), while preserving signature comic SFX, made-up words/names, and capitalization (`zoing!!!`, `Arggh!!!`, `POOOOP!!!!`, `Blek!!!`). If 1–2 tiny words are slightly ambiguous, proceed with your best reading and list them at the end of your final reply for quick double-checking rather than blocking upfront.

### Step 2 — Scaffold & Register in One Command (1 Turn)
Determine the next volume number `<NN>` from `volumes.json`, match the source paper style (`blank` vs `notebook`), and run:
```bash
python3 scripts/new_volume.py \
  --id <NN> \
  --title "<Volume Title>" \
  --edition "<Edition Label>" \
  --description "<1-sentence library shelf summary>" \
  --panels 16 \
  --duration "0:59" \
  --paper blank
```
This creates `volumes/<NN>/index.html` wired to `assets/comic-kit.js?v=1` and updates `volumes.json` + `README.md` automatically.

### Step 3 — Write Only Scene Art & Audio Cues (1 Turn)
Edit `volumes/<NN>/index.html` to fill in:
- `SCENES` (Cover + Panels 1–15, targeting ~55–65s total runtime)
- `AUDIO_CUES` (scene-timed SFX cues)
- Any volume-specific custom prop functions or `customSfx(cue, audio)` handler
- `renderScene(sceneIdx, localT)` switch cases using `window.WeirdGuyKit`

If the final total duration (rounded down with `Math.floor(total + 1e-6)`) differs from the initial `--duration`, sync `volumes.json` cleanly:
```bash
python3 scripts/new_volume.py \
  --id <NN> --title "<Title>" --edition "<Edition>" \
  --description "<Desc>" --duration "<M:SS>" --register-only
```

### Step 4 — Automated Playwright QA & Contact-Sheet Inspection (2 Turns)
1. Run the single-command QA + 4×2 contact sheet generator:
   ```bash
   python3 scripts/qa_volume.py <NN> --out <SCRATCH>/qa_vol<NN>
   ```
   This verifies `/` card count, previous volume's `#bottomVolNav` link, `#stage svg`, `#seriesNav`, `#btnFullscreen`, `#wgPrintCard`, exact duration match vs `volumes.json`, Play/Next/Mute controls, and 0 console/page errors.
2. Visually inspect `vol<NN>_sheet_1.png` and `vol<NN>_sheet_2.png` in parallel to check every panel for overlapping speech bubbles, clipped text, or layout bugs. Fix any visual glitches and re-run `qa_volume.py` if edited.

### Step 5 — Verify Git Identity, Commit & Push (1 Turn)
```bash
git config user.name && git config user.email && git status -s
git add volumes/<NN>/index.html volumes.json README.md
git commit -m "Add Volume #<N>: <Title>"
git push origin main
```

## `window.WeirdGuyKit` Cheat Sheet (`assets/comic-kit.js?v=1`)

- **Constants & Easing**: `NS`, `INK` (`#1E1B24`), `PAPER` (`#FFFEFA`), `FONT`, `clamp`, `lerp`, `invLerp`, `easeOutCubic`, `easeInOutCubic`, `easeOutBack`, `easeOutElastic`, `easeOutBounce`
- **SVG Primitives**:
  - `svgText(x, y, text, { size, weight, fill, anchor, rot, opacity, stroke, strokeWidth })`
  - `svgMultiText(x, y, lines, { size, lineHeight, fill, ... })`
  - `speechBubble({ cx, cy, rx, ry, tailX, tailY, tails, lines, fontSize, lineHeight, fill, textColor, spiky, scale, opacity, rot })`
  - `thoughtBubble({ cx, cy, rx, ry, dotStartX, dotStartY, lines, fontSize, scale, opacity })`
  - `handArrow(x1, y1, x2, y2, cx, cy, color, strokeWidth)`
  - `wrapPanel(innerSvg, { panelNum, shakeX, shakeY, bg, paper: 'blank'|'notebook', binderHole, idPrefix })`
- **Recurring Characters & Props**:
  - `weirdGuy({ x, y, scale, rot, eyes: 'normal'|'angry'|'squint'|'chill'|'wide', mouth: 'open'|'yell'|'smug'|'flat'|'chomp', arms: 'out'|'up'|'down'|'flying'|'reachLeft'|'reachRight'|'comic', cartoonButt, buttFire, buttAsh, jetpack, extraHeadSvg, extraBackSvg, t, opacity })`
  - `prankster({ x, y, scale, rot, kick, arms, t, opacity })`
  - `stickFriend({ x, y, scale, rot, t, opacity })`
  - `foldingChair({ x, y, scale, rot, seatColor, flaming, t, opacity })`
  - `chairStack({ x, y, count, scale, gap, colors, t })`
  - `poopPile({ x, y, scale, rot, t, stink, stinkCount, stinkHeight, opacity })`
  - `stinkLines({ x, y, count, spread, height, t, color, opacity })`
  - `poofCloud({ x, y, scale, label, fill, textColor, fontSize, opacity })`
  - `rayGun({ x, y, scale, rot, labelLines, bodyFill, textColor, beamColor, zapping, zapLen, t, opacity })`
  - `bucket({ x, y, rot, fill, rimFill, scale, opacity })`
  - `explosionBurst({ x, y, scale, label, fontSize, t, opacity })`
- **Built-in Web Audio SFX (`AUDIO_CUES` `type` values)**:
  - Voices/Jingles: `intro_jingle`, `outro_jingle`, `weird_talk` (`count`, `pitch`), `narrator_talk` (`count`, `pitch`), `weird_yell` (`pitch`), `giggle`, `prankster`, `evil_laugh`, `rage_arggh`, `relax_sigh`
  - Action/Impacts: `thud`, `zoing`, `boing`, `whip_crack`, `kick_whack`, `chair_clatter`, `mega_boom`, `pluck_pop`, `ding`, `book_fwoom`, `dino_roar`, `jetpack_whoosh`
  - Magic/Rays/Elements: `magic_poof`, `time_blast`, `zap_grow`, `zap_shrink`, `pop_human`, `lava_sizzle`, `fire_roar`, `water_splash`, `ocean_wave`, `underwater_bubbles`, `poop_horn`, `barf_blek`, `ash_puff`
  - Pass `customSfx(cue, audio)` to `K.mountVolume(...)` (returning `true` when handled) for any one-off gag SFX using `audio.playTone`, `audio.playSweep`, `audio.playNoise`.
