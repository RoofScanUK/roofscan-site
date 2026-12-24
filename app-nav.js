/* RoofScan UK app navigation (portal redesign phase 1, 10 Dec 2026, approved by Takhy Ndiaye Marrero for all portals).
   Phone-sized screens (under 900 px), in a browser tab or the installed app: Instagram-style bottom bar, 4 or 5 tabs,
   the last one "More" opens a sheet with the rest. 900 px and up: a clean left sidebar with the same places plus the
   More items, grouped, and the person's name, role and Log out at the foot.
   The bar only appears once someone is signed in (the login screens are untouched).
   Every role's tabs live in ONE place: ROLES below. Pages can register sections, badges, the active tab and the
   person's name at run time (see docs/rs-app-guide.md). Styles: app-nav.css. Shared page styles: rs-app.css.
   Usage: <script src="app-nav.js" data-page="jobs" defer></script>  (page: jobs, reports, owner, hub, sales, trade, referral) */
(function () {
  'use strict';
  var S = document.currentScript, PAGE = (S && S.getAttribute('data-page')) || '';
  var WIDE_PX = 900;   // sidebar from here up, bottom bar below (keep in step with app-nav.css)
  function isStandalone() {
    try { if (window.navigator.standalone === true) return true; } catch (e) {}
    try { return !!(window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches)); } catch (e) { return false; }
  }
  var APP = isStandalone();
  var root = document.documentElement;
  if (APP) {
    root.classList.add('rs-app');
    // Lets env(safe-area-inset-*) report the iPhone home bar and notch, so the bar can pad for them. Installed app only.
    try { var vp = document.querySelector('meta[name="viewport"]'); if (vp && !/viewport-fit/.test(vp.content)) vp.setAttribute('content', vp.content + ', viewport-fit=cover'); } catch (e) {}
  }

  // ── icons (inline, 24 px, stroke). Pages may reuse them: RSAppNav.icon('home') ──
  var P = {
    home: '<path d="M3.5 10.5 12 4l8.5 6.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>',
    today: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.5l2.3 2.3 4.7-5"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5l5-3v9l-5-3"/>',   // STUDIO TAB (20 Dec 2026)
    jobs: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    find: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
    team: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.2c1.8.8 3 2.6 3 4.8"/>',
    reps: '<path d="M5 4.5h11a2 2 0 0 1 2 2V20l-3.5-2.5L11 20l-3.5-2.5L4 20V5.5a1 1 0 0 1 1-1z"/><path d="M8 9h7M8 12.5h5"/>',
    more: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
    reports: '<path d="M7 3.5h7l4.5 4.5v12.5H7a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 7 3.5z"/><path d="M14 3.5V8h4.5M9 12.5h6M9 16h6"/>',
    alerts: '<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    profile: '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c.8-3.9 3.9-6 7.5-6s6.7 2.1 7.5 6"/>',
    leads: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1.2"/><circle cx="4" cy="12" r="1.2"/><circle cx="4" cy="18" r="1.2"/>',
    follow: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/>',
    money: '<path d="M16 6.5A4 4 0 0 0 9 9v9M6 13h7M6 18h11"/>',
    script: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>',
    book: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>',
    drone: '<path d="M12 9.5v5M9.5 12h5"/><circle cx="12" cy="12" r="2.8"/><circle cx="5" cy="5" r="2.2"/><circle cx="19" cy="5" r="2.2"/><circle cx="5" cy="19" r="2.2"/><circle cx="19" cy="19" r="2.2"/><path d="M6.6 6.6 9.9 9.9M17.4 6.6l-3.3 3.3M6.6 17.4l3.3-3.3M17.4 17.4l-3.3-3.3"/>',
    calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M8.5 14h2M13.5 14h2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2-1.2L14.2 3h-4.4l-.4 2.7a7 7 0 0 0-2 1.2l-2.3-1-2 3.4 2 1.5A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 2 1.2l.4 2.7h4.4l.4-2.7a7 7 0 0 0 2-1.2l2.3 1 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z"/>',
    hub: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    logout: '<path d="M14 4.5h3.5a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5H14"/><path d="M10 8l-4 4 4 4M6 12h9"/>',
    back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
    chev: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    phone: '<path d="M6.5 4h3l1.5 4-2 1.2a11 11 0 0 0 5.8 5.8L16 13l4 1.5v3a2 2 0 0 1-2 2A15 15 0 0 1 4.5 6a2 2 0 0 1 2-2z"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>',
    share: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5.5 12v6.5a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V12"/>',
    warn: '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2v.3"/>'
  };
  function svg(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (P[k] || P.more) + '</svg>'; }
  var $ = function (s) { return document.querySelector(s); };
  function shown(el) { return !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ════════ THE ONE PLACE FOR EVERY ROLE'S TABS (from plan-per-portal.md, 10 Dec 2026) ════════
  // tabs: the phone bar (4 tabs; a 5th "More" is added when there are more items). more: in the More sheet on a phone.
  // groups: sidebar group labels, in order; every item names its group (g). Items with act:'logout' go to the sidebar foot.
  // Item fields: k key, l label, sl sidebar label (if longer), icon, g group, href, page (the page it lives on),
  //   and how to reach it on that page: tab (owner.html tab), btn (a page button to click), top (top of page),
  //   sel (a section, or a list of selectors: the first one on the page wins), open (run before scrolling),
  //   spy (light this tab while its section is on screen), badge (a page counter to copy) or count (a function),
  //   show (a function: false hides the item).
  // A page can override where any item goes with RSAppNav.section(key, ...) or data-rs-section="key".
  var LOGOUT = { k: 'logout', l: 'Log out', icon: 'logout', act: 'logout' };
  function ctRole(kind) {
    var pilot = kind === 'pilot', writer = kind === 'writer';
    var tabs = [
      { k: 'today', l: 'Today', icon: 'today', g: 'work', href: 'jobs.html', page: 'jobs', top: 1, spy: 1, count: alertCount },
      { k: 'mine', l: writer ? 'My reports' : 'My jobs', icon: writer ? 'reports' : 'jobs', g: 'work', href: 'jobs.html#my-jobs', page: 'jobs', sel: '#my-jobs', spy: 1 },
      { k: 'find', l: 'Find work', icon: 'find', g: 'work', href: writer ? 'jobs.html#reports-wrap' : 'jobs.html#scans-wrap', page: 'jobs', sel: writer ? '#reports-wrap' : '#scans-wrap', spy: 1 },
      { k: 'pay', l: 'Pay', icon: 'money', g: 'work', href: 'jobs.html#mypay', page: 'jobs', sel: ['#mypay', '#lock-box'], open: openPay }
    ];
    var more = [];
    if (!writer) more.push({ k: 'drones', l: 'Drones and documents', icon: 'drone', g: 'you', href: 'jobs.html#mydrones-wrap', page: 'jobs', sel: '#mydrones-wrap', open: openDrones, show: function () { return PAGE !== 'jobs' || shown($('#mydrones-wrap')); } });
    // the calendar is about days on site, so the jobs page shows it to pilots only
    if (!writer) more.push({ k: 'calendar', l: 'Calendar', icon: 'calendar', g: 'you', href: 'jobs.html#calendar', page: 'jobs', sel: '#calendar', show: function () { return PAGE !== 'jobs' || shown($('#calendar')); } });
    more.push({ k: 'notify', l: 'Notifications', icon: 'alerts', g: 'you', href: 'jobs.html#push-box', page: 'jobs', sel: '#push-box', show: hasContent('notify', '#push-box', 'jobs') });
    more.push(LOGOUT);
    return { label: pilot ? 'Pilot' : writer ? 'Report writer' : 'Pilot and writer', groups: { work: 'Work', you: 'You' }, tabs: tabs, more: more };
  }
  var ROLES = {
    pilot: function () { return ctRole('pilot'); },
    writer: function () { return ctRole('writer'); },
    both: function () { return ctRole('both'); },
    owner: function () {
      return { label: 'Owner', groups: { daily: 'Daily', business: 'Business', system: 'System' },
        tabs: [
          { k: 'today', l: 'Today', icon: 'today', g: 'daily', href: 'owner.html#today', page: 'owner', tab: 'today', badge: '#tb-today' },
          { k: 'jobs', l: 'Jobs', icon: 'jobs', g: 'daily', href: 'owner.html#jobs', page: 'owner', tab: 'jobs', badge: '#tb-jobs' },
          { k: 'team', l: 'Team', icon: 'team', g: 'business', href: 'owner.html#team', page: 'owner', tab: 'team', badge: '#tb-team' },
          { k: 'money', l: 'Money', icon: 'money', g: 'business', href: 'owner.html#money', page: 'owner', tab: 'money', badge: '#tb-money' }],
        more: [
          // Quotes (17 Dec 2026): every quote, in and out of area. In the More sheet on a phone, under Daily in the sidebar.
          { k: 'quotes', l: 'Quotes', icon: 'leads', g: 'daily', href: 'owner.html#quotes', page: 'owner', tab: 'quotes' },
          { k: 'studio', l: 'Video studio', icon: 'video', g: 'business', href: 'owner.html#studio', page: 'owner', tab: 'studio', badge: '#tb-studio' },   // STUDIO TAB (20 Dec 2026)
          { k: 'reps', l: 'Sales Partners', icon: 'reps', g: 'business', href: 'sales.html?view=owner', page: 'sales' },
          { k: 'gen', l: 'Report generator', icon: 'reports', g: 'business', href: 'reports.html', page: 'reports', top: 1 },
          { k: 'settings', l: 'Settings and health', icon: 'settings', g: 'system', href: 'owner.html#settings', page: 'owner', tab: 'settings', badge: '#tb-settings' },
          { k: 'notify', l: 'Notifications', icon: 'alerts', g: 'system', href: 'owner.html#push-box', page: 'owner', sel: '#push-box', show: hasContent('notify', '#push-box', 'owner') },
          { k: 'hub', l: 'Hub', icon: 'hub', g: 'system', href: 'hub.html', page: 'hub', top: 1 },
          LOGOUT] };
    },
    rep: function () {
      var t = function (k, ptab, l, icon, g, sl) { return { k: k, l: l, sl: sl, icon: icon, g: g, href: 'sales.html', page: 'sales', ptab: ptab, btn: '#rep .tabs button[data-tab="' + ptab + '"]' }; };
      return { label: 'Sales Partner', groups: { calling: 'Calling', account: 'Account' },
        tabs: [t('today', 'follow', 'Today', 'follow', 'calling'), t('leads', 'leads', 'Leads', 'leads', 'calling'), t('script', 'script', 'Script', 'script', 'calling', 'Script and rules'), t('earnings', 'money', 'Earnings', 'money', 'account')],
        more: [t('code', 'code', 'My code and link', 'link', 'account'), LOGOUT] };
    },
    trade: function () {
      return { label: 'Trade account', groups: { main: '' },
        tabs: [
          { k: 'home', l: 'Home', icon: 'home', g: 'main', href: 'trade-portal.html', page: 'trade', top: 1, spy: 1 },
          { k: 'book', l: 'Book', sl: 'Book an inspection', icon: 'book', g: 'main', href: 'trade-portal.html#book-card', page: 'trade', sel: '#book-card', spy: 1 },
          { k: 'jobs', l: 'Inspections', icon: 'jobs', g: 'main', href: 'trade-portal.html#jobs-card', page: 'trade', sel: '#jobs-card', spy: 1 },
          { k: 'account', l: 'Account', sl: 'Account and logo', icon: 'profile', g: 'main', href: 'trade-portal.html#brand-card', page: 'trade', sel: '#brand-card', spy: 1 }],
        more: [LOGOUT] };
    },
    referral: function () {
      return { label: 'Referral partner', groups: { main: '' },
        tabs: [
          { k: 'home', l: 'Home', icon: 'home', g: 'main', href: 'referral-portal.html', page: 'referral', top: 1, spy: 1 },
          { k: 'refer', l: 'Refer', sl: 'Refer a client', icon: 'link', g: 'main', href: 'referral-portal.html#link-card', page: 'referral', sel: '#link-card', spy: 1 },
          { k: 'referrals', l: 'Referrals', icon: 'leads', g: 'main', href: 'referral-portal.html#referrals', page: 'referral', sel: '#referrals', spy: 1 },
          { k: 'account', l: 'Account', icon: 'profile', g: 'main', href: 'referral-portal.html#account', page: 'referral', sel: '#account' }],
        more: [LOGOUT] };
    }
  };
  // The page's own Log out control (the nav clicks it, so any "changes not synced" question still appears).
  var LOGOUT_SEL = { jobs: 'button[onclick="logout()"]', owner: 'button[onclick="logout()"]', sales: '#logout-btn', trade: '#out', referral: '#account' };
  // The person's name and role for the sidebar foot, when the page has not set them with RSAppNav.user().
  function defaultWho() {
    if (PAGE === 'jobs') { var n = $('#who'); return { name: n ? n.textContent.trim() : '' }; }
    return {};
  }

  function alertCount() { return document.querySelectorAll('#notices .banner, #lock-box .banner').length; }
  // An item that only makes sense when the page has something to show for it (Notifications: the push box).
  // Shown when the page has registered its own section for it (RSAppNav.section or data-rs-section), or when the
  // box exists with something in it, even while it sits on another screen or tab (owner.html keeps it in Settings
  // and opens Settings itself), so the item is in More on every screen. 11 Dec 2026.
  function hasContent(key, sel, page) { return function () {
    if (PAGE !== page) return true;
    if (REG[key] !== undefined || document.querySelector('[data-rs-section="' + key + '"]')) return true;
    var el = $(sel); return !!(el && el.innerHTML.trim());
  }; }
  function openDrones() { var b = $('#mydrones-btn'), box = $('#mydrones'); if (b && box && !box.innerHTML.trim() && shown(b)) b.click(); }
  function openPay() { var box = $('#mypay'), b = $('button[onclick="showMyPay()"]'); if (box && b && !box.innerHTML.trim() && shown(b)) b.click(); }

  // ── which role is using this page (null: not signed in yet, so no nav) ──
  function ctKind(txt) { txt = String(txt || '').trim(); return txt === 'Scanner' ? 'pilot' : txt === 'Report Writer' ? 'writer' : 'both'; }
  function ctRoleFromSave() { try { var b = JSON.parse(localStorage.getItem('rs_ct_board') || 'null'); return (b && b.me && b.me.role) || ''; } catch (e) { return ''; } }
  function role() {
    switch (PAGE) {
      case 'owner': return shown($('#app')) ? 'owner' : null;
      case 'hub': return 'owner';
      case 'reports': return root.classList.contains('ct') ? ctKind(ctRoleFromSave() || 'Report Writer') : 'owner';   // writing a report: writer tabs fit Report Writer and Both
      case 'jobs': return shown($('#app')) ? ctKind(($('#who-sub') || {}).textContent) : null;
      case 'sales': return shown($('#rep')) ? 'rep' : shown($('#owner')) ? 'owner' : null;
      case 'trade': return shown($('#app')) ? 'trade' : null;
      case 'referral': return shown($('#portal-section')) ? 'referral' : null;
    }
    return null;
  }

  // ── page registrations (see docs/rs-app-guide.md) ──
  var REG = {}, BADGE = {}, forced = null, who = null;
  function targetOf(t) {
    if (REG[t.k] !== undefined) return REG[t.k];
    var d = document.querySelector('[data-rs-section="' + t.k + '"]'); if (d) return d;
    if (!t.sel) return null;
    var list = [].concat(t.sel);
    for (var i = 0; i < list.length; i++) { var el = $(list[i]); if (el) return el; }
    return null;
  }
  function targetEl(t) { var x = targetOf(t); return typeof x === 'string' ? $(x) : (x && x.nodeType === 1 ? x : null); }

  // ── build ──
  var nav = null, side = null, sheet = null, scrim = null, curRole, CFG = null, TOP = [], MORE = [], ALL = [], locked = null, pending = null;
  function visible(t) { try { return !t.show || t.show() !== false; } catch (e) { return true; } }
  function hrefOf(t) { return t.act ? '#' : t.href; }
  function barItem(t) { return '<a class="rs-an-i" href="' + esc(hrefOf(t)) + '" data-k="' + t.k + '">' + svg(t.icon) + '<span class="rs-an-l">' + esc(t.l) + '</span><span class="rs-an-b" hidden></span></a>'; }
  function sheetItem(t) { return '<a class="rs-an-m" href="' + esc(hrefOf(t)) + '" data-k="' + t.k + '">' + svg(t.icon) + '<span class="rs-an-ml">' + esc(t.l) + '</span><span class="rs-an-b rs-an-b-in" hidden></span></a>'; }
  function sideItem(t) { return '<a class="rs-as-i" href="' + esc(hrefOf(t)) + '" data-k="' + t.k + '">' + svg(t.icon) + '<span class="rs-as-l">' + esc(t.sl || t.l) + '</span><span class="rs-as-b" hidden></span></a>'; }
  function build(r) {
    CFG = r && ROLES[r] ? ROLES[r]() : null;
    TOP = CFG ? CFG.tabs.slice() : []; MORE = CFG ? CFG.more.slice() : [];
    ALL = TOP.concat(MORE);
    if (!nav) {
      nav = document.createElement('nav'); nav.id = 'rs-appnav'; nav.className = 'rs-appnav'; nav.setAttribute('aria-label', 'App');
      side = document.createElement('nav'); side.id = 'rs-appside'; side.className = 'rs-appside'; side.setAttribute('aria-label', 'Main');
      scrim = document.createElement('div'); scrim.className = 'rs-an-scrim'; scrim.hidden = true;
      nav.addEventListener('click', onClick); side.addEventListener('click', onClick);
      document.body.appendChild(scrim); document.body.appendChild(side); document.body.appendChild(nav);
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMore(); });
      document.addEventListener('click', function (e) { if (sheet && !sheet.hidden && !nav.contains(e.target)) closeMore(); });
      ['wheel', 'touchmove', 'keydown'].forEach(function (ev) { window.addEventListener(ev, function () { locked = null; }, { passive: true }); });
      window.addEventListener('scroll', function () { if (!locked) mark(); }, { passive: true });
    }
    // phone bar: the tabs, then More when anything is left over (logout alone goes in More only if there is a More)
    var moreItems = MORE.filter(function (t) { return !t.act; });
    var h = TOP.map(barItem).join('');
    if (moreItems.length) {
      h += '<div class="rs-an-morewrap"><button type="button" class="rs-an-i" data-k="more" aria-haspopup="true" aria-expanded="false">' + svg('more') + '<span class="rs-an-l">More</span><span class="rs-an-b" hidden></span></button>' +
        '<div class="rs-an-sheet" role="menu" hidden><div class="rs-an-handle" aria-hidden="true"></div>' + MORE.map(sheetItem).join('') + '</div></div>';
    }
    nav.innerHTML = h;
    nav.style.setProperty('--rs-an-n', TOP.length + (moreItems.length ? 1 : 0));
    sheet = nav.querySelector('.rs-an-sheet');
    // sidebar: word mark, groups, foot with the person and Log out
    var s = '<div class="rs-as-mark">RoofScan<span>UK</span></div><div class="rs-as-scroll">';
    if (CFG) Object.keys(CFG.groups).forEach(function (g) {
      var items = ALL.filter(function (t) { return t.g === g && !t.act; });
      if (!items.length) return;
      s += '<div class="rs-as-grp" data-g="' + g + '">' + (CFG.groups[g] ? '<div class="rs-as-gl">' + esc(CFG.groups[g]) + '</div>' : '') + items.map(sideItem).join('') + '</div>';
    });
    s += '</div><div class="rs-as-foot"><span class="rs-as-av" aria-hidden="true"></span><div class="rs-as-who"><b class="rs-as-name"></b><small class="rs-as-role"></small></div>' +
      (MORE.some(function (t) { return t.act === 'logout'; }) ? '<a class="rs-as-out" href="#" data-k="logout" aria-label="Log out" title="Log out">' + svg('logout') + '</a>' : '') + '</div>';
    side.innerHTML = s;
    var on = !!CFG;
    nav.hidden = side.hidden = !on;
    root.classList.toggle('rs-nav-on', on);
    root.classList.toggle('rs-app-nav-on', on);   // older name, kept for pages that used it
    if (!on) closeMore();
    sync();
  }
  function find(k) { for (var i = 0; i < ALL.length; i++) if (ALL[i].k === k) return ALL[i]; return null; }
  function inMore(k) { return MORE.some(function (t) { return t.k === k; }); }

  function closeMore() { if (!sheet) return; sheet.hidden = true; if (scrim) scrim.hidden = true; var b = nav && nav.querySelector('[data-k="more"]'); if (b) b.setAttribute('aria-expanded', 'false'); }
  function openMore(btn) { sync(); sheet.hidden = false; scrim.hidden = false; btn.setAttribute('aria-expanded', 'true'); }
  function onClick(e) {
    var el = e.target.closest('[data-k]'); if (!el) return;
    var k = el.getAttribute('data-k');
    if (k === 'more') { e.preventDefault(); if (sheet.hidden) openMore(el); else closeMore(); return; }
    var t = find(k); if (!t) return;
    closeMore();
    if (t.act === 'logout') { e.preventDefault(); var b = $(LOGOUT_SEL[PAGE] || '#rs-none'); if (b) b.click(); return; }
    if (t.page !== PAGE) {   // another page: the link opens it, and that page scrolls to the section (pages may rewrite the address)
      if (t.sel) { try { sessionStorage.setItem('rs-an-pending', t.page + '|' + t.k); } catch (x) {} }
      return;
    }
    e.preventDefault();
    go(t);
  }
  // Pages can take over a tab: document.addEventListener('rsappnav:go', e => { if (e.detail.key === 'pay') { e.preventDefault(); showPay(); } })
  function go(t) {
    locked = t.k;
    var ev; try { ev = new CustomEvent('rsappnav:go', { cancelable: true, detail: { key: t.k, page: PAGE } }); } catch (e) { ev = null; }
    if (ev && !document.dispatchEvent(ev)) { mark(); return; }
    var reg = REG[t.k];
    if (typeof reg === 'function') { try { reg(t.k); } catch (e) {} mark(); return; }
    if (!reg && t.tab) { var b = $('#tabs button[data-tab="' + t.tab + '"]'); if (b) b.click(); window.scrollTo({ top: 0, behavior: 'instant' }); }
    else if (!reg && t.btn) { var c = $(t.btn); if (c) c.click(); window.scrollTo({ top: 0, behavior: 'instant' }); }
    else if (!reg && t.top && !document.querySelector('[data-rs-section="' + t.k + '"]')) window.scrollTo({ top: 0, behavior: 'instant' });   // instant, like the big apps' tabs
    else {
      if (t.open) t.open();
      var el = targetEl(t);
      if (el) {
        var sticky = $('#notices'), off = 10 + (sticky && shown(sticky) ? sticky.getBoundingClientRect().height : 0);
        window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.pageYOffset - off), behavior: 'instant' });
      }
    }
    mark();
  }

  // ── which item is lit ──
  function activeKey() {
    if (forced && find(forced)) return forced;
    if (locked && find(locked)) return locked;
    var r = curRole || '';
    if (r === 'owner') {
      if (PAGE === 'owner') { var on = $('#tabs button.on'), tb = on && on.getAttribute('data-tab'); var t = ALL.filter(function (x) { return x.tab && x.tab === tb; })[0]; return t ? t.k : 'today'; }
      if (PAGE === 'sales') return 'reps';
      if (PAGE === 'reports') return 'gen';
      if (PAGE === 'hub') return 'hub';
      return null;
    }
    if (r === 'rep') { var s = $('#rep .tabs button[aria-selected="true"]'), pt = s ? s.getAttribute('data-tab') : 'leads'; var m = ALL.filter(function (x) { return x.ptab === pt; })[0]; return m ? m.k : 'leads'; }
    if (PAGE === 'reports') return 'mine';
    // Pages made of sections: the last section whose top has scrolled past a line 30% down the screen.
    var key = TOP[0] ? TOP[0].k : null, line = window.innerHeight * 0.3, spies = ALL.filter(function (x) { return x.spy && (x.sel || REG[x.k] !== undefined); });
    if (window.pageYOffset > 40) spies.forEach(function (x) { var el = targetEl(x); if (el && shown(el) && el.getBoundingClientRect().top <= line) key = x.k; });
    var doc = document.documentElement;
    if (window.pageYOffset > 40 && window.innerHeight + window.pageYOffset >= doc.scrollHeight - 4) {
      var last = null; spies.forEach(function (x) { if (shown(targetEl(x))) last = x; });
      if (last && key !== last.k) { var le = targetEl(last); if (le && le.getBoundingClientRect().top < window.innerHeight) key = last.k; }
    }
    return key;
  }
  function mark() {
    if (!nav || nav.hidden) return;
    var k = activeKey(), top = k && inMore(k) ? 'more' : k;
    var set = function (a, on) { a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); };
    nav.querySelectorAll('.rs-an-i').forEach(function (a) { set(a, a.getAttribute('data-k') === top); });
    nav.querySelectorAll('.rs-an-m').forEach(function (a) { set(a, a.getAttribute('data-k') === k); });
    side.querySelectorAll('.rs-as-i').forEach(function (a) { set(a, a.getAttribute('data-k') === k); });
  }
  function countOf(t) {
    if (BADGE[t.k] != null) return BADGE[t.k];
    try { if (t.count) return t.count() || 0; } catch (e) { return 0; }
    if (t.badge) { var src = $(t.badge); return src && src.classList.contains('on') ? (parseInt(src.textContent, 10) || 0) : 0; }
    return 0;
  }
  function setB(b, n) { if (!b) return; var txt = n > 0 ? (n > 99 ? '99+' : String(n)) : ''; if (b.textContent !== txt) b.textContent = txt; b.hidden = !txt; }
  function sync() {
    if (!nav || !CFG) return;
    var moreN = 0;
    ALL.forEach(function (t) {
      var n = countOf(t), vis = visible(t);
      if (inMore(t.k) && vis) moreN += n;
      [nav.querySelector('[data-k="' + t.k + '"]'), side.querySelector('.rs-as-i[data-k="' + t.k + '"]')].forEach(function (a) {
        if (!a) return;
        a.hidden = !vis;
        setB(a.querySelector('.rs-an-b,.rs-as-b'), n);
      });
    });
    setB(nav.querySelector('[data-k="more"] > .rs-an-b'), BADGE.more != null ? BADGE.more : moreN);
    // logout: only where the page has its own Log out control
    var hasOut = !!LOGOUT_SEL[PAGE];
    nav.querySelectorAll('[data-k="logout"]').forEach(function (a) { a.hidden = !hasOut; });
    var so = side.querySelector('.rs-as-out'); if (so) so.hidden = !hasOut;
    // the person
    var w = who || defaultWho(), name = (w && w.name) || '', rl = (w && w.role) || CFG.label;
    var nm = side.querySelector('.rs-as-name'), ro = side.querySelector('.rs-as-role'), av = side.querySelector('.rs-as-av');
    if (nm && nm.textContent !== (name || rl)) nm.textContent = name || rl;
    if (ro && ro.textContent !== (name ? rl : '')) ro.textContent = name ? rl : '';
    var ini = (name || rl).split(/\s+/).filter(Boolean).slice(0, 2).map(function (x) { return x[0].toUpperCase(); }).join('');
    if (av && av.textContent !== ini) av.textContent = ini;
  }

  // ── keep it up to date: role (sign in, sign out), active tab, badges, a section asked for in the address ──
  function tick() {
    var r = role();
    if (r !== curRole) { curRole = r; build(r); }
    if (!nav || nav.hidden) return;
    if (PAGE === 'reports') { var ab = $('#autosave-bar'), ah = ab && shown(ab) && window.innerWidth < WIDE_PX ? Math.ceil(ab.getBoundingClientRect().height) + 'px' : '0px'; if (root.style.getPropertyValue('--rs-an-extra') !== ah) root.style.setProperty('--rs-an-extra', ah); }
    if (pending) {
      // a section asked for in the address or from another page: go there once the page can show it. A page that
      // registered a function for the tab (screens, not sections) can always show it, so go straight away.
      var t = find(pending), el = t && typeof REG[t.k] !== 'function' && targetEl(t);
      if (t && (typeof REG[t.k] === 'function' || (el && shown(el)))) { var k = pending; pending = null; setTimeout(function () { var x = find(k); if (x) go(x); }, 250); }
    }
    sync(); mark();
  }
  function start() {
    var h = (location.hash || '').slice(1);
    if (h) { var hit = anyItems().filter(function (x) { return x.page === PAGE && x.sel && [].concat(x.sel)[0] === '#' + h; })[0]; if (hit) pending = hit.k; }
    try { var sp = (sessionStorage.getItem('rs-an-pending') || '').split('|'); sessionStorage.removeItem('rs-an-pending'); if (sp[0] === PAGE && sp[1]) pending = sp[1]; } catch (e) {}
    tick();
    setInterval(tick, 600);
    window.addEventListener('resize', function () { if (window.innerWidth >= WIDE_PX) closeMore(); });
  }
  // Every item any role could have on this page (used to read a section from the address before the role is known).
  function anyItems() { var out = []; Object.keys(ROLES).forEach(function (r) { var c = ROLES[r](); out = out.concat(c.tabs, c.more); }); return out; }

  // ── detail sheets and step screens (markup and classes in docs/rs-app-guide.md and rs-app.css) ──
  var lastFocus = null;
  function sheetEl(x) { return typeof x === 'string' ? $(x) : x; }
  function openSheet(x) {
    var el = sheetEl(x); if (!el) return;
    lastFocus = document.activeElement;
    el.hidden = false; el.classList.add('rsa-open'); root.classList.add('rsa-sheet-open');
    var bd = el.querySelector('.rsa-sheet__backdrop'); if (bd && !bd._rs) { bd._rs = 1; bd.addEventListener('click', function () { closeSheet(el); }); }
    el.querySelectorAll('[data-rsa-close]').forEach(function (b) { if (!b._rs) { b._rs = 1; b.addEventListener('click', function (e) { e.preventDefault(); closeSheet(el); }); } });
    var f = el.querySelector('[autofocus], .rsa-sheet__panel'); if (f) { if (!f.hasAttribute('tabindex') && !/^(INPUT|SELECT|TEXTAREA|BUTTON|A)$/.test(f.tagName)) f.setAttribute('tabindex', '-1'); try { f.focus({ preventScroll: true }); } catch (e) {} }
  }
  function closeSheet(x) {
    var el = sheetEl(x); if (!el) return;
    el.classList.remove('rsa-open'); el.hidden = true;
    if (!document.querySelector('.rsa-sheet.rsa-open')) root.classList.remove('rsa-sheet-open');
    try { el.dispatchEvent(new CustomEvent('rsa:close')); } catch (e) {}
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; var open = document.querySelectorAll('.rsa-sheet.rsa-open'); if (open.length) closeSheet(open[open.length - 1]); });
  // Step screen: <ol class="rsa-steps">, each <li class="rsa-step">. Marks steps before n done, n now, after later.
  function setStep(x, n) {
    var el = sheetEl(x); if (!el) return;
    var steps = el.querySelectorAll('.rsa-step');
    steps.forEach(function (s, i) {
      s.classList.toggle('rsa-step--done', i < n); s.classList.toggle('rsa-step--now', i === n); s.classList.toggle('rsa-step--later', i > n);
      if (i === n) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current');
    });
    el.setAttribute('data-step', n);
  }

  window.RSAppNav = {
    app: APP, page: PAGE, wide: WIDE_PX,
    refresh: tick,
    icon: svg,
    roles: function () { return Object.keys(ROLES); },
    tabs: function (r) { var c = ROLES[r || curRole] && ROLES[r || curRole](); return c ? { tabs: c.tabs.map(function (t) { return t.k; }), more: c.more.map(function (t) { return t.k; }) } : null; },
    role: function () { return curRole || null; },
    // where a tab goes on this page: a selector, an element, or a function that shows the screen; null removes it
    section: function (key, target) { if (target == null) delete REG[key]; else REG[key] = target; tick(); },
    // a red count on a tab (null goes back to the page's own counter); 'more' sets the More dot directly
    badge: function (key, n) { if (n == null) delete BADGE[key]; else BADGE[key] = Math.max(0, parseInt(n, 10) || 0); sync(); },
    // the lit tab for pages that change screens themselves (null: go back to working it out)
    active: function (key) { forced = key || null; locked = null; mark(); },
    user: function (u) { who = u || null; sync(); },
    go: function (key) { var t = find(key); if (t && t.page === PAGE) go(t); else if (t && t.href) location.href = t.href; },
    openSheet: openSheet, closeSheet: closeSheet, setStep: setStep
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
