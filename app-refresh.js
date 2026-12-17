// RoofScan UK: refresh for the app pages (16 Dec 2026, Takhy Ndiaye Marrero: "we need a way to be able to refresh the pages
// on the app"). The app on a phone's home screen has no reload button and no pull to refresh of its own, so this file adds:
//   1. pull down from the very top: the whole page follows the finger, the spinner turns in the gap that opens above it, the
//      page rests there while it loads, then slides back up (second version, same day: "I want the whole page to move down")
//   2. the Refresh button in the page header (the page's own <button data-rs-refresh style="display:none">)
// Each page sets window.RS_REFRESH in its own script BEFORE this file runs:
//   ready()    true once the signed-in page is showing (no refresh on the sign-in screens)
//   run(x)     reloads the page's data without clearing the screen first. x.signal stops slow requests.
//              Returns { ok, failed (parts that did not load), held (something being filled in was left alone), error, out (signed out) }
//   busy()     true while something is open or in progress that a full page reload would lose
//   stored(el) true for a field that the page saves on the phone as it is typed (not unsaved work)
//   save(), restore(s)   which tab or screen is open, kept across a full reload
// A refresh also looks for a newer version of the page and its files, and loads it when nothing would be lost.
// Usage: <script src="app-refresh.js?v=20261216b" defer></script>   Raise the v when this file changes.
(function () {
  'use strict';
  var C = window.RS_REFRESH; if (!C || typeof C.run !== 'function') return;
  var root = document.documentElement, PULL = 72, REST = 60, LIMIT = 25000, BACK = 'rs-rf-back', TRIED = 'rs-rf-tried';
  var ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L20 9.2"/><path d="M20 4.5v4.7h-4.7"/></svg>';
  function call(n, d) { try { return typeof C[n] === 'function' ? C[n].apply(C, [].slice.call(arguments, 2)) : d; } catch (e) { return d; } }
  function ready() { return !!call('ready', false); }
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); return true; } catch (e) { return null; } }

  var css = document.createElement('style');
  css.textContent =
    'html.rs-rf,html.rs-rf body{overscroll-behavior-y:contain;}' +   // Android Chrome: its own pull to refresh would reload the whole page as well
    '.rs-rf-btn{min-width:44px;min-height:44px;-webkit-tap-highlight-color:transparent;touch-action:manipulation;}' +
    '.rs-rf-btn svg{width:20px;height:20px;}' +
    '.rs-rf-btn.rs-rf-on svg,.rs-rf-ind.rs-rf-on svg{animation:rs-rf-turn .8s linear infinite;}' +
    '@keyframes rs-rf-turn{to{transform:rotate(360deg);}}' +
    // the spinner lies under the page, at the very top of it, and shows only in the gap that a pull opens
    '.rs-rf-ind{position:absolute;z-index:0;left:0;right:0;top:0;height:24px;margin-top:-12px;pointer-events:none;opacity:0;visibility:hidden;color:#1C2B4A;}' +
    '.rs-rf-ind.rs-rf-show{visibility:visible;}' +
    '.rs-rf-ind>*{position:absolute;top:0;left:0;right:0;height:24px;transition:opacity .15s;}' +
    '.rs-rf-ind .rs-rf-turn{width:24px;margin:0 auto;}.rs-rf-turn svg{display:block;width:24px;height:24px;}' +
    '.rs-rf-done{opacity:0;text-align:center;color:#5B6270;font:500 14px/24px Geist,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;}' +
    '.rs-rf-ok .rs-rf-turn{opacity:0;}.rs-rf-ok .rs-rf-done{opacity:1;}' +
    '.rs-rf-notch{position:fixed;top:0;left:0;width:0;height:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none;}' +
    '.rs-rf-note{position:fixed;z-index:71;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 10px);display:flex;justify-content:center;pointer-events:none;}' +
    '.rs-rf-note span{max-width:440px;padding:10px 16px;border-radius:12px;background:#16181D;color:#fff;font:600 15px/1.35 Geist,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;text-align:center;box-shadow:0 10px 26px -10px rgba(22,24,29,.6);}' +
    '.rs-rf-note span:empty{display:none;}' +
    '.rs-rf-note.rs-rf-quiet span{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;}' +   // for screen readers; the eye reads it in the gap
    '.rs-rf-note.rs-rf-bad span{background:#8A1C14;}' +
    '@media (min-width:900px){html.rs-nav-on .rs-rf-note{left:260px;}html.rs-nav-on .rs-rf-ind{left:248px;}}' +
    '@media print{.rs-rf-ind,.rs-rf-note{display:none;}}';
  document.head.appendChild(css);
  var ind = document.createElement('div'); ind.className = 'rs-rf-ind'; ind.setAttribute('aria-hidden', 'true');
  ind.innerHTML = '<div class="rs-rf-turn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 3.2a8.8 8.8 0 1 1-8.8 8.8"/></svg></div><div class="rs-rf-done">Updated just now</div>';
  var notchBox = document.createElement('div'); notchBox.className = 'rs-rf-notch'; notchBox.setAttribute('aria-hidden', 'true');
  var note = document.createElement('div'); note.className = 'rs-rf-note'; note.setAttribute('role', 'status'); note.setAttribute('aria-live', 'polite'); note.innerHTML = '<span></span>';
  document.body.insertBefore(ind, document.body.firstChild); document.body.appendChild(notchBox); document.body.appendChild(note);
  var noteT = 0;
  function say(text, bad, quiet) {
    clearTimeout(noteT); note.classList.toggle('rs-rf-quiet', !!quiet); note.classList.toggle('rs-rf-bad', !!bad); note.firstChild.textContent = text || '';
    if (text) noteT = setTimeout(function () { note.firstChild.textContent = ''; }, bad ? 6000 : text.length > 24 ? 5000 : 2500);
  }

  // ── work that must not be lost ── a field counts once the person has changed it and it no longer matches what the page drew
  var touched = new WeakSet();
  ['input', 'change'].forEach(function (ev) { document.addEventListener(ev, function (e) { var t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) touched.add(t); }, true); });
  function changed(el) {
    if (!touched.has(el) || el.disabled || el.type === 'search' || el.hasAttribute('data-rs-nosave') || call('stored', false, el)) return false;
    if (el.type === 'checkbox' || el.type === 'radio') return el.checked !== el.defaultChecked;
    if (el.type === 'file') return !!(el.files && el.files.length);
    if (el.tagName === 'SELECT') { var o = [].slice.call(el.options), d = o.some(function (x) { return x.defaultSelected; }); return d ? o.some(function (x) { return x.selected !== x.defaultSelected; }) : el.selectedIndex > 0; }
    return el.value !== el.defaultValue;
  }
  function unsaved(box) { return [].slice.call((box || document).querySelectorAll('input,textarea,select')).some(changed); }
  function typing(box) {
    var a = document.activeElement;
    if (!a || a === document.body || (box && !box.contains(a))) return false;
    if (a.isContentEditable || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT') return true;
    return a.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|reset|file|range|image)$/.test(a.type);
  }
  function held(box) { return typing(box) || unsaved(box); }
  function seen(el) { return el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'; }
  function locked() {   // an open sheet, dialog or anything else that stops the page behind it
    return root.classList.contains('rsa-sheet-open') || !!document.querySelector('dialog[open]') || getComputedStyle(document.body).overflowY === 'hidden' ||
      [].slice.call(document.querySelectorAll('[aria-modal="true"]')).some(function (m) { return seen(m) && !m.closest('.rsa-sheet--inline'); });
  }
  function safe() { return document.visibilityState !== 'hidden' && !typing() && !unsaved() && !locked() && !call('busy', false); }

  // Keeps fold-outs open when a box is drawn again: var k = RSRefresh.keepOpen(box); ...draw...; k();
  function keepOpen(box) {
    if (!box) return function () {};
    function list() {
      var n = {};
      return [].slice.call(box.querySelectorAll('details')).map(function (d) {
        var s = d.querySelector('summary'), p = d.closest('[data-id],[id]'), k = (p ? p.getAttribute('data-id') || p.id : '') + '|' + (s ? s.textContent.replace(/\d+/g, '#').trim() : '');
        n[k] = (n[k] || 0) + 1; return { d: d, k: k + '|' + n[k] };
      });
    }
    var was = {}; list().forEach(function (x) { if (x.d.open) was[x.k] = 1; });
    return function () { list().forEach(function (x) { if (was[x.k] && !x.d.open) x.d.open = true; }); };
  }

  // ── a newer version of the site ── sw.js always asks the network first, so opening a page gives the newest one. But an
  // installed app can stay open for days without opening a page again, and phones keep the shared .js and .css files for up
  // to 4 hours. So: note what this page was built from, compare on each refresh, and reload when they differ.
  var FILES = [location.href.split('#')[0]].concat([].slice.call(document.querySelectorAll('script[src],link[rel="stylesheet"]')).map(function (e) { return e.src || e.href; })
    .filter(function (u) { return u.indexOf(location.origin + '/') === 0; }));
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return s.length + '.' + h.toString(36); }
  function read(mode) {
    return Promise.all(FILES.map(function (u, i) {
      return fetch(u, { cache: mode, credentials: 'same-origin' }).then(function (r) { return r.ok && !r.redirected ? r.text() : ''; })
        .then(function (t) { return t && (i || /rel="manifest"/.test(t)) ? hash(t) : ''; }).catch(function () { return ''; });
    }));
  }
  var base = /^http/.test(location.protocol) ? new Promise(function (ok) {
    var go = function () { setTimeout(function () { read('force-cache').then(ok); }, 1200); };   // the copies this page just loaded, from the phone's own store
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  }) : null;
  var newer = '';   // the newest version seen that this page is not running ('' when it is up to date)
  function look() {
    if (!base) return Promise.resolve();
    var differs = function (a, b) { return a.some(function (x, i) { return x && b[i] && x !== b[i]; }); };
    return base.then(function (a) { return read('no-cache').then(function (b) {
      if (!differs(a, b)) { newer = ''; return; }
      return read('no-cache').then(function (c) {   // asked twice: anything that changes on every request (added by the network) is not a new version
        c = c.map(function (x, i) { return x === b[i] ? x : ''; });
        newer = differs(a, c) ? c.join() : '';
      });
    }); }).catch(function () {});
  }
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function reload(y) {
    ss(TRIED, newer);
    if (!ss(BACK, JSON.stringify({ p: location.pathname, at: Date.now(), y: y, s: call('save', null) || null }))) return false;
    location.reload(); return true;
  }
  // After that reload: the same tab or screen, the same place on the page.
  (function () {
    var b = null; try { b = JSON.parse(ss(BACK) || 'null'); } catch (e) {} ss(BACK, null);
    if (!b || b.p !== location.pathname || Date.now() - b.at > 60000) return;
    var t0 = Date.now(), moved = false, done = false, stop = function () { moved = true; };
    ['touchstart', 'wheel', 'keydown', 'mousedown'].forEach(function (ev) { window.addEventListener(ev, stop, { passive: true, once: true }); });
    var iv = setInterval(function () {
      if (Date.now() - t0 > 12000) { clearInterval(iv); return; }
      if (!ready()) return;
      if (!done) { done = true; t0 = Date.now() - 6000; if (!moved) call('restore', null, b.s); say('Updated just now'); }
      if (moved) { clearInterval(iv); return; }
      if (Math.abs(window.pageYOffset - b.y) > 1) window.scrollTo({ top: b.y, behavior: 'instant' });
      else if (Date.now() - t0 > 8000) clearInterval(iv);   // hold it there while the lists are still arriving
    }, 120);
  })();

  // ── the refresh itself ──
  var running = null, btns = [].slice.call(document.querySelectorAll('[data-rs-refresh]'));
  function spin(on) { btns.forEach(function (b) { b.classList.toggle('rs-rf-on', on); if (on) b.setAttribute('aria-busy', 'true'); else b.removeAttribute('aria-busy'); }); ind.classList.toggle('rs-rf-on', on); }
  function now(pulled) {
    if (running) return running;   // pressing again while it loads does nothing
    if (!ready()) return Promise.resolve(null);
    running = go(pulled === true).catch(function (e) { console.error(e); say('Could not refresh. Please try again.', true); return null; }).then(function (r) { running = null; spin(false); finish(r); return r; });
    return running;
  }
  async function go(pulled) {
    if (navigator.onLine === false) { say('You are offline. What you see is the last copy loaded.', true); return null; }
    var y = window.pageYOffset, moved = false, t0 = Date.now(), onMove = function () { moved = true; };
    ['touchmove', 'wheel', 'keydown', 'mousedown'].forEach(function (ev) { window.addEventListener(ev, onMove, { passive: true }); });
    say(''); spin(true);
    var ctl = window.AbortController ? new AbortController() : null, slow = false, seenNew = look();
    var t = setTimeout(function () { slow = true; if (ctl) ctl.abort(); }, LIMIT), r;
    try { r = await Promise.race([Promise.resolve().then(function () { return C.run({ signal: ctl ? ctl.signal : undefined }); }), wait(LIMIT + 2000).then(function () { return { ok: false }; })]); }
    catch (e) { r = { ok: false }; }
    clearTimeout(t); r = r || { ok: false };
    if (r.out) { off(); return r; }                        // signed out: the page shows its own sign-in screen
    if (r.ok) await Promise.race([seenNew, wait(4000)]);   // a slow answer is remembered for the next refresh
    if (Date.now() - t0 < 500) await wait(500 - (Date.now() - t0));
    off();
    if (!moved && Math.abs(window.pageYOffset - y) > 1) window.scrollTo({ top: y, behavior: 'instant' });
    if (!r.ok) { say(r.error || (slow ? 'This is taking too long. Check your signal and try again.' : 'Could not refresh. Check your signal and try again.'), true); return r; }
    if (newer && !r.failed && newer !== ss(TRIED)) {
      if (safe() && reload(window.pageYOffset)) { await wait(8000); return r; }   // keep turning until the new page takes over
      say('Updated. A new version of this page is ready: finish or close what you have open, then refresh again.'); return r;
    }
    if (r.failed) say('Updated, but ' + (r.failed === 1 ? 'one part' : r.failed + ' parts') + ' did not load. Try again in a moment.', true);
    else if (r.held) say('Updated. What you are filling in was left as it is.');
    else { r.good = true; say('Updated just now', false, pulled); }
    return r;
    function off() { ['touchmove', 'wheel', 'keydown', 'mousedown'].forEach(function (ev) { window.removeEventListener(ev, onMove); }); }
  }
  btns.forEach(function (b) { b.classList.add('rs-rf-btn'); if (!b.firstElementChild) b.innerHTML = ICON; b.style.display = ''; b.addEventListener('click', function () { now(); }); });

  // ── pull down from the top: the page moves, and the spinner is in the gap above it ──
  // Only the ordinary content moves. Anything fixed to the screen (bottom bar, side menu, sheets, action bars, messages) would
  // move too if something around it moved, so where the content holds one that is showing, the parts beside it move instead.
  var still = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false }, EASE = 'cubic-bezier(.22,.8,.26,1)';
  var plan = null, notch = 0, movers = null, off = 0, gliding = false, step = 0, raf = 0;
  function parts(box) {   // what to move inside box, or null when nothing in it is fixed and box can move as one piece
    var out = [], found = false, l = box.children;
    for (var i = 0; i < l.length; i++) {
      var c = l[i], s, sub; if (c === ind || /^(SCRIPT|STYLE|LINK|TEMPLATE|DIALOG)$/.test(c.tagName)) continue;
      s = getComputedStyle(c);
      if (s.position === 'fixed') { found = true; continue; }
      sub = s.display === 'none' || c.namespaceURI !== root.namespaceURI ? null : parts(c);
      if (sub) { found = true; out = out.concat(sub); } else out.push(c);
    }
    return found ? out : null;
  }
  function lift() {   // get the page ready to move
    if (movers) return;
    movers = (plan || []).map(function (e) {
      var w = { e: e, t: e.style.transform, n: e.style.transition, c: e.style.willChange }; e.style.willChange = 'transform'; e.style.transition = 'none'; return w;
    });
    ind.style.willChange = 'transform,opacity'; ind.classList.add('rs-rf-show');
  }
  function land() {   // back at rest: take every trace off again
    clearTimeout(step); cancelAnimationFrame(raf); raf = 0; gliding = false; off = 0;
    (movers || []).forEach(function (w) { w.e.style.transform = w.t; w.e.style.transition = w.n; w.e.style.willChange = w.c; if (!w.e.getAttribute('style')) w.e.removeAttribute('style'); });
    movers = null; ind.classList.remove('rs-rf-show', 'rs-rf-ok'); ind.removeAttribute('style'); ind.firstChild.removeAttribute('style');
  }
  function middle(d) { return notch + Math.max(0, d - notch) / 2; }
  function put(d) {   // all that is done per frame: transform and opacity
    off = d; var t = 'translate3d(0,' + d + 'px,0)';
    for (var i = 0; i < movers.length; i++) movers[i].e.style.transform = t;
    ind.style.transform = 'translate3d(0,' + middle(d) + 'px,0)'; ind.style.opacity = Math.max(0, Math.min(1, (d - notch - 26) / 28));
  }
  function where() {   // where the page is now, part way through a slide or not
    var w = gliding ? movers.filter(function (m) { return m.e.getClientRects().length; })[0] : null;
    return w ? new DOMMatrix(getComputedStyle(w.e).transform).m42 : off;
  }
  function glide(d, ms, then) {
    clearTimeout(step); cancelAnimationFrame(raf); raf = 0;
    var from = where(), soft = still.matches, tr = soft ? 'none' : 'transform ' + ms + 'ms ' + EASE;
    movers.forEach(function (w) { w.e.style.transition = tr; });
    ind.style.transition = soft ? 'none' : tr + ',opacity ' + Math.round(ms * .5) + 'ms';
    if (d > 0) put(d);
    else {   // going home: the spinner or the words leave with the page at the same speed, so the page never slides over them
      put(0); ind.style.transform = 'translate3d(0,' + (middle(from) - from) + 'px,0)';
    }
    if (soft && Math.abs(from - d) > 1) movers.forEach(function (w) { if (w.e.animate) w.e.animate({ opacity: [.3, 1] }, 220); });   // less motion asked for: a fade, no slide
    gliding = !soft; step = setTimeout(function () { gliding = false; if (then) then(); }, soft ? 230 : ms + 30);
  }
  function home() { if (movers) glide(0, 350, land); }
  function finish(r) {
    if (!movers || (p && (p.on || p.caught))) return;   // the button moves nothing; a page still held goes home when it is let go
    if (!r || !r.good) { home(); return; }
    ind.classList.add('rs-rf-ok'); clearTimeout(step); step = setTimeout(home, 300);
  }
  // Finger to page: the same distance at first, then softer and softer, with no stop. reach() is the other way round.
  var ONE = 40, SOFT = 220;
  function give(x) { return x <= ONE ? x : ONE + SOFT * (x - ONE) / (x - ONE + SOFT); }
  function reach(d) { return d <= ONE ? d : ONE + SOFT * (d - ONE) / Math.max(1, SOFT - (d - ONE)); }

  var p = null;   // the touch being watched: { x, y, on (it is a pull), from (where the page already was), last (the finger now) }
  var NOT = 'input,textarea,select,[contenteditable="true"],iframe,canvas,video,dialog,[role="dialog"],[aria-modal="true"],.leaflet-container,#covmap,.slide,.dz,[data-rs-nopull]';
  function top() { return window.pageYOffset <= 0 && (document.scrollingElement || root).scrollTop <= 0; }
  function allowed(t) {
    if ((running && !movers) || !ready() || !top() || typing() || !t || !t.closest || t.closest(NOT) || locked()) return false;
    for (var e = t; e && e !== document.body && e !== root; e = e.parentElement) {
      var s = getComputedStyle(e);
      if (s.position === 'fixed') return false;                                                                   // the bottom bar, More, overlays
      if (e.scrollTop > 0) return false;                                                                          // a list that is scrolled down itself
      if (e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(s.overflowX)) return false;                     // sideways scrollers
    }
    return true;
  }
  function follow() {
    raf = 0; if (!p || !p.on) return;
    var x = Math.max(0, p.from + p.last - p.y); put(give(x));
    if (!running) ind.firstChild.style.transform = 'rotate(' + Math.round(x * 2.2) + 'deg)';
  }
  function letGo(refresh) {
    var q = p; if (!q || !q.on) { drop(); return; }
    if (raf) { cancelAnimationFrame(raf); follow(); }   // the last move counts
    p = null;
    if (refresh && !q.late && !running && off >= PULL + notch / 2) now(true);   // late: the page was already loading when this pull began
    settle();
  }
  function settle() { if (!movers) return; if (running) glide(REST + notch, 300); else home(); }
  function drop() { var q = p; p = null; if (q && q.caught) settle(); }   // not a pull after all: a page that was caught carries on
  function hold() {   // stop a page that is still moving exactly where it is
    var at = where(); clearTimeout(step); gliding = false;
    movers.forEach(function (w) { w.e.style.transition = 'none'; }); ind.style.transition = 'none'; put(at);
  }
  document.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) { letGo(false); return; }
    drop(); if (!allowed(e.target)) return;
    if (!movers) { notch = notchBox.offsetHeight || 0; plan = parts(document.body); }   // measured once, before anything moves
    p = { x: e.touches[0].clientX, y: e.touches[0].clientY, on: false, caught: gliding };
    if (gliding) hold();
  }, { passive: true });
  // This listener is here from the start, not added per touch: iPhone ignores preventDefault from one added later.
  document.addEventListener('touchmove', function (e) {
    if (!p) return;
    var t = e.touches[0];
    if (!p.on) {
      var dx = t.clientX - p.x, dy = t.clientY - p.y;
      if (!dx && !dy) return;
      if (dy <= 0 || Math.abs(dx) > dy * 0.7 || !top()) { drop(); return; }
      // Measured from here, so the pixels it took to tell a pull from a tap never show as a jump. A page still moving or
      // resting from the last pull is picked up exactly where it is.
      lift(); hold(); ind.classList.remove('rs-rf-ok');
      p.on = true; p.late = !!running; p.from = reach(off); p.y = p.last = t.clientY;
    }
    if (e.cancelable) e.preventDefault();
    p.last = t.clientY; if (!raf) raf = requestAnimationFrame(follow);
  }, { passive: false });
  document.addEventListener('touchend', function () { letGo(true); }, { passive: true });
  document.addEventListener('touchcancel', function () { letGo(false); }, { passive: true });
  function cls() { root.classList.toggle('rs-rf', ready()); }
  cls(); setInterval(cls, 1000);

  window.RSRefresh = { now: now, held: held, typing: typing, unsaved: unsaved, keepOpen: keepOpen, running: function () { return !!running; }, look: look, newer: function () { return newer; } };
})();
