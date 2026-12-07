// RoofScan UK: stay logged in (7 Dec 2026, Takhy Ndiaye Marrero: "yes 30 days for everyone").
// Every login token lasts 30 days. This file swaps a token for a fresh 30-day one (POST /auth/renew) when the page opens,
// when it comes back to the front, when the signal returns, and once an hour while open, but only once the token is
// 20 hours old, so the Worker sees at most about one renewal a day per device. It never logs anyone out: a refused or
// failed renewal changes nothing, and the page's own calls still end the session on a 401 as before.
// Use: <script src="token-renew.js" data-keys="rs_ct_token"></script> (several keys separated by commas).
(function () {
  var API = 'https://roofscan-api.tiny-voice-ac40.workers.dev';
  var RENEW_AFTER = 20 * 3600e3, RETRY_GAP = 3600e3, DAY = 864e5;
  var me = document.currentScript;
  var keys = String((me && me.getAttribute('data-keys')) || '').split(',').map(function (k) { return k.trim(); }).filter(Boolean);
  var busy = {}, lastTry = {};

  function payload(t) {
    try {
      var p = String(t).split('.')[0].replace(/-/g, '+').replace(/_/g, '/');
      while (p.length % 4) p += '=';
      return JSON.parse(decodeURIComponent(escape(atob(p))));
    } catch (e) { return null; }
  }
  function due(t) {
    var p = payload(t);
    if (!p || !p.exp || Date.now() > p.exp) return false;          // expired: leave it to the page's normal login
    var iat = Number(p.iat) || (Number(p.exp) - 30 * DAY);
    return Date.now() - iat >= RENEW_AFTER;
  }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  function renew(key, force) {
    var t = read(key);
    if (!t || busy[key]) return Promise.resolve(false);
    if (!force && (!due(t) || Date.now() - (lastTry[key] || 0) < RETRY_GAP)) return Promise.resolve(false);
    if (navigator.onLine === false) return Promise.resolve(false);
    busy[key] = 1; lastTry[key] = Date.now();
    return fetch(API + '/auth/renew', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: '{}' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.token) return false;
        // Only replace the token we sent: if the person logged out or logged in again meanwhile, keep what is there now.
        try { if (localStorage.getItem(key) === t) { localStorage.setItem(key, d.token); return true; } } catch (e) {}
        return false;
      })
      .catch(function () { return false; })
      .then(function (ok) { busy[key] = 0; return ok; });
  }
  function all() { keys.forEach(function (k) { renew(k); }); }

  // Installed (home screen) app: ask the browser to keep this site's storage under storage pressure. No prompt on
  // iPhone or Android; only asked in the installed app so a desktop browser never shows a permission question.
  try {
    var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    if (standalone && navigator.storage && navigator.storage.persist) {
      navigator.storage.persisted().then(function (p) { if (!p) return navigator.storage.persist(); }).catch(function () {});
    }
  } catch (e) {}

  window.RSRenew = { now: all, renew: renew, due: due, keys: keys };
  if (!keys.length) return;
  all();
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') all(); });
  window.addEventListener('online', all);
  setInterval(all, RETRY_GAP);
})();
