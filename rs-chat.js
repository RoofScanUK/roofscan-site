/* RoofScan UK: AI chat button and panel (29 Dec 2026, launch switch added 30 Dec 2026).
   One tag loads it:  <script src="rs-chat.js" data-api="https://the-chat-worker-address" defer></script>
   No button is shown unless the chat Worker answers that it is on, so if anything fails the page is unchanged.
   The conversation lives in this page only and goes when the page closes.
   Postcodes are taken out of a question before it is sent. To fill in the quote form on another page, the postcode is
   put in this tab's sessionStorage and removed as soon as the next page opens. It is never in a web address. */
(function () {
  'use strict';
  // THE LAUNCH SWITCH. true = the chat loads on the hidden page chat-test.html and nowhere else. false = on every page with the tag.
  var TEST_PAGE_ONLY = false;
  var me = document.currentScript;
  var API = ((me && me.getAttribute('data-api')) || '').replace(/\/+$/, '');
  if (!API || window.rsChatLoaded || !window.fetch || !Element.prototype.attachShadow) return;
  try { if (window.top !== window || document.documentElement.classList.contains('rs-embed')) return; } catch (e) { return; }
  if (TEST_PAGE_ONLY && !/^\/chat-test(\.html)?$/.test(location.pathname)) return;
  window.rsChatLoaded = true;

  // ---- a postcode handed over by the chat on the page before: read once and removed at once, on any page ----
  var KEY = 'rs_chat_pc', FULL = /^[A-Z]{1,2}[0-9][A-Z0-9]?[0-9][A-Z]{2}$/;
  function tidy(t) { var c = String(t).toUpperCase().replace(/[^A-Z0-9]/g, ''); return FULL.test(c) ? c.replace(/(.{3})$/, ' $1') : ''; }
  function fill(pc, kind) {
    if (kind === 'thermal') {
      var i = document.getElementById('pc');
      if (!i || typeof window.onPostcode !== 'function') return false;
      var pay = document.getElementById('payBtn');
      if (pay && pay.disabled && pay.offsetParent !== null) return true; // a payment is going through: leave the form alone
      if (i.offsetParent === null && typeof window.go === 'function') window.go(1);
      i.value = pc; window.onPostcode(); i.scrollIntoView({ block: 'center' });
      return true;
    }
    if (typeof window.startFromHero !== 'function' || !document.getElementById('postcode-input')) return false;
    var one = document.getElementById('book-step-1');
    if (one && one.style.display === 'none' && typeof window.goStep === 'function') window.goStep(1);
    if (one && one.style.display === 'none') return true; // a payment is going through: leave the form alone
    window.startFromHero(pc);
    // The postcode box only opens once a service is picked. The visitor asked for a roof quote, so pick that one, unless they
    // had already picked a choice that includes a roof report.
    var box = document.getElementById('svc-panel'), th = document.getElementById('svc-thermal');
    if (box && typeof window.pickService === 'function' && (box.hidden || th && th.classList.contains('sel'))) window.pickService('report');
    return true;
  }
  (function () {
    var got = null;
    try { got = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); got = got && JSON.parse(got); } catch (e) { return; }
    var pc = got && tidy(got.pc);
    if (!pc || !(Math.abs(Date.now() - got.at) < 120000)) return;
    var use = function () { setTimeout(function () { fill(pc, got.kind); }, 50); };
    if (document.readyState === 'complete') use(); else window.addEventListener('load', use);
  })();

  var EMAIL = 'info@roofscanuk.co.uk', MAX = 500, MAX_QUESTIONS = 20, WAIT = 25000;
  var HELLO = 'Hello. I am an AI assistant, not a person, and I can make mistakes. Ask me about RoofScan UK roof inspections and reports. Please do not share personal or sensitive details here.';
  var DOWN = 'Sorry, the chat assistant is not available at the moment. You can get a price on the quote page, or email ' + EMAIL + '.';
  var QUOTE = { label: 'Get an instant quote', path: '/#book' };
  var PHONE = '0330 822 6201', HOURS = 'Monday to Friday 8am to 6pm, Saturday 8am to 2pm';
  // Said when a form is about to open. On the hidden test page the postcode is not passed on, so it does not say it is.
  var CARRY = TEST_PAGE_ONLY ? ' (on this test page you will need to type the postcode again there)' : ' with it filled in';
  var SAFE = 'If water is near lights, sockets or wiring, or anything is falling or sagging, stay clear and do not touch anything electrical. If anyone is in danger, call 999.';
  // First buttons. A pair opens the postcode question; plain text is sent as a question.
  var PRICE = ['Get my price', 'quote'], AREA = ['Do you cover my area?', 'quote'], REPORT = "What's in the report?", LEAK = 'I have a leak';
  var SETS = {
    general: [PRICE, AREA, REPORT, LEAK],
    thermal: [['Get my price', 'thermal'], ['Do you cover my area?', 'thermal'], 'What does a thermal scan show?', LEAK],
    landlord: [PRICE, 'Do tenants need to be home?', REPORT, LEAK],
    buyer: [PRICE, 'Does it replace my survey?', 'How soon can I get the report?', 'Do I need to tell the seller?'],
    commercial: [PRICE, 'Do you inspect flat roofs?', 'What if the roof is very large?', LEAK],
    partner: ['Who can become a partner?', 'Who gets the report?', REPORT, AREA]
  };
  var PAGE = { 'thermal-roof-survey': 'thermal', 'thermal-quote': 'thermal', 'roof-leak-detection': 'thermal', 'landlord-roof-inspection': 'landlord', 'pre-purchase-roof-inspection': 'buyer', 'ad-buying-a-home': 'buyer', 'commercial-flat-roof-survey': 'commercial', 'join': 'partner' };
  var here = location.pathname.split('/').pop().replace(/\.html$/, ''), SET = Object.prototype.hasOwnProperty.call(PAGE, here) ? PAGE[here] : 'general', KIND = SET === 'thermal' ? 'thermal' : 'quote';
  // The same pattern the chat Worker uses as its second net.
  var POSTCODE = /\b(?!(?:to|at|in|is|do|of|on|by|so|up|my|me|we|or|if|no|as|an|a|i)[ .-])[a-z]{1,2}[ .-]?\d[a-z\d]?[ .-]{0,3}\d ?[abd-hjlnp-uw-z]{2}\b/gi;
  // On small screens these forms fill the width, so the button sits in the page below them and never on top.
  // The partner page is one long form, so there the button sits at the end of the page.
  var FORMS = here === 'join' ? ['main.wrap'] : ['#page-book', '#flow'];
  var CONTROLS = 'a,button,input,select,textarea,label,summary,[role=button],[role=link],[onclick]';

  var CSS = ':host{all:initial}*{box-sizing:border-box}[hidden]{display:none!important}' +
    '.wrap{font:15px/1.5 Geist,Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#20262F;-webkit-text-size-adjust:100%}' +
    'button,textarea{font:inherit;color:inherit;margin:0;letter-spacing:normal}button{cursor:pointer}' +
    ':focus-visible{outline:3px solid #1C2B4A;outline-offset:2px;box-shadow:0 0 0 2px #fff}' +
    '.open{position:fixed;right:calc(16px + env(safe-area-inset-right,0px));bottom:16px;z-index:240;display:flex;align-items:center;justify-content:center;gap:9px;min-height:52px;min-width:52px;padding:0 20px 0 16px;border:1px solid rgba(255,255,255,.35);border-radius:999px;background:#111C33;color:#fff;font-weight:600;box-shadow:0 14px 30px -10px rgba(17,28,51,.6);transition:opacity .15s}' +
    '.open svg{width:22px;height:22px;flex:none;color:#F2B640}.open.away{opacity:0;pointer-events:none}.open.away:focus-visible{opacity:1;pointer-events:auto}' +
    '@media (max-width:720px){.open{width:52px;padding:0}.open span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}}' +
    '.flow{display:flex;justify-content:center;padding:8px 16px 28px}.flow .open{position:static;width:auto;padding:0 20px 0 16px;box-shadow:none}.flow .open span{position:static;width:auto;height:auto;clip-path:none}' +
    '.panel{position:fixed;z-index:480;right:16px;bottom:16px;width:384px;height:min(600px,calc(100vh - 110px));display:flex;flex-direction:column;background:#FBFAF7;border:1px solid #DEDACE;border-radius:20px;overflow:hidden;box-shadow:0 30px 70px -20px rgba(17,28,51,.55)}' +
    '.head{display:flex;align-items:center;gap:10px;padding:8px 8px 8px 18px;background:#111C33;color:#fff;flex:none}.head h2{flex:1;margin:0;font:500 18px/1.25 Fraunces,Georgia,serif;outline-offset:4px}.head small{display:block;font:12px/1.4 Geist,-apple-system,"Segoe UI",sans-serif;color:#F2B640}' +
    '.x{width:44px;height:44px;flex:none;border:0;border-radius:50%;background:transparent;color:#fff;font-size:24px;line-height:1}.head :focus-visible{outline-color:#F2B640;box-shadow:none}' +
    '.log{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:14px;display:flex;flex-direction:column;gap:10px}' +
    '.m{max-width:88%;padding:10px 13px;border-radius:14px;white-space:pre-line;overflow-wrap:anywhere;background:#fff;border:1px solid #E8E4D8;align-self:flex-start}.m.you{align-self:flex-end;background:#1C2B4A;border-color:#1C2B4A;color:#fff}.m.danger{border:2px solid #B3261E}' +
    '.m a{color:#1E4080;text-decoration:underline}.links{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}.links a,.links button,.asks button,.again{display:inline-flex;align-items:center;min-height:44px;padding:6px 14px;border:1px solid #B8945F;border-radius:999px;background:#fff;color:#1C2B4A;font-size:14px;font-weight:600;text-decoration:none;text-align:left}' +
    '.reach{margin:9px 0 0;padding-top:9px;border-top:1px solid #E8E4D8;font-size:14px}.reach .links{margin:0 0 7px}' +
    '.asks{display:flex;flex-wrap:wrap;gap:6px}.again{align-self:flex-start}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}' +
    '.foot{flex:none;border-top:1px solid #DEDACE;padding:10px 12px;padding-bottom:calc(10px + env(safe-area-inset-bottom,0px));background:#fff}.row{display:flex;gap:8px;align-items:flex-end}' +
    'textarea{flex:1;min-width:0;height:48px;max-height:110px;resize:none;padding:11px 12px;border:1px solid #8B8778;border-radius:12px;background:#FBFAF7;font-size:16px;line-height:1.5}' +
    '.send{min-height:48px;padding:0 18px;border:0;border-radius:999px;background:#F2B640;color:#111C33;font-weight:700}.send[aria-disabled=true]{opacity:.55;cursor:default}.note{margin:7px 2px 0;font-size:12.5px;line-height:1.4;color:#5A5A55}.err{color:#9B2C2C;font-size:13.5px;margin:0 2px 6px}' +
    '.dots i{display:inline-block;width:6px;height:6px;margin-right:4px;border-radius:50%;background:#71716C;animation:b 1s infinite alternate}.dots i:nth-child(2){animation-delay:.2s}.dots i:nth-child(3){animation-delay:.4s}@keyframes b{to{opacity:.25}}' +
    '@media (max-width:599px),(max-height:480px){.panel{left:0;right:0;top:0;bottom:0;width:auto;height:auto;border:0;border-radius:0}}' +
    '@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}@media (forced-colors:active){.open,.send,.m{border:1px solid}}';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function host(id) {
    var h = el('div'), root = h.attachShadow({ mode: 'open' }), st = el('style'), wrap = el('div', 'wrap');
    h.id = id; st.textContent = CSS; root.appendChild(st); root.appendChild(wrap);
    h.wrap = wrap;
    return h;
  }

  // ---- the button ----
  var tab = host('rs-chat-tab'), btn = el('button', 'open');
  btn.type = 'button';
  btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.8A8.4 8.4 0 1 1 21 11.5z"/></svg><span>Ask our AI assistant</span>';
  tab.wrap.appendChild(btn);

  // ---- the panel ----
  var box = host('rs-chat-panel'), panel = el('div', 'panel'), head = el('div', 'head'), title = el('h2', '', 'RoofScan UK assistant');
  panel.hidden = true; panel.id = 'panel';
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-labelledby', 'title');
  title.id = 'title'; title.tabIndex = -1; title.appendChild(el('small', '', 'AI assistant, not a person'));
  var shut = el('button', 'x', '\u00D7'); shut.type = 'button'; shut.setAttribute('aria-label', 'Close chat');
  head.appendChild(title); head.appendChild(shut);
  var log = el('div', 'log'); log.setAttribute('role', 'log'); log.setAttribute('aria-label', 'Conversation'); log.tabIndex = 0;
  var foot = el('form', 'foot'), err = el('p', 'err'), row = el('div', 'row'), lab = el('label', 'sr', 'Your question'), input = el('textarea'), send = el('button', 'send', 'Send');
  foot.noValidate = true; err.hidden = true; err.id = 'err'; err.setAttribute('role', 'alert');
  input.id = 'q'; input.rows = 1; input.maxLength = MAX; input.placeholder = 'Type your question'; input.setAttribute('aria-describedby', 'note'); input.autocomplete = 'off';
  lab.htmlFor = 'q'; send.type = 'submit';
  row.appendChild(lab); row.appendChild(input); row.appendChild(send);
  var note = el('p', 'note', 'Danger to people? Stay clear and call 999. Check anything important with us by email.'); note.id = 'note';
  foot.appendChild(err); foot.appendChild(row); foot.appendChild(note);
  panel.appendChild(head); panel.appendChild(log); panel.appendChild(foot); box.wrap.appendChild(panel);

  var asked = [], busy = false, isOpen = false, run = 0, wantPc = '';

  // Replies are only ever added as text. The one address turned into a link is ours.
  function putText(into, text) {
    String(text).split(EMAIL).forEach(function (part, i) {
      if (i) { var a = el('a', '', EMAIL); a.href = 'mailto:' + EMAIL; into.appendChild(a); }
      if (part) into.appendChild(document.createTextNode(part));
    });
  }
  function putLinks(into, links) {
    var bar = el('div', 'links');
    (Array.isArray(links) ? links : []).slice(0, 3).forEach(function (l) {
      if (!l || typeof l.label !== 'string' || !/^\/(#book|[a-z0-9-]+\.html)$/.test(l.path)) return;
      var a = el('a', '', l.label.slice(0, 60));
      a.href = l.path;
      a.addEventListener('click', function () { close(); });
      bar.appendChild(a);
    });
    if (bar.firstChild) into.appendChild(bar);
  }
  function button(into, label, act) {
    var bar = into.querySelector('.links') || into.appendChild(el('div', 'links')), b = el('button', '', label);
    b.type = 'button'; b.addEventListener('click', function () { if (!busy) act(); }); bar.appendChild(b);
  }
  // Opens the visitor's own email app. Everything typed is encoded, so it can only ever be the body of the email.
  function mailto(q) {
    var body = String(q).replace(/[\u0000-\u0009\u000B-\u001F\u007F\u200B-\u200F\u2028-\u202E\u2066-\u2069\uFEFF]/g, ' ').replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '$1').slice(0, MAX).replace(/[\uD800-\uDBFF]$/, '').replace(/\n/g, '\r\n');
    return 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Question from the website chat') + '&body=' + encodeURIComponent(body);
  }
  function reach(m, q) {
    var r = el('div', 'reach'), bar = el('div', 'links'), a = el('a', 'mail', 'Email RoofScan'), t = el('a', '', PHONE);
    a.href = mailto(q); t.href = 'tel:' + PHONE.replace(/ /g, ''); bar.appendChild(a); r.appendChild(bar);
    r.appendChild(document.createTextNode('This opens your own email app with your question filled in. Check the text before you send it. Or call ')); r.appendChild(t);
    r.appendChild(document.createTextNode(', ' + HOURS + '.'));
    m.appendChild(r);
  }

  // ---- postcodes: handled in this page, never sent to the chat ----
  function openQuote(pc, kind) {
    close();
    if (fill(pc, kind)) return;
    // If this tab cannot store it, the form simply opens without it. While testing, the other pages have no chat to pick it up.
    if (!TEST_PAGE_ONLY) try { sessionStorage.setItem(KEY, JSON.stringify({ pc: pc, kind: kind, at: Date.now() })); } catch (e) { /* typed again on the form */ }
    location.href = kind === 'thermal' ? '/thermal-quote.html' : '/#book';
  }
  function needPostcode(kind) {
    wantPc = kind; input.placeholder = 'Type your postcode';
    add('it', 'Type your full postcode in the box below, for example BN1 1AA. I will open the ' + (kind === 'thermal' ? 'thermal quote' : 'quote') + ' form' + CARRY + '. The form checks the area and shows the price. Your postcode is not sent to this chat.');
    input.focus();
  }
  function offer(m, pc) {
    button(m, (KIND === 'thermal' ? 'Thermal quote for ' : 'Roof quote for ') + pc, function () { openQuote(pc, KIND); });
    button(m, (KIND === 'thermal' ? 'Roof quote for ' : 'Thermal quote for ') + pc, function () { openQuote(pc, KIND === 'thermal' ? 'quote' : 'thermal'); });
  }
  // True when the message was only a postcode, or a try at one, so there is nothing to send.
  function postcodeOnly(text) {
    var pc = tidy(text), kind = wantPc;
    wantPc = ''; input.placeholder = 'Type your question';
    if (pc && text.length < 14) {
      var m = add('it', kind ? 'Opening the form.' : 'I can open a quote form' + CARRY + '. The form checks the area. Your postcode was not sent to this chat.');
      if (kind) openQuote(pc, kind); else offer(m, pc);
      return true;
    }
    if (kind && text.length < 10 && /^[a-z]{1,2} ?\d[a-z\d ]*$/i.test(text)) {
      add('it', 'That does not look like a full UK postcode. Please check it and type it again, for example BN1 1AA.');
      wantPc = kind; input.placeholder = 'Type your postcode';
      return true;
    }
    return false;
  }
  function add(who, text, links, danger) {
    var m = el('div', 'm' + (who === 'you' ? ' you' : '') + (danger ? ' danger' : ''));
    m.appendChild(el('span', 'sr', who === 'you' ? 'You: ' : 'Assistant: '));
    putText(m, text); putLinks(m, links);
    log.appendChild(m);
    // Show the start of a long reply, not its end.
    log.scrollTop = who === 'you' ? log.scrollHeight : Math.max(0, m.offsetTop - log.offsetTop - 12);
    return m;
  }
  function begin() {
    run++; asked = []; busy = false; wantPc = ''; input.placeholder = 'Type your question'; setBusy(false); log.textContent = ''; input.disabled = false;
    add('it', HELLO, [{ label: 'Privacy policy', path: '/privacy.html' }]);
    var asks = el('div', 'asks'); asks.setAttribute('role', 'group'); asks.setAttribute('aria-label', 'Choose a question');
    SETS[SET].forEach(function (s) {
      var b = el('button', '', typeof s === 'string' ? s : s[0]); b.type = 'button';
      b.addEventListener('click', function () {
        if (typeof s !== 'string') { asks.remove(); add('you', s[0]); needPostcode(s[1]); return; }
        ask(s); (phone.matches ? log : input).focus(); // no keyboard over the answer on a phone
      });
      asks.appendChild(b);
    });
    log.appendChild(asks);
  }
  function finish() {
    input.disabled = true; send.setAttribute('aria-disabled', 'true');
    var b = el('button', 'again', 'Start a new chat'); b.type = 'button';
    b.addEventListener('click', function () { begin(); input.focus(); });
    log.appendChild(b); log.scrollTop = log.scrollHeight;
  }
  function setBusy(on) { busy = on; send.setAttribute('aria-disabled', on ? 'true' : 'false'); }
  function complain(t) { err.textContent = t || ''; err.hidden = !t; }

  function ask(text) {
    text = String(text).trim();
    if (busy || input.disabled) return;
    if (!text) { complain('Please type a question first.'); return; }
    if (text.length > MAX) { complain('Please keep your question under ' + MAX + ' characters.'); return; }
    complain('');
    var asks = log.querySelector('.asks'); if (asks) asks.remove();
    add('you', text);
    input.value = ''; grow();
    if (postcodeOnly(text)) return;
    var pc = ''; text = text.replace(POSTCODE, function (x) { pc = pc || tidy(x); return '[postcode]'; }).slice(0, MAX);
    setBusy(true);
    var mine = run, wait = el('div', 'm dots');
    wait.appendChild(el('span', 'sr', 'The assistant is writing a reply'));
    for (var i = 0; i < 3; i++) wait.appendChild(el('i'));
    log.appendChild(wait); log.scrollTop = log.scrollHeight;
    var stop = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (stop) stop.abort(); }, WAIT);
    fetch(API + '/chat', { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: text, history: asked }), signal: stop ? stop.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (!d || typeof d.reply !== 'string' || !d.reply) throw new Error('no reply'); return d; })
      .catch(function () { return { first: /leak|water|drip|fall|sag|spark/i.test(text) ? SAFE : '', reply: DOWN, links: [QUOTE], kind: 'fallback', person: true }; })
      .then(function (d) {
        clearTimeout(timer);
        if (mine !== run) return;
        wait.remove(); setBusy(false);
        asked.push(text);
        var top = typeof d.first === 'string' && d.first ? add('it', d.first.slice(0, 600), null, true) : null;
        var m = add('it', d.reply.slice(0, 1200), d.links, d.kind === 'danger'), acts = Array.isArray(d.actions) ? d.actions : [];
        if (pc && d.kind !== 'danger') offer(m, pc);
        else {
          if (acts.indexOf('postcode-thermal') > -1) button(m, 'Thermal quote by postcode', function () { needPostcode('thermal'); });
          if (acts.indexOf('postcode') > -1) button(m, 'Quote by postcode', function () { needPostcode('quote'); });
        }
        if (d.person === true) reach(m, text);
        // The safety words must be the first thing seen.
        if (top) log.scrollTop = Math.max(0, top.offsetTop - log.offsetTop - 12);
        if (d.kind === 'end' || asked.length >= MAX_QUESTIONS) finish();
      });
  }

  function grow() { input.style.height = '48px'; if (input.value) input.style.height = Math.min(110, input.scrollHeight + 2) + 'px'; }
  input.addEventListener('input', function () { grow(); if (!err.hidden) complain(''); });
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(input.value); } });
  foot.addEventListener('submit', function (e) { e.preventDefault(); ask(input.value); });

  // ---- opening and closing ----
  var phone = window.matchMedia('(max-width:599px),(max-height:480px)');
  function open() {
    if (isOpen) return;
    isOpen = true; panel.hidden = false; btn.setAttribute('aria-expanded', 'true');
    if (!log.firstChild) begin();
    fit(); place();
    (phone.matches ? title : input).focus();
  }
  function close() {
    if (!isOpen) return;
    isOpen = false; panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.style.visibility = '';
    btn.focus({ preventScroll: true }); place();
  }
  btn.addEventListener('click', open);
  shut.addEventListener('click', close);
  panel.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
    if (e.key !== 'Tab' || !phone.matches) return;
    // On a phone the panel fills the screen, so the Tab key stays inside it.
    var all = [].filter.call(panel.querySelectorAll('button,a[href],textarea,[tabindex="0"]'), function (n) { return !n.disabled && n.offsetParent !== null; });
    var first = all[0], last = all[all.length - 1], at = box.shadowRoot.activeElement;
    if (e.shiftKey && (at === first || at === title)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
  });

  // ---- keeping out of the way ----
  function cookieBar() { var c = document.getElementById('rs-cookie'); return c && getComputedStyle(c).position === 'fixed' ? c.offsetHeight : 0; }
  function fit() {
    if (!isOpen) return;
    if (phone.matches) panel.setAttribute('aria-modal', 'true'); else panel.removeAttribute('aria-modal');
    var vv = window.visualViewport, bar = cookieBar();
    if (phone.matches) {
      // Shrinks with the on-screen keyboard so the question box stays in view.
      var hid = vv && vv.scale === 1 ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
      panel.style.top = (vv && vv.scale === 1 ? vv.offsetTop : 0) + 'px'; panel.style.bottom = Math.max(hid, bar) + 'px'; panel.style.height = '';
    } else { panel.style.top = ''; panel.style.bottom = (16 + bar) + 'px'; panel.style.height = 'min(600px, calc(100vh - ' + (110 + bar) + 'px))'; }
  }
  function home() {
    if (window.innerWidth < 900) {
      for (var i = 0; i < FORMS.length; i++) {
        var f = document.querySelector(FORMS[i]);
        if (f && f.offsetParent !== null) return f;
      }
    }
    return null;
  }
  function covers() {
    // Points about 10 pixels apart, so even a single line of link text is noticed.
    var r = btn.getBoundingClientRect(), across = Math.ceil(r.width / 10), down = Math.ceil(r.height / 10);
    for (var i = 0; i <= across; i++) for (var k = 0; k <= down; k++) {
      var list = document.elementsFromPoint(r.left + 1 + (r.width - 2) * i / across, r.top + 1 + (r.height - 2) * k / down);
      for (var j = 0; j < list.length; j++) {
        if (list[j] === tab || list[j] === box) continue;
        var c = list[j].closest && list[j].closest(CONTROLS);
        // An FAQ question is a full width row: with its end covered it can still be read and pressed, so the button stays.
        if (c && !(/^(SUMMARY|DIV)$/.test(c.tagName) && c.offsetWidth > r.width * 4)) return true;
        break;
      }
    }
    return false;
  }
  function place() {
    if (!tab.isConnected && !document.body) return;
    var form = home(), want = form || document.body;
    if (tab.parentNode !== want) want.appendChild(tab);
    tab.wrap.classList.toggle('flow', !!form);
    btn.style.visibility = isOpen || document.documentElement.classList.contains('menu-open') ? 'hidden' : '';
    if (form) { btn.style.bottom = ''; btn.classList.remove('away'); return; }
    var s = document.getElementById('x-sticky'), up = 16 + cookieBar();
    if (s && s.classList.contains('show') && s.offsetHeight) up = cookieBar() + 10 + s.offsetHeight + 10;
    btn.style.bottom = 'calc(' + up + 'px + env(safe-area-inset-bottom,0px))';
    var a = document.activeElement, typing = window.innerWidth < 900 && a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName);
    btn.classList.toggle('away', !!typing || covers());
  }
  var queued = false, later = null;
  function soon() {
    if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; place(); fit(); }); }
    clearTimeout(later); later = setTimeout(place, 500); // once page animations have settled
  }

  function start() {
    document.body.appendChild(box); place();
    ['scroll', 'resize', 'hashchange', 'load'].forEach(function (n) { window.addEventListener(n, soon, { passive: true }); });
    ['focusin', 'focusout', 'click'].forEach(function (n) { document.addEventListener(n, soon, { passive: true }); });
    if (window.visualViewport) { visualViewport.addEventListener('resize', soon); visualViewport.addEventListener('scroll', soon); }
    if (window.MutationObserver) {
      new MutationObserver(soon).observe(document.body, { childList: true, attributes: true, attributeFilter: ['class', 'style'] });
      new MutationObserver(soon).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      var s = document.getElementById('x-sticky');
      if (s) new MutationObserver(soon).observe(s, { attributes: true, attributeFilter: ['class'] });
    }
  }
  function check() {
    fetch(API + '/status', { credentials: 'omit' }).then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.on === true) start(); }).catch(function () { /* no chat, page unchanged */ });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', check); else check();
})();
