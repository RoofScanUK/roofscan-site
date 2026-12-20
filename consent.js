/* RoofScan UK: cookie consent + Google Ads tag + Meta (Facebook) pixel.
   Meta pixel: ID set in PIXEL below (17 Dec 2026). Meta, like Google, only loads after the visitor clicks Accept.
   The Google tag only loads after the visitor clicks Accept (UK PECR).
   Choice is remembered for 6 months. window.rsCookieSettings() reopens the banner. */
(function () {
  var TAG = 'AW-18532768672';
  // ==================== META PIXEL ID ====================
  // Given by Takhy Ndiaye Marrero on 17 Dec 2026: Events Manager dataset "RoofScan Ads Tool".
  // Digits only. If it is ever emptied (or is not a 10 to 20 digit number) no Meta code loads and nothing breaks.
  var PIXEL = '4444272962567817';
  // =======================================================
  PIXEL = String(PIXEL == null ? '' : PIXEL).replace(/\s+/g, '');
  if (!/^\d{10,20}$/.test(PIXEL)) PIXEL = '';
  var KEY = 'rs_cookie_choice';
  var MAX_AGE = 1000 * 60 * 60 * 24 * 182;

  function read() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (v && v.t && Date.now() - v.t < MAX_AGE) return v.c;
    } catch (e) {}
    return null;
  }
  function save(c) {
    try { localStorage.setItem(KEY, JSON.stringify({ c: c, t: Date.now() })); } catch (e) {}
  }

  var loaded = false;
  function loadTag() {
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    gtag('consent', 'default', {
      ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted'
    });
    gtag('js', new Date());
    gtag('config', TAG);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + TAG;
    document.head.appendChild(s);
    if (PIXEL) {
      !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
      if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;
      s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
      fbq('init', PIXEL);
      fbq('track', 'PageView');
    }
  }

  // One call for every step of the quote, sent to Google and Meta only if the visitor accepted cookies.
  // Standard Meta events (Lead, InitiateCheckout, Purchase) use fbq('track'); anything else is a custom event.
  var STANDARD = { Lead: 1, InitiateCheckout: 1, Purchase: 1, ViewContent: 1, Contact: 1 };
  // 17 Dec 2026: check mode. Open any page with ?rscheck=1 (remembered for this tab) and every rsTrack call is
  // written to the browser console with where it went, so Lead and Purchase can be checked together with
  // Meta's Test events once the Pixel ID is in. It only logs on this device; it never sends anything extra.
  var CHECK = false;
  try {
    if (/[?&]rscheck=1(&|$)/.test(location.search)) sessionStorage.setItem('rs_check', '1');
    CHECK = sessionStorage.getItem('rs_check') === '1';
  } catch (e) {}
  function note(name, params, where) {
    if (!CHECK) return;
    try { console.log('[RoofScan tracking] ' + name + ' -> ' + where, params); } catch (e) {}
  }
  window.rsTrack = function (name, params) {
    params = params || {};
    if (!loaded) { note(name, params, 'not sent (no cookie Accept)'); return; }
    var sent = [];
    try { if (window.gtag) { gtag('event', name, params); sent.push('Google'); } } catch (e) {}
    try { if (window.fbq) { fbq(STANDARD[name] ? 'track' : 'trackCustom', name, params); sent.push('Meta ' + (STANDARD[name] ? 'standard' : 'custom')); } } catch (e) {}
    note(name, params, sent.length ? sent.join(' + ') : 'not sent (no tag loaded)');
  };
  if (CHECK) {
    try { console.log('[RoofScan tracking] check mode on. Meta Pixel ' + (PIXEL ? 'set (' + PIXEL + ')' : 'NOT SET: paste the ID into consent.js') + '. Cookie choice: ' + (read() || 'none yet')); } catch (e) {}
  }

  // 15 Dec 2026: the banner is a slim bar pinned to the bottom edge. While it shows, the body gets the same
  // bottom padding (so the end of the page is never hidden) and the home page "Get price" bar sits above it.
  // If, on the first screen, it would sit on top of the main call to action (short phones), it moves to the
  // top of the page in normal flow instead, so it never covers anything. Choices and loading are unchanged.
  var CTA_SEL = '#hero-pc-btn,#hero-pc,[data-rs-cta],.x-hero .x-btn,.hero .btn,.hero .cta-btn';
  var CSS = '#rs-cookie{position:fixed;left:0;right:0;bottom:0;z-index:99999;box-sizing:border-box;background:#1C2B4A;color:#fff;' +
    'box-shadow:0 -4px 18px rgba(0,0,0,.2);font:12px/1.35 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;letter-spacing:normal;text-align:left;' +
    'padding:7px 10px;padding-bottom:calc(7px + env(safe-area-inset-bottom))}' +
    '#rs-cookie.rs-top{position:relative;box-shadow:none;padding-bottom:7px}' +
    '#rs-cookie .rs-in{max-width:760px;margin:0 auto;display:flex;align-items:center;gap:8px}' +
    '#rs-cookie p{margin:0;flex:1;min-width:0;font:inherit;color:inherit}' +
    '#rs-cookie a{color:#C9A84C}' +
    '#rs-cookie button{box-sizing:border-box;min-height:44px;min-width:64px;margin:0;padding:6px 14px;border-radius:9px;font:inherit;font-size:13px;line-height:1.2;cursor:pointer;white-space:nowrap;flex:none;text-transform:none}' +
    '#rs-cookie #rs-cookie-yes{border:0;background:#C9A84C;color:#1C2B4A;font-weight:700}' +
    '#rs-cookie #rs-cookie-no{border:1.5px solid rgba(255,255,255,.5);background:transparent;color:#fff;font-weight:600}' +
    'body.rs-cookie-bottom .x-sticky.show{bottom:calc(var(--rs-cookie-h,0px) + 10px)}';

  var origPad = null;
  function setPad(px) {
    var s = document.body.style;
    if (origPad === null) { if (!px) return; origPad = s.paddingBottom; }
    s.paddingBottom = origPad;
    if (px) {
      s.paddingBottom = ((parseFloat(getComputedStyle(document.body).paddingBottom) || 0) + px) + 'px';
    } else {
      origPad = null;
    }
  }

  function ctaUnder(b) {
    var r = b.getBoundingClientRect(), vh = window.innerHeight;
    var list = document.querySelectorAll(CTA_SEL);
    for (var i = 0; i < list.length; i++) {
      var e = list[i].getBoundingClientRect();
      if (!e.width || !e.height || b.contains(list[i])) continue;
      if (e.top < vh && e.bottom > r.top && e.right > r.left && e.left < r.right) return true;
    }
    return false;
  }

  function place() {
    var b = document.getElementById('rs-cookie');
    if (!b || b.className.indexOf('rs-top') !== -1) return;
    var body = document.body, h = b.offsetHeight;
    document.documentElement.style.setProperty('--rs-cookie-h', h + 'px');
    setPad(h);
    body.classList.add('rs-cookie-bottom');
    if ((window.scrollY || window.pageYOffset || 0) < 10 && ctaUnder(b)) {
      b.className = 'rs-top';
      body.insertBefore(b, body.firstChild);
      setPad(0);
      body.classList.remove('rs-cookie-bottom');
    }
  }

  var resizeTimer = null;
  function onResize() { clearTimeout(resizeTimer); resizeTimer = setTimeout(place, 150); }

  function removeBanner() {
    var b = document.getElementById('rs-cookie');
    if (b) b.parentNode.removeChild(b);
    setPad(0);
    document.body.classList.remove('rs-cookie-bottom');
    document.documentElement.style.removeProperty('--rs-cookie-h');
    window.removeEventListener('resize', onResize);
  }

  function showBanner() {
    if (document.getElementById('rs-cookie')) return;
    if (!document.getElementById('rs-cookie-css')) {
      var st = document.createElement('style');
      st.id = 'rs-cookie-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    var b = document.createElement('div');
    b.id = 'rs-cookie';
    b.setAttribute('role', 'dialog');
    b.setAttribute('aria-label', 'Cookie choice');
    b.innerHTML =
      '<div class="rs-in"><p>We use ' + (PIXEL ? 'Google Ads and Meta cookies' : 'a Google Ads cookie') + ' to see which adverts lead to bookings, only if you accept. ' +
      '<a href="privacy.html#cookies">More info</a></p>' +
      '<button type="button" id="rs-cookie-yes">Accept</button>' +
      '<button type="button" id="rs-cookie-no">Reject</button></div>';
    document.body.appendChild(b);
    document.getElementById('rs-cookie-yes').onclick = function () { save('yes'); removeBanner(); loadTag(); };
    document.getElementById('rs-cookie-no').onclick = function () { save('no'); removeBanner(); };
    place();
    // Fonts and the hero entrance animation can move the call to action, so check again once they settle.
    setTimeout(place, 1600);
    if (document.readyState !== 'complete') window.addEventListener('load', place);
    window.addEventListener('resize', onResize);
  }

  window.rsCookieSettings = function () {
    try { localStorage.removeItem(KEY); } catch (e) {}
    if (loaded) { location.reload(); return; }
    showBanner();
  };

  var choice = read();
  if (choice === 'yes') {
    loadTag();
  } else if (choice !== 'no') {
    if (document.body) showBanner();
    else document.addEventListener('DOMContentLoaded', showBanner);
  }
})();
