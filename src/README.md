# The Dollz Realm — Phase 1 Engine

A single-file 2001-style drag-and-drop pixel doll maker (`index.html`, no external
dependencies) plus a locally hosted recovered sprite pack under `sprites/`.
The stage is sticky at the top (min-height 320px) while categorized bins scroll
below. Pointer Events power drag-from-bin, tap-to-place, on-stage dragging,
alpha-aware clicking (transparent pixels click through), 1px nudges (buttons +
arrow keys, Shift = 10px), Bring Forward / Send Backward, Remove (plus
double-click / double-tap / Delete), Clear + Undo, zoom / Fit / Full Screen,
four backdrops (White, Checkerboard, Bedroom, Locker Room), and transparent
PNG export flattened in layer order with smoothing off.

## Sprite sources (all mirrored locally — zero hotlinks at runtime)

`index.html` tries to fetch `sprites/manifest.json` at boot. If present, its
entries are added to the bins (dead files hide themselves via the onerror
filter). If absent, only the built-in prop set (drawn pixel-by-pixel in JS at
boot: bow, shades, teddy, bag, wand, cat ears, necklace, baby dragon) is
available. The old generated chibi starter doll (bases/heads/hair/clothes
painters) was removed entirely at the creator's request — it flashed in on
load and was immediately swapped out for the authentic doll, which read as a
bug. Every doll piece now comes from the recovered pack.

- `sprites/dollmaker2/` — surviving GIFs from the original 2002 Dollmaker2
  Girls/Guys makers on thedollzrealm2.com, recovered via Wayback Machine CDX
  captures (mostly the March 2002 crawl). 350 of the 1,477 page-referenced
  files were never crawled by the archive and remain missing.
- `sprites/blossom-mini/` — curated pieces from the community-shared Blossom
  mini dollmaker (body/head/tops/ps/access folders + sample dolls).
  The `/words/` pieces are excluded at the family's request (hers only).
- `sprites/handdrawn/` — Sunny Hatley's hand-drawn dollz from the 2000–2020
  memorial post on thedollzrealm.blogspot.com.

Manifest entries carry real dimensions read from each GIF header and a
per-source `dispScale` (recovered pieces display at 2x, built-ins at 3x).

## Default doll

On load (when the recovered pack is present) the stage dresses itself with
real 2002 pieces — BodyB + HeadK + GirlsTop1 + GirlsPantsA — hand-aligned.
The "Dress Starter Doll" button re-applies that look. "Surprise Look" dresses
the same authentic doll plus one random built-in prop.

## Tools in the page

- **Dead-link cleaner** — probes every registered sprite, hides proven-dead
  entries from the bins, and downloads a clean JSON manifest of the survivors.
- **Full-body slicer** — pick a finished doll GIF/PNG; it is read locally in
  the browser (never uploaded), scaled to the 56x72 frame, and cut into
  Base / Head / Hair (face window cleared; lands in Props — there is no Hair
  tab) / Top / Bottom / Shoes layers that land in the bins.

## GitHub handoff (`ready-to-update/`)

The engine now lives in the GitHub repo `youmakesi/dollz-realm` (Perchance
`index.html` is a one-line loader for `src/boot.js` there). This folder's
`src/` holds the sprites; `ready-to-update/` holds a ready-to-push overlay
(patched boot/app/css + resorted manifest + `HANDOFF.md`) mirroring the repo
layout. As of 2026-12-18 the 243 dollmaker2 artist pieces formerly lumped in
Props were visually classified and sorted (76 heads, 52 tops, 50 bottoms,
19 shoes, 4 bases; 42 true props stayed) — map in
`ready-to-update/props-sorted-map.json`, applied to both this folder's
manifest and the overlay's repo manifest.

## Dedication

Dedicated to Kelly "Sunny" Hatley, the OG dollz maker behind the original
The Dollz Realm. Gone but not forgotten. Credits at the bottom of the page
link Blossom, the memorial post, the Wayback Machine, and KLK Pawz.

## Docs / debrief

`docs/debrief.md` is the active debrief (sinfinite-style: `docs/archive/debrief_archive.md` for retired dumps, `docs/howto_debrief.txt` for the protocol). Read it before changing engine behavior; keep the `partials/app.html -> ★ How to Play` drawer in sync with it.
