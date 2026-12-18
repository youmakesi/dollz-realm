# The Dollz Realm

A 2000s-style drag-and-drop pixel doll maker revived with **dap.js** ("Drag A Prop, Drop A Prop"), **602 recovered pixel sprites** (including all **29 hand-drawn dolls** by Kellie "Sunnie" Hatley), a family-safe banned-words filter, and a responsive side-by-side workspace inspired by KLK Pawz.

## Architecture
- index.html — Standalone GitHub Pages entry point (https://youmakesi.github.io/dollz-realm/).
- perchance-loader.html — One-line thin reverse loader for perchance.org/dollz-realm.
- src/boot.js — Host-gated loader (VERSION = "20261218a").
- src/dap.js — Pointer Events + setPointerCapture + requestAnimationFrame + translate3d touch/mouse drag engine with touch-action: pan-y bin scrolling.
- src/safety-filter.js — Banned-words NSFW filter (ported from Sinfinite / Parrot Mode) that gates AI Realize prompts inside Perchance and enforces modest, family-safe attire. On standalone GitHub Pages, Perchance AI image generation is hidden so the page stays 100% Google Play safe.
- sprites/ — All 602 untouched pixel sprite GIFs (dollmaker2/, blossom-mini/, handdrawn/) + sprites/manifest.json.

## Dedication
Dedicated to **Kellie "Sunnie" Hatley** (North Carolina) — the OG dollz maker behind the original The Dollz Realm, created around 2000 with Shane ("Shane The Pain"). Gone but not forgotten.
