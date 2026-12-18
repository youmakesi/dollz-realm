"use strict";
/* =====================================================================
   THE DOLLZ REALM — Phase 1 engine
   Single-file drag-and-drop pixel doll maker.
   The built-in props are drawn pixel-by-pixel on tiny canvases at boot
   and turned into PNG data URIs. (The old generated starter doll was removed
   outright at the creator’s request — every doll piece now comes from the
   recovered pack in src/sprites/.)
   To wire in real folders later, push entries into SPRITE_MANIFEST
   (see the comment above its definition) — dead links auto-hide.
   ===================================================================== */

var STAGE_W = 520, STAGE_H = 340;   /* logical stage size, displayed px */
var BASE_SCALE = 3;                 /* built-in props are shown at 3x */
var EXPORT_SCALE = 2;               /* export canvas = stage * EXPORT_SCALE */
var OUTLINE = "#1b1016";

/* ---------------- pixel canvas helper ---------------- */
function pointInPoly(pts, x, y) {
  var inside = false;
  for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    var xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    var hit = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
    if (hit) inside = !inside;
  }
  return inside;
}
function Pix(w, h) { this.w = w; this.h = h; this.c = document.createElement("canvas"); this.c.width = w; this.c.height = h; this.x = this.c.getContext("2d"); this.x.imageSmoothingEnabled = false; }
Pix.prototype.R = function (x, y, w, h, col) { this.x.fillStyle = col; this.x.fillRect(x, y, w, h); };
Pix.prototype.P = function (x, y, col) { this.x.fillStyle = col; this.x.fillRect(x, y, 1, 1); };
Pix.prototype.outlineRect = function (x, y, w, h, col) { this.R(x - 1, y - 1, w + 2, h + 2, OUTLINE); this.R(x, y, w, h, col); };
Pix.prototype.ellipse = function (cx, cy, rx, ry, col) {
  var ctx = this.x; ctx.fillStyle = col;
  var x0 = Math.max(0, Math.floor(cx - rx - 1)), x1 = Math.min(this.w - 1, Math.ceil(cx + rx + 1));
  var y0 = Math.max(0, Math.floor(cy - ry - 1)), y1 = Math.min(this.h - 1, Math.ceil(cy + ry + 1));
  for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
    var dx = (x + .5 - cx) / (rx + .5), dy = (y + .5 - cy) / (ry + .5);
    if (dx * dx + dy * dy <= 1) ctx.fillRect(x, y, 1, 1);
  }
};
Pix.prototype.ellipseOut = function (cx, cy, rx, ry, col) { this.ellipse(cx, cy, rx + 1, ry + 1, OUTLINE); this.ellipse(cx, cy, rx, ry, col); };
Pix.prototype.clearEllipse = function (cx, cy, rx, ry) {
  var ctx = this.x; ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = "#000";
  var x0 = Math.max(0, Math.floor(cx - rx - 1)), x1 = Math.min(this.w - 1, Math.ceil(cx + rx + 1));
  var y0 = Math.max(0, Math.floor(cy - ry - 1)), y1 = Math.min(this.h - 1, Math.ceil(cy + ry + 1));
  for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
    var dx = (x + .5 - cx) / (rx + .5), dy = (y + .5 - cy) / (ry + .5);
    if (dx * dx + dy * dy <= 1) ctx.fillRect(x, y, 1, 1);
  }
  ctx.restore();
};
Pix.prototype.line = function (x1, y1, x2, y2, half, col) {
  var ctx = this.x; ctx.fillStyle = col;
  var x0 = Math.max(0, Math.floor(Math.min(x1, x2) - half - 1)), x1b = Math.min(this.w - 1, Math.ceil(Math.max(x1, x2) + half + 1));
  var y0 = Math.max(0, Math.floor(Math.min(y1, y2) - half - 1)), y1b = Math.min(this.h - 1, Math.ceil(Math.max(y1, y2) + half + 1));
  var vx = x2 - x1, vy = y2 - y1, len2 = vx * vx + vy * vy || 1;
  for (var y = y0; y <= y1b; y++) for (var x = x0; x <= x1b; x++) {
    var t = ((x - x1) * vx + (y - y1) * vy) / len2; t = Math.max(0, Math.min(1, t));
    var px = x1 + t * vx, py = y1 + t * vy;
    if ((x - px) * (x - px) + (y - py) * (y - py) <= half * half) ctx.fillRect(x, y, 1, 1);
  }
};
Pix.prototype.poly = function (pts, fill, outlineCol) {
  var ctx = this.x, oc = outlineCol || OUTLINE;
  var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  pts.forEach(function (pt) { minX = Math.min(minX, pt[0]); maxX = Math.max(maxX, pt[0]); minY = Math.min(minY, pt[1]); maxY = Math.max(maxY, pt[1]); });
  minX = Math.max(0, Math.floor(minX) - 1); maxX = Math.min(this.w - 1, Math.ceil(maxX) + 1);
  minY = Math.max(0, Math.floor(minY) - 1); maxY = Math.min(this.h - 1, Math.ceil(maxY) + 1);
  for (var y = minY; y <= maxY; y++) for (var x = minX; x <= maxX; x++) {
    if (!pointInPoly(pts, x + .5, y + .5)) continue;
    var edge = !pointInPoly(pts, x - .5, y + .5) || !pointInPoly(pts, x + 1.5, y + .5) ||
               !pointInPoly(pts, x + .5, y - .5) || !pointInPoly(pts, x + .5, y + 1.5);
    ctx.fillStyle = edge ? oc : fill; ctx.fillRect(x, y, 1, 1);
  }
};
function starPts(cx, cy, rO, rI) {
  var pts = [];
  for (var i = 0; i < 10; i++) {
    var r = i % 2 === 0 ? rO : rI, a = -Math.PI / 2 + i * Math.PI / 5;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}
function sparkle(p, cx, cy, col) {
  p.P(cx, cy, col); p.P(cx - 1, cy, col); p.P(cx + 1, cy, col); p.P(cx, cy - 1, col); p.P(cx, cy + 1, col);
  p.P(cx - 2, cy - 2, col); p.P(cx + 2, cy - 2, col);
}

/* ---------------- props (small varied frames) ---------------- */
function makePropBow() {
  var p = new Pix(24, 14);
  p.poly([[10, 7], [2, 2], [2, 12]], "#e01e4f");
  p.poly([[14, 7], [22, 2], [22, 12]], "#e01e4f");
  p.ellipseOut(12, 7, 3, 3, "#ff2e63");
  p.P(6, 5, "#ffb9d9"); p.P(18, 5, "#ffb9d9"); p.P(11, 6, "#ffffff"); p.P(6, 9, "#ffffff"); p.P(18, 9, "#ffffff");
  return p.c;
}
function makePropShades() {
  var p = new Pix(32, 12);
  p.line(0, 2, 4, 4, 1, OUTLINE); p.line(28, 2, 12, 4, 1, OUTLINE);
  p.outlineRect(2, 4, 11, 7, "#ff8fb5");
  p.outlineRect(19, 4, 11, 7, "#ff8fb5");
  p.P(4, 6, "#ffffff"); p.P(5, 7, "#ffffff"); p.P(21, 6, "#ffffff"); p.P(22, 7, "#ffffff");
  return p.c;
}
function makePropTeddy() {
  var brown = "#b07a45", dark = "#8a5a33", tan = "#eec39a";
  var p = new Pix(26, 30);
  p.ellipseOut(6, 6, 4, 4, brown); p.ellipseOut(20, 6, 4, 4, brown);
  p.ellipse(6, 6, 2, 2, tan); p.ellipse(20, 6, 2, 2, tan);
  p.ellipseOut(13, 10, 8, 7, brown);
  p.ellipseOut(13, 21, 7, 8, brown);
  p.ellipse(13, 22, 4, 5, tan);
  p.ellipse(13, 13, 4, 3, tan);
  p.ellipseOut(5, 18, 3, 4, brown); p.ellipseOut(21, 18, 3, 4, brown);
  p.ellipseOut(7, 28, 4, 2, brown); p.ellipseOut(19, 28, 4, 2, brown);
  p.P(10, 9, OUTLINE); p.P(16, 9, OUTLINE);
  p.P(13, 12, dark); p.line(11, 14, 15, 14, 0.6, dark);
  return p.c;
}
function makePropBag() {
  var p = new Pix(26, 24);
  p.line(7, 8, 9, 2, 1.2, OUTLINE); p.line(9, 2, 17, 2, 1.2, OUTLINE); p.line(17, 2, 19, 8, 1.2, OUTLINE);
  p.line(7, 8, 9, 2, 0.6, "#ffd23e"); p.line(9, 2, 17, 2, 0.6, "#ffd23e"); p.line(17, 2, 19, 8, 0.6, "#ffd23e");
  p.poly([[4, 8], [22, 8], [21, 21], [5, 21]], "#ff5fa2");
  p.poly([[4, 8], [22, 8], [22, 13], [4, 13]], "#e83e8c");
  p.poly(starPts(13, 17, 4, 1.8), "#fff36b");
  p.P(12, 14, "#ffffff"); p.P(20, 19, "#ffb9d9");
  return p.c;
}
function makePropWand() {
  var p = new Pix(24, 30);
  p.line(5, 27, 13, 16, 1.8, OUTLINE); p.line(5, 27, 13, 16, 0.9, "#b07a45");
  p.poly(starPts(15, 10, 8, 3.6), "#ffd23e");
  p.ellipse(15, 10, 2, 2, "#ff5fa2");
  sparkle(p, 6, 6, "#ff5fa2"); sparkle(p, 22, 16, "#7fd4ff");
  return p.c;
}
function makePropCatEars() {
  var p = new Pix(32, 18);
  p.line(3, 13, 13, 16, 2, OUTLINE); p.line(13, 16, 29, 13, 2, OUTLINE);
  p.line(3, 13, 13, 16, 1, "#ff5fa2"); p.line(13, 16, 29, 13, 1, "#ff5fa2");
  p.poly([[5, 12], [6, 2], [12, 8]], "#ff5fa2");
  p.poly([[20, 8], [26, 2], [27, 12]], "#ff5fa2");
  p.poly([[7, 10], [7, 5], [10, 8]], "#ffb9d9");
  p.poly([[22, 8], [25, 5], [25, 10]], "#ffb9d9");
  return p.c;
}
function makePropDragon() {
  var p = new Pix(38, 32);
  var body = "#7ed321", dark = "#4e9a1f", lite = "#c6f59a", belly = "#f7ffd2";
  /* wings behind */
  p.poly([[8, 8], [0, 2], [2, 6], [0, 8], [4, 12], [9, 13]], "#ff9ec7");
  p.poly([[30, 8], [38, 2], [36, 6], [38, 8], [34, 12], [29, 13]], "#ff9ec7");
  /* tail */
  p.line(24, 24, 34, 28, 2.4, OUTLINE); p.line(24, 24, 34, 28, 1.3, body);
  p.poly(starPts(35, 28, 3.5, 1.6), "#ff2e63");
  /* body + belly */
  p.ellipseOut(19, 20, 9, 8, body);
  p.ellipse(19, 22, 5, 5, belly);
  p.P(16, 20, dark); p.P(19, 24, dark); p.P(22, 20, dark);
  /* legs + feet */
  p.poly([[12, 26], [16, 26], [16, 30], [11, 30]], dark);
  p.poly([[22, 26], [26, 26], [27, 30], [22, 30]], dark);
  /* head */
  p.ellipseOut(19, 10, 9, 7, body);
  p.ellipse(19, 13, 5, 3, belly);
  /* horns + ear fins */
  p.poly([[12, 5], [10, 0], [15, 3]], "#ffd23e");
  p.poly([[26, 5], [28, 0], [23, 3]], "#ffd23e");
  p.poly([[10, 9], [5, 7], [9, 13]], "#ff9ec7");
  p.poly([[28, 9], [33, 7], [29, 13]], "#ff9ec7");
  /* snout spikes */
  p.P(17, 15, dark); p.P(20, 15, dark);
  /* eyes */
  p.ellipse(15, 9, 2, 3, OUTLINE); p.ellipse(15, 9, 1, 2, "#ffffff"); p.P(15, 8, OUTLINE);
  p.ellipse(23, 9, 2, 3, OUTLINE); p.ellipse(23, 9, 1, 2, "#ffffff"); p.P(23, 8, OUTLINE);
  p.P(14, 13, "#ffa4b8"); p.P(24, 13, "#ffa4b8");
  /* back spikes */
  p.poly([[17, 3], [19, 0], [21, 3]], "#ff2e63");
  return p.c;
}
function makePropNecklace() {
  var p = new Pix(22, 20);
  var gold = "#e8a91c";
  for (var i = 0; i <= 10; i++) {
    var a = Math.PI * (i / 10);
    var x = Math.round(11 + Math.cos(a) * 8), y = Math.round(2 + Math.sin(a) * 8);
    p.P(x, y, gold); p.P(x, y + 1, gold);
  }
  p.poly([[8, 12], [14, 12], [13, 16], [11, 18], [9, 16]], "#ff4f9a");
  p.P(10, 13, "#ffffff");
  return p.c;
}

/* ---------------- build the built-in sprite set ---------------- */
var ENTRY_BY_ID = {};
function registerSprite(id, cat, name, canvas) {
  var entry = { id: id, cat: cat, name: name, src: canvas.toDataURL("image/png"), w: canvas.width, h: canvas.height };
  ENTRY_BY_ID[id] = entry;
  return entry;
}
registerSprite("prop-bow", "props", "Hair Bow", makePropBow());
registerSprite("prop-shades", "props", "Heart Shades", makePropShades());
registerSprite("prop-teddy", "props", "Teddy Bear", makePropTeddy());
registerSprite("prop-bag", "props", "Star Bag", makePropBag());
registerSprite("prop-wand", "props", "Star Wand", makePropWand());
registerSprite("prop-catears", "props", "Cat Ears", makePropCatEars());
registerSprite("prop-necklace", "props", "Heart Necklace", makePropNecklace());
registerSprite("prop-dragon", "props", "Baby Dragon", makePropDragon());

/* =====================================================================
   SPRITE_MANIFEST — the one place sprites are loaded from.
   Grouped by category. To wire in a real folder on your host, push
   entries like this into any category array (uncommented example):
     SPRITE_MANIFEST.props.push({ id:"prop-neon", cat:"props",
        name:"Neon Prop", src:"sprites/props/neon.png", w:56, h:72 });
   Every <img> created from the manifest gets an onerror handler that
   hides the element immediately, so dead hotlinks never show icons.
   ===================================================================== */
var SPRITE_MANIFEST = { bases: [], heads: [], hair: [], tops: [], bottoms: [], shoes: [], props: [], gallery: [] };
/* Built-in placeholder props are no longer added to the bins: the real recovered sprites fill them. */
function pushManifestSprite(entry) {
  if (!SPRITE_MANIFEST[entry.cat]) SPRITE_MANIFEST[entry.cat] = [];
  SPRITE_MANIFEST[entry.cat].push(entry);
  ENTRY_BY_ID[entry.id] = entry;
  return entry;
}

var CATEGORIES = [
  { key: "bases",   title: "Bases",         blurb: "The doll underneath everything — drop one down first, then heads and clothes go on top." },
  { key: "heads",   title: "Heads & Faces", blurb: "Big expressive eyes, 2001 style. Heads sit right on the base neck." },
  { key: "tops",    title: "Tops & Torsos", blurb: "Tees, hoodies and crop tops. Sleeves cover the base arms." },
  { key: "bottoms", title: "Bottoms",       blurb: "Skirts and denim for the lower half." },
  { key: "shoes",   title: "Shoes",         blurb: "On the feet at the very bottom of the base frame." },
  { key: "props",   title: "Props",         blurb: "Bows, shades, bags, wings, hats and pure hairstyle pieces (there is no separate Hair tab). Scatter freely — no rules here." },
  { key: "gallery", title: "Recovered Gallery Dolls", blurb: "Finished dolls recovered from the old Palace, Girls and HandDrawn folders. Drag one whole, or slice it into layers with the slicer below." }
];

/* ---------------- DOM refs ---------------- */
function $(id) { return document.getElementById(id); }
var stageSectionEl = $("stageSection"), stageInnerEl = $("stageInner"), stageSizerEl = $("stageSizer"),
    stageViewportEl = $("stageViewportWrap"), emptyHintEl = $("emptyHint"),
    selectedInfoEl = $("selectedInfoEl"), layerCountEl = $("layerCountEl"), zoomLabelEl = $("zoomLabelEl"),
    dragGhostEl = $("dragGhost"), dragGhostImgEl = $("dragGhostImg"), toastEl = $("toastEl"),
    undoBtnEl = $("undoBtn");

/* ---------------- toast ---------------- */
var toastTimer = null;
function toast(msg) {
  toastEl.textContent = msg; toastEl.style.display = "block";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { toastEl.style.display = "none"; }, 2300);
}

/* ---------------- broken-link guard ----------------
   Every sprite <img> (bins, stage, ghost) gets this same handler:
   on error the element hides itself instantly — no broken icon. */
function guardImg(img, hideEl, entry) {
  img.addEventListener("load", function () {
    if (entry && !entry.naturalW && img.naturalWidth) { entry.naturalW = img.naturalWidth; entry.naturalH = img.naturalHeight; }
    if (entry) entry._loadState = "ok";
  });
  img.addEventListener("error", function () {
    /* one retry for a transient network hiccup (e.g. a 503) before hiding a real sprite */
    if (!img._retried && img.src.indexOf("data:") !== 0) {
      img._retried = true;
      var again = img.src;
      setTimeout(function () { img.src = again + (again.indexOf("?") === -1 ? "?" : "&") + "r=1"; }, 800);
      return;
    }
    if (entry) entry._loadState = "dead";
    if (hideEl) hideEl.style.display = "none";
    img.style.display = "none";
  });
}

/* ---------------- alpha hit-testing (click through transparent pixels) ---------------- */
var alphaCache = {}; /* src -> {w,h,data} or false */
function loadAlpha(entry) {
  if (alphaCache[entry.src] !== undefined) return;
  alphaCache[entry.src] = null;
  var img = new Image();
  if (entry.src.indexOf("data:") !== 0) { try { img.crossOrigin = "anonymous"; } catch (e) {} }
  img.onload = function () {
    entry._loadState = "ok";
    try {
      var c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight;
      var ctx = c.getContext("2d"); ctx.drawImage(img, 0, 0);
      var data = ctx.getImageData(0, 0, c.width, c.height).data;
      alphaCache[entry.src] = { w: c.width, h: c.height, data: data };
      if (!entry.naturalW) { entry.naturalW = c.width; entry.naturalH = c.height; }
    } catch (e) { alphaCache[entry.src] = false; }
  };
  img.onerror = function () { entry._loadState = "dead"; alphaCache[entry.src] = false; };
  img.src = entry.src;
}
function alphaHit(entry, lx, ly) {
  /* lx, ly are offsets inside the displayed sprite box */
  var a = alphaCache[entry.src];
  var dispW = entry.w * BASE_SCALE, dispH = entry.h * BASE_SCALE;
  if (!a) return lx >= 0 && ly >= 0 && lx < dispW && ly < dispH; /* fallback: bounding box */
  var px = Math.floor(lx / dispW * a.w), py = Math.floor(ly / dispH * a.h);
  if (px < 0 || py < 0 || px >= a.w || py >= a.h) return false;
  return a.data[(py * a.w + px) * 4 + 3] > 12;
}

/* ---------------- placed-sprite state ---------------- */
var placed = [];        /* order = stacking order, last is on top */
var selectedUid = null;
var groupUids = [];
var nextUid = 1;
var cascadeN = 0;
var undoStack = [];

function entryDispW(e) { return e.w * (e.dispScale || BASE_SCALE); }
function entryDispH(e) { return e.h * (e.dispScale || BASE_SCALE); }
function clampPos(p) {
  var e = p.entry, w = entryDispW(e), h = entryDispH(e);
  p.x = Math.max(-w + 16, Math.min(STAGE_W - 16, Math.round(p.x)));
  p.y = Math.max(-h + 16, Math.min(STAGE_H - 16, Math.round(p.y)));
}
function snapshot() {
  return placed.map(function (p) { return { id: p.entry.id, x: p.x, y: p.y }; });
}
function pushUndo() {
  undoStack.push(snapshot());
  if (undoStack.length > 30) undoStack.shift();
  syncUndoBtn();
}
function syncUndoBtn() { undoBtnEl.disabled = undoStack.length === 0; }
function restoreSnapshot(snap) {
  placed.forEach(function (p) { p.el.remove(); });
  placed = []; selectedUid = null; groupUids = [];
  snap.forEach(function (s) {
    var e = ENTRY_BY_ID[s.id];
    if (e) addPlaced(e, s.x, s.y, false);
  });
  applyLayers(); updateChrome();
}
function applyLayers() {
  placed.forEach(function (p, i) {
    p.el.style.zIndex = i + 1;
    p.el.classList.toggle("selected", p.uid === selectedUid);
    p.el.classList.toggle("in-group", p.uid !== selectedUid && groupUids.indexOf(p.uid) >= 0);
  });
}
function applyPos(p) {
  p.el.style.left = p.x + "px"; p.el.style.top = p.y + "px";
}
function updateChrome() {
  layerCountEl.textContent = placed.length === 1 ? "1 sprite on stage" : placed.length + " sprites on stage";
  emptyHintEl.style.display = placed.length ? "none" : "block";
  var sel = null, idx = -1;
  placed.forEach(function (p, i) { if (p.uid === selectedUid) { sel = p; idx = i; } });
  if (!sel && groupUids.length) {
    sel = findPlaced(groupUids[0]);
    placed.forEach(function (p, i) { if (sel && p.uid === sel.uid) idx = i; });
  }
  var hasSel = groupUids.length > 0 || !!sel;
  ["nudgeUpBtn", "nudgeDownBtn", "nudgeLeftBtn", "nudgeRightBtn", "nudgeCenterBtn", "bringFwdBtn", "sendBackBtn", "removeBtn"].forEach(function (id) {
    $(id).disabled = !hasSel;
  });
  $("gatherBtn").disabled = !placed.length;
  if (groupUids.length > 1) {
    selectedInfoEl.textContent = "Group: " + groupUids.length + " sprites · a plain grab moves just that one piece · Shift+drag (or double-click) moves them together";
  } else {
    selectedInfoEl.textContent = sel
      ? "Selected: " + sel.entry.name + " · x " + sel.x + " y " + sel.y + " · layer " + (idx + 1) + "/" + placed.length
      : "Nothing selected · click a sprite · Shift+click builds a group · double-click gathers to center";
  }
}
function findPlaced(uid) {
  for (var i = 0; i < placed.length; i++) if (placed[i].uid === uid) return placed[i];
  return null;
}
function bringToTopOf(uid) {
  var idx = -1;
  placed.forEach(function (p, i) { if (p.uid === uid) idx = i; });
  if (idx >= 0 && idx !== placed.length - 1) {
    var item = placed.splice(idx, 1)[0];
    placed.push(item);
  }
}
function selectPlaced(uid, bringTop, additive) {
  if (uid === null) {
    selectedUid = null;
    if (!additive) groupUids = [];
    applyLayers(); updateChrome();
    return;
  }
  if (additive) {
    var gi = groupUids.indexOf(uid);
    if (gi >= 0) {
      groupUids.splice(gi, 1);
      if (selectedUid === uid) selectedUid = groupUids.length ? groupUids[groupUids.length - 1] : null;
    } else {
      groupUids.push(uid);
      selectedUid = uid;
    }
  } else {
    selectedUid = uid;
    groupUids = [uid];
    if (bringTop) bringToTopOf(uid);
  }
  applyLayers(); updateChrome();
}
function addPlaced(entry, x, y, selectIt) {
  var el = document.createElement("div");
  el.className = "placed";
  el.style.width = entryDispW(entry) + "px";
  el.style.height = entryDispH(entry) + "px";
  var img = document.createElement("img");
  img.src = entry.src; img.alt = entry.name; img.draggable = false;
  img.className = "pixelated";
  guardImg(img, el, entry);
  el.appendChild(img);
  stageInnerEl.appendChild(el);
  loadAlpha(entry);
  var p = { uid: nextUid++, entry: entry, x: Math.round(x), y: Math.round(y), el: el };
  clampPos(p); applyPos(p);
  placed.push(p);
  if (selectIt !== false) { selectedUid = p.uid; groupUids = [p.uid]; }
  applyLayers(); updateChrome();
  return p;
}
function removePlaced(uid, silent) {
  var idx = -1;
  placed.forEach(function (p, i) { if (p.uid === uid) idx = i; });
  if (idx < 0) return null;
  var removed = placed.splice(idx, 1)[0];
  removed.el.remove();
  groupUids = groupUids.filter(function (u) { return u !== uid; });
  if (selectedUid === uid) selectedUid = groupUids.length ? groupUids[groupUids.length - 1] : null;
  applyLayers(); updateChrome();
  return removed;
}
function centerPlaced(entry) {
  var off = (cascadeN++ % 5) * 14;
  var x = (STAGE_W - entryDispW(entry)) / 2 + off - 28;
  var y = Math.max(8, (STAGE_H - entryDispH(entry)) / 2 - 40 + off);
  return addPlaced(entry, x, y, true);
}

/* ---------------- gather to center (the old double-tap trick) ---------------- */
function gatherToCenter(members) {
  if (!members || !members.length) return;
  var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  members.forEach(function (p) {
    minX = Math.min(minX, p.x); minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x + entryDispW(p.entry));
    maxY = Math.max(maxY, p.y + entryDispH(p.entry));
  });
  var dx = Math.round(STAGE_W / 2 - (minX + maxX) / 2);
  var dy = Math.round(STAGE_H / 2 - (minY + maxY) / 2);
  members.forEach(function (p) { p.x += dx; p.y += dy; clampPos(p); applyPos(p); });
}
function gatherSelectionToCenter() {
  var members = groupUids.length > 1
    ? groupUids.map(findPlaced).filter(Boolean)
    : placed.slice();
  if (members.length < 1) { toast("Nothing on the stage to gather"); return; }
  if (members.length > 1) groupUids = members.map(function (p) { return p.uid; });
  gatherToCenter(members);
  applyLayers(); updateChrome();
  toast(members.length === 1 ? "Centered — drag to move it" : members.length + " sprites gathered at center — drag to move them together");
}

/* ---------------- zoom ---------------- */
var zoom = 1;
var userZoomed = false;
var ZOOM_STEPS = [0.4, 0.5, 0.65, 0.8, 1, 1.25, 1.5, 2, 2.5, 3];
function setZoom(z) {
  zoom = Math.max(0.35, Math.min(3, z));
  stageInnerEl.style.transform = "scale(" + zoom + ")";
  stageSizerEl.style.width = (STAGE_W * zoom) + "px";
  stageSizerEl.style.height = (STAGE_H * zoom) + "px";
  zoomLabelEl.textContent = Math.round(zoom * 100) + "%";
}
function stepZoom(dir) {
  userZoomed = true;
  var best = dir > 0 ? 3 : 0.35;
  ZOOM_STEPS.forEach(function (s) {
    if (dir > 0 && s > zoom + 0.001 && s < best) best = s;
    if (dir < 0 && s < zoom - 0.001 && s > best) best = s;
  });
  setZoom(best);
}
function fitZoom() {
  userZoomed = false;
  var avail = stageViewportEl.clientWidth - 4;
  if (avail > 10) setZoom(Math.max(0.35, Math.min(2, avail / STAGE_W)));
}
function stagePointFromClient(clientX, clientY) {
  var r = stageInnerEl.getBoundingClientRect();
  return { x: (clientX - r.left) / zoom, y: (clientY - r.top) / zoom, rect: r };
}
function isOverStage(clientX, clientY) {
  var r = stageInnerEl.getBoundingClientRect();
  return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
}

/* ---------------- hit test on stage (topmost first, alpha-aware) ---------------- */
function hitPlacedAt(gx, gy) {
  for (var i = placed.length - 1; i >= 0; i--) {
    var p = placed[i];
    var lx = gx - p.x, ly = gy - p.y;
    if (lx < 0 || ly < 0 || lx >= entryDispW(p.entry) || ly >= entryDispH(p.entry)) continue;
    if (alphaHit(p.entry, lx, ly)) return p;
  }
  return null;
}

/* ---------------- dragging placed sprites ---------------- */
var stageDrag = null;
var lastTap = { uid: null, time: 0, x: 0, y: 0 };
var dapStage = window.DAP.createStageDragger({
  stageEl: stageInnerEl,
  getZoom: function () { return zoom; },
  clamp: function (p, nx, ny) {
    var w = entryDispW(p.entry), h = entryDispH(p.entry);
    return {
      x: Math.max(-w + 16, Math.min(STAGE_W - 16, nx)),
      y: Math.max(-h + 16, Math.min(STAGE_H - 16, ny))
    };
  },
  onCommit: function (drag) {
    if (drag.moved) {
      drag.members.forEach(function (m) {
        clampPos(m.p);
        applyPos(m.p);
      });
      updateChrome();
    }
  }
});
var lastGatherAt = 0;
function startStageDrag(e, members) {
  dapStage.start(e, members);
}
function gatherHit(hit) {
  var inGroup = groupUids.indexOf(hit.uid) >= 0;
  var targets = (inGroup && groupUids.length > 1)
    ? groupUids.map(findPlaced).filter(Boolean)
    : placed.slice();
  selectPlaced(hit.uid, true);
  if (targets.length > 1) groupUids = targets.map(function (p) { return p.uid; });
  gatherToCenter(targets);
  applyLayers(); updateChrome();
  lastGatherAt = Date.now();
  toast(targets.length === 1 ? "At center — drag to move it" : targets.length + " sprites gathered at center — drag to move them together");
  return targets;
}
stageInnerEl.addEventListener("pointerdown", function (e) {
  if (e.button !== undefined && e.button > 0) return;
  var pt = stagePointFromClient(e.clientX, e.clientY);
  var hit = hitPlacedAt(pt.x, pt.y);
  if (!hit) {
    selectPlaced(null, false);
    lastTap.uid = null;
    return;
  }
  e.preventDefault();
  var now = Date.now();
  var isDouble = lastTap.uid === hit.uid && now - lastTap.time < 340 &&
    Math.abs(pt.x - lastTap.x) < 24 && Math.abs(pt.y - lastTap.y) < 24;
  lastTap = { uid: hit.uid, time: now, x: pt.x, y: pt.y };
  if (isDouble) {
    lastTap.uid = null; lastTap.time = 0;
    if (e.altKey) {
      pushUndo();
      var rm = removePlaced(hit.uid);
      if (rm) toast(rm.entry.name + " removed — Undo is in the toolbar");
      return;
    }
    var gathered = gatherHit(hit); /* old trick: snap to center, then move together */
    startStageDrag(e, gathered);
    return;
  }
  var dragMembers;
  if (e.shiftKey && groupUids.indexOf(hit.uid) >= 0 && groupUids.length > 1) {
    selectedUid = hit.uid; /* Shift+drag on a group member moves the whole group */
    applyLayers(); updateChrome();
    dragMembers = groupUids.map(findPlaced).filter(Boolean);
  } else if (e.shiftKey) {
    selectPlaced(hit.uid, false, true); /* Shift+click builds a group */
    dragMembers = (groupUids.indexOf(hit.uid) >= 0 && groupUids.length > 1)
      ? groupUids.map(findPlaced).filter(Boolean)
      : [hit];
  } else {
    selectPlaced(hit.uid, true); /* plain grab always frees just this piece — even right after a gather */
    dragMembers = [hit];
  }
  startStageDrag(e, dragMembers);
});
stageInnerEl.addEventListener("dblclick", function (e) {
  var pt = stagePointFromClient(e.clientX, e.clientY);
  var hit = hitPlacedAt(pt.x, pt.y);
  if (!hit) return;
  if (e.altKey) {
    pushUndo();
    var rm = removePlaced(hit.uid);
    if (rm) toast(rm.entry.name + " removed");
    return;
  }
  if (Date.now() - lastGatherAt < 700) return; /* pointerdown already gathered */
  gatherHit(hit);
});
stageInnerEl.addEventListener("contextmenu", function (e) { e.preventDefault(); });

/* ---------------- drag from bins (Pointer Events: mouse + touch) ---------------- */
var binDrag = null;
var dapBin = window.DAP.createBinDragger({
  ghostEl: dragGhostEl,
  ghostImgEl: dragGhostImgEl,
  getZoom: function () { return zoom; },
  getEntrySize: function (entry) { return { w: entryDispW(entry), h: entryDispH(entry) }; },
  isOverStage: isOverStage,
  onHoverChange: function (over) {
    stageInnerEl.classList.toggle("drop-hover", !!over);
  },
  onDropOnStage: function (entry, clientX, clientY, grabOX, grabOY) {
    var pt = stagePointFromClient(clientX, clientY);
    var p = addPlaced(entry, pt.x - (grabOX / zoom), pt.y - (grabOY / zoom), true);
    lastTap = { uid: null, time: 0, x: 0, y: 0 };
    toast(p.entry.name + " placed — drag into line, or nudge 1px");
  },
  onTap: function (entry) {
    centerPlaced(entry);
    toast(entry.name + " added — drag to position, arrow keys nudge 1px");
  }
});

/* ---------------- render bins ---------------- */
var binSections = {}; /* cat -> section element */
function renderBins() {
  var ctn = $("binsCtn");
  ctn.innerHTML = "";
  CATEGORIES.forEach(function (cat) {
    var section = document.createElement("section");
    section.className = "bin-section";
    section.setAttribute("data-cat", cat.key);
    var h = document.createElement("h2"); h.textContent = cat.title;
    var grid = document.createElement("div"); grid.className = "bin-grid";
    section.appendChild(h); section.appendChild(grid);
    ctn.appendChild(section);
    binSections[cat.key] = section;

    (SPRITE_MANIFEST[cat.key] || []).forEach(function (entry) {
      if (entry._loadState === "dead") return; /* proven dead links never render a card */
      var card = document.createElement("div");
      card.className = "bin-item";
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", "Place " + entry.name + " on the stage. Drag it, or press Enter.");
      card.setAttribute("title", "Drag onto the stage, or tap / click to place");
      var thumb = document.createElement("div"); thumb.className = "thumb-box";
      var img = document.createElement("img");
      img.src = entry.src; img.alt = entry.name; img.draggable = false; img.loading = "eager"; img.decoding = "async";
      img.className = "pixelated";
      guardImg(img, card, entry); /* dead links hide the whole card */
      thumb.appendChild(img);
      card.title = entry.name + " — drag onto the stage, or tap / click to place";
      card.appendChild(thumb);
      grid.appendChild(card);
      if (entry.src.indexOf("data:") === 0) loadAlpha(entry); /* external alpha loads lazily on placement */
      dapBin.bindCard(card, entry);
      card.addEventListener("contextmenu", function (e) { e.preventDefault(); });
      card.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          centerPlaced(entry);
          toast(entry.name + " added to the stage");
        }
      });
    });
    if (!(SPRITE_MANIFEST[cat.key] || []).length) section.hidden = true;
  });
  updateTabCounts();
  applyTabFilterCurrentSafe();
}
function applyTabFilterCurrentSafe() { if (typeof applyTabFilterCurrent === "function") applyTabFilterCurrent(); }
function updateTabCounts() {
  document.querySelectorAll(".tab-btn").forEach(function (btn) {
    var f = btn.getAttribute("data-filter");
    var old = btn.querySelector(".count");
    if (old) old.remove();
    var n = f === "all"
      ? Object.keys(SPRITE_MANIFEST).reduce(function (a, k) { return a + SPRITE_MANIFEST[k].length; }, 0)
      : (SPRITE_MANIFEST[f] || []).length;
    var span = document.createElement("span");
    span.className = "count"; span.textContent = n;
    btn.appendChild(span);
  });
}
$("tabsBar").addEventListener("click", function (e) {
  var btn = e.target.closest ? e.target.closest(".tab-btn") : null;
  if (!btn) return;
  var f = btn.getAttribute("data-filter");
  document.querySelectorAll(".tab-btn").forEach(function (b) { b.classList.toggle("active", b === btn); });
  CATEGORIES.forEach(function (cat) {
    var sec = binSections[cat.key];
    if (sec) sec.hidden = !(f === "all" || f === cat.key);
  });
});

/* ---------------- toolbar actions ---------------- */
function nudge(dx, dy) {
  var members = groupUids.length ? groupUids.map(findPlaced).filter(Boolean) : [findPlaced(selectedUid)].filter(Boolean);
  if (!members.length) return;
  members.forEach(function (p) { p.x += dx; p.y += dy; clampPos(p); applyPos(p); });
  updateChrome();
}
$("nudgeUpBtn").addEventListener("click", function () { nudge(0, -1); });
$("nudgeDownBtn").addEventListener("click", function () { nudge(0, 1); });
$("nudgeLeftBtn").addEventListener("click", function () { nudge(-1, 0); });
$("nudgeRightBtn").addEventListener("click", function () { nudge(1, 0); });
$("nudgeCenterBtn").addEventListener("click", function () {
  var members = groupUids.length ? groupUids.map(findPlaced).filter(Boolean) : [findPlaced(selectedUid)].filter(Boolean);
  if (!members.length) return;
  var minX = 1e9, maxX = -1e9;
  members.forEach(function (p) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x + entryDispW(p.entry));
  });
  var dx = Math.round(STAGE_W / 2 - (minX + maxX) / 2);
  members.forEach(function (p) { p.x += dx; clampPos(p); applyPos(p); });
  updateChrome();
});
$("bringFwdBtn").addEventListener("click", function () {
  var idx = -1;
  placed.forEach(function (p, i) { if (p.uid === selectedUid) idx = i; });
  if (idx < 0 || idx >= placed.length - 1) return;
  var tmp = placed[idx]; placed[idx] = placed[idx + 1]; placed[idx + 1] = tmp;
  applyLayers(); updateChrome();
});
$("sendBackBtn").addEventListener("click", function () {
  var idx = -1;
  placed.forEach(function (p, i) { if (p.uid === selectedUid) idx = i; });
  if (idx <= 0) return;
  var tmp = placed[idx]; placed[idx] = placed[idx - 1]; placed[idx - 1] = tmp;
  applyLayers(); updateChrome();
});
$("gatherBtn").addEventListener("click", function () { gatherSelectionToCenter(); });
$("removeBtn").addEventListener("click", function () {
  var members = groupUids.length ? groupUids.map(findPlaced).filter(Boolean) : [findPlaced(selectedUid)].filter(Boolean);
  if (!members.length) return;
  pushUndo();
  var n = members.length;
  members.forEach(function (p) { removePlaced(p.uid); });
  toast(n === 1 ? "Removed — Undo is in the toolbar" : n + " sprites removed — Undo is in the toolbar");
});
$("clearBtn").addEventListener("click", function () {
  if (!placed.length) { toast("Stage is already empty"); return; }
  pushUndo();
  placed.forEach(function (p) { p.el.remove(); });
  placed = []; selectedUid = null; groupUids = [];
  applyLayers(); updateChrome();
  toast("Stage cleared — Undo brings everything back");
});
undoBtnEl.addEventListener("click", function () {
  if (!undoStack.length) return;
  restoreSnapshot(undoStack.pop());
  syncUndoBtn();
  toast("Undone");
});
$("zoomInBtn").addEventListener("click", function () { stepZoom(1); });
$("zoomOutBtn").addEventListener("click", function () { stepZoom(-1); });
$("zoomFitBtn").addEventListener("click", function () { fitZoom(); });
$("fullscreenBtn").addEventListener("click", function () {
  var el = stageSectionEl;
  var done = function () { setTimeout(fitZoom, 60); };
  if (document.fullscreenElement) { document.exitFullscreen().then(done, done); }
  else if (el.requestFullscreen) { el.requestFullscreen().then(done, function () { toast("Full screen is not available here"); }); }
  else toast("Full screen is not available here");
});
document.addEventListener("fullscreenchange", function () { setTimeout(fitZoom, 60); });

document.querySelectorAll(".swatch").forEach(function (btn) {
  btn.addEventListener("click", function () {
    document.querySelectorAll(".swatch").forEach(function (b) { b.classList.toggle("active", b === btn); });
    document.querySelectorAll(".bg-scene-btn").forEach(function (b) { b.classList.remove("ai-active"); b.style.background = ""; b.style.color = ""; });
    setBackdrop(btn.getAttribute("data-bg") || "white");
  });
});

/* ---------------- starter doll (authentic recovered pieces) ---------------- */
/* The authentic 2002 default: recovered BodyB + HeadK + GirlsTop1 + GirlsPantsA, hand-aligned */
/* fitted anchors for the built-in props on the default doll (stage px, verified live) */
var FITTED_PROP_ANCHORS = {
  "prop-bow": [230, 27], "prop-necklace": [227, 90], "prop-bag": [230, 139],
  "prop-catears": [228, 30], "prop-shades": [232, 56], "prop-wand": [222, 126],
  "prop-teddy": [234, 140], "prop-dragon": [246, 226]
};
function addFittedProp(id, x, y) {
  var e = ENTRY_BY_ID[id];
  if (e) addPlaced(e, x, y, false);
}
function dressRecovered() {
  var ids = ["rec-dm2-bodyb", "rec-dm2-headk", "rec-dm2-girlstop1", "rec-dm2-girlspantsa"];
  for (var i = 0; i < ids.length; i++) if (!ENTRY_BY_ID[ids[i]]) return false;
  if (placed.length) pushUndo();
  placed.forEach(function (p) { p.el.remove(); });
  placed = []; selectedUid = null; groupUids = [];
  var cx = STAGE_W / 2;
  function place(id, dy) {
    var e = ENTRY_BY_ID[id];
    addPlaced(e, Math.round(cx - entryDispW(e) / 2), dy, false);
  }
  place("rec-dm2-bodyb", 94);
  place("rec-dm2-headk", 40);
  addFittedProp("rec-dm2-girlstop1", 243, 94);
  addFittedProp("rec-dm2-girlspantsa", 245, 160);
  /* her signature props, lined up on her (owner's exact HUD readings) */
  addFittedProp("prop-bow", 230, 27);
  addFittedProp("prop-necklace", 227, 90);
  addFittedProp("prop-bag", 230, 139);
  selectedUid = placed.length ? placed[placed.length - 1].uid : null;
  applyLayers(); updateChrome();
  return true;
}
function pickRandom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
$("dressBtn").addEventListener("click", function () {
  if (!dressRecovered()) { toast("Recovered doll pack still loading — try again in a moment"); return; }
  toast("Starter doll dressed — real 2002 dollz pieces. Drag anything to restyle her");
});
$("surpriseBtn").addEventListener("click", function () {
  if (!dressRecovered()) { toast("Recovered doll pack still loading — try again in a moment"); return; }
  var pool = SPRITE_MANIFEST.props || [];
  var e = pool.length ? pickRandom(pool) : null;
  if (e) {
    var anchor = FITTED_PROP_ANCHORS[e.id];
    if (anchor) addPlaced(e, anchor[0], anchor[1], false);
    else {
      /* recovered props land near her instead of anywhere on the stage */
      var pw = Math.max(0, STAGE_W - entryDispW(e) - 8), ph = Math.max(0, STAGE_H - entryDispH(e) - 8);
      addPlaced(e, Math.min(pw, 180 + Math.floor(Math.random() * 170)), Math.min(ph, 50 + Math.floor(Math.random() * 170)), false);
    }
  }
  selectPlaced(null, false);
  toast("A surprise look! Export it before it gets away");
});

/* ---------------- keyboard ---------------- */
document.addEventListener("keydown", function (e) {
  var tag = (e.target && e.target.tagName) || "";
  var typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
  if ((e.ctrlKey || e.metaKey) && (e.key === "z" || e.key === "Z") && !typing) {
    e.preventDefault();
    if (undoStack.length) { restoreSnapshot(undoStack.pop()); syncUndoBtn(); }
    return;
  }
  if (typing) return;
  var sel = findPlaced(selectedUid);
  var step = e.shiftKey ? 10 : 1;
  if (e.key === "ArrowUp" && sel) { e.preventDefault(); nudge(0, -step); }
  else if (e.key === "ArrowDown" && sel) { e.preventDefault(); nudge(0, step); }
  else if (e.key === "ArrowLeft" && sel) { e.preventDefault(); nudge(-step, 0); }
  else if (e.key === "ArrowRight" && sel) { e.preventDefault(); nudge(step, 0); }
  else if ((e.key === "Delete" || e.key === "Backspace") && (sel || groupUids.length)) {
    e.preventDefault(); pushUndo();
    var members = groupUids.length ? groupUids.map(findPlaced).filter(Boolean) : [sel];
    var nDel = members.length;
    members.forEach(function (p) { removePlaced(p.uid); });
    if (nDel) toast(nDel === 1 ? "Removed" : nDel + " sprites removed");
  }
});

/* ---------------- PNG export ---------------- */
function loadImageForExport(entry) {
  return new Promise(function (resolve) {
    var img = new Image();
    if (entry.src.indexOf("data:") !== 0) { try { img.crossOrigin = "anonymous"; } catch (e) {} }
    var done = false;
    var finish = function (ok) { if (!done) { done = true; resolve(ok ? img : null); } };
    img.onload = function () { finish(true); };
    img.onerror = function () { finish(false); };
    setTimeout(function () { finish(false); }, 4000);
    img.src = entry.src;
  });
}
function exportCanvas() {
  var canvas = document.createElement("canvas");
  canvas.width = STAGE_W * EXPORT_SCALE;
  canvas.height = STAGE_H * EXPORT_SCALE;
  var ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  canvas._dollzItems = placed.slice(); /* stacking order = array order */
  return canvas;
}
function exportDollPNG(download) {
  if (!placed.length) { toast("Nothing to export — place a sprite first"); return Promise.resolve(null); }
  var canvas = exportCanvas();
  var ctx = canvas.getContext("2d");
  var items = canvas._dollzItems;
  var loads = items.map(function (p) { return loadImageForExport(p.entry); });
  return Promise.all(loads).then(function (imgs) {
    items.forEach(function (p, i) {
      var img = imgs[i];
      if (!img) return;
      ctx.drawImage(img, p.x * EXPORT_SCALE, p.y * EXPORT_SCALE,
        entryDispW(p.entry) * EXPORT_SCALE, entryDispH(p.entry) * EXPORT_SCALE);
    });
    return new Promise(function (resolve) {
      canvas.toBlob(function (blob) {
        if (blob && download) {
          var url = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = url; a.download = "dollz-realm-doll.png";
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
          toast("Doll PNG downloaded — transparent background, ready to share");
        }
        resolve(blob);
      }, "image/png");
    });
  });
}
$("exportBtn").addEventListener("click", function () { exportDollPNG(true); });

/* ---------------- stage screenshot (exactly as seen, backdrop included) ---------------- */
function currentBackdrop() {
  return backdropKind;
}
function paintBackdrop(ctx, S) {
  var W = STAGE_W * S, H = STAGE_H * S, kind = currentBackdrop();
  if (kind === "custom" && customBackdropImg && customBackdropImg.complete && customBackdropImg.naturalWidth) {
    var iw = customBackdropImg.naturalWidth, ih = customBackdropImg.naturalHeight;
    var sc = Math.max(W / iw, H / ih), dw = iw * sc, dh = ih * sc;
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(customBackdropImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
  } else if (isSceneKind(kind)) {
    paintScene(ctx, W, H, kind, backdropColor);
  } else if (kind === "checker") {
    var sq = 16 * S;
    for (var y = 0, row = 0; y < H; y += sq, row++)
      for (var x = (row % 2 ? -sq : 0); x < W; x += sq) {
        ctx.fillStyle = ((Math.round(x / sq) + row) % 2 === 0) ? "#dcdcdc" : "#ffffff";
        ctx.fillRect(x, y, sq, sq);
      }
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);
    for (var y2 = 0, r2 = 0; y2 < H; y2 += sq, r2++)
      for (var x2 = 0; x2 < W; x2 += sq) {
        ctx.fillStyle = ((x2 / sq + r2) % 2 === 0) ? "#dcdcdc" : "#ffffff";
        ctx.fillRect(x2, y2, sq, sq);
      }
  } else if (kind === "bedroom") {
    ctx.fillStyle = "#ffd9ec"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#c98a5e"; ctx.fillRect(0, H * 0.66, W, H * 0.34);
    ctx.fillStyle = "#a9714b"; ctx.fillRect(0, H * 0.66, W, 3 * S);
    ctx.fillStyle = "#fff36b"; ctx.fillRect(22 * S, 18 * S, 92 * S, 66 * S);
    ctx.lineWidth = 3 * S; ctx.strokeStyle = "#8e1e5a";
    ctx.strokeRect(22 * S, 18 * S, 92 * S, 66 * S);
    var bx = W - 26 * S - 74 * S;
    for (var by = 20 * S, i = 0; by < 112 * S; by += 8 * S, i++) {
      ctx.fillStyle = i % 2 ? "#ffe3f1" : "#ff9ec7";
      ctx.fillRect(bx, by, 74 * S, 8 * S);
    }
    ctx.strokeRect(bx, 20 * S, 74 * S, 92 * S);
  } else if (kind === "locker") {
    ctx.fillStyle = "#cdeedd"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#8fcbb6";
    for (var lx = 52 * S; lx < W; lx += 56 * S) ctx.fillRect(lx, 0, 4 * S, H * 0.78);
    ctx.fillStyle = "#9aa0a6"; ctx.fillRect(0, H * 0.78, W, H * 0.22);
  } else {
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);
  }
}
function screenshotCanvas() {
  var S = zoom * 2;
  var canvas = document.createElement("canvas");
  canvas.width = Math.round(STAGE_W * S);
  canvas.height = Math.round(STAGE_H * S);
  var ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  paintBackdrop(ctx, S);
  var items = placed.slice();
  return Promise.all(items.map(function (p) { return loadImageForExport(p.entry); })).then(function (imgs) {
    items.forEach(function (p, i) {
      if (!imgs[i]) return;
      ctx.drawImage(imgs[i], p.x * S, p.y * S, entryDispW(p.entry) * S, entryDispH(p.entry) * S);
    });
    return canvas;
  });
}
function canvasBlob(canvas) {
  return new Promise(function (resolve) { canvas.toBlob(function (b) { resolve(b); }, "image/png"); });
}
function downloadBlob(blob, filename) {
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
}
$("screenshotBtn").addEventListener("click", function () {
  if (!placed.length) { toast("Nothing to screenshot — place a sprite first"); return; }
  screenshotCanvas().then(canvasBlob).then(function (blob) {
    if (!blob) { toast("Screenshot failed — try Export Doll PNG instead"); return; }
    downloadBlob(blob, "dollz-stage-screenshot.png");
    toast("Stage screenshot downloaded — backdrop included");
  });
});

/* ---------------- AI realize: screenshot -> prompt -> painting ---------------- */
var aiBusy = false;
function setAiStatus(msg, working) {
  var el = $("aiStatusEl");
  el.textContent = msg;
  el.classList.toggle("ai-working", !!working);
}
var HAS_PERCHANCE_AI = (window.DOLLZ_REALM_MODE === "perchance") &&
  (typeof root !== "undefined") && root && typeof root.generateImage === "function";

if (HAS_PERCHANCE_AI) {
  $("aiRealizeBtn").hidden = false;
} else {
  $("aiRealizeBtn").hidden = true;
  $("aiPanelEl").hidden = true;
}

var aiOverlayEl = null, aiOverlayMsgEl = null;
function ensureAiOverlay() {
  if (aiOverlayEl) return aiOverlayEl;
  var ov = document.createElement("div");
  ov.id = "aiLoadingOverlay";
  ov.style.cssText = "position:absolute;inset:0;z-index:999;display:none;align-items:center;justify-content:center;background:rgba(20,8,24,0.55);pointer-events:auto;";
  var msg = document.createElement("div");
  msg.id = "aiLoadingMsg";
  msg.style.cssText = "background:#fff7fb;border:3px solid #331425;color:#331425;font-weight:bold;font-size:15px;padding:10px 16px;border-radius:10px;box-shadow:0 4px 14px rgba(0,0,0,0.35);text-align:center;max-width:80%;";
  ov.appendChild(msg);
  stageInnerEl.appendChild(ov);
  aiOverlayEl = ov; aiOverlayMsgEl = msg;
  return ov;
}
function showAiOverlay(msg) {
  var ov = ensureAiOverlay();
  aiOverlayMsgEl.textContent = msg;
  ov.style.display = "flex";
}
function hideAiOverlay() {
  if (aiOverlayEl) aiOverlayEl.style.display = "none";
}
async function aiPaintFromPrompt() {
  if (!HAS_PERCHANCE_AI) {
    toast("AI Realize is only available inside Perchance.");
    return null;
  }
  var rawPrompt = $("aiPromptEl").value.trim();
  if (!rawPrompt) { toast("Write or generate a prompt first"); return null; }
  var styleText = aiStyleText();
  if (styleText) rawPrompt = rawPrompt + ", rendered as: " + styleText + ".";
  if (backdropKind === "custom" && aiBackdropScene) rawPrompt = rawPrompt + ", in front of a background showing: " + aiBackdropScene + ".";
  var safeRes = window.DollzSafety
    ? window.DollzSafety.sanitizePrompt(rawPrompt, { attire: true })
    : { text: rawPrompt + ", fully clothed, modest attire", changed: false };
  if (safeRes.changed) {
    toast("Prompt adjusted to keep outfits family-safe and modest.");
  }
  if (aiBusy) return null;
  aiBusy = true;
  $("aiGenerateBtn").disabled = true;
  setAiStatus("Painting the realized version", true);
  showAiOverlay("AI Realizing your doll... please wait.");
  try {
    var result = await root.generateImage({
      prompt: safeRes.text,
      resolution: "512x768",
      negativePrompt: (window.DollzSafety && window.DollzSafety.NEGATIVE_PROMPT)
        || "nude, naked, nsfw, explicit, blurry, low quality, deformed hands, extra limbs, watermark, text, pixel art, sprite"
    });
    var img = $("aiResultImg");
    img.src = result.dataUrl;
    img.style.display = "block";
    var dl = $("aiDownloadLink");
    dl.href = result.dataUrl;
    dl.style.display = "inline-block";
    setAiStatus("Done — tweak the prompt and Paint It again for another version.");
    return result;
  } catch (err) {
    setAiStatus("Painting hit a snag — press Paint It to retry.");
    toast("AI painting failed — check your connection and retry");
    return null;
  } finally {
    hideAiOverlay();
    aiBusy = false;
    $("aiGenerateBtn").disabled = false;
  }
}
function dollIsDressed() {
  return placed.some(function (p) { return p.entry.cat !== "bases" && p.entry.cat !== "heads"; });
}
async function aiRealizeDoll() {
  if (aiBusy) return;
  if (!placed.length) { toast("Place a doll on the stage first, then AI-realize her"); return; }
  var panel = $("aiPanelEl");
  panel.hidden = false;
  if (!dollIsDressed()) {
    setAiStatus("She's undressed — the AI can't realize a naked base.");
    toast("Add clothes or props first — the AI can't produce an image from a naked body. Drag on tops, bottoms or shoes from the bins, or press Starter Doll.");
    return;
  }
  setAiStatus(backdropKind === "custom" && aiBackdropScene ? "Reading your doll and her AI background" : "Reading your doll", true);
  showAiOverlay("AI Realizing your doll... please wait.");
  try {
    /* with a backdrop on the canvas, the prompt writer sees the doll IN that setting
       (screenshot incl. backdrop) instead of a transparent cutout — so the realized
       painting reuses the background already made at selection time, not a new one. */
    var blob = backdropKind !== "white" ? await screenshotCanvas().then(canvasBlob) : await exportDollPNG(false);
    if (!blob) { setAiStatus("Nothing to realize yet."); return; }
    var instructionText = "Look at this pixel-art doll assembled from layered sprites. Write ONE detailed text-to-image prompt that recreates this exact character as a realized, polished digital illustration: same hairstyle, face, outfit, colors, accessories and pose. Describe only what is visible in the image. Output only the prompt text, one paragraph, no markdown, no preamble.";
    if (backdropKind === "custom" && aiBackdropScene) {
      instructionText += " The doll is standing in front of a background showing: " + aiBackdropScene + ". Include that exact background setting in the realized illustration, behind the character.";
    }
    var promptResult = await root.generateText({
      instruction: [
        instructionText,
        blob
      ],
      onChunk: function (data) { $("aiPromptEl").value = data.fullTextSoFar; }
    });
    var promptText = String((promptResult && promptResult.text) || promptResult || "").trim();
    if (promptText && window.DollzSafety) {
      promptText = window.DollzSafety.sanitizePrompt(promptText, { attire: true }).text;
    }
    if (promptText) $("aiPromptEl").value = promptText;
    await aiPaintFromPrompt();
  } catch (err) {
    setAiStatus("The prompt reader hit a snag — press AI Realize to retry.");
    toast("AI realize failed — check your connection and retry");
    if (window.console) console.error(err);
  } finally {
    hideAiOverlay();
  }
}
$("aiRealizeBtn").addEventListener("click", function () { aiRealizeDoll(); });
$("aiGenerateBtn").addEventListener("click", function () { aiPaintFromPrompt(); });

/* ---- AI style presets + custom style words ---- */
function aiStyleText() {
  var parts = [];
  if (window.__dollzAiStyle) parts.push(window.__dollzAiStyle);
  var customEl = $("aiCustomStyleEl");
  if (customEl && customEl.value.trim()) parts.push(customEl.value.trim());
  return parts.join(", ");
}
document.querySelectorAll(".ai-style-btn").forEach(function (btn) {
  btn.addEventListener("click", function () {
    document.querySelectorAll(".ai-style-btn").forEach(function (b) {
      var on = b === btn;
      b.classList.toggle("ai-active", on);
      b.style.background = on ? "#c2186b" : "";
      b.style.color = on ? "#ffffff" : "";
    });
    window.__dollzAiStyle = btn.getAttribute("data-style") || "";
  });
});

/* ---- Backdrop Studio: pure 2D canvas scenes behind the doll (no AI, no network) ---- */
var backdropKind = "white", backdropColor = "#ffc2dd", backdropCanvasEl = null;
var SCENE_KINDS = { sunset: 1, stars: 1, dots: 1, grid: 1, rainbow: 1, scanlines: 1, solid: 1 };
function isSceneKind(k) { return !!SCENE_KINDS[k]; }
function paintScene(ctx, W, H, kind, color) {
  var u = H / 340, i, x, y;
  if (kind === "sunset") {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#3a1c71"); g.addColorStop(0.5, "#d76d77"); g.addColorStop(1, "#ffaf7b");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#ffd23e";
    ctx.beginPath(); ctx.arc(W * 0.5, H * 0.66, 30 * u, 0, Math.PI * 2); ctx.fill();
  } else if (kind === "stars") {
    ctx.fillStyle = "#101631"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#e8ecff";
    for (i = 0; i < 90; i++) {
      var rx = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      var ry = Math.abs(Math.sin(i * 78.233) * 12543.123) % 1;
      var rr = Math.abs(Math.sin(i * 3.7) * 9876.5) % 1;
      var sz = (1 + rr * 2) * u;
      ctx.fillRect(rx * W, ry * H * 0.78, sz, sz);
    }
    ctx.fillStyle = "#f4f1de";
    ctx.beginPath(); ctx.arc(W * 0.82, H * 0.2, 16 * u, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#101631";
    ctx.beginPath(); ctx.arc(W * 0.82 + 10 * u, H * 0.17, 13 * u, 0, Math.PI * 2); ctx.fill();
  } else if (kind === "dots") {
    ctx.fillStyle = "#ffe3f1"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#ff8fb5";
    var sp = 34 * u, row;
    for (y = sp / 2, row = 0; y < H + sp; y += sp, row++) {
      for (x = (row % 2 ? sp / 2 : 0) + sp / 2; x < W + sp; x += sp) {
        ctx.beginPath(); ctx.arc(x, y, 7 * u, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (kind === "grid") {
    ctx.fillStyle = "#e8f6ff"; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#7fb8d8"; ctx.lineWidth = Math.max(1, 1.5 * u);
    var gp = Math.max(8, H / 10);
    ctx.beginPath();
    for (x = gp; x < W; x += gp) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (y = gp; y < H; y += gp) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();
  } else if (kind === "rainbow") {
    var pal = ["#ff5fa2", "#ff9e4f", "#ffd23e", "#7ed321", "#4fc3f7", "#9b6bff"];
    var bh = H / 12;
    for (i = 0; i < 12; i++) { ctx.fillStyle = pal[i % pal.length]; ctx.fillRect(0, i * bh, W, bh + 1); }
  } else if (kind === "scanlines") {
    ctx.fillStyle = "#2b2f3a"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    for (y = 0; y < H; y += 6 * u) ctx.fillRect(0, y, W, 2 * u);
  } else {
    ctx.fillStyle = color || "#ffc2dd"; ctx.fillRect(0, 0, W, H);
  }
}
function ensureBackdropCanvas() {
  if (backdropCanvasEl) return backdropCanvasEl;
  var cv = document.createElement("canvas");
  cv.width = STAGE_W; cv.height = STAGE_H;
  cv.id = "stageBackdropCanvas";
  cv.hidden = true;
  cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;";
  stageInnerEl.insertBefore(cv, stageInnerEl.firstChild);
  var hint = $("emptyHint");
  if (hint) { hint.style.position = "relative"; hint.style.zIndex = "3"; }
  backdropCanvasEl = cv;
  return cv;
}
function setBackdrop(kind) {
  backdropKind = kind;
  stageInnerEl.classList.remove("bg-checker", "bg-bedroom", "bg-locker");
  if (kind === "checker" || kind === "bedroom" || kind === "locker") stageInnerEl.classList.add("bg-" + kind);
  var cv = ensureBackdropCanvas();
  if (kind === "custom" && customBackdropImg) {
    cv.hidden = false;
    drawCustomBackdrop();
  } else if (isSceneKind(kind)) {
    cv.hidden = false;
    var c = cv.getContext("2d");
    c.clearRect(0, 0, STAGE_W, STAGE_H);
    paintScene(c, STAGE_W, STAGE_H, kind, backdropColor);
  } else {
    cv.hidden = true;
  }
}
function clearBackdropButtons() {
  document.querySelectorAll(".swatch").forEach(function (b) { b.classList.remove("active"); });
  document.querySelectorAll(".bg-scene-btn").forEach(function (b) {
    b.classList.remove("ai-active"); b.style.background = ""; b.style.color = "";
  });
}
document.querySelectorAll(".bg-scene-btn").forEach(function (btn) {
  btn.addEventListener("click", function () {
    clearBackdropButtons();
    btn.classList.add("ai-active");
    btn.style.background = "#c2186b"; btn.style.color = "#ffffff";
    setBackdrop(btn.getAttribute("data-kind") || "white");
  });
});
var bgColorEl = $("bgColorEl");
if (bgColorEl) {
  bgColorEl.addEventListener("input", function () {
    backdropColor = bgColorEl.value;
    clearBackdropButtons();
    setBackdrop("solid");
  });
}
ensureBackdropCanvas();

/* ---- AI Background Maker: paint a backdrop with Perchance AI, set it on the canvas ---- */
var customBackdropUrl = null, customBackdropImg = null, bgBusy = false, aiBackdropScene = "";
function drawCustomBackdrop() {
  if (!backdropCanvasEl || !customBackdropImg) return;
  var c = backdropCanvasEl.getContext("2d");
  c.clearRect(0, 0, STAGE_W, STAGE_H);
  if (customBackdropImg.complete && customBackdropImg.naturalWidth) {
    var iw = customBackdropImg.naturalWidth, ih = customBackdropImg.naturalHeight;
    var sc = Math.max(STAGE_W / iw, STAGE_H / ih), dw = iw * sc, dh = ih * sc;
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, STAGE_W, STAGE_H);
    c.drawImage(customBackdropImg, (STAGE_W - dw) / 2, (STAGE_H - dh) / 2, dw, dh);
  }
}
function setBgStatus(msg, working) {
  var el = $("bgStatusEl");
  if (el) { el.textContent = msg || ""; el.classList.toggle("ai-working", !!working); }
}
async function aiMakeBackground() {
  if (!HAS_PERCHANCE_AI) { toast("AI Background Maker is only available inside Perchance."); return; }
  if (bgBusy) return;
  var raw = $("bgPromptEl").value.trim();
  if (!raw) { toast("Describe a background first — a bedroom, a beach, a stage…"); return; }
  var safeRes = window.DollzSafety
    ? window.DollzSafety.sanitizePrompt(raw, { attire: true })
    : { text: raw, changed: false };
  bgBusy = true;
  $("bgMakeBtn").disabled = true;
  setBgStatus("Painting your AI background…", true);
  showAiOverlay("Generating empty background... please wait.");
  try {
    var result = await root.generateImage({
      prompt: "empty uninhabited background scene only, scenery and environment only, no people, no dolls, no characters: " + safeRes.text + ". Empty uninhabited scenery only, no people, no dolls, no characters, no text.",
      resolution: $("bgSizeEl").value || "512x768",
      negativePrompt: ((window.DollzSafety && window.DollzSafety.NEGATIVE_PROMPT) || "nude, naked, nsfw, explicit, blurry, low quality, watermark, text") + ", people, person, human, girl, boy, woman, man, anime character, doll, avatar, portrait, face, body, silhouette, mannequin"
    });
    customBackdropUrl = result.dataUrl;
    aiBackdropScene = safeRes.text;
    customBackdropImg = new Image();
    customBackdropImg.onload = function () { if (backdropKind === "custom") drawCustomBackdrop(); };
    customBackdropImg.src = result.dataUrl;
    var img = $("bgResultImg");
    img.src = result.dataUrl; img.style.display = "block";
    var dl = $("bgDownloadLink");
    dl.href = result.dataUrl; dl.style.display = "inline-block";
    clearBackdropButtons();
    setBackdrop("custom");
    setBgStatus("Set behind your doll on the canvas — tweak the description and make another, or pick a 2D scene above to switch back.");
  } catch (err) {
    setBgStatus("AI background hit a snag — press Make AI Background to retry.");
    if (window.console) console.error(err);
  } finally {
    hideAiOverlay();
    bgBusy = false;
    $("bgMakeBtn").disabled = false;
  }
}
$("bgMakeBtn").addEventListener("click", function () { aiMakeBackground(); });
var aiBgMakerRow = $("aiBgMakerRow");
if (aiBgMakerRow && !HAS_PERCHANCE_AI) aiBgMakerRow.hidden = true;

/* ---- keep prompt inputs visible above the mobile keyboard ---- */
document.querySelectorAll('#dollzApp input[type="text"], #dollzApp textarea').forEach(function (inp) {
  inp.style.scrollMarginBottom = "160px";
  inp.addEventListener("focus", function () {
    var el = inp;
    setTimeout(function () {
      if (document.activeElement === el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 300);
  });
});
if (window.visualViewport && window.visualViewport.addEventListener) {
  var lastRecenterAt = 0;
  window.visualViewport.addEventListener("resize", function () {
    var el = document.activeElement;
    if (el && el.matches && el.matches('#dollzApp input[type="text"], #dollzApp textarea')) {
      var now = Date.now();
      if (now - lastRecenterAt < 150) return;
      lastRecenterAt = now;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });
}

/* ---------------- add external sprites at runtime ---------------- */
function addExternalSprite(opts) {
  var entry = pushManifestSprite({
    id: opts.id, cat: opts.cat || "props", name: opts.name || opts.id,
    src: opts.src, w: opts.w || 56, h: opts.h || 72
  });
  /* re-render just that category by rebuilding all bins (cheap at this scale) */
  renderBins();
  applyTabFilterCurrent();
  return entry;
}
function applyTabFilterCurrent() {
  var active = document.querySelector(".tab-btn.active");
  var f = active ? active.getAttribute("data-filter") : "all";
  CATEGORIES.forEach(function (cat) {
    var sec = binSections[cat.key];
    if (sec) sec.hidden = !(f === "all" || f === cat.key);
  });
}

/* ---------------- dead-link manifest cleaner ---------------- */
var lastCleanJSON = null;
function manifestCounts() {
  var counts = { ok: 0, dead: 0, pending: 0, total: 0 };
  Object.keys(ENTRY_BY_ID).forEach(function (id) {
    var e = ENTRY_BY_ID[id];
    counts.total++;
    if (e._loadState === "ok") counts.ok++;
    else if (e._loadState === "dead") counts.dead++;
    else counts.pending++;
  });
  return counts;
}
function probeEntry(entry) {
  if (entry._loadState === "ok" || entry._loadState === "dead") return Promise.resolve(entry._loadState === "ok");
  return new Promise(function (resolve) {
    var img = new Image(), done = false;
    var finish = function (ok) { if (!done) { done = true; entry._loadState = ok ? "ok" : "dead"; resolve(ok); } };
    img.onload = function () {
      if (!entry.naturalW && img.naturalWidth) { entry.naturalW = img.naturalWidth; entry.naturalH = img.naturalHeight; }
      finish(true);
    };
    img.onerror = function () { finish(false); };
    setTimeout(function () { finish(false); }, 5000);
    img.src = entry.src;
  });
}
async function probeAllEntries() {
  var list = Object.keys(ENTRY_BY_ID).map(function (id) { return ENTRY_BY_ID[id]; });
  var idx = 0;
  async function worker() {
    while (idx < list.length) {
      var e = list[idx++];
      await probeEntry(e);
    }
  }
  await Promise.all([worker(), worker(), worker(), worker(), worker(), worker(), worker(), worker()]);
  return manifestCounts();
}
async function buildCleanManifest() {
  var statsEl = $("manifestStatsEl");
  statsEl.textContent = "Checking every sprite…";
  await probeAllEntries();
  var sprites = {}, dead = [], byCat = {};
  CATEGORIES.forEach(function (cat) {
    sprites[cat.key] = [];
    byCat[cat.key] = 0;
  });
  Object.keys(ENTRY_BY_ID).forEach(function (id) {
    var e = ENTRY_BY_ID[id];
    if (e._loadState === "ok") {
      if (!sprites[e.cat]) sprites[e.cat] = [];
      sprites[e.cat].push({ id: e.id, cat: e.cat, name: e.name, src: e.src, w: e.w || e.naturalW || 56, h: e.h || e.naturalH || 72, dispScale: e.dispScale || BASE_SCALE });
      byCat[e.cat] = (byCat[e.cat] || 0) + 1;
    } else {
      dead.push({ id: e.id, cat: e.cat, name: e.name, src: e.src });
    }
  });
  var counts = manifestCounts();
  var clean = {
    name: "The Dollz Realm — cleaned sprite manifest",
    generatedAt: new Date().toISOString(),
    source: "SPRITE_MANIFEST verified in-browser; dead links removed by the onerror filter",
    counts: { valid: counts.ok, deadRemoved: counts.dead, totalChecked: counts.total, byCategory: byCat },
    sprites: sprites,
    deadLinksRemoved: dead
  };
  lastCleanJSON = JSON.stringify(clean, null, 2);
  $("cleanManifestOutEl").value = lastCleanJSON;
  $("downloadManifestBtn").disabled = false;
  statsEl.textContent = counts.ok + " valid · " + counts.dead + " dead links removed · " + counts.total + " checked";
  /* refresh bins so newly-proven-dead cards disappear right away */
  renderBins(); applyTabFilterCurrent();
  return clean;
}
$("cleanManifestBtn").addEventListener("click", function () {
  buildCleanManifest().then(function () { toast("Clean manifest built — dead links excluded"); })
    .catch(function () { toast("Manifest check hit a snag — try again"); });
});
$("downloadManifestBtn").addEventListener("click", function () {
  if (!lastCleanJSON) return;
  var blob = new Blob([lastCleanJSON], { type: "application/json" });
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url; a.download = "dollz-clean-manifest.json";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
});
function noteManifestChanged() {
  lastCleanJSON = null;
  var btn = $("downloadManifestBtn");
  if (btn) btn.disabled = true;
}

/* ---------------- full-body GIF slicer ---------------- */
var sliceCounter = 0;
var pendingSlice = null;
function loadImageFromSrc(src) {
  return new Promise(function (resolve, reject) {
    var img = new Image();
    img.onload = function () { resolve(img); };
    img.onerror = function () { reject(new Error("Could not read that image")); };
    img.src = src;
  });
}
function cropFrame(frame, x, y, w, h, clearRects, faceWindow) {
  var c = document.createElement("canvas"); c.width = w; c.height = h;
  var ctx = c.getContext("2d"); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(frame, x, y, w, h, 0, 0, w, h);
  if (clearRects) {
    ctx.save(); ctx.globalCompositeOperation = "destination-out";
    clearRects.forEach(function (r) { ctx.fillRect(r[0] - x, r[1] - y, r[2], r[3]); });
    ctx.restore();
  }
  if (faceWindow) {
    ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = "#000";
    var cx = faceWindow[0] - x, cy = faceWindow[1] - y, rx = faceWindow[2], ry = faceWindow[3];
    for (var yy = Math.floor(cy - ry - 1); yy <= cy + ry + 1; yy++)
      for (var xx = Math.floor(cx - rx - 1); xx <= cx + rx + 1; xx++) {
        var dx = (xx + .5 - cx) / (rx + .5), dy = (yy + .5 - cy) / (ry + .5);
        if (dx * dx + dy * dy <= 1) ctx.fillRect(xx, yy, 1, 1);
      }
    ctx.restore();
  }
  return c;
}
async function sliceDataURL(dataUrl, baseName) {
  var img = await loadImageFromSrc(dataUrl);
  var frame = document.createElement("canvas"); frame.width = 56; frame.height = 72;
  var fctx = frame.getContext("2d"); fctx.imageSmoothingEnabled = false;
  fctx.drawImage(img, 0, 0, 56, 72);
  var nice = String(baseName || "doll").replace(/\.[^.]+$/, "").replace(/[^\w-]+/g, "-").slice(0, 24) || "doll";
  var slices = [
    { cat: "bases",   label: "Sliced Base",    canvas: cropFrame(frame, 0, 0, 56, 72, [[6, 0, 44, 30], [10, 28, 36, 24], [8, 44, 40, 24], [10, 60, 36, 12]]) },
    { cat: "heads",   label: "Sliced Head",    canvas: cropFrame(frame, 0, 0, 56, 30) },
    { cat: "props",   label: "Sliced Hair",    canvas: cropFrame(frame, 0, 0, 56, 72, null, [28, 17, 11, 10]) },
    { cat: "tops",    label: "Sliced Top",     canvas: cropFrame(frame, 0, 28, 56, 24) },
    { cat: "bottoms", label: "Sliced Bottom",  canvas: cropFrame(frame, 0, 44, 56, 24) },
    { cat: "shoes",   label: "Sliced Shoes",   canvas: cropFrame(frame, 0, 60, 56, 12) }
  ];
  var made = [];
  slices.forEach(function (s) {
    sliceCounter++;
    var entry = pushManifestSprite({
      id: "sliced-" + sliceCounter + "-" + s.cat + "-" + nice.toLowerCase(),
      cat: s.cat,
      name: s.label + " — " + nice,
      src: s.canvas.toDataURL("image/png"),
      w: s.canvas.width, h: s.canvas.height
    });
    entry._loadState = "ok";
    made.push(entry);
  });
  renderBins(); applyTabFilterCurrent(); noteManifestChanged();
  return made;
}
$("sliceFileInput").addEventListener("change", function () {
  var file = this.files && this.files[0];
  var statusEl = $("sliceStatusEl");
  if (!file) { pendingSlice = null; $("sliceBtn").disabled = true; return; }
  var reader = new FileReader();
  reader.onload = function () {
    pendingSlice = { dataUrl: String(reader.result), name: file.name };
    loadImageFromSrc(pendingSlice.dataUrl).then(function (img) {
      $("sliceBtn").disabled = false;
      statusEl.textContent = "Loaded " + file.name + " (" + img.naturalWidth + "×" + img.naturalHeight + ") — ready to slice.";
    }).catch(function () {
      pendingSlice = null; $("sliceBtn").disabled = true;
      statusEl.textContent = "That file could not be read as an image.";
    });
  };
  reader.readAsDataURL(file);
});
$("sliceBtn").addEventListener("click", function () {
  if (!pendingSlice) return;
  var statusEl = $("sliceStatusEl");
  statusEl.textContent = "Slicing…";
  sliceDataURL(pendingSlice.dataUrl, pendingSlice.name).then(function (made) {
    statusEl.textContent = "Sliced " + made.length + " layers into the bins: " + made.map(function (e) { return e.name; }).join(" · ");
    toast("Full-body doll sliced into separate layers in the bins");
  }).catch(function () {
    statusEl.textContent = "Slicing failed — try a GIF or PNG doll under a few MB.";
  });
});

/* ---------------- recovered sprite pack (optional, hosted next to this page) ---------------- */
var ASSET_BASE = (typeof window.DOLLZ_REALM_BASE === "string") ? window.DOLLZ_REALM_BASE : "";
var MANIFEST_VERSION = "20261218i";
(function () { var b = $("realmBannerImg"); if (b) b.src = assetUrl("assets/dollz-realm-banner.gif"); })();
function assetUrl(p) {
  if (!p) return "";
  if (/^(https?:|data:|blob:)/i.test(p)) return p;
  return ASSET_BASE + p.replace(/^src\/sprites\//, "sprites/");
}
function loadRecoveredManifest() {
  return fetch(assetUrl("sprites/manifest.json") + "?v=" + MANIFEST_VERSION, { cache: "no-cache" }).then(function (r) {
    if (!r.ok) throw new Error("no recovered pack");
    return r.json();
  }).then(function (data) {
    var added = 0;
    Object.keys(data.sprites || {}).forEach(function (cat) {
      (data.sprites[cat] || []).forEach(function (e) {
        if (e && e.id && e.src && !ENTRY_BY_ID[e.id]) {
          pushManifestSprite({ id: e.id, cat: e.cat || cat, name: e.name || e.id, src: assetUrl(e.src), w: e.w || 56, h: e.h || 72, dispScale: e.dispScale });
          added++;
        }
      });
    });
    if (added) {
      renderBins(); applyTabFilterCurrent(); noteManifestChanged();
      var statsEl = $("manifestStatsEl");
      if (statsEl) statsEl.textContent = "Recovered sprite pack loaded: " + added + " sprites in the bins.";
      if (window.console) console.log("Dollz Realm: loaded " + added + " recovered sprites from src/sprites/manifest.json");
    }
    return added;
  }).catch(function () { return 0; /* single-file offline mode: built-in sprites only */ });
}

/* keep the phone tabs bar pinned exactly under the sticky stage */
function syncStageStickVar() {
  var parts = [
    document.querySelector("#stageSection > .stage-bar"),
    $("stageViewportWrap"),
    document.querySelector("#stageViewportWrap + .control-bar")
  ];
  var h = 0;
  parts.forEach(function (el) { if (el) h += el.offsetHeight; });
  if (h) document.documentElement.style.setProperty("--stageStickH", h + "px");
}
if (window.ResizeObserver) {
  [document.querySelector("#stageSection > .stage-bar"), $("stageViewportWrap"), document.querySelector("#stageViewportWrap + .control-bar")].forEach(function (el) {
    if (el) new ResizeObserver(syncStageStickVar).observe(el);
  });
}
window.addEventListener("resize", syncStageStickVar);
syncStageStickVar();

/* ---------------- init ---------------- */
renderBins();
document.addEventListener("pointerdown", function () { window.__dollzTouched = true; }, true);
loadRecoveredManifest().then(function (added) {
  if (added && !window.__dollzTouched) { dressRecovered(); selectPlaced(null, false); }
});
setZoom(1);
fitZoom();
var resizeTimer = null;
window.addEventListener("resize", function () {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(function () { if (!userZoomed) fitZoom(); }, 150);
});
$("manifestStatsEl").textContent = Object.keys(ENTRY_BY_ID).length + " built-in prop sprites registered — build the clean manifest to verify every entry.";
/* stage starts empty — the recovered default doll dresses itself once the manifest loads */
selectPlaced(null, false);
syncUndoBtn(); updateChrome();

/* small public API for tinkering (and automated checks) */
window.DollzRealm = {
  manifest: SPRITE_MANIFEST,
  entries: ENTRY_BY_ID,
  addById: function (id, x, y) {
    var e = ENTRY_BY_ID[id]; if (!e) return null;
    var p = (x === undefined) ? centerPlaced(e) : addPlaced(e, x, y, true);
    return { uid: p.uid, id: p.entry.id, x: p.x, y: p.y };
  },
  placedList: function () {
    return placed.map(function (p, i) { return { uid: p.uid, id: p.entry.id, name: p.entry.name, x: p.x, y: p.y, layer: i + 1 }; });
  },
  selected: function () {
    var p = findPlaced(selectedUid);
    return p ? { uid: p.uid, id: p.entry.id, name: p.entry.name, x: p.x, y: p.y } : null;
  },
  selectById: function (id) {
    for (var i = placed.length - 1; i >= 0; i--) {
      if (placed[i].entry.id === id) { selectPlaced(placed[i].uid, true); return this.selected(); }
    }
    return null;
  },
  nudge: nudge,
  setZoom: setZoom,
  exportBlob: function () { return exportDollPNG(false); },
  dressStarter: function () {
    dressRecovered();
  },
  addExternalSprite: addExternalSprite,
  buildCleanManifest: buildCleanManifest,
  gatherToCenter: gatherSelectionToCenter,
  groupList: function () { return groupUids.slice(); },
  screenshotBlob: function () { return screenshotCanvas().then(canvasBlob); },
  aiRealizeDoll: aiRealizeDoll,
  manifestCounts: manifestCounts,
  sliceDataURL: sliceDataURL,
  loadRecoveredManifest: loadRecoveredManifest,
  clearStage: function () { $("clearBtn").click(); },
  stageSize: { w: STAGE_W, h: STAGE_H }
};

/* ---------------- Layout toggle (Side-by-Side vs Stacked, inspired by klk-pawz) ---------------- */
(function () {
  var grid = $("workspaceGrid");
  var btn = $("layoutToggleBtn");
  if (!grid || !btn) return;
  function applyLayout(mode) {
    var isSide = (mode !== "stack");
    grid.classList.toggle("layout-side", isSide);
    grid.classList.toggle("layout-stack", !isSide);
    btn.textContent = isSide ? "Layout: Side-by-Side" : "Layout: Stacked";
    try { localStorage.setItem("dollzRealmLayout", isSide ? "side" : "stack"); } catch (e) {}
    setTimeout(function () { if (!userZoomed) fitZoom(); }, 40);
  }
  var saved = "side";
  try { saved = localStorage.getItem("dollzRealmLayout") || "side"; } catch (e) {}
  applyLayout(saved);
  btn.addEventListener("click", function () {
    applyLayout(grid.classList.contains("layout-side") ? "stack" : "side");
  });
})();

/* ---------------- History & Kellie "Sunnie" Hatley's 29 Hand-Drawn Dolls Modal ---------------- */
(function () {
  var modal = $("historyModal");
  var openBtn = $("openHistoryBtn");
  var closeBtn = $("closeHistoryBtn");
  var grid = $("sunnieGalleryGrid");
  if (!modal || !openBtn || !closeBtn || !grid) return;

  function renderSunnieGallery() {
    var list = (SPRITE_MANIFEST.gallery || []).filter(function (e) {
      return e && e.src && e.src.indexOf("handdrawn/") !== -1;
    });
    grid.innerHTML = "";
    list.forEach(function (entry) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sunnie-doll-card";
      btn.title = "Tap to place " + entry.name + " on the stage";
      var img = document.createElement("img");
      img.src = entry.src;
      img.alt = entry.name + " by Kellie Sunnie Hatley";
      img.loading = "eager"; img.decoding = "async";
      var lbl = document.createElement("span");
      lbl.textContent = entry.name;
      btn.appendChild(img);
      btn.appendChild(lbl);
      btn.addEventListener("click", function () {
        centerPlaced(entry);
        modal.hidden = true;
        toast(entry.name + " placed on stage!");
      });
      grid.appendChild(btn);
    });
  }

  openBtn.addEventListener("click", function () {
    renderSunnieGallery();
    modal.hidden = false;
  });
  closeBtn.addEventListener("click", function () { modal.hidden = true; });
  modal.addEventListener("click", function (e) {
    if (e.target === modal) modal.hidden = true;
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !modal.hidden) modal.hidden = true;
  });
})();

