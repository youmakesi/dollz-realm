/* dap.js — "Drag A Prop, Drop A Prop"
   Old-school instant drag-and-drop engine built for crisp mobile thumb & mouse control.
   - Pointer Events + setPointerCapture so fast flicks never drop a sprite
   - transform: translate3d(x, y, 0) inside requestAnimationFrame (zero left/top reflow during drag)
   - Parts-bin touch-action: pan-y with smart scroll-vs-drag threshold + tap-to-place */
(function (global) {
  "use strict";

  var TOUCH_HOLD_MS = 160;
  var TOUCH_SCROLL_PX = 10;
  var TOUCH_DRAG_PX = 10;
  var MOUSE_DRAG_PX = 6;

  function createStageDragger(opts) {
    var stageEl = opts.stageEl;
    var getZoom = opts.getZoom;
    var onCommit = opts.onCommit;
    var onCancel = opts.onCancel;

    var active = null;
    var rafId = 0;
    var pendingX = 0;
    var pendingY = 0;

    function flushFrame() {
      rafId = 0;
      if (!active || !active.moved) return;
      var z = getZoom() || 1;
      var dx = (pendingX - active.startX) / z;
      var dy = (pendingY - active.startY) / z;
      for (var i = 0; i < active.members.length; i++) {
        var m = active.members[i];
        var nextX = m.origX + dx;
        var nextY = m.origY + dy;
        if (opts.clamp) {
          var c = opts.clamp(m.p, nextX, nextY);
          nextX = c.x;
          nextY = c.y;
        }
        var tx = Math.round(nextX) - Math.round(m.origX);
        var ty = Math.round(nextY) - Math.round(m.origY);
        m.curX = nextX;
        m.curY = nextY;
        m.p.el.style.transform = "translate3d(" + tx + "px," + ty + "px,0)";
      }
    }

    function onMove(e) {
      if (!active || e.pointerId !== active.pointerId) return;
      pendingX = e.clientX;
      pendingY = e.clientY;
      var z = getZoom() || 1;
      var dist = Math.abs(e.clientX - active.startX) + Math.abs(e.clientY - active.startY);
      if (!active.moved && dist / z > 2) {
        active.moved = true;
        for (var i = 0; i < active.members.length; i++) {
          active.members[i].p.el.classList.add("dap-dragging");
        }
      }
      if (active.moved && !rafId) {
        rafId = requestAnimationFrame(flushFrame);
      }
    }

    function finish(e, cancelled) {
      if (!active || e.pointerId !== active.pointerId) return;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      var drag = active;
      active = null;
      stageEl.removeEventListener("pointermove", onMove);
      stageEl.removeEventListener("pointerup", onUp);
      stageEl.removeEventListener("pointercancel", onCancelEvt);
      try {
        if (stageEl.hasPointerCapture && stageEl.hasPointerCapture(drag.pointerId)) {
          stageEl.releasePointerCapture(drag.pointerId);
        }
      } catch (err) {}

      for (var i = 0; i < drag.members.length; i++) {
        var m = drag.members[i];
        m.p.el.style.transform = "";
        m.p.el.classList.remove("dap-dragging");
        if (!cancelled && drag.moved) {
          m.p.x = m.curX;
          m.p.y = m.curY;
        }
      }
      if (cancelled) {
        if (onCancel) onCancel(drag);
      } else {
        if (onCommit) onCommit(drag);
      }
    }

    function onUp(e) { finish(e, false); }
    function onCancelEvt(e) { finish(e, true); }

    return {
      start: function (e, members) {
        if (active) return;
        pendingX = e.clientX;
        pendingY = e.clientY;
        active = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          moved: false,
          members: members.map(function (p) {
            return { p: p, origX: p.x, origY: p.y, curX: p.x, curY: p.y };
          })
        };
        try {
          if (stageEl.setPointerCapture) stageEl.setPointerCapture(e.pointerId);
        } catch (err) {}
        stageEl.addEventListener("pointermove", onMove);
        stageEl.addEventListener("pointerup", onUp);
        stageEl.addEventListener("pointercancel", onCancelEvt);
      },
      isDragging: function () { return !!active; }
    };
  }

  function createBinDragger(opts) {
    var ghostEl = opts.ghostEl;
    var ghostImgEl = opts.ghostImgEl;
    var getZoom = opts.getZoom;
    var isOverStage = opts.isOverStage;
    var onDropOnStage = opts.onDropOnStage;
    var onTap = opts.onTap;
    var onHoverChange = opts.onHoverChange;
    var getEntrySize = opts.getEntrySize;

    var cand = null;
    var rafId = 0;
    var ghostX = 0;
    var ghostY = 0;

    function flushGhost() {
      rafId = 0;
      if (!cand || !cand.dragging) return;
      var x = Math.round(ghostX - cand.grabOX);
      var y = Math.round(ghostY - cand.grabOY);
      ghostEl.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      if (onHoverChange) onHoverChange(isOverStage(ghostX, ghostY));
    }

    function activateDrag(clientX, clientY) {
      if (!cand || cand.dragging) return;
      cand.dragging = true;
      clearHoldTimer();
      var sz = getEntrySize(cand.entry);
      var z = getZoom() || 1;
      cand.grabOX = (sz.w * z) / 2;
      cand.grabOY = (sz.h * z) / 2;
      ghostImgEl.src = cand.entry.src;
      ghostImgEl.style.width = Math.round(sz.w * z) + "px";
      ghostImgEl.style.height = Math.round(sz.h * z) + "px";
      ghostX = clientX;
      ghostY = clientY;
      ghostEl.style.display = "block";
      ghostEl.style.transform = "translate3d(" + Math.round(ghostX - cand.grabOX) + "px," + Math.round(ghostY - cand.grabOY) + "px,0)";
      document.body.classList.add("dap-bin-dragging");
      try {
        if (cand.cardEl && cand.cardEl.setPointerCapture) {
          cand.cardEl.setPointerCapture(cand.pointerId);
        }
      } catch (err) {}
    }

    function clearHoldTimer() {
      if (cand && cand.holdTimer) {
        clearTimeout(cand.holdTimer);
        cand.holdTimer = 0;
      }
    }

    function cleanup() {
      clearHoldTimer();
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      ghostEl.style.display = "none";
      ghostEl.style.transform = "";
      document.body.classList.remove("dap-bin-dragging");
      if (onHoverChange) onHoverChange(false);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onCancel);
      if (cand && cand.cardEl) {
        try {
          if (cand.cardEl.hasPointerCapture && cand.cardEl.hasPointerCapture(cand.pointerId)) {
            cand.cardEl.releasePointerCapture(cand.pointerId);
          }
        } catch (err) {}
      }
      cand = null;
    }

    function onMove(e) {
      if (!cand || e.pointerId !== cand.pointerId) return;
      var dx = e.clientX - cand.startX;
      var dy = e.clientY - cand.startY;
      if (!cand.dragging) {
        if (cand.isTouch) {
          if (Math.abs(dy) > TOUCH_SCROLL_PX && Math.abs(dy) >= Math.abs(dx)) {
            cleanup();
            return;
          }
          if (Math.abs(dx) > TOUCH_DRAG_PX && Math.abs(dx) > Math.abs(dy) * 1.1) {
            activateDrag(e.clientX, e.clientY);
          }
        } else {
          if (Math.hypot(dx, dy) > MOUSE_DRAG_PX) {
            activateDrag(e.clientX, e.clientY);
          }
        }
      }
      if (cand && cand.dragging) {
        e.preventDefault();
        ghostX = e.clientX;
        ghostY = e.clientY;
        if (!rafId) rafId = requestAnimationFrame(flushGhost);
      }
    }

    function onUp(e) {
      if (!cand || e.pointerId !== cand.pointerId) return;
      var cur = cand;
      cleanup();
      if (cur.dragging) {
        if (isOverStage(e.clientX, e.clientY)) {
          onDropOnStage(cur.entry, e.clientX, e.clientY, cur.grabOX, cur.grabOY);
        }
      } else {
        onTap(cur.entry);
      }
    }

    function onCancel(e) {
      if (!cand || e.pointerId !== cand.pointerId) return;
      cleanup();
    }

    return {
      bindCard: function (cardEl, entry) {
        cardEl.addEventListener("pointerdown", function (e) {
          if (e.button !== undefined && e.button > 0) return;
          if (cand) return;
          var isTouch = (e.pointerType === "touch");
          if (!isTouch) e.preventDefault();
          cand = {
            pointerId: e.pointerId,
            entry: entry,
            cardEl: cardEl,
            isTouch: isTouch,
            startX: e.clientX,
            startY: e.clientY,
            dragging: false,
            grabOX: 0,
            grabOY: 0,
            holdTimer: 0
          };
          if (isTouch) {
            cand.holdTimer = setTimeout(function () {
              if (cand && !cand.dragging) {
                activateDrag(cand.startX, cand.startY);
              }
            }, TOUCH_HOLD_MS);
          }
          document.addEventListener("pointermove", onMove, { passive: false });
          document.addEventListener("pointerup", onUp);
          document.addEventListener("pointercancel", onCancel);
        });
      }
    };
  }

  global.DAP = {
    version: "1.0.0",
    createStageDragger: createStageDragger,
    createBinDragger: createBinDragger
  };
})(window);
