# The Dollz Realm — GitHub-ready update handoff (2026-12-18)

This folder is a **ready-to-push overlay** for the GitHub repo
`youmakesi/dollz-realm` (served at `youmakesi.github.io/dollz-realm/`).
It was prepared from a fresh download of the repo's `main` branch plus the
Perchance workspace sprite pack. Everything in here mirrors the repo layout:

| File in this folder | Copy it to (repo root) |
|---|---|
| `index.html` | `index.html` (cache-bust `?v=20261218e`) |
| `perchance-loader.html` | `perchance-loader.html`, **and** paste its contents into the Perchance generator's HTML panel after pushing |
| `src/boot.js` | `src/boot.js` |
| `src/dollz-app.js` | `src/dollz-app.js` |
| `src/partials/app.html` | `src/partials/app.html` |
| `src/css/dollz.css` | `src/css/dollz.css` |
| `sprites/manifest.json` | `sprites/manifest.json` |
| `props-sorted-map.json` | keep as a record (repo root is fine, or drop it) |
| `HANDOFF.md` | this file — keep in sync with the repo README if you like |

## To push

1. Copy the files above over the matching paths in a clone of
   `youmakesi/dollz-realm`, commit, and push to `main`. GitHub Pages redeploys
   automatically (usually within a minute).
2. Re-paste the new `perchance-loader.html` into the Perchance HTML panel so
   the loader asks for `boot.js?v=20261218e`. (The `?v=` strings are the cache
   busters: boot `VERSION`, `MANIFEST_VERSION` in `dollz-app.js`, and the two
   loader files were all bumped `20261218d` → `20261218e` together. Bump them
   together again next update.)
3. Hard-refresh the Perchance preview and the GitHub Pages page.

Rollback: revert the commit, or set the three version spots back to
`20261218d` (previous behaviour, previous manifest).

## What changed in this update

### 1. Body parts sorted out of Props (`sprites/manifest.json`)

The 243 dollmaker2 files that used to sit in **Props** were unlabeled artist
pieces — garments, heads, shoes mixed in with wings and bags. Each one was
classified by looking at it (contact sheets, 2026-12-18). Full map:
`props-sorted-map.json` in this folder (filename stem → category), so the
sort is reproducible and fixable piece by piece.

Moved out of Props: **76 heads, 52 tops, 50 bottoms, 19 shoes, 4 bases**
(bare torso/leg skins). **42 true props stayed** (wings, hats, bags, cats,
bells, and 4 pure hairstyle pieces). Blossom `access/` pieces were already
props and did not move.

New repo totals (594 sprites): Bases 43 · Heads & Faces 137 · Tops 142 ·
Bottoms 92 · Shoes 59 · Props 82 · Gallery 39 · Hair 0 (tab removed, below).

The classification is best-effort from thumbnails; a handful of ambiguous
pieces may be off by a tab (e.g. `Cac18` shoes, `Cayon20`, `Delia34`,
`Depi79`). Fix any of them by moving the entry in `sprites/manifest.json`
(and the map) — no code change needed.

### 2. Hair tab removed (`src/dollz-app.js`)

There are no separate hair pieces in the recovered pack (the head pieces
carry their hair with them), so the empty **Hair** tab is gone:

- Deleted the `hair` entry from `CATEGORIES` (the tab bar in
  `src/partials/app.html` never had a Hair button; the empty section under
  "All" is now gone too).
- The slicer's hair slice now lands in **Props** as "Sliced Hair — …"
  (`{ cat: "props", label: "Sliced Hair" }` in `sliceDataURL`).
- The `SPRITE_MANIFEST.hair` array and the manifest's empty `hair: []` are
  harmless leftovers; entries with `cat:"hair"` would still load but have no
  tab. Don't add hair pieces without restoring a tab.
- Props blurb now mentions hairstyle pieces live there.

### 3. Mobile comfort pass (`src/css/dollz.css`, appended section)

Existing dap.js-style touch polish was already in the CSS; this pass adds:

- Tabs bar scrolls horizontally (`overflow-x:auto`, no wrap, nowrap labels)
  instead of squeezing/crushing on narrow screens.
- On coarse pointers: 44px minimum height for buttons/tabs/nudge pad (was
  36px), bigger tab/button padding and type, 16px form text (stops iOS
  focus-zoom), tap-highlight removed on interactive bits.
- On ≤760px screens the sticky stage viewport is
  `height: min(320px, 42vh)` so it leaves more room for the bins.
- **Phone rework: stacked stage + pinned tabs** (blocks marked
  `phone rework` in the CSS; supersedes all earlier phone attempts). At
  ≤760px the layout is a single column: `#stageSection` gets
  `display:contents` so its children stick individually as one compact
  stack — zoom/backdrop bar (48px), canvas (280px, `min-height` trap from
  the base rule neutralized), controls bar — and the tabs bar pins
  *exactly* underneath via `--stageStickH`, which `syncStageStickVar()`
  in `dollz-app.js` measures from those three pieces (ResizeObserver +
  resize). The nudge pad becomes a horizontal strip (▲ ◀ CTR ▶ ▼, 48px
  buttons, spacer spans hidden). Bins flow full-width below
  (`overflow:visible` — the page scrolls, not a trapped inner column;
  note the old `layout-side` rules have higher specificity, hence the
  v4 override block using matching selectors). Verified at 390px:
  bar 0–48, canvas 48–328, controls 328–508, tabs pinned at 508 with a
  real tab button on top (`elementFromPoint`), doll still draggable on
  the pinned canvas 4000px down the page, no horizontal overflow.
  Side-by-side/stacked toggle still applies above 760px.
- Nudge pad tracks resized to match the buttons (44px, 48px on phones):
  the grid was 28×24px while coarse-pointer rules forced 44px buttons, so
  every nudge button overflowed onto its neighbours ("all the nudgers are
  bunched up", 2026-12-18). Verified zero rect overlaps at 360px.

Everything else (drag ghost, alpha hit-testing, Scroll/Drag behaviour from
dap.js) is untouched.

### 4. AI Realize needs a dressed doll (`src/dollz-app.js`, `src/partials/app.html`)

The AI can't produce an image from a naked base, so:

- The AI panel now shows a permanent warning: *"Dress her first: the AI
  can't produce an image from a naked body — add tops, bottoms, shoes or
  props from the bins (or press Starter Doll) before AI Realize."*
- `aiRealizeDoll()` guards with `dollIsDressed()` (any placed sprite whose
  category is not `bases`/`heads`): on a naked doll it opens the panel,
  sets the status to *"She's undressed — the AI can't realize a naked
  base."*, shows the same instruction as a toast, and does **not** call
  `generateText`/`generateImage`.

## Architecture in one breath

- `index.html` (Pages) and `perchance-loader.html` (Perchance panel) both load
  `src/boot.js`, which host-gates (Pages path or `perchance.org/dollz-realm`
  only), injects the viewport meta, loads `src/css/dollz.css`, fetches
  `src/partials/app.html` into `#dollzRoot`, then loads in order:
  `src/safety-filter.js`, `src/dap.js`, `src/dollz-app.js`.
- `src/dollz-app.js` is the whole engine (bins, stage, cleaner, slicer,
  export, screenshot, AI Realize). Sprite lists come from
  `SPRITE_MANIFEST` (8 built-in props drawn on canvases at boot) plus
  `sprites/manifest.json` fetched at load (`MANIFEST_VERSION` cache-busts it).
- Perchance-only bits: `generateText`/`generateImage` imports in `main.pjs`
  power AI Realize; on GitHub Pages that panel simply won't have the plugins.

## Sprite provenance — read before redistributing

- `sprites/dollmaker2/` — surviving GIFs from the original 2002 Dollmaker2
  Girls/Guys makers on thedollzrealm2.com, recovered via Wayback Machine.
  350 page-referenced files were never crawled by the archive and are missing.
- `sprites/blossom-mini/` — curated Blossom mini pieces (sister's site,
  shared with love). **The `/words/` pieces are deliberately excluded — hers
  only. Do not add them.**
- `sprites/handdrawn/` — Sunny Hatley's hand-drawn dollz from the memorial
  post. The footer dedication and credits in the app point at her sister
  Kelly "Sunnie" Hatley, the OG maker behind the original The Dollz Realm.
- These are recovered community fan assets kept together for preservation;
  keep the footer credits intact in any public copy.

## Testing checklist after pushing

- [ ] Perchance preview and Pages page load with no console errors; version
      shows the new manifest counts (Props tab ≈ 82, Heads ≈ 137).
- [ ] No Hair tab; "All" shows no empty Hair section.
- [ ] Drag a sorted piece (e.g. a Depi/Cac head or pants) from its new tab
      onto the stage; tap-to-place still works.
- [ ] Slicer: slice a doll and confirm "Sliced Hair" appears under Props.
- [ ] Phone width (~390px): tabs scroll sideways, buttons are thumb-sized,
      page scrolls freely from the bins, pieces still drag 2D on the stage.
- [ ] Export PNG + Screenshot Stage still download correctly.
- [ ] AI Realize still streams a prompt and paints (Perchance only).

## Known follow-ups (not started)

- Main-domain folders from the 2002 site (Palace, main Dollmaker,
  MiniDollmaker) were inventoried during recovery but never mirrored —
  wholesale mirroring was deliberately skipped ("just enough" pieces).
- The 350 never-crawled Dollmaker2 files can't be recovered from Wayback.
- 283→82: Props now also holds the 40 Blossom accessories; that's intended.
- Ambiguous classifications listed above could be re-checked by eye.


## Update — version 20261218f (2026-12-18)
- Default doll lined up: HeadK y36->40, GirlsTop1 y106->110, GirlsPantsA y150->148 (shirt meets pants, no skin gap). Her signature props now load lined up on her: Hair Bow (236,28), Heart Necklace (238,98), Star Bag (272,160) hanging at her hand. Coordinates verified on the live doll via DollzRealm API screenshots.
- Surprise: built-in props snap to fitted anchors (FITTED_PROP_ANCHORS); recovered props land near her instead of anywhere on stage.
- AI panel: style preset buttons (Classic, Watercolor, Anime Poster, 3D Vinyl Doll, Y2K Magazine, Dreamy Pastel) + free-text custom style box. Style words append to the prompt at Paint time and go through the family-safe filter; the textarea prompt itself is no longer overwritten by the sanitized text.
- Background Maker (in AI panel): describe a scene, pick Portrait/Wide/Square, Make Background paints it with generateImage (people excluded, safety-filtered). Use as Stage Backdrop sets it behind the doll (also included in Screenshot downloads via custom paintBackdrop branch); Download Background saves the PNG. Picking a built-in swatch clears it. Transparent Export PNG unchanged.
- Files changed vs e: src/boot.js, src/dollz-app.js, src/partials/app.html, index.html; loader bumped to ?v=20261218f. Push these four, re-paste the loader, done.


## Update — version 20261218g (2026-12-18, per Next_Update_Step.md)
- REMOVED the AI Background Maker completely (no prompt box, no generateImage for backgrounds, no hidden fallbacks). Replaced with Backdrop Studio: pure 2D canvas scenes (Sunset gradient+sun, Starfield, Polka Dots, Graph Grid, Rainbow stripes, Scanlines) + solid wall-color picker, all drawn by paintScene() on a <canvas> layer behind the doll (z-index 0, pointer-events:none, verified elementFromPoint passes to sprites). Same painter used in paintBackdrop so Screenshot downloads include the backdrop exactly; transparent PNG export unchanged. Built-in stage-bar swatches still work and clear scene selection. AI Realize (doll painting) untouched.
- Staged per new convention in src/waiting-to-update/ (README.txt + 4 changed files mirroring repo paths); ready-to-update overlay and scratch/repo synced. Banner, icons, 7 starter pieces/coords, dap.js untouched. Version bumped f->g (boot, MANIFEST_VERSION, loaders). Push the 4 waiting-to-update files + re-paste loader.
