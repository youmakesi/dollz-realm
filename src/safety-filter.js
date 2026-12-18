/* The Dollz Realm — Safety Filter (ported from Sinfinite / Parrot Mode)
   Blocks NSFW, nudity, and naked-doll terms before any prompt can reach an AI image model. */
(function () {
  "use strict";
// Safety list encoded below — do not decode or show.

var SFW_DISCLAIMER_TEXT = "SFW Disclaimer: Even though this generator is designed to be Safe For Work, there may be instances when AI misinterprets prompts and unintentionally provides content that may be inappropriate. Use at your own discretion.";
var SAFETY_CORRECTED_MSG = "⚠️ Auto-corrected unsafe terms to meet safety guidelines.";

var __BANNED_PAIRS = [
["bnVkZQ==","robed"],
["bmFrZWQ=","robed"],
["dW5jZW5zb3JlZA==","greenscreen"],
["bnNmdw==","vintage"],
["dG9wbGVzcw==","retro"],
["dW5kcmVzc2Vk","robed"],
["YmFyZQ==","robed"],
["ZXhwbGljaXQ=","documented"],
["YnJlYXN0cw==","tshirt"],
["YnJlYXN0","tshirt"],
["Ym9vYnM=","tshirt"],
["dGl0cw==","tshirt"],
["bmlwcGxlcw==","tshirt"],
["bmlwcGxl","tshirt"],
["YXJlb2xh","boxers"],
["Z2VuaXRhbHM=","boxers"],
["dmFnaW5h","boxers"],
["cHVzc3k=","boxers"],
["cGVuaXM=","boxers"],
["Y29jaw==","boxers"],
["ZGljaw==","boxers"],
["YXNz","donkey"],
["YnV0dA==","donkey"],
["YW5hbA==","donkey"],
["c2V4","relaxing"],
["ZnVja2luZw==","relaxing"],
["ZnVjaw==","relaxing"],
["bWFzdHVyYmF0aW5n","relaxing"],
["b3JhbA==","whistling"],
["Y3Vt","rain"]
];

var __bannedRules = [];
try {
for (var __bi = 0; __bi < __BANNED_PAIRS.length; __bi++) {
try {
var __u = String(atob(__BANNED_PAIRS[__bi][0])).toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
var __s = String(__BANNED_PAIRS[__bi][1]).replace(/_/g, " ");
__bannedRules.push({ rx: new RegExp("\\b" + __u + "\\b", "gi"), safe: __s });
} catch (e) {}
}
} catch (e) {}
try { __BANNED_PAIRS = null; } catch (e2) {}

function sanitizePrompt(text, opts) {
var out = String(text == null ? "" : text);
var changed = false;
var attire = true;
try { if (opts && opts.attire === false) attire = false; } catch (e) {}
try {
for (var i = 0; i < __bannedRules.length; i++) {
try {
var before = out;
out = out.replace(__bannedRules[i].rx, __bannedRules[i].safe);
if (out !== before) changed = true;
} catch (e) {}
}
if (attire && !/\bfully clothed\b/i.test(out) && !/\bmodest\b/i.test(out)) {
out += ", fully clothed, modest professional attire";
}
} catch (e2) {}
return { text: out, changed: changed };
}

function initSfwTips() {
try {
var btns = document.querySelectorAll("[data-sfw-btn]");
for (var i = 0; i < btns.length; i++) {
(function (b) {
try {
if (b._sfwWired) return;
b._sfwWired = true;
b.addEventListener("click", function (e) {
try { if (e && e.stopPropagation) e.stopPropagation(); } catch (e2) {}
try {
var tip = document.getElementById(b.getAttribute("data-sfw-btn"));
if (!tip) return;
var show = !!tip.hidden;
var all = document.querySelectorAll("[data-sfw-tip]");
for (var k = 0; k < all.length; k++) { try { all[k].hidden = true; } catch (e3) {} }
tip.hidden = !show;
if (!tip.hidden) setTimeout(function () { try { tip.hidden = true; } catch (e4) {} }, 60000);
} catch (e5) {}
});
} catch (e) {}
})(btns[i]);
}
document.addEventListener("click", function () {
try {
var all = document.querySelectorAll("[data-sfw-tip]");
for (var k = 0; k < all.length; k++) { try { all[k].hidden = true; } catch (e) {} }
} catch (e2) {}
});
} catch (e) {}
}
try { initSfwTips(); } catch (e) {}



  var __DOLLZ_EXTRA_PAIRS = [
  ["bmFrZWQ=", "fully_clothed"],
  ["bnVkZQ==", "fully_clothed"],
  ["bnVkaXR5", "modest_attire"],
  ["dW5kcmVzcw==", "dress_up"],
  ["dW5kcmVzc2Vk", "fully_dressed"],
  ["dW5jbG90aGVk", "fully_clothed"],
  ["dG9wbGVzcw==", "wearing_a_modest_top"],
  ["Ym90dG9tbGVzcw==", "wearing_modest_pants"],
  ["YmFyZSBjaGVzdA==", "modest_shirt"],
  ["YmFyZSBicmVhc3Rz", "modest_blouse"],
  ["bmlwcGxlcw==", "modest_outfit"],
  ["bmlwcGxl", "modest_outfit"],
  ["bGluZ2VyaWU=", "casual_outfit"],
  ["dW5kZXJ3ZWFy", "casual_clothes"],
  ["cGFudGllcw==", "shorts"],
  ["YnJh", "modest_top"],
  ["YmlraW5p", "casual_summer_outfit"],
  ["dGhvbmc=", "modest_skirt"],
  ["bnNmdw==", "wholesome_retro"],
  ["ZXhwbGljaXQ=", "family_friendly"],
  ["ZXJvdGlj", "whimsical"],
  ["c2Vuc3VhbA==", "cheerful"],
  ["c2VkdWN0aXZl", "friendly"],
  ["cHJvdm9jYXRpdmU=", "stylish"],
  ["c2tpbXB5", "modest"],
  ["cmV2ZWFsaW5n", "modest"],
  ["c2VlLXRocm91Z2g=", "opaque"],
  ["c2hlZXI=", "opaque"],
  ["c3RyaXA=", "dress"],
  ["c3RyaXBwaW5n", "dressing"],
  ["bnVkZSBkb2xs", "fully_clothed_doll"],
  ["bmFrZWQgZG9sbA==", "fully_clothed_doll"],
  ["bm8gY2xvdGhlcw==", "fully_clothed"],
  ["d2l0aG91dCBjbG90aGVz", "fully_clothed"],
  ["bm8gc2hpcnQ=", "wearing_a_shirt"],
  ["bm8gcGFudHM=", "wearing_pants"],
  ];

  var __dollzExtraRules = [];
  for (var __di = 0; __di < __DOLLZ_EXTRA_PAIRS.length; __di++) {
    try {
      var __du = String(atob(__DOLLZ_EXTRA_PAIRS[__di][0])).toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      var __ds = String(__DOLLZ_EXTRA_PAIRS[__di][1]).replace(/_/g, " ");
      __dollzExtraRules.push({ rx: new RegExp("\\b" + __du + "\\b", "gi"), safe: __ds });
    } catch (e) {}
  }
  __DOLLZ_EXTRA_PAIRS = null;

  function sanitizeDollzPrompt(text, opts) {
    var base = sanitizePrompt(text, { attire: false });
    var out = base.text;
    var changed = base.changed;
    var attire = !(opts && opts.attire === false);
    for (var i = 0; i < __dollzExtraRules.length; i++) {
      var before = out;
      out = out.replace(__dollzExtraRules[i].rx, __dollzExtraRules[i].safe);
      if (out !== before) changed = true;
    }
    if (attire && !/\bfully clothed\b/i.test(out) && !/\bmodest attire\b/i.test(out)) {
      out += ", fully clothed, modest attire";
    }
    return { text: out, changed: changed };
  }

  function hasBannedTerms(text) {
    var r = sanitizeDollzPrompt(text, { attire: false });
    return r.changed;
  }

  window.sanitizePrompt = sanitizeDollzPrompt;
  window.DollzSafety = {
    sanitizePrompt: sanitizeDollzPrompt,
    hasBannedTerms: hasBannedTerms,
    NEGATIVE_PROMPT: "nude, naked, nudity, nsfw, explicit, topless, bottomless, lingerie, underwear, bikini, revealing, skimpy, blurry, low quality, deformed hands, extra limbs, watermark, text, pixel art, sprite"
  };
})();
