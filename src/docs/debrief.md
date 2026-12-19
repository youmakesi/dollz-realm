# Debrief (active)

Rule: every code location reads `file.js -> symbolName()`. No line numbers, no L-markers.
Retired verbatim dumps live in `debrief_archive.md` (do not edit). Cap: this file stays under 30720 bytes; overflow moves resolved notes to the archive.
Wrap-up protocol: on user `Wrap up & debrief` (or `Sync docs & debrief`), run 4 steps before concluding — (1) live-verify (`page_refresh`, zero console/syntax errors, starter doll + tabs clean); (2) sync the on-page `partials/app.html -> ★ How to Play` drawer to changed names/workflows; (3) append the verified summary here (cap 30720 bytes, archive resolved notes first); (4) rewrite `scratch/CURRENT_TASK.md` with the verified baseline + next phase.

## System Overview & Data Flow

Bridge/host gate: `index.html` (Perchance panel) and the repo `index.html` are one-line loaders for `boot.js -> VERSION`. `boot.js -> checkHost()` only boots on GitHub Pages (path under the repo) or the Perchance slugs `dollz-realm` / `dollz`, so forks/embeds that change the host show nothing instead of a broken clone. `boot.js -> mount()` fetches `css/dollz.css`, injects `partials/app.html`, then `boot.js -> loadScripts()` loads `safety-filter.js`, `dap.js`, `dollz-app.js` in order with the `?v=VERSION` cache-buster from `boot.js -> u()`. Engine code ships from GitHub (`youmakesi/dollz-realm`); the Perchance `src/` tree holds sprites, `src/README.md`, and this docs folder only.

Stage/engine: `dollz-app.js -> dressRecovered()` places the exact starter doll on load (placement order = layer order via `dollz-app.js -> applyLayers()`, z-index = array index). `dollz-app.js -> addFittedProp()` places top/pants/props at absolute owner-reading coords; body/head go through the centered `place()` path inside `dollz-app.js -> dressRecovered()`. Dragging is `dap.js -> createStageDragger()` (plain grab = that piece only; Shift = group; double-tap gathers via `dollz-app.js -> gatherHit()` / `dollz-app.js -> gatherToCenter()`), bin drags/taps are `dap.js -> createBinDragger()`. Nudge/layer/undo ride `dollz-app.js -> nudge()`, `dollz-app.js -> pushUndo()`, `dollz-app.js -> restoreSnapshot()`. Bins render from the manifest via `dollz-app.js -> renderBins()` with counts from `dollz-app.js -> updateTabCounts()` / `dollz-app.js -> manifestCounts()`; manifest loads in `dollz-app.js -> loadRecoveredManifest()` through `dollz-app.js -> assetUrl()`.

Backdrop + export: `dollz-app.js -> paintScene()` paints the six 2D scenes (sunset/stars/dots/grid/rainbow/scanlines) on the backdrop canvas; `dollz-app.js -> setBackdrop()` switches scenes/colors; AI backgrounds enter through `dollz-app.js -> drawCustomBackdrop()` (cover-fit of the generated image). `dollz-app.js -> paintBackdrop()` is the shared painter, so `dollz-app.js -> screenshotCanvas()` (WYSIWYG) and `dollz-app.js -> exportDollPNG()` (transparent) include exactly what the stage shows.

AI flows (Perchance-only, gated on `root.generateText` / `root.generateImage`): `dollz-app.js -> aiRealizeDoll()` screenshots the doll (backdrop included when a non-white backdrop is active), `root.generateText` vision-writes the painting prompt into the textarea, then `dollz-app.js -> aiPaintFromPrompt()` paints it. Every prompt passes `safety-filter.js -> sanitizePrompt()` (`window.DollzSafety.sanitizePrompt`) first. `dollz-app.js -> dollIsDressed()` is the dress guard: a naked base/head-only doll gets a warning and zero AI calls. `dollz-app.js -> aiMakeBackground()` makes the empty-scenery background once at selection, stores `aiBackdropScene`, and later Realize runs append that scene text so the painting reuses the same background instead of generating a second different one. `dollz-app.js -> ensureAiOverlay()` / `dollz-app.js -> showAiOverlay()` / `dollz-app.js -> hideAiOverlay()` show the blocking "please wait" pill over the stage during all three AI flows.

Dev tools (collapsed inside `partials/app.html -> Dev Tools (Sprite Slicer & Manifest Cleaner)`): `dollz-app.js -> probeAllEntries()` / `dollz-app.js -> buildCleanManifest()` probe every manifest sprite and download a clean JSON with dead hotlinks hidden (`dollz-app.js -> guardImg()` also hides dead cards live). `dollz-app.js -> sliceDataURL()` slices an uploaded doll sheet into base/head/hair/top/bottom/shoes entries (hair slice lands in Props — no Hair tab exists).

Phone layout: at ≤760px the stage bar, viewport, and first control bar stick as one stack; the tabs bar pins under them via the CSS var synced in `dollz-app.js -> syncStageStickVar()`. Focused text inputs get `scrollMarginBottom` + smooth center-scroll (and `visualViewport` re-centering) so the on-screen keyboard never covers what is being typed.

## Architectural Decisions & Origin

Bridged deployment (owner's repo on GitHub Pages, Perchance panel = loader): keeps the big sprite/engine payload out of Perchance `src/` quota and makes updates a git push + loader version bump. Consequence: live changes only appear after the owner pushes to `main` AND the Perchance loader `?v=` matches `boot.js -> VERSION`; verifying "did my edit land?" means checking the published loader string, not the workspace.

Authentic recovered sprites only for the doll: `dollz-app.js -> dressRecovered()` (BodyB + HeadK + GirlsTop1 + GirlsPantsA + bow/necklace/bag) replaced the generated chibi starter at the owner's request ("generated isn't dollz"). Sprite pack provenance: dollmaker2 from the Wayback 2002 crawl (350 referenced files were never crawled and stay missing), curated blossom-mini pieces, 29 handdrawn Sunny dolls. Blossom `/words/` pieces are excluded at the family's request (hers only) and must never be re-added. Footer dedication/credits (Kelly "Sunnie" Hatley, Blossom, blogspot memorial, Wayback 2002, `perchance.org/klk-pawz`) are load-bearing — keep intact.

Starter coords are owner-dictated HUD readings, baked absolute: GirlsTop1 (243,94), GirlsPantsA (245,160), Hair Bow (230,27), Heart Necklace (227,90), Star Bag (230,139); BodyB (231,94) / HeadK (230,40) via centered `place()`. Do not "re-align" by eye — re-read the HUD.

Safety by construction on every AI path: prompts sanitize through `safety-filter.js -> sanitizePrompt()` (attire clause forced), the doll dress guard in `dollz-app.js -> dollIsDressed()` blocks naked-base generation with zero AI spend, and `dollz-app.js -> aiMakeBackground()` hard-prepends "empty uninhabited background scene only…" plus a strengthened negative list (people/dolls/characters/portraits) so even a vague user prompt cannot put a person into the scenery. The background is generated once; Realize reuses `aiBackdropScene` instead of rolling a second background.

Staging convention: `src/ready-to-update/` is the ONLY update staging folder (mirrors repo-root paths; owner pushes its contents to GitHub). `src/waiting-to-update/` was retired by the owner for uniformity — do not recreate files there. Current repo manifest counts: All 594, Bases 43, Heads 137, Tops 142, Bottoms 92, Shoes 59, Props 82, Gallery 39 (workspace Perchance manifest has 51 bases / 602 total — pre-existing divergence, untouched).

## Rejected Alternatives (Do Not Repeat)

Generated/canvas-painted starter doll (chibi painters `makeBase`…`makeShoesBoots` + auto-dress): popped in/out and read as "not dollz" — deleted entirely; only the 8 built-in prop painters (`dollz-app.js -> makePropBow()` … `makePropDragon()`) remain, and Starter = `dollz-app.js -> dressRecovered()` only.

Phone layouts tried and reverted: (a) sticky stage over static bins (tabs scrolled away), (b) sticky-stage-plus-pinned-tabs stack (tabs crushed by flex `min-height:auto`), (c) side-by-side stage + 172px bins column (stage crushed to ~150px, props unreadable), (d) generic sticky tabs under layered CSS (specificity traps — older layout-side rules outranked later generic ones, and the base `#stageViewportWrap` min-height beat smaller heights). Final form is the ≤760px sticky stack described in System Overview; do not reintroduce side-by-side bins on phones.

Removing the AI Background Maker wholesale (v`20261218g`, per an external spec): owner overrode it the same day ("I want an AI background maker for the background of the canvas") — it is back inside the visible Backdrop Studio row, hardened with the empty-scenery prepend. Do not remove it again without the owner saying so.

Sticky-group dragging (every placed piece grouped after gather, plain grab moved the whole doll): reverted — plain grab drags only that piece; group moves need Shift-drag, double-tap gather, or the Gather button (`dollz-app.js -> gatherSelectionToCenter()`).

Exhaustive sprite mirroring (1000+ files): owner scoped recovery to "just enough" — 602 workspace / 594 repo sprites. Remaining main-domain folders are inventoried in scratch CDX lists if a bigger pack is ever wanted; do not mirror wholesale unasked.

## Fragile Areas & Next Handoff

`dap.js -> createStageDragger()` keeps a drag `active` until pointerup lands on the stage element; real pointers use `setPointerCapture` so this cannot trigger in normal use, but a synthetic off-stage release leaked `active` in testing and blocked later drags. `pointercancel` is handled. If drags ever "stick" after a cancel, check the dragger's cleanup path first.

Version strings must move together: `boot.js -> VERSION`, `dollz-app.js -> MANIFEST_VERSION`, both loaders (`index.html`, `perchance-loader.html`), or visitors cache-mix old/new parts. The CSS header comment still names an old version — cosmetic only.

`partials/app.html -> ★ How to Play` drawer is the user tutorial source of truth for behavior; update it in the same change as any workflow/name change (Dev Tools cleaner/slicer live in its nested collapsed `<details>` — keep IDs stable).

Publish checklist for any future version: stage in `src/ready-to-update/` (only), owner pushes to `main`, re-paste `perchance-loader.html` into the Perchance HTML panel + Save, then verify live (loader `?v=`, `DOLLZ_REALM_VERSION`, starter coords, tab counts, fresh screenshot). "No Save button" confusion is resolved: Save is editor-side and was already done for `i`.

FINAL ITERATION BASELINE (2026-12-18, v`20261218i` LIVE): owner pushed commit `4db8b5c` ("Sync ready-to-update (v20261218i)") to `origin/main`; GitHub Pages boot/app/partials/css/manifest verified byte-identical to the staging overlay, and the published generator serves loader `?v=20261218i`. Verified live this debrief run: `page_refresh` clean (zero console/syntax errors), version `20261218i`, starter exact (body 231,94; head 230,40; top 243,94; pants 245,160; bow 230,27; necklace 227,90; bag 230,139), tabs All594/Bases43/Heads137/Tops142/Bottoms92/Shoes59/Props82/Gallery39, Backdrop Studio + `bgMakeBtn` visible, How to Play + collapsed Dev Tools present. `i` fixes verified earlier live with a stubbed `generateImage`: AI overlay shows/hides correctly in all three flows, vague background prompt ("ok") yields the exact empty-scenery prepend + strengthened negatives, backdrop applies, inputs carry keyboard scroll margin. No code changes in this debrief run (docs only); tutorial drawer needed no sync (no behavior changed).


## v20261219a (2026-12-18)

Allowlisted `/dollz` alongside `/dollz-realm` in the host gate (`boot.js` SLUGS array). VERSION / MANIFEST_VERSION / both loaders bumped to `20261219a`. No other engine changes. Documentation added from workspace debrief.
