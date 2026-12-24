/* rs-buttons.js (22 Dec 2026): shared button helpers for the pilot app (jobs.html) and the owner app (owner.html).
   Brings its own styles, needs nothing else, and the pages still work without it (they check window.RSBtn).

   1 Hold to confirm. A button with data-hold="<question>" only runs its normal click after a press of about 1 second:
     touch, mouse, or Enter/Space held down. A fill shows how far along it is. Letting go early cancels it and says so.
     A click with no press at all (a screen reader or switch) asks the question in a confirm box instead.
   2 Disabled with a reason. RSBtn.why(btn, reason, tip) sets disabled, aria-disabled and title, and writes the reason
     in the line named by the button's aria-describedby. With no reason the button is enabled and the line shows tip.
   3 Busy, tick, error. RSBtn.run(btn, fn, opt) shows a spinner while fn() runs (after 150 ms, so quick ones do not
     flash), then a tick when fn gives true or {ok:true}, or the error line when it gives false or {ok:false, error}.
     Anything else (for example a cancelled confirm box) puts the button back quietly. A second press while it runs,
     or a press on a new copy of the button with the same opt.key, does nothing, so nothing is sent twice.
*/
(function () {
  'use strict';
  if (window.RSBtn) return;
  var HOLD_MS = 1000, TICK_MS = 700, SPIN_DELAY = 150;
  var css = '' +
    '.rsb-hold{position:relative;isolation:isolate;overflow:hidden;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:manipulation;}' +
    '.rsb-fill{position:absolute;left:0;top:0;bottom:0;width:100%;z-index:-1;background:currentColor;opacity:.22;transform:scaleX(0);transform-origin:left center;pointer-events:none;}' +
    '.rsb-holding .rsb-fill{transform:scaleX(1);transition:transform ' + HOLD_MS + 'ms linear;}' +
    '.rsb-sr{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;}' +
    '.rsb-spin{display:inline-block;width:1em;height:1em;margin-right:.45em;vertical-align:-.15em;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:rsb-rot .7s linear infinite;}' +
    '.rsb-tick{display:inline-block;width:.42em;height:.8em;margin:0 .55em 0 .15em;vertical-align:-.05em;border:solid currentColor;border-width:0 .16em .16em 0;transform:rotate(45deg);}' +
    '@keyframes rsb-rot{to{transform:rotate(360deg);}}' +
    '@media (prefers-reduced-motion:reduce){.rsb-spin{animation-duration:2s;}}' +
    '.rsb-busy{cursor:progress!important;}' +
    '.rsb-msg{display:block;flex-basis:100%;font-size:12.5px;line-height:1.35;margin-top:5px;color:#5B6577;}' +
    '.rsb-msg[hidden]{display:none;}' +
    '.rsb-msg.rsb-why-on{color:#8A4B00;}' +
    '.rsb-tip{position:fixed;z-index:2147483000;box-sizing:border-box;padding:8px 10px;border-radius:8px;background:#1C2B4A;color:#fff;font:600 13px/1.35 system-ui,-apple-system,sans-serif;text-align:center;pointer-events:none;box-shadow:0 4px 14px rgba(0,0,0,.25);}' +
    '.rsb-tip[hidden]{display:none;}' +
    '.rsb-err{display:block;flex-basis:100%;font-size:12.5px;line-height:1.35;margin-top:5px;color:#B3261E;font-weight:600;}';
  function addCss() {
    if (document.getElementById('rsb-css')) return;
    var s = document.createElement('style'); s.id = 'rsb-css'; s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  }
  addCss();

  var busyKeys = {};
  var holdTimer = null, holdBtn = null;

  function msgFor(b) {
    var id = b.getAttribute('aria-describedby');
    var el = id ? document.getElementById(id.split(/\s+/)[0]) : null;
    return el;
  }
  function errFor(b, make) {
    var n = b.nextElementSibling;
    if (n && n.classList && n.classList.contains('rsb-err')) return n;
    if (!make) return null;
    n = document.createElement('span'); n.className = 'rsb-err'; n.setAttribute('role', 'alert');
    b.insertAdjacentElement('afterend', n);
    return n;
  }
  function clearErr(b) { var e = errFor(b, false); if (e) e.remove(); }
  function say(b, text) {
    // a short spoken message for screen readers (Saved, Hold to confirm, ...)
    var live = document.getElementById('rsb-live');
    if (!live) { live = document.createElement('div'); live.id = 'rsb-live'; live.className = 'rsb-sr'; live.setAttribute('aria-live', 'polite'); document.body.appendChild(live); }
    live.textContent = ''; setTimeout(function () { live.textContent = text; }, 30);
  }

  // == 2 disabled with a reason ==
  function why(b, reason, tip) {
    if (!b) return;
    reason = reason || '';
    if (b._rsbBusy) { b._rsbWhy = [reason, tip]; return; }   // applied when the run ends
    b.disabled = !!reason;
    if (reason) { b.setAttribute('aria-disabled', 'true'); b.title = reason; }
    else { b.removeAttribute('aria-disabled'); if (b.hasAttribute('data-hold')) b.title = 'Press and hold to confirm'; else b.removeAttribute('title'); }
    var m = msgFor(b);
    if (m) {
      var t = reason || tip || '';
      m.textContent = t; m.hidden = !t;
      m.classList.toggle('rsb-why-on', !!reason);
    }
  }

  // == 3 busy, tick, error ==
  function ok(res) { return res === true || (res && typeof res === 'object' && res.ok === true); }
  function bad(res) { return res === false || (res && typeof res === 'object' && res.ok === false); }
  function spin(b) {
    if (!b._rsbBusy || b.querySelector('.rsb-spin')) return;
    var s = document.createElement('span'); s.className = 'rsb-spin'; s.setAttribute('aria-hidden', 'true'); b.insertBefore(s, b.firstChild);
  }
  function setBusy(b, on, now) {
    if (on) {
      b._rsbBusy = true; b.classList.add('rsb-busy'); b.setAttribute('aria-busy', 'true'); b.setAttribute('aria-disabled', 'true');
      if (now) spin(b); else b._rsbSpinT = setTimeout(function () { spin(b); }, SPIN_DELAY);
    } else {
      clearTimeout(b._rsbSpinT); b._rsbBusy = false; b.classList.remove('rsb-busy'); b.removeAttribute('aria-busy');
      if (!b.disabled) b.removeAttribute('aria-disabled');
      var s = b.querySelectorAll('.rsb-spin,.rsb-tick'); for (var i = 0; i < s.length; i++) s[i].remove();
      if (b._rsbWhy) { var w = b._rsbWhy; b._rsbWhy = null; why(b, w[0], w[1]); }
    }
  }
  function showTick(b) {
    var s = b.querySelector('.rsb-spin'); if (s) s.remove();
    if (!b.querySelector('.rsb-tick')) { var t = document.createElement('span'); t.className = 'rsb-tick'; t.setAttribute('aria-hidden', 'true'); b.insertBefore(t, b.firstChild); }
  }
  function wait(ms) { return new Promise(function (k) { setTimeout(k, ms); }); }
  async function run(b, fn, opt) {
    opt = opt || {};
    var key = opt.key || '';
    if (!b || b._rsbBusy || (key && busyKeys[key])) return undefined;
    if (key) { busyKeys[key] = 1; b.setAttribute('data-rsb', key); }
    clearErr(b); setBusy(b, true);
    var res, err = null;
    try { res = await fn(b); } catch (e) { err = e; }
    if (err) res = { ok: false, error: (opt.offline || 'Could not connect. Check your signal and try again.') };
    var all = key ? document.querySelectorAll('[data-rsb="' + key.replace(/"/g, '') + '"]') : [b];
    try {
      if (ok(res)) {
        for (var i = 0; i < all.length; i++) showTick(all[i]);
        say(b, opt.done || 'Done');
        await wait(opt.tickMs != null ? opt.tickMs : TICK_MS);
      }
    } finally {
      if (key) delete busyKeys[key];
      all = key ? document.querySelectorAll('[data-rsb="' + key.replace(/"/g, '') + '"]') : [b];
      for (var j = 0; j < all.length; j++) setBusy(all[j], false);
      if (all.length === 0 || [].indexOf.call(all, b) < 0) setBusy(b, false);
    }
    if (bad(res)) {
      var msg = (res && res.error) || opt.fail || 'That did not go through. Try again.';
      var at = b.isConnected ? b : (all.length ? all[0] : null);   // the page may have drawn the button again meanwhile
      if (at) { var e = errFor(at, true); e.textContent = msg; }
      say(b, msg);
    }
    if (typeof opt.after === 'function') { try { await opt.after(res); } catch (e2) { /* the page shows its own message */ } }
    return res;
  }
  // a copy of a busy button drawn again by the page keeps its spinner (and stays locked)
  function rebusy(root) {
    var keys = Object.keys(busyKeys); if (!keys.length) return;
    var list = (root || document).querySelectorAll ? (root || document).querySelectorAll('[data-rsb]') : [];
    for (var i = 0; i < list.length; i++) { var k = list[i].getAttribute('data-rsb'); if (busyKeys[k] && !list[i]._rsbBusy) setBusy(list[i], true, true); }
  }
  if (window.MutationObserver) {
    var mo = new MutationObserver(function () { if (Object.keys(busyKeys).length) rebusy(document); });
    var start = function () { mo.observe(document.body, { childList: true, subtree: true }); };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  }

  // == 1 hold to confirm ==
  function holdOf(t) { return t && t.closest ? t.closest('[data-hold]') : null; }
  function prep(b) {
    if (b._rsbPrep) return;
    b._rsbPrep = true; b.classList.add('rsb-hold');
    if (!b.querySelector('.rsb-fill')) { var f = document.createElement('span'); f.className = 'rsb-fill'; f.setAttribute('aria-hidden', 'true'); b.insertBefore(f, b.firstChild); }
    if (!b.title) b.title = 'Press and hold to confirm';
  }
  // How-to hints float over the page next to the button and never move anything, so a finger that is still down (or the
  // tap that follows) always lands on what it was pressing.
  function hint(b, text) {
    var t = document.getElementById('rsb-tip');
    if (!t) { t = document.createElement('div'); t.id = 'rsb-tip'; t.className = 'rsb-tip'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = text; t.hidden = false;
    var r = b.getBoundingClientRect(), w = Math.min(260, window.innerWidth - 16);
    t.style.width = w + 'px';
    t.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    var h = t.offsetHeight || 40;
    t.style.top = (r.top > h + 14 ? r.top - h - 8 : Math.min(window.innerHeight - h - 8, r.bottom + 8)) + 'px';
    clearTimeout(hintT); hintT = setTimeout(function () { t.hidden = true; }, 3000);
  }
  var hintT = null;
  function hideHint() { var t = document.getElementById('rsb-tip'); if (t) t.hidden = true; clearTimeout(hintT); }
  function startHold(b, ptr) {
    if (b.disabled || b._rsbBusy) return;
    cancelHold(null);
    prep(b);
    hideHint();
    // keep the pointer on this button even if the page moves under it; sliding well off it still cancels
    if (ptr != null && b.setPointerCapture) { try { b.setPointerCapture(ptr); } catch (e) { /* not every pointer can be captured */ } }
    void b.offsetWidth;   // so the fill starts from empty every time
    b.classList.add('rsb-holding'); holdBtn = b; b._rsbHeld = false;
    holdTimer = setTimeout(function () {
      if (holdBtn !== b) return;
      b.classList.remove('rsb-holding'); holdBtn = null; holdTimer = null;
      b._rsbHeld = true;       // the click that follows letting go is not a second press
      if (b._rsbPtrHold) releaseSwallow = true;   // and neither is a click on whatever is under the finger by then
      b._rsbOk = true;
      try { b.click(); } finally { b._rsbOk = false; }
    }, HOLD_MS);
  }
  function cancelHold(why) {
    var b = holdBtn; if (!b) return;
    clearTimeout(holdTimer); holdTimer = null; holdBtn = null;
    b.classList.remove('rsb-holding');
    if (why) hint(b, why);
  }
  var EARLY = 'Keep holding until the button fills up.';
  var TAP = 'Press and hold the button for 1 second to confirm.';
  document.addEventListener('pointerdown', function (e) {
    var b = holdOf(e.target); if (!b || (e.pointerType === 'mouse' && e.button !== 0)) return;
    b._rsbHeld = false; b._rsbPtrHold = true; releaseSwallow = false;
    startHold(b, e.pointerId);
  }, true);
  document.addEventListener('pointermove', function (e) {
    var b = holdBtn; if (!b) return;
    var r = b.getBoundingClientRect(), m = 16;
    if (e.clientX < r.left - m || e.clientX > r.right + m || e.clientY < r.top - m || e.clientY > r.bottom + m) cancelHold(EARLY);
  }, true);
  // After a finished hold the page may have moved (a spinner, an error line, a sheet closing), so the click the browser
  // makes when the finger lifts can land on a different button ("Keep the job"). That one click is thrown away.
  var releaseSwallow = false, swallowAt = 0;
  function upOrLeave(e) {
    var u = holdOf(e.target); if (u && e.type === 'pointerup') u._rsbUp = Date.now();
    if (releaseSwallow && (e.type === 'pointerup' || e.type === 'pointercancel')) { releaseSwallow = false; swallowAt = Date.now(); }
    if (!holdBtn) return;
    var b = holdOf(e.target);
    if (e.type === 'pointerleave') return;   // moving off is judged by distance in pointermove (the page may move under a still finger)
    if (b && b !== holdBtn && e.type !== 'pointercancel') return;
    cancelHold(EARLY);
  }
  document.addEventListener('pointerup', upOrLeave, true);
  document.addEventListener('pointercancel', upOrLeave, true);
  document.addEventListener('pointerleave', upOrLeave, true);
  document.addEventListener('contextmenu', function (e) { if (holdOf(e.target)) e.preventDefault(); }, true);
  document.addEventListener('keydown', function (e) {
    var b = holdOf(e.target); if (!b || (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar')) return;
    e.preventDefault();               // stops the native click on Enter
    b._rsbKey = Date.now();
    if (e.repeat || holdBtn === b) return;
    b._rsbHeld = false; b._rsbPtrHold = false; startHold(b);
  }, true);
  document.addEventListener('keyup', function (e) {
    var b = holdOf(e.target); if (!b || (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar')) return;
    e.preventDefault();               // stops the native click on Space
    b._rsbKey = Date.now();
    if (holdBtn === b) cancelHold(EARLY);
    b._rsbHeld = false;               // no click follows a key, so nothing is left to swallow
  }, true);
  document.addEventListener('focusout', function (e) { if (holdBtn && e.target === holdBtn) cancelHold(null); }, true);
  window.addEventListener('blur', function () { cancelHold(null); });
  // every click on a hold button goes through here first
  window.addEventListener('click', function (e) {
    if (swallowAt && Date.now() - swallowAt < 700 && e.detail !== 0) { swallowAt = 0; e.preventDefault(); e.stopImmediatePropagation(); return; }
    var b = holdOf(e.target);
    if (!b) {
      // a busy button (any kind) never takes a second press
      var x = e.target && e.target.closest ? e.target.closest('.rsb-busy') : null;
      if (x) { e.preventDefault(); e.stopImmediatePropagation(); }
      return;
    }
    if (b._rsbOk && !b._rsbBusy) return;                     // the hold finished: let it through
    e.preventDefault(); e.stopImmediatePropagation();
    if (b.disabled || b._rsbBusy) return;
    if (b._rsbHeld) { b._rsbHeld = false; return; }          // the release after a finished hold
    var keyJust = b._rsbKey && Date.now() - b._rsbKey < 400, ptrJust = b._rsbUp && Date.now() - b._rsbUp < 600;
    if (e.detail === 0 && !keyJust && !ptrJust) {
      // no pointer and no key: a screen reader, a switch or voice control. Ask instead.
      var q = b.getAttribute('data-hold') || 'Are you sure?';
      // a click cannot start another click on the same button while it runs, so the yes runs straight after
      if (window.confirm(q)) setTimeout(function () { b._rsbOk = true; try { b.click(); } finally { b._rsbOk = false; } }, 0);
      return;
    }
    if (!holdBtn) hint(b, TAP);
  }, true);

  window.RSBtn = { run: run, why: why, hold: HOLD_MS, busy: function (key) { return !!busyKeys[key]; }, holding: function () { return !!holdBtn; }, _cancel: cancelHold };
})();
