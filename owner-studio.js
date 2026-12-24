/* RoofScan UK owner app: Studio tab (20 Dec 2026, Takhy Ndiaye Marrero: "Yes build it into the owner app").
   The Video studio inside owner.html: scripts to approve, videos to watch and approve, posts in the queue, ideas and remakes.
   Reads GET /owner/studio and saves choices with POST /owner/studio/decision (owner login only). Choices are applied by the
   nightly video run, never here: nothing on this page posts, sends or deletes anything.
   Needs from owner.html only: a tab button data-tab="studio", a panel data-panel="studio" holding #studio-root, 'studio' in TABS. */
(function () {
  'use strict';
  var API_FALLBACK = 'https://roofscan-api.tiny-voice-ac40.workers.dev', TOKEN_KEY = 'rs_owner_token';
  var state = { data: null, loadedAt: 0, loading: null, sub: 'scripts', open: {}, busy: {}, msg: {} };
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function okView(u) { return /^https:\/\/drive\.google\.com\/file\/d\/[A-Za-z0-9_-]{20,80}\/view$/.test(String(u || '')) ? u : ''; }
  // the Worker's own signed preview link (GET /owner/studio/media), never any other address
  function okSrc(u) { return /^https:\/\/roofscan-api\.[a-z0-9-]+\.workers\.dev\/owner\/studio\/media\?f=[A-Za-z0-9_-]{20,80}&e=\d{10}&s=[A-Za-z0-9_-]{43}$/.test(String(u || '')) ? u : ''; }
  function okReel(u) { return /^https:\/\/www\.instagram\.com\/reel\/[A-Za-z0-9_-]+\/?$/.test(String(u || '')) ? u : ''; }

  // \u2500\u2500 talking to the Worker (the page's own apiCall when it is there, so a lapsed login goes back to the login screen) \u2500\u2500
  function call(path, method, body) {
    if (typeof window.apiCall === 'function') return window.apiCall(path, method, body);
    var t = null; try { t = localStorage.getItem(TOKEN_KEY); } catch (e) {}
    var h = { 'Content-Type': 'application/json' }; if (t) h.Authorization = 'Bearer ' + t;
    return fetch(API_FALLBACK + path, { method: method || 'GET', headers: h, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, status: r.status, data: d }; }); });
  }

  // \u2500\u2500 UK times \u2500\u2500
  function londonOffsetMin(ms) {
    var p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = x.value; });
    var asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
    return Math.round((asUtc - Math.floor(ms / 1000) * 1000) / 60000);
  }
  // "2026-12-22T18:15" typed as UK wall time -> "2026-12-22T18:15:00+00:00"
  function ukIso(local) {
    var m = String(local || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/); if (!m) return '';
    var wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
    var off = londonOffsetMin(wall - londonOffsetMin(wall) * 60000);
    var sign = off < 0 ? '-' : '+', a = Math.abs(off), pad = function (n) { return String(n).padStart(2, '0'); };
    return m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] + ':' + m[5] + ':00' + sign + pad(Math.floor(a / 60)) + ':' + pad(a % 60);
  }
  // ISO -> "2026-12-22T18:15" in UK wall time, for a datetime-local box
  function ukLocal(iso) {
    var ms = Date.parse(iso || ''); if (!isFinite(ms)) return '';
    var d = new Date(ms + londonOffsetMin(ms) * 60000);
    return d.toISOString().slice(0, 16);
  }
  function ukShow(iso) {
    var ms = Date.parse(iso || ''); if (!isFinite(ms)) return '';
    return new Date(ms).toLocaleString('en-GB', { timeZone: 'Europe/London', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }
  function ukDay(iso) {
    var ms = Date.parse(iso || ''); if (!isFinite(ms)) return '';
    return new Date(ms).toLocaleDateString('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'short' });
  }

  // \u2500\u2500 decisions already sent for an item (latest first) \u2500\u2500
  function latestDecision(kind, id) {
    var list = (state.data && state.data.decisions) || [];
    for (var i = 0; i < list.length; i++) if (list[i].kind === kind && list[i].id === id) return list[i];
    return null;
  }
  var ACTION_WORDS = { approve: 'Approved', change: 'Changes asked for', approve_queue: 'Approved to queue', hold: 'Hold', release: 'Release', edit: 'Edit saved', remake: 'Remake asked for', idea: 'Idea saved' };
  function decisionLine(kind, id) {
    var d = latestDecision(kind, id); if (!d) return '';
    if (!d.processed) return '<div class="st-dec st-dec--wait">' + esc(ACTION_WORDS[d.action] || d.action) + ' ' + esc(ukShow(d.madeAt)) + '. Applied in tonight\'s video run.</div>';
    return '<div class="st-dec st-dec--done">Done: ' + esc(d.result || ACTION_WORDS[d.action] || d.action) + '</div>';
  }
  function pending(kind, id) { var d = latestDecision(kind, id); return !!(d && !d.processed); }

  // \u2500\u2500 badge: scripts and videos waiting with no choice sent yet \u2500\u2500
  function waitingCount() {
    var d = state.data; if (!d) return 0;
    var n = 0;
    (d.scripts || []).forEach(function (s) { if (s.state === 'waiting' && !pending('script', s.id)) n++; });
    (d.videos || []).forEach(function (v) { if (v.state === 'waiting' && !pending('video', v.id)) n++; });
    return n;
  }
  function setBadge() {
    var n = waitingCount(), tb = $('tb-studio');
    if (tb) { tb.textContent = n ? String(n) : ''; tb.classList.toggle('on', !!n); }
    try { if (window.RSAppNav && window.RSAppNav.badge) window.RSAppNav.badge('studio', n); } catch (e) {}
  }

  // \u2500\u2500 loading \u2500\u2500
  function load(force) {
    if (state.loading) return state.loading;
    if (!force && state.data && Date.now() - state.loadedAt < 60000) { render(); return Promise.resolve(); }
    var root = $('studio-root');
    if (root && !state.data) root.innerHTML = '<div class="box"><div class="empty">Loading the studio\u2026</div></div>';
    state.loading = call('/owner/studio').then(function (r) {
      if (r && r.ok && r.data && r.data.ok) { state.data = r.data; state.loadedAt = Date.now(); state.error = ''; }
      else if (r && r.status === 401) state.error = '';
      else state.error = (r && r.data && r.data.error) || 'Could not load the studio just now.';
    }).catch(function () { state.error = 'Could not reach RoofScan. Check your signal and try again.'; })
      .then(function () { state.loading = null; render(); setBadge(); });
    return state.loading;
  }

  // \u2500\u2500 drawing \u2500\u2500
  function counts() {
    var d = state.data || {};
    var w = function (list) { return (list || []).filter(function (x) { return x.state === 'waiting'; }).length; };
    return { scripts: w(d.scripts), videos: w(d.videos), posts: (d.posts || []).length, remakes: (d.remakes || []).length };
  }
  function render() {
    var root = $('studio-root'); if (!root) return;
    if (!state.data) {
      root.innerHTML = state.error ? '<div class="box pad"><p class="muted small">' + esc(state.error) + '</p><button class="btn" data-st="reload">Try again</button></div>' : root.innerHTML;
      return;
    }
    var c = counts(), d = state.data;
    var subs = [['scripts', 'Scripts', c.scripts], ['videos', 'Videos', c.videos], ['posts', 'Posts', c.posts], ['ideas', 'Ideas and remakes', 0]];
    var h = '<div class="st-top"><div class="st-subs" role="tablist" aria-label="Studio sections">' + subs.map(function (s) {
      return '<button role="tab" class="st-sub' + (state.sub === s[0] ? ' on' : '') + '" aria-selected="' + (state.sub === s[0]) + '" data-st="sub" data-sub="' + s[0] + '">' + esc(s[1]) + (s[2] ? ' <span class="st-n">' + s[2] + '</span>' : '') + '</button>';
    }).join('') + '</div><div class="st-meta small muted">' + (d.updatedAt ? 'Updated by the video run ' + esc(ukShow(d.updatedAt)) : 'Nothing from the video run yet') +
      ' <button class="btn text" data-st="reload">Refresh</button></div></div>';
    if (state.error) h += '<p class="small st-err">' + esc(state.error) + '</p>';
    if (state.sub === 'scripts') h += section(d.scripts, scriptCard, 'No scripts waiting. New scripts land here after the nightly video run.');
    else if (state.sub === 'videos') h += section(d.videos, videoCard, 'No videos waiting for you. Finished videos land here after the nightly video run.');
    else if (state.sub === 'posts') h += section(d.posts, postCard, 'Nothing in the post queue.');
    else h += ideasSection(d.remakes);
    h += recent();
    root.innerHTML = h;
  }
  function section(list, card, emptyText) {
    list = list || [];
    if (!list.length) return '<div class="box"><div class="empty">' + esc(emptyText) + '</div></div>';
    return '<div class="st-list">' + list.map(card).join('') + '</div>';
  }
  function msgLine(key) { var m = state.msg[key]; return m ? '<div class="st-msg ' + (m.ok ? 'ok' : 'bad') + '" role="status">' + esc(m.text) + '</div>' : ''; }
  function busyAttr(key) { return state.busy[key] ? ' disabled' : ''; }

  function scriptCard(s) {
    var d = s.data || {}, key = 'script:' + s.id, open = !!state.open[key];
    var lines = (d.lines || []).map(function (l) { return '<li><span class="st-part">' + esc(l.part || '') + '</span>' + esc(l.text || '') + '</li>'; }).join('');
    var facts = (d.facts || []).map(function (f) { return '<li><span class="chip' + (/VERIFIED/.test(f.status || '') && !/NOT|UN/.test(f.status || '') ? '' : ' warn') + '">' + esc(f.status || 'unchecked') + '</span> ' + esc(f.claim || '') + (f.source ? '<div class="small muted">Source: ' + esc(f.source) + '</div>' : '') + '</li>'; }).join('');
    var waiting = s.state === 'waiting';
    return '<article class="box st-card" data-key="' + esc(key) + '">' +
      '<div class="st-head"><div><div class="st-title">' + esc(s.title || s.id) + '</div><div class="small muted">Script ' + esc(s.id) + (s.readySince ? ' \u00b7 waiting since ' + esc(ukDay(s.readySince)) : '') + '</div></div></div>' +
      (d.hook ? '<p class="st-hook">\u201c' + esc(d.hook) + '\u201d</p>' : '') +
      decisionLine('script', s.id) +
      '<details class="st-more"' + (open ? ' open' : '') + ' data-st="toggle" data-key="' + esc(key) + '"><summary>Read the script (' + (d.lines || []).length + ' lines)</summary>' +
      '<ol class="st-lines">' + lines + '</ol>' +
      (facts ? '<div class="lbl" style="margin-top:12px">Facts and sources</div><ul class="st-facts">' + facts + '</ul>' : '') +
      (d.caption ? '<div class="lbl" style="margin-top:12px">Caption</div><pre class="st-pre">' + esc(d.caption) + (d.hashtags ? '\n\n' + esc(d.hashtags) : '') + '</pre>' : '') +
      '</details>' +
      (waiting ? '<label class="small st-lab" for="st-note-' + esc(s.id) + '">Note for changes (only needed to ask for changes)</label><textarea class="st-ta" id="st-note-' + esc(s.id) + '" rows="2" maxlength="2000" data-rs-nosave></textarea>' +
        '<div class="btnrow st-btns"><button class="btn" data-st="act" data-kind="script" data-id="' + esc(s.id) + '" data-action="approve"' + busyAttr(key) + '>Approve script</button>' +
        '<button class="btn sec st-sec" data-st="act" data-kind="script" data-id="' + esc(s.id) + '" data-action="change"' + busyAttr(key) + '>Ask for changes</button></div>' : '') +
      msgLine(key) + '</article>';
  }

  function videoCard(v) {
    var d = v.data || {}, key = 'video:' + v.id, src = okSrc(d.preview_src), view = okView(d.preview_url), waiting = v.state === 'waiting';
    var player = src ? '<video class="st-video" controls playsinline preload="none" src="' + esc(src) + '"></video>' :
      '<div class="st-nopv small muted">' + (d.preview_pending ? 'The preview is still copying to Drive. It shows after the next video run.' : 'No phone preview for this one yet.') + '</div>';
    return '<article class="box st-card" data-key="' + esc(key) + '">' +
      '<div class="st-head"><div><div class="st-title">' + esc(v.title || v.id) + '</div><div class="small muted">' + esc(v.id) + (d.built ? ' \u00b7 built ' + esc(ukDay(d.built + 'T12:00:00Z')) : '') + (d.seconds ? ' \u00b7 ' + esc(Math.round(d.seconds)) + ' s' : '') + '</div></div></div>' +
      (d.hook ? '<p class="st-hook">\u201c' + esc(d.hook) + '\u201d</p>' : '') +
      player + (view ? '<div class="small"><a href="' + esc(view) + '" target="_blank" rel="noopener">Open in Google Drive</a></div>' : '') +
      decisionLine('video', v.id) +
      (waiting ? '<label class="small st-lab" for="st-cap-' + esc(v.id) + '">Caption</label><textarea class="st-ta" id="st-cap-' + esc(v.id) + '" rows="6" maxlength="2300" data-rs-nosave>' + esc(d.caption || '') + '</textarea>' +
        '<label class="small st-lab" for="st-at-' + esc(v.id) + '">Post at (UK time)</label><input class="st-in" type="datetime-local" id="st-at-' + esc(v.id) + '" value="' + esc(ukLocal(d.proposed_post_at)) + '" data-rs-nosave>' +
        '<label class="small st-lab" for="st-note-' + esc(v.id) + '">Note (only needed to ask for changes)</label><textarea class="st-ta" id="st-note-' + esc(v.id) + '" rows="2" maxlength="2000" data-rs-nosave></textarea>' +
        '<div class="btnrow st-btns"><button class="btn" data-st="act" data-kind="video" data-id="' + esc(v.id) + '" data-action="approve_queue"' + busyAttr(key) + '>Approve and queue</button>' +
        '<button class="btn sec st-sec" data-st="act" data-kind="video" data-id="' + esc(v.id) + '" data-action="change"' + busyAttr(key) + '>Ask for changes</button>' +
        '<button class="btn text" data-st="act" data-kind="video" data-id="' + esc(v.id) + '" data-action="hold"' + busyAttr(key) + '>Hold</button></div>' : '') +
      msgLine(key) + '</article>';
  }

  function postCard(p) {
    var d = p.data || {}, key = 'post:' + p.id, edit = !!state.open[key + ':edit'];
    var media = (d.media || []).map(function (m) { var u = okView(m.url); return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(m.label || 'Open') + '</a>' : ''; }).filter(Boolean).join(' \u00b7 ');
    var held = p.state === 'hold';
    return '<article class="box st-card" data-key="' + esc(key) + '">' +
      '<div class="st-head"><div><div class="st-title">' + esc(d.title || p.title || p.id) + '</div><div class="small muted">' + esc(d.kind || 'post') + ' \u00b7 ' + (d.post_at ? esc(ukShow(d.post_at)) : 'no time set') + '</div></div>' +
      '<span class="pill ' + (held ? 'st-held' : 'ok') + '">' + (held ? 'On hold' : 'Queued') + '</span></div>' +
      (media ? '<div class="small">' + media + '</div>' : '') +
      decisionLine('post', p.id) +
      (edit ? '<label class="small st-lab" for="st-cap-' + esc(p.id) + '">Caption</label><textarea class="st-ta" id="st-cap-' + esc(p.id) + '" rows="6" maxlength="2300" data-rs-nosave>' + esc(d.caption || '') + '</textarea>' +
        '<label class="small st-lab" for="st-at-' + esc(p.id) + '">Post at (UK time)</label><input class="st-in" type="datetime-local" id="st-at-' + esc(p.id) + '" value="' + esc(ukLocal(d.post_at)) + '" data-rs-nosave>' +
        '<div class="btnrow st-btns"><button class="btn" data-st="act" data-kind="post" data-id="' + esc(p.id) + '" data-action="edit"' + busyAttr(key) + '>Save changes</button><button class="btn text" data-st="edit" data-key="' + esc(key) + '">Cancel</button></div>'
        : '<details class="st-more"><summary>Caption</summary><pre class="st-pre">' + esc(d.caption || '') + '</pre></details>' +
        '<div class="btnrow st-btns">' + (held ? '<button class="btn" data-st="act" data-kind="post" data-id="' + esc(p.id) + '" data-action="release"' + busyAttr(key) + '>Release</button>'
          : '<button class="btn sec st-sec" data-st="act" data-kind="post" data-id="' + esc(p.id) + '" data-action="hold"' + busyAttr(key) + '>Hold</button>') +
        '<button class="btn text" data-st="edit" data-key="' + esc(key) + '">Edit caption or time</button></div>') +
      msgLine(key) + '</article>';
  }

  function ideasSection(remakes) {
    var h = '<div class="box pad st-card"><div class="st-title">New idea</div><p class="small muted">Saved to the script backlog. New scripts still come to you for approval.</p>' +
      '<textarea class="st-ta" id="st-idea" rows="3" maxlength="2000" placeholder="For example: a video on why lead flashing goes white" data-rs-nosave></textarea>' +
      '<div class="btnrow st-btns"><button class="btn" data-st="act" data-kind="idea" data-id="" data-action="idea"' + busyAttr('idea:') + '>Save idea</button></div>' + msgLine('idea:') + '</div>';
    h += '<div class="lbl" style="margin-top:18px"><span>Posted videos that could be remade</span><span class="small">' + (remakes || []).length + '</span></div>';
    h += section(remakes, function (r) {
      var d = r.data || {}, key = 'remake:' + r.id, link = okReel(d.permalink), open = !!state.open[key];
      return '<article class="box st-card" data-key="' + esc(key) + '"><div class="st-head"><div><div class="st-title">' + esc(r.title || r.id) + '</div><div class="small muted">' + esc(r.id) + (d.posted ? ' \u00b7 posted ' + esc(String(d.posted).slice(0, 10)) : '') + (link ? ' \u00b7 <a href="' + esc(link) + '" target="_blank" rel="noopener">Instagram</a>' : '') + '</div></div></div>' +
        ((d.issues || []).length ? '<ul class="st-issues small">' + d.issues.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>' : '<p class="small muted">Meets today\'s standard.</p>') +
        (d.remake_script ? '<p class="small">Remake script started: ' + esc(d.remake_script) + '</p>' : '') +
        decisionLine('remake', r.id) +
        (open ? '<label class="small st-lab" for="st-note-' + esc(r.id) + '">What should the remake change?</label><textarea class="st-ta" id="st-note-' + esc(r.id) + '" rows="2" maxlength="2000" data-rs-nosave></textarea>' +
          '<div class="btnrow st-btns"><button class="btn" data-st="act" data-kind="remake" data-id="' + esc(r.id) + '" data-action="remake"' + busyAttr(key) + '>Ask for a remake</button><button class="btn text" data-st="edit" data-key="' + esc(key) + '">Cancel</button></div>'
          : '<div class="btnrow st-btns"><button class="btn sec st-sec" data-st="edit" data-key="' + esc(key) + '">Remake this</button></div>') +
        msgLine(key) + '</article>';
    }, 'No posted videos yet.');
    return h;
  }

  function recent() {
    var list = ((state.data && state.data.decisions) || []).slice(0, 12);
    if (!list.length) return '';
    return '<details class="st-more st-recent"><summary>Your recent choices (' + list.length + ')</summary><ul class="small">' + list.map(function (d) {
      return '<li><b>' + esc(ACTION_WORDS[d.action] || d.action) + '</b> ' + esc(d.kind) + ' ' + esc(d.kind === 'idea' ? (d.note || '').slice(0, 60) : d.id) + ' \u00b7 ' + esc(ukShow(d.madeAt)) + ' \u00b7 ' + (d.processed ? esc(d.result || 'done') : 'waiting for tonight\'s run') + '</li>';
    }).join('') + '</ul></details>';
  }

  // \u2500\u2500 actions \u2500\u2500
  var CONFIRM = { approve_queue: 'Approve this video and queue it for {t}?', hold: 'Put this on hold?', release: 'Release this post back into the queue?' };
  function act(btn) {
    var kind = btn.getAttribute('data-kind'), id = btn.getAttribute('data-id') || '', action = btn.getAttribute('data-action'), key = kind + ':' + id;
    if (state.busy[key]) return;
    var body = { kind: kind, id: id, action: action };
    var note = $(kind === 'idea' ? 'st-idea' : 'st-note-' + id), cap = $('st-cap-' + id), at = $('st-at-' + id);
    if (note) body.note = note.value.trim();
    if (action === 'approve_queue' || action === 'edit') { if (cap) body.caption = cap.value; if (at && at.value) body.post_at = ukIso(at.value); }
    if (action === 'edit') {
      var p = ((state.data && state.data.posts) || []).filter(function (x) { return x.id === id; })[0], pd = (p && p.data) || {};
      if (cap && cap.value === (pd.caption || '')) delete body.caption;
      if (at && ukLocal(pd.post_at) === at.value) delete body.post_at;
      if (!body.caption && !body.post_at) { state.msg[key] = { ok: false, text: 'Change the caption or the time first.' }; render(); return; }
    }
    if ((action === 'change' || action === 'remake' || action === 'idea') && !body.note) { state.msg[key] = { ok: false, text: action === 'idea' ? 'Write the idea first.' : 'Write a short note saying what to change.' }; render(); return; }
    if (action === 'approve_queue' && !body.post_at) { state.msg[key] = { ok: false, text: 'Pick a time to post.' }; render(); return; }
    var q = CONFIRM[action]; if (q && !window.confirm(q.replace('{t}', ukShow(body.post_at)))) return;
    state.busy[key] = true; state.msg[key] = null; render();
    call('/owner/studio/decision', 'POST', body).then(function (r) {
      state.busy[key] = false;
      if (r && r.ok && r.data && r.data.ok) {
        state.msg[key] = { ok: true, text: 'Saved. The nightly video run applies it.' };
        if (kind === 'idea' && note) note.value = '';
        state.open[key] = false; state.open[key + ':edit'] = false;
        return load(true);
      }
      state.msg[key] = { ok: false, text: (r && r.data && r.data.error) || 'Could not save that. Please try again.' };
      render();
    }).catch(function () { state.busy[key] = false; state.msg[key] = { ok: false, text: 'Could not reach RoofScan. Nothing was saved.' }; render(); });
  }

  function onClick(e) {
    var b = e.target.closest('[data-st]'); if (!b || !$('studio-root').contains(b)) return;
    var w = b.getAttribute('data-st');
    if (w === 'sub') { state.sub = b.getAttribute('data-sub'); render(); window.scrollTo({ top: 0 }); }
    else if (w === 'reload') load(true);
    else if (w === 'act') act(b);
    else if (w === 'edit') { var k = b.getAttribute('data-key'); if (/^post:/.test(k)) state.open[k + ':edit'] = !state.open[k + ':edit']; else state.open[k] = !state.open[k]; render(); }
  }
  function onToggle(e) { var t = e.target; if (t && t.matches && t.matches('details[data-st="toggle"]')) state.open[t.getAttribute('data-key')] = t.open; }

  function css() {
    if ($('st-css')) return;
    var s = document.createElement('style'); s.id = 'st-css';
    s.textContent = '#studio-root{max-width:760px}' +
      '.st-top{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin:0 0 12px}' +
      '.st-subs{display:flex;gap:6px;overflow-x:auto;-webkit-overflow-scrolling:touch;max-width:100%;padding-bottom:2px}' +
      '.st-sub{flex:0 0 auto;min-height:40px;padding:8px 12px;border:1px solid var(--line);background:var(--white);color:var(--navy);border-radius:20px;font:inherit;font-size:13px;cursor:pointer}' +
      '.st-sub.on{background:var(--navy);color:var(--white);border-color:var(--navy)}' +
      '.st-n{display:inline-block;min-width:18px;padding:0 5px;border-radius:9px;background:#C0392B;color:#fff;font-size:11px;font-weight:600;text-align:center}' +
      '.st-list{display:flex;flex-direction:column;gap:12px}.st-card{padding:14px 16px}.st-card+.st-card{margin-top:0}' +
      '.st-head{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}.st-title{font-weight:600;font-size:15px;color:var(--navy)}' +
      '.st-hook{margin:8px 0;font-style:italic}.st-more{margin:8px 0}.st-more summary{cursor:pointer;min-height:32px;padding:6px 0;color:var(--navy);font-weight:500}' +
      '.st-lines{padding-left:20px;margin:6px 0}.st-lines li{margin:6px 0;line-height:1.45}.st-part{display:inline-block;font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin-right:6px}' +
      '.st-facts{list-style:none;padding:0;margin:6px 0}.st-facts li{margin:8px 0}.st-issues{margin:6px 0;padding-left:18px}' +
      '.st-pre{white-space:pre-wrap;word-break:break-word;font:inherit;font-size:13px;background:#F6F7F9;border-radius:4px;padding:10px;margin:6px 0}' +
      '.st-video{display:block;width:100%;max-width:360px;max-height:62vh;aspect-ratio:9/16;background:#000;border-radius:6px;margin:8px 0}' +
      '.st-nopv{padding:12px;background:#F6F7F9;border-radius:4px;margin:8px 0}' +
      '.st-lab{display:block;margin:10px 0 4px;color:var(--muted)}' +
      '.st-ta,.st-in{box-sizing:border-box;width:100%;font:inherit;font-size:16px;padding:9px 10px;border:1px solid var(--line);border-radius:4px;background:#fff;color:inherit}' +
      '.st-btns{margin-top:10px}.st-btns .btn{min-height:44px;height:auto}.btn.sec.st-sec{background:var(--white);color:var(--navy);border-color:var(--line)}' +
      '.st-dec{font-size:12.5px;margin:8px 0;padding:6px 10px;border-radius:4px}.st-dec--wait{background:#EEF1F6;color:var(--navy)}.st-dec--done{background:#EAF2EC;color:var(--ok,#2E7D4F)}' +
      '.st-msg{font-size:13px;margin-top:8px}.st-msg.ok{color:var(--ok,#2E7D4F)}.st-msg.bad,.st-err{color:var(--bad,#B3261E)}' +
      '.pill.st-held{background:#F7EFDD;color:#7A5410}.st-recent{margin-top:18px}.st-recent li{margin:4px 0}' +
      '.st-meta .btn.text{height:auto;min-height:32px}' +
      '@media (max-width:520px){.st-card{padding:12px}.st-btns .btn{flex:1 1 auto}}';
    document.head.appendChild(s);
  }

  // \u2500\u2500 wiring: load when the Studio tab opens, keep the badge fresh \u2500\u2500
  function onStudio() { return !!document.querySelector('#tabs button.on[data-tab="studio"]'); }
  function appShown() { var a = $('app'); return !!(a && a.style.display !== 'none'); }
  function start() {
    var root = $('studio-root'); if (!root) return;
    css();
    root.addEventListener('click', onClick);
    root.addEventListener('toggle', onToggle, true);
    var tb = document.querySelector('#tabs button[data-tab="studio"]');
    if (tb) tb.addEventListener('click', function () { load(false); });
    window.addEventListener('hashchange', function () { if (location.hash === '#studio') { if (!onStudio() && typeof window.showTab === 'function') window.showTab('studio'); load(true); } });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && appShown() && Date.now() - state.loadedAt > 300000) load(true); });
    // first load once the owner is logged in (the page shows #app), for the badge and a tab opened from a notification
    var tries = 0, t = setInterval(function () {
      if (appShown()) { clearInterval(t); load(onStudio() || location.hash === '#studio'); }
      else if (++tries > 600) clearInterval(t);
    }, 700);
  }
  window.RSStudio = { load: load, ukIso: ukIso, ukLocal: ukLocal, state: state };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
