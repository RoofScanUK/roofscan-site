// ═══ RoofScan UK: phone notifications panel (Web Push), 4 Dec 2026 ═══
// Used on jobs.html (contractors) and owner.html (owner). Put this where the panel should show:
//   <div id="push-box" data-rs-push="contractor" data-token-key="rs_ct_token"></div>
//   <script src="push-notify.js" defer></script>
// It registers sw.js (which shows the notifications), shows the right set-up steps for the phone it is on,
// and saves this device with the API Worker against whoever is logged in. Emails are not affected.
(function(){
  'use strict';
  var API_DEFAULT = 'https://roofscan-api.tiny-voice-ac40.workers.dev';
  var VAPID_PUBLIC_KEY = 'BBV4rKLARV7jS3eacXKEaj8c94hqQF7i3m40POwVey4FHjTCOAQNlwfCbE9OPX-TZixyav4A28l-LcDKVTasqvM';
  var box = null, cfg = { role: 'contractor', tokenKey: 'rs_ct_token', api: API_DEFAULT }, busy = false, note = '', noteKind = '', prefs = null, prefsOpen = false;

  function ls(k, v){ try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch(e) { return null; } return null; }
  function token(){ return ls(cfg.tokenKey) || ''; }
  var ua = navigator.userAgent || '';
  var isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1);
  var isAndroid = /Android/.test(ua);
  function iosVersion(){ var m = ua.match(/OS (\d+)[_.](\d+)/); return m ? [Number(m[1]), Number(m[2])] : null; }
  function iosTooOld(){ var v = iosVersion(); return !!(isIOS && v && (v[0] < 16 || (v[0] === 16 && v[1] < 4))); }
  function standalone(){ try { return window.navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches); } catch(e) { return false; } }
  function supported(){ return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function permission(){ try { return ('Notification' in window) ? Notification.permission : 'unsupported'; } catch(e) { return 'unsupported'; } }
  function keyBytes(){ var s = VAPID_PUBLIC_KEY.replace(/-/g, '+').replace(/_/g, '/'); s += '==='.slice((s.length + 3) % 4); var b = atob(s), out = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) out[i] = b.charCodeAt(i); return out; }

  function registration(){
    if (!('serviceWorker' in navigator)) return Promise.reject(new Error('no service worker'));
    return navigator.serviceWorker.register('sw.js').then(function(){ return navigator.serviceWorker.ready; });
  }
  function currentSub(){ if (!supported()) return Promise.resolve(null); return registration().then(function(reg){ return reg.pushManager.getSubscription(); }).catch(function(){ return null; }); }
  function post(path, body, keepalive, tok){
    return fetch(cfg.api + path, { method: 'POST', keepalive: !!keepalive, headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + (tok || token()) }, body: JSON.stringify(body || {}) })
      .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(d){ return { ok: r.ok, status: r.status, data: d }; }); });
  }
  function save(sub){
    var json = sub && sub.toJSON ? sub.toJSON() : sub;
    return post('/push/subscribe', { subscription: json, ua: ua }).then(function(r){
      if (r.ok) { ls('rs_push_sync_' + cfg.role, token().slice(-16) + '|' + new Date().toISOString().slice(0, 10)); ls('rs_push_hide_' + cfg.role, null); }
      return r;
    });
  }

  // ── actions ──
  function enable(){
    if (busy) return; busy = true; note = ''; render();
    var permP;
    // iPhone only allows the permission question straight from a tap, so it is asked first, before anything else waits.
    try { permP = Notification.requestPermission(); } catch(e) { permP = null; }
    if (!permP || typeof permP.then !== 'function') permP = new Promise(function(res){ try { Notification.requestPermission(res); } catch(e) { res('default'); } });
    permP.then(function(perm){
      if (perm !== 'granted') { busy = false; note = perm === 'denied' ? '' : 'Notifications were not allowed. Tap the button again and choose Allow.'; noteKind = 'warn'; render(); return null; }
      return registration().then(function(reg){
        return reg.pushManager.getSubscription().then(function(s){ return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes() }); });
      }).then(function(sub){ return save(sub); }).then(function(r){
        busy = false;
        if (!r) return;
        if (r.status === 401) { note = 'Please log in again, then tap the button once more.'; noteKind = 'warn'; }
        else if (!r.ok) { note = (r.data && r.data.error) || 'Could not save this device. Please try again.'; noteKind = 'warn'; }
        else if (r.data && r.data.ready === false) { note = 'This device is saved. Notifications start as soon as RoofScan switches them on.'; noteKind = 'ok'; }
        else { note = 'Done. Tap Send a test to check it works.'; noteKind = 'ok'; }
        render();
      });
    }).catch(function(e){ busy = false; note = 'Could not turn on notifications on this device (' + String((e && e.message) || e).slice(0, 80) + ').'; noteKind = 'warn'; render(); });
  }
  function disable(){
    if (busy) return; busy = true; prefsOpen = false; render();
    currentSub().then(function(sub){
      if (!sub) return null;
      return post('/push/unsubscribe', { endpoint: sub.endpoint }).catch(function(){}).then(function(){ return sub.unsubscribe(); });
    }).then(function(){ busy = false; note = 'Notifications are off on this device. Emails carry on as before.'; noteKind = 'ok'; ls('rs_push_sync_' + cfg.role, null); render(); })
      .catch(function(){ busy = false; render(); });
  }
  function test(){
    if (busy) return; busy = true; note = ''; render();
    post('/push/test', {}).then(function(r){
      busy = false;
      if (r.status === 401) { note = 'Please log in again first.'; noteKind = 'warn'; }
      else if (r.data && r.data.error) { note = r.data.error; noteKind = 'warn'; }
      else if (r.data && r.data.sent) { note = 'Sent. It should arrive in a few seconds.'; noteKind = 'ok'; }
      else { note = 'Nothing was sent. Tap Turn off, then turn it on again.'; noteKind = 'warn'; }
      render();
    }).catch(function(){ busy = false; note = 'No connection. Try again when you have signal.'; noteKind = 'warn'; render(); });
  }
  // Which types this device gets (each person can switch any type off). Loaded when the list is opened.
  function loadPrefs(){
    return currentSub().then(function(sub){
      if (!sub) return null;
      return post('/push/prefs', { endpoint: sub.endpoint }).then(function(r){ prefs = r.ok ? r.data : { error: (r.data && r.data.error) || 'Could not load your settings.' }; render(); });
    }).catch(function(){ prefs = { error: 'No connection. Try again when you have signal.' }; render(); });
  }
  function savePrefs(){
    if (!box || !prefs || !prefs.types) return;
    var muted = [];
    Array.prototype.forEach.call(box.querySelectorAll('input[data-rsn-type]'), function(cb){ if (!cb.checked) muted.push(cb.getAttribute('data-rsn-type')); });
    currentSub().then(function(sub){
      if (!sub) return null;
      return post('/push/prefs', { endpoint: sub.endpoint, muted: muted }).then(function(r){
        if (r.ok) { prefs = r.data; note = 'Saved.'; noteKind = 'ok'; } else { note = (r.data && r.data.error) || 'Could not save.'; noteKind = 'warn'; }
        render();
      });
    }).catch(function(){ note = 'No connection. Try again when you have signal.'; noteKind = 'warn'; render(); });
  }
  // Called by the page just before logging out: stops this device getting that person's notifications.
  function forget(){
    var tok = token(); if (!tok || !supported()) return;
    try {
      navigator.serviceWorker.getRegistration().then(function(reg){ return reg && reg.pushManager.getSubscription(); }).then(function(sub){
        if (!sub) return;
        post('/push/unsubscribe', { endpoint: sub.endpoint }, true, tok).catch(function(){});
        return sub.unsubscribe();
      }).catch(function(){});
    } catch(e) {}
    ls('rs_push_sync_' + cfg.role, null);
  }
  // Quietly keeps the saved device up to date (once a day, or when a different person logs in on it).
  function resync(){
    if (!token() || !supported() || permission() !== 'granted') return;
    var mark = token().slice(-16) + '|' + new Date().toISOString().slice(0, 10);
    currentSub().then(function(sub){
      if (!sub) return null;
      if (ls('rs_push_sync_' + cfg.role) === mark) return null;
      return save(sub);
    }).then(function(){ render(); }).catch(function(){});
  }

  // ── panel ──
  var CSS = '.rsn{background:var(--cd,#fff);border:1px solid var(--br,#E1E5EC);border-left:4px solid var(--g,#C9A84C);border-radius:12px;padding:14px 16px;margin:0 0 14px;font-size:14px;line-height:1.45;color:var(--n,#12203B);}' +
    '.rsn h3{font-size:15px;margin:0 0 4px;font-weight:700;}.rsn p{margin:4px 0;}.rsn ol{margin:6px 0 4px 20px;padding:0;}.rsn li{margin:3px 0;}' +
    '.rsn .rsn-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center;}.rsn button{font:inherit;font-weight:600;border-radius:8px;padding:9px 14px;cursor:pointer;border:1px solid var(--n,#12203B);background:var(--n,#12203B);color:#fff;}' +
    '.rsn button.rsn-g{background:transparent;color:var(--n,#12203B);border-color:var(--br,#CBD2DC);}.rsn button[disabled]{opacity:.6;cursor:default;}.rsn .rsn-mu{color:var(--mu,#64748B);font-size:13px;}' +
    '.rsn .rsn-note{margin-top:8px;padding:8px 10px;border-radius:8px;font-size:13px;}.rsn .rsn-ok{background:#E8F8EF;color:#14532D;}.rsn .rsn-warn{background:#FEF3E2;color:#7C2D12;}' +
    '.rsn .rsn-prefs{flex:1 1 100%;margin-top:8px;}.rsn .rsn-opt{display:flex;gap:8px;align-items:center;padding:5px 0;font-size:14px;cursor:pointer;}.rsn .rsn-opt input{width:18px;height:18px;}' +
    '.rsn.rsn-min{padding:9px 14px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;}.rsn.rsn-min .rsn-acts{margin-top:0;}' +
    '@media (max-width:480px){.rsn .rsn-acts button{flex:1 1 100%;}.rsn.rsn-min .rsn-acts button{flex:0 0 auto;}}';
  function intro(){
    return cfg.role === 'admin' ? 'Get new bookings, contractor applications and partner signups on your phone. Emails carry on as before.'
      : 'Get new jobs in your area, changes to your jobs, a reminder the evening before a flight and report deadlines on your phone. Emails carry on as before.';
  }
  var IPHONE = '<p><b>iPhone:</b> this needs iOS 16.4 or newer, and it only works from the RoofScan icon on your home screen, not from a Safari tab.</p>' +
    '<ol><li>Open this page in <b>Safari</b>.</li><li>Tap the <b>Share</b> button (the square with an arrow), then <b>Add to Home Screen</b>, then <b>Add</b>.</li>' +
    '<li>Open RoofScan from the <b>new icon</b> on your home screen, log in, tap <b>Turn on notifications</b> and choose <b>Allow</b>.</li></ol>';
  var ANDROID = '<p><b>Android:</b></p><ol><li>Open this page in <b>Chrome</b>.</li><li>Tap the menu (three dots), then <b>Add to Home screen</b> or <b>Install app</b>.</li>' +
    '<li>Open RoofScan from the <b>new icon</b>, tap <b>Turn on notifications</b> and choose <b>Allow</b>.</li></ol>';
  var BLOCKED = '<p>Notifications are blocked for RoofScan on this device.</p><ol><li><b>iPhone:</b> Settings, Notifications, RoofScan, turn on Allow Notifications.</li>' +
    '<li><b>Android:</b> long-press the RoofScan icon, App info, Notifications, Allow (or in Chrome tap the icon left of the web address, Permissions, Notifications).</li>' +
    '<li>Come back here and tap <b>Turn on notifications</b>.</li></ol>';
  function btn(id, label, ghost){ return '<button type="button" data-rsn="' + id + '"' + (ghost ? ' class="rsn-g"' : '') + (busy ? ' disabled' : '') + '>' + label + '</button>'; }
  function esc(t){ return String(t == null ? '' : t).replace(/[<>&"']/g, function(c){ return { '<':'&lt;', '>':'&gt;', '&':'&amp;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function noteHtml(){ return note ? '<div class="rsn-note rsn-' + (noteKind === 'ok' ? 'ok' : 'warn') + '">' + note.replace(/[<>&]/g, function(c){ return { '<':'&lt;', '>':'&gt;', '&':'&amp;' }[c]; }) + '</div>' : ''; }

  function render(){
    if (!box) return;
    var hidden = ls('rs_push_hide_' + cfg.role) === '1';
    var perm = permission();
    var head = '<h3>Turn on phone notifications</h3><p class="rsn-mu">' + intro() + '</p>';
    // Cannot do Web Push here (an iPhone in a Safari tab, an old iPhone, or a browser without it): show how to set it up.
    if (!supported()) {
      if (hidden) { box.innerHTML = '<div class="rsn rsn-min"><span>Phone notifications are not set up on this device.</span><div class="rsn-acts">' + btn('show', 'How to set up', true) + '</div></div>'; return; }
      var body;
      if (isIOS && iosTooOld()) body = '<p><b>Your iPhone needs updating first.</b> Phone notifications need iOS 16.4 or newer. Update in Settings, General, Software Update, then follow the steps below.</p>' + IPHONE;
      else if (isIOS && standalone()) body = '<p>This iPhone cannot get notifications yet. Check it is on iOS 16.4 or newer (Settings, General, Software Update), then open RoofScan from the home screen icon again.</p>';
      else if (isIOS) body = IPHONE;
      else if (isAndroid) body = '<p>This browser cannot get notifications. Use Chrome:</p>' + ANDROID;
      else body = '<p>This browser cannot get notifications. Set it up on your phone instead:</p>' + IPHONE + ANDROID;
      box.innerHTML = '<div class="rsn">' + head + body + '<div class="rsn-acts">' + btn('hide', 'Not now', true) + '</div></div>';
      return;
    }
    currentSub().then(function(sub){
      var on = !!sub && perm === 'granted';
      if (on) {
        var list = '';
        if (prefsOpen) {
          if (!prefs) list = '<p class="rsn-mu">Loading...</p>';
          else if (prefs.error) list = '<p class="rsn-mu">' + esc(prefs.error) + '</p>';
          else list = '<p class="rsn-mu">Untick anything you do not want on this phone. Emails are not affected.</p>' + Object.keys(prefs.types).map(function(k){
            return '<label class="rsn-opt"><input type="checkbox" data-rsn-type="' + esc(k) + '"' + ((prefs.muted || []).indexOf(k) === -1 ? ' checked' : '') + '> ' + esc(prefs.types[k]) + '</label>'; }).join('');
          list = '<div class="rsn-prefs">' + list + '</div>';
        }
        box.innerHTML = '<div class="rsn rsn-min"><span>Phone notifications are <b>on</b> for this device.</span><div class="rsn-acts">' + btn('test', 'Send a test', true) + btn('prefs', prefsOpen ? 'Hide choices' : 'Choose which', true) + btn('off', 'Turn off', true) + '</div>' + list + noteHtml() + '</div>';
        return;
      }
      if (hidden && !note) { box.innerHTML = '<div class="rsn rsn-min"><span>Phone notifications are off on this device.</span><div class="rsn-acts">' + btn('show', 'Set up', true) + '</div></div>'; return; }
      if (perm === 'denied') { box.innerHTML = '<div class="rsn">' + head + BLOCKED + '<div class="rsn-acts">' + btn('on', 'Turn on notifications') + btn('hide', 'Not now', true) + '</div>' + noteHtml() + '</div>'; return; }
      var tip = isAndroid && !standalone() ? '<p class="rsn-mu">Tip: add RoofScan to your home screen too (Chrome menu, Add to Home screen) so it opens like an app.</p>' : '';
      box.innerHTML = '<div class="rsn">' + head + tip + '<div class="rsn-acts">' + btn('on', busy ? 'Turning on...' : 'Turn on notifications') + btn('hide', 'Not now', true) + '</div>' + noteHtml() + '</div>';
    });
  }
  function onClick(e){
    var t = e.target && e.target.closest ? e.target.closest('[data-rsn]') : null; if (!t || !box || !box.contains(t)) return;
    var a = t.getAttribute('data-rsn');
    if (a === 'on') enable(); else if (a === 'off') disable(); else if (a === 'test') test();
    else if (a === 'hide') { ls('rs_push_hide_' + cfg.role, '1'); note = ''; render(); }
    else if (a === 'show') { ls('rs_push_hide_' + cfg.role, null); render(); }
    else if (a === 'prefs') { prefsOpen = !prefsOpen; note = ''; if (prefsOpen) { prefs = null; loadPrefs(); } render(); }
  }
  function mount(){
    box = document.querySelector('[data-rs-push]'); if (!box) return;
    cfg.role = box.getAttribute('data-rs-push') === 'admin' ? 'admin' : 'contractor';
    cfg.tokenKey = box.getAttribute('data-token-key') || (cfg.role === 'admin' ? 'rs_owner_token' : 'rs_ct_token');
    cfg.api = box.getAttribute('data-api') || API_DEFAULT;
    if (!document.getElementById('rsn-css')) { var st = document.createElement('style'); st.id = 'rsn-css'; st.textContent = CSS; document.head.appendChild(st); }
    box.addEventListener('click', onClick);
    box.addEventListener('change', function(e){ if (e.target && e.target.getAttribute && e.target.getAttribute('data-rsn-type')) savePrefs(); });
    if (supported()) registration().catch(function(){});
    render(); resync();
    document.addEventListener('visibilitychange', function(){ if (document.visibilityState === 'visible') resync(); });
  }
  window.RSNotify = { forget: forget, render: render, _state: function(){ return { supported: supported(), ios: isIOS, iosTooOld: iosTooOld(), standalone: standalone(), permission: permission(), role: cfg.role }; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
