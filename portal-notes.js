// RoofScan UK: "Help us improve this" (16 Dec 2026, Takhy Ndiaye Marrero: a section on every portal where the people who use
// it can "make notes on how the portal could be improved for their day to day use"). One file for all four portals.
// Each page has an empty <div data-rs-notes="jobs"> (or referral, trade, sales) where the section goes; this file fills it.
// The note goes to POST /portal-notes with the portal's own sign-in. The Worker works out who it is from; the page never says.
// What is being typed is kept on the device as it is typed, so a refresh, a tab change or no signal never loses it.
// Usage: <script src="portal-notes.js?v=20261216" defer></script>   Raise the v when this file changes.
(function () {
  'use strict';
  var API = 'https://roofscan-api.tiny-voice-ac40.workers.dev', MAX = 1500, SHOW = 5, LIMIT = 25000;
  var PORTALS = {
    jobs: { key: 'rs_ct_token', parts: ['Today', 'My jobs', 'Find work', 'Pay', 'Drones and documents', 'Calendar', 'Notifications', 'Report generator'] },
    referral: { key: 'rs_referral_token', parts: ['Home', 'Refer a client', 'Referrals', 'Account'] },
    trade: { key: 'rs_trade_token', parts: ['Home', 'Book an inspection', 'Inspections', 'Account and logo'] },
    sales: { key: 'rs_rep_token', parts: ['Today', 'Leads', 'Logging a call', 'My code and link', 'Earnings', 'Script and rules'] }
  };
  var box = document.querySelector('[data-rs-notes]'), name = box && box.getAttribute('data-rs-notes'), P = PORTALS[name];
  if (!P || box.firstChild) return;

  var css = document.createElement('style');
  css.textContent =
    '.rs-pn{text-align:left;overflow-wrap:anywhere;}' +
    '.rs-pn h2,.rs-pn h3,.rs-pn p{margin:0;}' +
    '.rs-pn h3{font-size:16px;line-height:1.3;font-weight:600;color:var(--rsa-ink);font-family:var(--rsa-sans);}' +
    '.rs-pn .rsa-field{margin-top:16px;}' +
    '.rs-pn .rsa-field>label{display:block;font:600 15px/1.35 var(--rsa-sans);color:var(--rsa-ink);margin:0 0 6px;text-transform:none;letter-spacing:0;}' +
    '.rs-pn textarea.rsa-input,.rs-pn select.rsa-input{box-sizing:border-box;width:100%;max-width:none;margin:0;font-size:16px;}' +
    '.rs-pn textarea.rsa-input{min-height:112px;resize:vertical;}' +
    '.rs-pn select.rsa-input{min-height:48px;height:48px;}' +
    '.rs-pn-hint{margin-top:8px !important;}' +
    '.rs-pn-hint a{color:var(--rsa-navy);font-weight:600;}' +
    '.rs-pn-foot{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin-top:16px;}' +
    '.rs-pn-foot .rsa-btn{min-width:128px;min-height:48px;}' +
    '.rs-pn-say{margin-top:12px;padding:10px 14px;border-radius:10px;font:600 15px/1.4 var(--rsa-sans);background:var(--rsa-ok-bg);color:var(--rsa-ok);}' +
    '.rs-pn-say.rs-pn-bad{background:var(--rsa-bad-bg);color:var(--rsa-bad);}' +
    '.rs-pn-say:empty{display:none;}' +
    '.rs-pn-mine{margin-top:22px;padding-top:18px;border-top:1px solid var(--rsa-line);}' +
    '.rs-pn-list{list-style:none;margin:6px 0 0;padding:0;}' +
    '.rs-pn-list li{margin:0;padding:12px 0;border-top:1px solid var(--rsa-line);}' +
    '.rs-pn-list li:first-child{border-top:0;}' +
    '.rs-pn-top{display:flex;align-items:center;justify-content:space-between;gap:10px;}' +
    '.rs-pn-top .rsa-badge{flex:none;}' +
    '.rs-pn-text{margin-top:6px !important;white-space:pre-line;font:400 15px/1.45 var(--rsa-sans);color:var(--rsa-text);}';
  document.head.appendChild(css);

  box.innerHTML =
    '<section class="rsa-card rsa-card--lg rs-pn" aria-labelledby="rs-pn-h">' +
      '<h2 class="rsa-title" id="rs-pn-h">Help us improve this</h2>' +
      '<p class="rsa-small rs-pn-hint">Your notes help us decide what to change. We cannot promise to build every idea.</p>' +
      '<div class="rsa-field"><label for="rs-pn-text">What would make this easier for you day to day?</label>' +
        '<textarea class="rsa-input" id="rs-pn-text" rows="4" maxlength="' + MAX + '" aria-describedby="rs-pn-care"></textarea></div>' +
      '<p class="rsa-small rs-pn-hint" id="rs-pn-care">Please do not put client details or passwords in here. For a problem with a live job, email <a href="mailto:info@roofscanuk.co.uk">info@roofscanuk.co.uk</a> instead.</p>' +
      '<div class="rsa-field"><label for="rs-pn-part">Which part is it about? (optional)</label>' +
        '<select class="rsa-input" id="rs-pn-part"><option value="">Choose a part</option>' + P.parts.concat('Something else').map(function (p) { return '<option>' + p + '</option>'; }).join('') + '</select></div>' +
      '<div class="rs-pn-foot"><button type="button" class="rsa-btn rsa-btn--primary" id="rs-pn-send">Send</button><span class="rsa-small" id="rs-pn-left"></span></div>' +
      '<div class="rs-pn-say" id="rs-pn-say" role="status" aria-live="polite"></div>' +
      '<div class="rs-pn-mine"><h3 id="rs-pn-mh">Your notes</h3><div id="rs-pn-list" aria-labelledby="rs-pn-mh"></div></div>' +
    '</section>';
  var $ = function (k) { return document.getElementById('rs-pn-' + k); }, text = $('text'), part = $('part'), btn = $('send'), said = $('say'), list = $('list');

  // ── who is signed in, only to keep one person's half-typed note apart from another's on a shared device ──
  function token() { try { return localStorage.getItem(P.key) || ''; } catch (e) { return ''; } }
  function person() {
    var id = ''; try { id = String(JSON.parse(atob(token().split('.')[0].replace(/-/g, '+').replace(/_/g, '/'))).email || ''); } catch (e) {}
    if (!id) return '';
    var h = 2166136261, g = 5381; id = id.toLowerCase(); for (var i = 0; i < id.length; i++) { h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0; g = (Math.imul(g, 33) + id.charCodeAt(i)) >>> 0; }
    return 'rs_notes_' + name + '_' + h.toString(36) + g.toString(36);
  }
  var me = null, notes = null, failed = '', all = false, sending = false, at = 0, asked = 0;
  function keep() {   // data-rs-nosave: app-refresh.js may reload the page, because the words are safe on the device
    var ok = false, k = person();
    try { if (k) { if (text.value || part.value) localStorage.setItem(k, JSON.stringify({ t: text.value, p: part.value })); else localStorage.removeItem(k); ok = true; } } catch (e) {}
    [text, part].forEach(function (el) { if (ok) el.setAttribute('data-rs-nosave', ''); else el.removeAttribute('data-rs-nosave'); });
    return ok;
  }
  function left() { var n = MAX - text.value.length; $('left').textContent = n <= 200 ? n + (n === 1 ? ' character left' : ' characters left') : ''; }
  function say(t, bad) { said.classList.toggle('rs-pn-bad', !!bad); said.textContent = t || ''; }
  function fill() {   // the person has changed (or this is the first look): their own draft, and their own list
    var k = person(); if (k === me) return false;
    me = k; notes = null; failed = ''; all = false; at = 0; asked++;
    var d = null; try { d = k && JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) {}
    text.value = d && typeof d.t === 'string' ? d.t.slice(0, MAX) : ''; part.value = d && typeof d.p === 'string' ? d.p : ''; if (part.selectedIndex < 0) part.value = '';
    if (d) keep(); left(); say(''); draw(); return true;
  }

  function call(method, body) {
    var ctl = window.AbortController ? new AbortController() : null, slow = false, t, o = { method: method, headers: { Authorization: 'Bearer ' + token() } };
    if (ctl) o.signal = ctl.signal;
    if (body) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); }
    return Promise.race([
      fetch(API + '/portal-notes' + (body ? '' : '?portal=' + name), o).then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { status: r.status, data: d || {} }; }); }),
      new Promise(function (ok) { t = setTimeout(function () { slow = true; ok({ status: 0, slow: true, data: {} }); if (ctl) ctl.abort(); }, LIMIT); })
    ]).catch(function () { return { status: 0, slow: slow, data: {} }; }).then(function (r) { clearTimeout(t); return r; });
  }

  // ── your notes ── built with textContent, so nothing typed in a note can ever run
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function day(iso) { var d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/London' }); }
  function quiet(label, fn) { var b = el('button', 'rsa-btn rsa-btn--secondary rsa-btn--sm', label); b.type = 'button'; b.style.marginTop = '8px'; b.addEventListener('click', fn); return b; }
  function draw() {
    list.textContent = '';
    if (failed) { list.appendChild(el('p', 'rsa-small rs-pn-hint', failed)); if (!notes) { list.appendChild(quiet('Try again', function () { failed = ''; draw(); load(); })); return; } }
    if (!notes) { list.appendChild(el('p', 'rsa-small rs-pn-hint', 'Loading your notes...')); return; }
    if (!notes.length) { list.appendChild(el('p', 'rsa-small rs-pn-hint', 'You have not sent any notes yet.')); return; }
    var ul = el('ul', 'rs-pn-list');
    (all ? notes : notes.slice(0, SHOW)).forEach(function (n) {
      var li = el('li'), top = el('div', 'rs-pn-top'), s = n.status === 'Done' || n.status === 'Looking at it' ? n.status : 'Sent';
      top.appendChild(el('span', 'rsa-small', [day(n.at), String(n.part || '')].filter(Boolean).join(', ')));
      top.appendChild(el('span', 'rsa-badge rsa-badge--' + (s === 'Done' ? 'ok' : s === 'Sent' ? 'neutral' : 'info'), s));
      li.appendChild(top); li.appendChild(el('p', 'rs-pn-text', String(n.text || ''))); ul.appendChild(li);
    });
    list.appendChild(ul);
    if (!all && notes.length > SHOW) list.appendChild(quiet('Show all ' + notes.length, function () { all = true; draw(); }));
  }
  function load() {
    var mine = ++asked, who = me; at = Date.now();
    return call('GET').then(function (r) {
      if (mine !== asked || who !== person()) return;   // a newer question was asked, or somebody else signed in
      if (r.status === 200 && Array.isArray(r.data.notes)) { notes = r.data.notes; failed = ''; }
      else { at = 0; failed = r.status === 401 ? 'Sign in again to see your notes.' : 'We could not load your notes just now.'; }
      draw();
    });
  }
  function look() { if (!person()) return; if (fill() || Date.now() - at > 60000) load(); }

  // ── sending ── the Worker treats the same words on the same day as one note, so trying again is always safe
  function send() {
    if (sending) return;
    var k = person(); if (k !== me) fill();
    var t = text.value, p = part.value, safe = keep();
    if (t.trim().length < 5) { say('Write a few words first.', true); text.focus(); return; }
    var kept = safe ? ' Your note is kept on this device.' : ' Your note is still in the box.';
    if (!k) { say('You have been signed out. Your note is still in the box. Copy it, then sign in again.', true); return; }
    if (navigator.onLine === false) { say('You are offline, so this has not been sent.' + kept + ' Press Send when you have signal.', true); return; }
    sending = true; btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.textContent = 'Sending...'; text.readOnly = true; part.disabled = true; say('');
    call('POST', { portal: name, part: p, text: t }).then(function (r) {
      sending = false; btn.disabled = false; btn.removeAttribute('aria-busy'); btn.textContent = 'Send'; text.readOnly = false; part.disabled = false;
      var ok = r.status === 200 && r.data.ok;
      if (ok) try { var d = JSON.parse(localStorage.getItem(k) || 'null'); if (!d || d.t === t) localStorage.removeItem(k); } catch (e) {}
      if (person() !== k) { fill(); return; }   // signed out or changed meanwhile
      if (ok) {
        text.value = ''; part.value = ''; keep(); left(); say('Thank you. Your note has been sent.');
        var n = r.data.note; asked++; at = 0;
        if (n && notes) { notes = [n].concat(notes.filter(function (x) { return !(x.at === n.at && x.text === n.text); })); failed = ''; draw(); at = Date.now(); } else load();
        return;
      }
      say(r.status === 401 ? 'You have been signed out, so this has not been sent.' + kept + ' Sign in again, then press Send.'
        : r.slow ? 'This is taking too long.' + kept + ' Check your signal and press Send again.'
        : r.status === 0 ? 'We could not reach RoofScan, so this has not been sent.' + kept + ' Check your signal and try again.'
        : (r.status === 400 || r.status === 403 || r.status === 429) && typeof r.data.error === 'string' ? r.data.error + kept
        : 'We could not save your note just now.' + kept + ' Please try again in a minute.', true);
    });
  }
  btn.addEventListener('click', send);
  text.addEventListener('input', function () { keep(); left(); if (said.textContent) say(''); });
  part.addEventListener('change', keep);
  window.addEventListener('pagehide', function () { if (me && person() === me && (text.value || part.value)) keep(); });

  // ── when the section comes on screen: the right person's draft and notes ──
  fill();
  if (window.IntersectionObserver) new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting && e.intersectionRatio > 0; })) look(); }).observe(box.firstChild);
  else look();
  // A page refresh (app-refresh.js) also asks for the notes again, without holding the refresh up.
  var R = window.RS_REFRESH;
  if (R && typeof R.run === 'function') { var run = R.run; R.run = function (x) { return Promise.resolve(run.call(R, x)).then(function (r) { if (r && r.ok && at && person() === me) load(); return r; }); }; }
})();
