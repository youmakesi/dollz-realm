/* The Dollz Realm boot: host gate, then CSS, HTML partial, and scripts in strict order.
   Used by both the GitHub Pages index.html and the one-line Perchance reverse loader. */
(function () {
  "use strict";
  var VERSION = "20261219a";
  var PAGES_HOST = "youmakesi.github.io";
  var PAGES_PREFIX = "/dollz-realm/";
  var PAGES_URL = "https://youmakesi.github.io/dollz-realm/";
  var SLUGS = ["dollz-realm", "dollz"];
  var PERCHANCE_HOST = /^([a-z0-9-]+\.)?perchance\.org$/;
  var STYLES = [
    "src/css/dollz.css"
  ];
  var PARTIALS = [
    "src/partials/app.html"
  ];
  var SCRIPTS = [
    "src/safety-filter.js",
    "src/dap.js",
    "src/dollz-app.js"
  ];

  function checkHost() {
    var h = location.hostname, p = location.pathname;
    var ok = false, where = "";
    if (h === PAGES_HOST) {
      ok = (p === PAGES_PREFIX.slice(0, -1) || p.indexOf(PAGES_PREFIX) === 0);
      where = "pages";
    } else if (h === "localhost" || h === "127.0.0.1") {
      ok = true;
      where = "pages";
    } else if (PERCHANCE_HOST.test(h)) {
      var slug = p.replace(/^\/+/, "").split("/")[0];
      ok = (SLUGS.indexOf(slug) !== -1);
      where = "perchance";
    }
    return { ok: ok, where: where };
  }

  var gate = checkHost();
  if (!gate.ok) {
    var msg = document.createElement("p");
    msg.textContent = "This page is not available here.";
    msg.style.cssText = "font:13px sans-serif;color:#888;text-align:center;margin:40px 16px";
    (document.body || document.documentElement).appendChild(msg);
    return;
  }

  var BASE = (gate.where === "pages") ? "" : PAGES_URL;
  window.DOLLZ_REALM_BASE = BASE;
  window.DOLLZ_REALM_VERSION = VERSION;
  window.DOLLZ_REALM_MODE = gate.where;

  function u(path) { return BASE + path + "?v=" + VERSION; }

  if (!document.querySelector('meta[name="viewport"]')) {
    var vm = document.createElement("meta");
    vm.name = "viewport";
    vm.content = "width=device-width, initial-scale=1.0, viewport-fit=cover";
    document.head.appendChild(vm);
  }

  STYLES.forEach(function (href) {
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = u(href);
    document.head.appendChild(link);
  });

  function loadScripts(idx) {
    if (idx >= SCRIPTS.length) return;
    var s = document.createElement("script");
    s.src = u(SCRIPTS[idx]);
    s.charset = "utf-8";
    s.onload = function () { loadScripts(idx + 1); };
    s.onerror = function () { console.error("Dollz Realm: failed to load", SCRIPTS[idx]); loadScripts(idx + 1); };
    document.body.appendChild(s);
  }

  function mount() {
    Promise.all(PARTIALS.map(function (p) {
      return fetch(u(p)).then(function (r) {
        if (!r.ok) throw new Error("Failed to load " + p);
        return r.text();
      });
    })).then(function (chunks) {
      var rootEl = document.getElementById("dollzRoot");
      if (!rootEl) {
        rootEl = document.createElement("div");
        rootEl.id = "dollzRoot";
        document.body.appendChild(rootEl);
      }
      rootEl.innerHTML = chunks.join("\n");
      loadScripts(0);
    }).catch(function (err) {
      console.error("Dollz Realm boot failed:", err);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
