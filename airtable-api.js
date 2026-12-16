// RoofScan UK — Airtable API Module
// Include this in any page that needs live Airtable data
// Token stored in localStorage as 'rs_at_token'
const AT = (function() {
  const BASE_ID = 'appPATYbyCttGeTCL';
  const WORKER = 'https://roofscan-api.tiny-voice-ac40.workers.dev';
  const BASE_URL = WORKER + '/owner/at'; // owner-only passthrough; no Airtable token lives in the browser
  // Table IDs
  const TABLES = {
    jobs:     'tbldFSer2uWycCZ0z',
    quotes:   'tblGiVdQ8s6tq8u3a',
    trade:    'tblewRzIhi4HReWmE',
    outreach: 'tblZxQIsc5DqLl8X5',
    careplans:'tblQbtLYU2WR6ZlzK',
    settings: 'tblkH7q5OEevbrxLD',
    contractors: 'tblWfA9jo2RZmKvhg',
  };
  // Field IDs
  const FIELDS = {
    jobs: {
      ref:      'fld0ODMcxPUquCZKB',
      client:   'fld8R0gd2hcYSnmi5',
      address:  'fldk2TDM0kE3BJkc3',
      email:    'fldz2TUtjkaWlhxUA',
      phone:    'fldGmegM4b4IQ6R5a',
      propType: 'fldTecfNE5C0HTUYP',
      total:    'fldXzq5NYyyG0m33G',
      deposit:  'fld1finCrVEj0yE4C',
      date:     'fldmMdTOz2ieZ74e3',
      status:   'fldhm3oLpNvtD8Thc',
      notes:    'fldvym9yUybOyvoq4',
      report:   'fldenMqINAf6DcCO7', // single source of truth for the hosted report — portal + Zap 4 client email both read this
      roofscore:'fldCWxHxCghBnjemX',
      company:  'fldkibwZ0z68rPMAl',
      payment:  'fldaq6odXbJ1UGKbi',
      // Job-claiming pool (scanners / report writers pick these up themselves)
      scanStatus:      'fldoeFgKgYbMpEfiP', // Unclaimed / Claimed / Completed
      scanClaimedBy:   'fldOaKDHGCuTPTru6', // link to Contractors
      scanCompletedAt: 'fldujaUnvsyICgbgM', // dateTime — also the anchor for the report release clock
      reportStatus:    'fldLSu1H9leulHWkY', // Not Ready / Unclaimed / Claimed / Completed
      reportClaimedBy: 'fldoo4liucO2EiXHA', // link to Contractors
      // Reminder emails — reset to false on every fresh claim so a new claim cycle gets its own warning window
      scanReminderSent:   'fldSSdNKqs1nTfwNl',
      reportReminderSent: 'fldeCl2ikbGzd8KMb',
      // Missed-job record — stamped when a claim auto-releases unactioned, so it counts against
      // that contractor's monthly clean-record bonus. Never cleared, even if someone else later
      // claims and finishes the job — it's a historical strike, not a live status.
      scanMissedBy:    'fldruNZOtzQoFHBZZ', // link to Contractors
      scanMissedAt:    'fldnEkaxDlqXVUykq', // dateTime
      reportMissedBy:  'fldsB5MRWnARisNti', // link to Contractors
      reportMissedAt:  'fld8t1zfb8jQl7am4', // dateTime
      // In-app + email reminders — formula fields that flip true 12hrs before the 24hr auto-release
      scanReminderDue:    'fldIljKACOKe6ue49',
      reportReminderDue:  'fldcu3WsSwV9v0xsW',
      scanPayoutAtRisk:   'fldUT4bumfTdKKpLm',
      reportPayoutAtRisk: 'fldLnEDXpvO5FEfQX',
    },
    contractors: {
      name:   'fldQpGofgypU9xa9D',
      role:   'fldYCnXtPYIQCwQM6', // Scanner / Report Writer / Both
      email:  'fldvi6y67juWWWOuk',
      phone:  'fldKod1Oxj05btwe2',
      active: 'fld5ZMbnyDDgwKBY7',
      notes:  'fld80xDlu0sXdLiOA',
    },
    outreach: {
      name:    'fldVHCQKVJYK5vewS',
      company: 'fldQjO1kyEqRuCWGN',
      email:   'fldGms3NH1GyEvnHa',
      phone:   'fld8ffBqffBf18RwX',
      type:    'flddktft2aNUp3J0e',
      status:  'fldjNWwCC4TvIRtGk',
      notes:   'fldR8mEpPAbCypt7t',
      role:    'fldHWLQq9pg3v4J8Z',
    },
    trade: {
      company:   'fldIgyb7C5S4nhcGY',
      contact:   'fldzjXxbtlywWi52V',
      email:     'fldoJpCpGHaf4XwEF',
      phone:     'fldFWHcObSgYRg6tQ',
      curJobs:   'fld5QwOpTBX0jkrvt',
      prevJobs:  'fld6YkSwYUvTioSa2',
      status:    'fldGF3Bs4YjNYV52t',
      premium:   'fldBkH6NkqFZJgsLl',
    },
    quotes: {
      name:    'fldleT1HcAzDiIjeh',
      email:   'fld5vaQpMDWU8VaK6',
      address: 'fld4RhxrCd98l01xv',
      propType:'fldVkic6vKqR4iDhV',
      total:   'fld3YxgQtZvTbY3Nj',
      time:    'fldYagNJasdszFy8z',
      status:  'fldXYDjeSFwwFPmRI',
    },
    careplans: {
      client:   'fldkkXM7fxh5AUAI3',
      address:  'fldWAHmgIsakmMLHc',
      propType: 'fldHDNOsoU6FoJxim',
      rate:     'fldpj8Fb5jBtJShLl',
      nextDue:  'fld0YCFSCOIqWsZ2g',
      status:   'fldvPBWGDgnl6kyKd',
      lastInsp: 'fldlbSCJ4MHNH043F',
    }
  };
  // Job status options (ordered workflow)
  const JOB_STATUSES = [
    {name:'Booked',      color:'#2980B9', bg:'#EAF4FB'},
    {name:'Complete',    color:'#E67E22', bg:'#FEF3E2'},
    {name:'Report Sent', color:'#27AE60', bg:'#E8F8EF'},
    {name:'Paid',        color:'#1D8348', bg:'#D5F5E3'},
  ];
  const OUTREACH_STATUSES = [
    {name:'To Contact',     color:'#6B7A8D', bg:'#F0F4F8'},
    {name:'Emailed',        color:'#2980B9', bg:'#EAF4FB'},
    {name:'Responded',      color:'#8E44AD', bg:'#F5EEF8'},
    {name:'Meeting Booked', color:'#E67E22', bg:'#FEF3E2'},
    {name:'Account Set Up', color:'#27AE60', bg:'#E8F8EF'},
    {name:'Not Interested', color:'#C0392B', bg:'#FDECEA'},
  ];
  // Token management
  // "Token" is now the owner's signed login token from the email-code login (see ownerLogin below).
  function getToken() { try { return localStorage.getItem('rs_owner_token') || ''; } catch(e) { return ''; } }
  function setToken(t) { /* old manual Airtable-token entry is retired; log in with the owner email code instead */ }
  function hasToken() { return !!getToken(); }
  async function ownerApi(path, body) {
    const res = await fetch(WORKER + path, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
    let data = {}; try { data = await res.json(); } catch(e) {}
    return { ok: res.ok, data };
  }
  // Full-screen owner login, shown automatically on any page that loads this file without a session.
  function ownerLogin() {
    if (hasToken()) return;
    // A report writer opens the generator from their own job card (reports.html?job=...) while logged in as a contractor.
    // That page uses their contractor login, so don't bounce them to the owner login.
    try {
      if (/reports\.html$/.test(location.pathname) && new URLSearchParams(location.search).get('job') && localStorage.getItem('rs_ct_token')) return;
    } catch (e) {}
    // One front door: send the owner to the shared login page and bring them back here afterwards.
    var here = (location.pathname.split('/').pop() || 'owner.html');
    location.href = 'login.html?next=' + encodeURIComponent(here);
    return;
    if (document.getElementById('rs-owner-login')) return;
    const el = document.createElement('div');
    el.id = 'rs-owner-login';
    el.style.cssText = 'position:fixed;inset:0;background:#F8F6F0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;font-family:-apple-system,Segoe UI,sans-serif;';
    el.innerHTML = '<div style="max-width:340px;width:100%;"><h2 style="color:#1C2B4A;margin-bottom:6px;">RoofScan owner login</h2>'
      + '<p id="rsl-msg" style="font-size:13px;color:#6B7A8D;margin-bottom:14px;">Enter your owner email and we will send a 6-digit code.</p>'
      + '<input id="rsl-in" style="width:100%;padding:12px;border:1px solid #E8E4D8;border-radius:9px;font-size:16px;margin-bottom:10px;" placeholder="owner email" type="email">'
      + '<button id="rsl-btn" style="width:100%;padding:13px;border:none;border-radius:9px;background:#1C2B4A;color:#C9A84C;font-weight:700;font-size:14px;cursor:pointer;">Email me a code</button>'
      + '<div id="rsl-err" style="color:#B3261E;font-size:13px;margin-top:10px;"></div></div>';
    document.body.appendChild(el);
    let step = 1, email = '';
    const $ = id => document.getElementById(id);
    $('rsl-btn').onclick = async function() {
      $('rsl-err').textContent = '';
      if (step === 1) {
        email = $('rsl-in').value.trim().toLowerCase();
        await ownerApi('/owner/request-code', { email });
        step = 2; $('rsl-in').value = ''; $('rsl-in').type = 'text'; $('rsl-in').placeholder = '6-digit code';
        $('rsl-msg').textContent = 'Enter the code we emailed you.'; $('rsl-btn').textContent = 'Log in';
      } else {
        const r = await ownerApi('/owner/verify', { email, code: $('rsl-in').value.trim() });
        if (!r.ok) { $('rsl-err').textContent = r.data.error || 'That code is not right.'; return; }
        try { localStorage.setItem('rs_owner_token', r.data.token); } catch(e) {}
        location.reload();
      }
    };
  }
  function ownerLogout() { try { localStorage.removeItem('rs_owner_token'); } catch(e) {} location.reload(); }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ownerLogin); else ownerLogin();
  }
  // Cache management (session-level, clears on close)
  const cache = {};
  function cacheKey(tableId, params) { return tableId + JSON.stringify(params); }
  function fromCache(key) {
    const c = cache[key];
    if (c && Date.now() - c.ts < 30000) return c.data; // 30 second cache
    return null;
  }
  function toCache(key, data) { cache[key] = {data, ts: Date.now()}; }
  function clearCache() { Object.keys(cache).forEach(k => { delete cache[k]; }); }   // used by Refresh (16 Dec 2026)
  // Core API request
  async function request(method, path, body) {
    const token = getToken();
    if (!token) throw new Error('No API token');
    const opts = {
      method,
      headers: {
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/json',
      }
    };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(BASE_URL + '/' + BASE_ID + '/' + path, opts);
    if (res.status === 401) { try { localStorage.removeItem('rs_owner_token'); } catch(e) {} ownerLogin(); throw new Error('Session ended. Please log in again.'); }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || err.error || 'API error ' + res.status);
    }
    return res.json();
  }
  // List records from a table
  async function listRecords(tableId, fields, filterFormula, sort, maxRecords) {
    const key = cacheKey(tableId, {fields, filterFormula, sort});
    const cached = fromCache(key);
    if (cached) return cached;
    let url = tableId + '?';
    // Every field reference in this module (FIELDS.jobs.xxx etc.) is a field ID, not a field
    // name. Airtable's List records API keys its response by field NAME unless explicitly told
    // otherwise, so without this flag every f['fldXXXXXXX'] lookup below silently returns
    // undefined even though the data is really there. This was the root cause of the Airtable
    // job picker (and calendar/job banner) showing blank client/address/date fields.
    url += 'returnFieldsByFieldId=true&';
    if (fields) fields.forEach(f => url += 'fields[]=' + encodeURIComponent(f) + '&');
    if (filterFormula) url += 'filterByFormula=' + encodeURIComponent(filterFormula) + '&';
    if (sort) sort.forEach((s,i) => {
      url += 'sort[' + i + '][field]=' + encodeURIComponent(s.field) + '&';
      url += 'sort[' + i + '][direction]=' + (s.dir||'asc') + '&';
    });
    if (maxRecords) url += 'maxRecords=' + maxRecords + '&';
    // Paginate
    let allRecords = [];
    let offset = null;
    do {
      const pageUrl = url + (offset ? 'offset=' + offset : '');
      const data = await request('GET', pageUrl);
      allRecords = allRecords.concat(data.records || []);
      offset = data.offset;
    } while (offset && allRecords.length < (maxRecords || 999));
    toCache(key, allRecords);
    return allRecords;
  }
  // Update a record
  async function updateRecord(tableId, recordId, fields) {
    // Invalidate cache
    Object.keys(cache).forEach(k => { if (k.startsWith(tableId)) delete cache[k]; });
    return request('PATCH', tableId + '/' + recordId, {fields});
  }
  // Create a record
  async function createRecord(tableId, fields) {
    Object.keys(cache).forEach(k => { if (k.startsWith(tableId)) delete cache[k]; });
    return request('POST', tableId, {fields});
  }
  // ─── HIGH-LEVEL HELPERS ──────────────────────────────────────────
  // Get jobs that need reports (Booked or Complete — not yet Report Sent or Paid)
  async function getJobsNeedingReport() {
    return listRecords(
      TABLES.jobs,
      [FIELDS.jobs.client, FIELDS.jobs.address, FIELDS.jobs.propType, FIELDS.jobs.status, FIELDS.jobs.date, FIELDS.jobs.total, FIELDS.jobs.roofscore, FIELDS.jobs.notes],
      "OR({Status}='Booked',{Status}='Complete')",
      [{field:'Inspection Date', dir:'desc'}],
      30
    );
  }
  // Get today's jobs
  async function getTodaysJobs() {
    const today = new Date().toISOString().slice(0,10);
    return listRecords(
      TABLES.jobs,
      [FIELDS.jobs.client, FIELDS.jobs.address, FIELDS.jobs.propType, FIELDS.jobs.status, FIELDS.jobs.date, FIELDS.jobs.roofscore, FIELDS.jobs.total, FIELDS.jobs.notes],
      "IS_SAME({Inspection Date}, TODAY(), 'day')",
      [{field: 'Inspection Date', dir: 'asc'}]
    );
  }
  // Get all active jobs (not yet Paid)
  async function getActiveJobs() {
    return listRecords(
      TABLES.jobs,
      [FIELDS.jobs.client, FIELDS.jobs.address, FIELDS.jobs.propType, FIELDS.jobs.status, FIELDS.jobs.date, FIELDS.jobs.roofscore, FIELDS.jobs.total, FIELDS.jobs.payment],
      "AND({Status}!='Paid')",
      [{field: 'Inspection Date', dir: 'desc'}],
      50
    );
  }
  // Get recent jobs (last 30 days)
  async function getRecentJobs(max) {
    return listRecords(
      TABLES.jobs,
      [FIELDS.jobs.client, FIELDS.jobs.address, FIELDS.jobs.propType, FIELDS.jobs.status, FIELDS.jobs.date, FIELDS.jobs.roofscore, FIELDS.jobs.total],
      null,
      [{field: 'Inspection Date', dir: 'desc'}],
      max || 20
    );
  }
  // Get outreach contacts
  async function getOutreachContacts(statusFilter) {
    const formula = statusFilter ? "{Status}='" + statusFilter + "'" : '';
    return listRecords(
      TABLES.outreach,
      [FIELDS.outreach.name, FIELDS.outreach.company, FIELDS.outreach.email, FIELDS.outreach.phone, FIELDS.outreach.type, FIELDS.outreach.status, FIELDS.outreach.role],
      formula,
      [{field: 'Status', dir: 'asc'}, {field: 'Company', dir: 'asc'}]
    );
  }
  // Get recent quotes
  async function getRecentQuotes(max) {
    return listRecords(
      TABLES.quotes,
      [FIELDS.quotes.name, FIELDS.quotes.address, FIELDS.quotes.propType, FIELDS.quotes.total, FIELDS.quotes.time, FIELDS.quotes.status],
      null,
      [{field: 'Timestamp', dir: 'desc'}],
      max || 10
    );
  }
  // Get trade accounts
  async function getTradeAccounts() {
    return listRecords(
      TABLES.trade,
      [FIELDS.trade.company, FIELDS.trade.contact, FIELDS.trade.email, FIELDS.trade.curJobs, FIELDS.trade.status, FIELDS.trade.premium],
      "{Account Status}='Active'",
      [{field: 'Current Month Jobs', dir: 'desc'}]
    );
  }
  // Get care plan clients due soon
  async function getUpcomingCarePlans() {
    return listRecords(
      TABLES.careplans,
      [FIELDS.careplans.client, FIELDS.careplans.address, FIELDS.careplans.propType, FIELDS.careplans.nextDue, FIELDS.careplans.status],
      "{Status}='Active'",
      [{field: 'Next Due Date', dir: 'asc'}],
      20
    );
  }
  // Get smart alerts — overdue reports, unpaid jobs
  async function getAlerts() {
    const jobs = await listRecords(
      TABLES.jobs,
      [FIELDS.jobs.client, FIELDS.jobs.address, FIELDS.jobs.status, FIELDS.jobs.date, FIELDS.jobs.roofscore],
      null, null, 100
    );
    const now = new Date();
    const alerts = [];
    const twoDaysAgo = new Date(now.getTime() - 7*24*60*60*1000).toISOString().slice(0,10);
    jobs.forEach(function(j) {
      var f = j.fields;
      var status = f[FIELDS.jobs.status];
      var date = f[FIELDS.jobs.date];
      // Report overdue: Complete but no Report Sent, inspection was more than 5 working days (7 days) ago
      if(status === 'Complete' && date && date <= twoDaysAgo) {
        alerts.push({type:'overdue', id:j.id, client:f[FIELDS.jobs.client]||'Client', date:fmtDate(date), msg:'Report overdue'});
      }
      // No RoofScore on Complete jobs
      if(status === 'Complete' && !f[FIELDS.jobs.roofscore]) {
        alerts.push({type:'noscore', id:j.id, client:f[FIELDS.jobs.client]||'Client', msg:'No RoofScore entered'});
      }
    });
    return alerts;
  }
  // Get hub summary stats
  async function getStats() {
    const [active, outreach, trade] = await Promise.all([
      listRecords(TABLES.jobs, [FIELDS.jobs.status, FIELDS.jobs.total, FIELDS.jobs.date], null, null, 200),
      listRecords(TABLES.outreach, [FIELDS.outreach.status], null, null, 200),
      listRecords(TABLES.trade, [FIELDS.trade.status], "{Account Status}='Active'", null, 50),
    ]);
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0,10);
    const thisMonthJobs = active.filter(r => r.fields[FIELDS.jobs.date] >= monthStart);
    const paidThisMonth = thisMonthJobs.filter(r => r.fields[FIELDS.jobs.status] === 'Paid');
    const monthRevenue = paidThisMonth.reduce((s,r) => s + (r.fields[FIELDS.jobs.total] || 0), 0);
    const toContact = outreach.filter(r => r.fields[FIELDS.outreach.status] === 'To Contact').length;
    return {
      totalJobs: active.length,
      jobsThisMonth: thisMonthJobs.length,
      monthRevenue,
      outreachContacts: outreach.length,
      toContact,
      activeTradeAccounts: trade.length,
    };
  }
  // Update job status
  async function setJobStatus(recordId, status) {
    return updateRecord(TABLES.jobs, recordId, {[FIELDS.jobs.status]: status});
  }
  // Update job RoofScore
  async function setRoofScore(recordId, score) {
    return updateRecord(TABLES.jobs, recordId, {[FIELDS.jobs.roofscore]: score});
  }
  // Update outreach status
  async function setOutreachStatus(recordId, status) {
    return updateRecord(TABLES.outreach, recordId, {[FIELDS.outreach.status]: status});
  }
  // Create a new job record from the app
  async function createJob(data) {
    const fields = {};
    if (data.client)   fields[FIELDS.jobs.client]   = data.client;
    if (data.address)  fields[FIELDS.jobs.address]  = data.address;
    if (data.propType) fields[FIELDS.jobs.propType] = data.propType;
    if (data.date)     fields[FIELDS.jobs.date]     = data.date;
    if (data.total)    fields[FIELDS.jobs.total]    = parseFloat(data.total);
    if (data.roofscore) fields[FIELDS.jobs.roofscore] = parseInt(data.roofscore);
    if (data.notes)    fields[FIELDS.jobs.notes]    = data.notes;
    fields[FIELDS.jobs.status] = data.status || 'Booked';
    return createRecord(TABLES.jobs, fields);
  }
  // Formatters
  function fmt(n) { return '£' + (n||0).toLocaleString('en-GB', {minimumFractionDigits:0,maximumFractionDigits:0}); }
  function fmtDate(d) {
    if (!d) return '—';
    const dt = new Date(d);
    return dt.toLocaleDateString('en-GB', {weekday:'short', day:'numeric', month:'short'});
  }
  function isToday(d) {
    if (!d) return false;
    return d === new Date().toISOString().slice(0,10);
  }
  function statusStyle(status) {
    const s = JOB_STATUSES.find(x => x.name === status);
    return s || {color:'#6B7A8D', bg:'#F0F4F8'};
  }
  function outreachStyle(status) {
    const s = OUTREACH_STATUSES.find(x => x.name === status);
    return s || {color:'#6B7A8D', bg:'#F0F4F8'};
  }
  // ─── EXTENDED HELPERS (full build) ──────────────────────────────
  // Update job notes (item 5 — notes sync)
  async function setJobNotes(recordId, notes) {
    return updateRecord(TABLES.jobs, recordId, {[FIELDS.jobs.notes]: notes});
  }
  // Append to job notes (preserves existing)
  async function appendJobNotes(recordId, newNote) {
    try {
      var res = await request('GET', TABLES.jobs + '/' + recordId + '?returnFieldsByFieldId=true');
      var existing = res.fields[FIELDS.jobs.notes] || '';
      var stamp = new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
      var combined = existing ? existing + '\n[' + stamp + '] ' + newNote : newNote;
      return updateRecord(TABLES.jobs, recordId, {[FIELDS.jobs.notes]: combined});
    } catch(e) { throw e; }
  }
  // Create a quote record (item 6 — manual quotes to Airtable)
  async function createQuote(data) {
    const fields = {};
    if (data.name)     fields[FIELDS.quotes.name]     = data.name;
    if (data.email)    fields[FIELDS.quotes.email]    = data.email;
    if (data.address)  fields[FIELDS.quotes.address]  = data.address;
    if (data.propType) fields[FIELDS.quotes.propType] = data.propType;
    if (data.total)    fields[FIELDS.quotes.total]    = parseFloat(data.total);
    fields[FIELDS.quotes.status] = data.status || 'Pending';
    return createRecord(TABLES.quotes, fields);
  }
  // Update flight data on a job (item 7 — flight log sync)
  async function setFlightData(recordId, notes) {
    return appendJobNotes(recordId, notes);
  }
  // Get all jobs at a specific address (item 17, 27 — history & comparison)
  async function getJobsAtAddress(address) {
    if(!address) return [];
    var streetPart = address.split(',')[0].trim().replace(/'/g, "\\'");
    return listRecords(
      TABLES.jobs,
      [FIELDS.jobs.client, FIELDS.jobs.address, FIELDS.jobs.status, FIELDS.jobs.date, FIELDS.jobs.roofscore, FIELDS.jobs.notes],
      "FIND('" + streetPart + "', {Property Address})",
      [{field:'Inspection Date', dir:'desc'}],
      20
    );
  }
  // Check if email is a returning client (item 28)
  async function findClientByEmail(email) {
    if(!email) return [];
    return listRecords(
      TABLES.jobs,
      [FIELDS.jobs.client, FIELDS.jobs.address, FIELDS.jobs.date, FIELDS.jobs.roofscore, FIELDS.jobs.email],
      "{Client Email}='" + email.replace(/'/g,"\\'") + "'",
      [{field:'Inspection Date', dir:'desc'}],
      10
    );
  }
  // Get conversion stats (item 32)
  async function getConversionStats() {
    const [quotes, jobs] = await Promise.all([
      listRecords(TABLES.quotes, [FIELDS.quotes.status], null, null, 200),
      listRecords(TABLES.jobs, [FIELDS.jobs.status], null, null, 200),
    ]);
    var totalQuotes = quotes.length;
    var converted = quotes.filter(function(q){return q.fields[FIELDS.quotes.status]==='Converted';}).length;
    var totalJobs = jobs.length;
    var rate = totalQuotes > 0 ? Math.round((converted/totalQuotes)*100) : 0;
    return {totalQuotes, converted, totalJobs, conversionRate: rate};
  }
  // Get common defects across all jobs (item 31)
  async function getDefectStats() {
    const jobs = await listRecords(TABLES.jobs, [FIELDS.jobs.notes, FIELDS.jobs.status], null, null, 200);
    var defectKeywords = {
      'Cracked tiles':/crack|broken tile|broken slate/i,
      'Slipped slates':/slip|missing tile|missing slate|displaced/i,
      'Blocked gutters':/gutter|blocked|debris|moss in/i,
      'Flashing issues':/flashing|lead|pointing/i,
      'Chimney defects':/chimney|stack|flaunching|pot/i,
      'Ridge problems':/ridge|hip tile|mortar/i,
    };
    var counts = {};
    Object.keys(defectKeywords).forEach(function(k){counts[k]=0;});
    jobs.forEach(function(j){
      var notes = j.fields[FIELDS.jobs.notes] || '';
      Object.keys(defectKeywords).forEach(function(k){
        if(defectKeywords[k].test(notes)) counts[k]++;
      });
    });
    return counts;
  }
  // Get referral leaderboard (item 37)
  async function getReferralStats() {
    const jobs = await listRecords(TABLES.jobs, ['fldtHVPeC3haY3gRy', FIELDS.jobs.status], "{Referred By}!=''", null, 200);
    var counts = {};
    jobs.forEach(function(j){
      var ref = j.fields['fldtHVPeC3haY3gRy'];
      if(ref) counts[ref] = (counts[ref]||0) + 1;
    });
    return Object.keys(counts).map(function(k){return {name:k, count:counts[k]};}).sort(function(a,b){return b.count-a.count;});
  }
  // Get Sussex average RoofScore from Settings (item 30)
  async function getSussexAverage() {
    try {
      const settings = await listRecords(TABLES.settings, ['fldSEgJ61Ows1tnIS'], null, null, 1);
      if(settings.length && settings[0].fields['fldSEgJ61Ows1tnIS']) {
        return settings[0].fields['fldSEgJ61Ows1tnIS'];
      }
    } catch(e) {}
    return 72; // sensible default
  }
  // Get upcoming care plan renewals (item 13)
  async function getCarePlanRenewals() {
    return listRecords(
      TABLES.careplans,
      [FIELDS.careplans.client, FIELDS.careplans.address, FIELDS.careplans.nextDue, FIELDS.careplans.status, FIELDS.careplans.lastInsp],
      "{Status}='Active'",
      [{field:'Next Due Date', dir:'asc'}],
      20
    );
  }
  // Duplicate a job (item 23)
  async function duplicateJob(recordId, newDate) {
    var res = await request('GET', TABLES.jobs + '/' + recordId + '?returnFieldsByFieldId=true');
    var f = res.fields;
    var newFields = {};
    [FIELDS.jobs.client, FIELDS.jobs.address, FIELDS.jobs.email, FIELDS.jobs.phone, FIELDS.jobs.propType, FIELDS.jobs.total, FIELDS.jobs.company].forEach(function(fid){
      if(f[fid] !== undefined) newFields[fid] = (f[fid] && f[fid].name) ? f[fid].name : f[fid];
    });
    newFields[FIELDS.jobs.status] = 'Booked';
    if(newDate) newFields[FIELDS.jobs.date] = newDate;
    return createRecord(TABLES.jobs, newFields);
  }
  // Batch update status (item 26)
  async function batchSetStatus(recordIds, status) {
    return Promise.all(recordIds.map(function(id){return setJobStatus(id, status);}));
  }
  // Get pipeline revenue forecast (item 20)
  async function getPipelineForecast() {
    const jobs = await listRecords(
      TABLES.jobs,
      [FIELDS.jobs.status, FIELDS.jobs.total, FIELDS.jobs.date],
      "{Status}!='Paid'",
      null, 100
    );
    var pipeline = jobs.reduce(function(s,j){return s+(j.fields[FIELDS.jobs.total]||0);},0);
    var now = new Date();
    var monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0,10);
    const paidThisMonth = await listRecords(
      TABLES.jobs,
      [FIELDS.jobs.total, FIELDS.jobs.date],
      "AND({Status}='Paid',IS_AFTER({Inspection Date},'" + monthStart + "'))",
      null, 100
    );
    var earned = paidThisMonth.reduce(function(s,j){return s+(j.fields[FIELDS.jobs.total]||0);},0);
    return {pipeline, earned, projected: earned + pipeline};
  }
  // Get upcoming scheduled jobs (future Inspection Date, not yet Paid) — for the Hub calendar
  async function getUpcomingJobs(daysAhead) {
    // Was IS_AFTER(today) — strictly after — which silently excluded any job dated today itself.
    // That meant a job scheduled for today never showed on the Planning calendar (or got weather/
    // airspace-checked there) even though it correctly counted in the monthly stats, which use a
    // separate, inclusive query. Using yesterday as the lower bound makes today's jobs included.
    const yesterday = new Date(Date.now() - 24*60*60*1000).toISOString().slice(0,10);
    const future = new Date(Date.now() + (daysAhead||60)*24*60*60*1000).toISOString().slice(0,10);
    return listRecords(
      TABLES.jobs,
      [FIELDS.jobs.client, FIELDS.jobs.address, FIELDS.jobs.propType, FIELDS.jobs.status, FIELDS.jobs.date, FIELDS.jobs.notes, FIELDS.jobs.phone, FIELDS.jobs.total],
      "AND(IS_AFTER({Inspection Date},'" + yesterday + "'),IS_BEFORE({Inspection Date},'" + future + "'))",
      [{field: 'Inspection Date', dir: 'asc'}],
      100
    );
  }
  // Get an hourly, drone-relevant weather callout for a job via Open-Meteo (no API key needed).
  // Checks wind, gusts, cloud cover, visibility and rain chance hour-by-hour across the working
  // day (07:00-19:00) against the same limits already printed on the staff app's "Weather limits"
  // card, then reports the best flying window instead of one flattened daily average.
  // Returns {risk:'ok'|'amber'|'red', summary, windowLabel, windSpeed, gusts, cloudCover,
  //          visibility, rainChance, coldWarning, date}
  async function getWeatherForJob(propertyAddress, inspectionDate) {
    try {
      // Default to Brighton coords if we can't geocode — good enough for a Sussex-wide business
      var lat = 50.8225, lon = -0.1372;
      var townMatch = (propertyAddress||'').split(',');
      var town = townMatch.length > 1 ? townMatch[townMatch.length-2].trim() : '';
      if (town) {
        try {
          var geoRes = await fetch('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(town) + '&count=1&country=GB');
          var geoData = await geoRes.json();
          if (geoData.results && geoData.results[0]) {
            lat = geoData.results[0].latitude;
            lon = geoData.results[0].longitude;
          }
        } catch(e) {}
      }
      var dateStr = (inspectionDate||'').slice(0,10) || new Date().toISOString().slice(0,10);
      var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
        '&hourly=wind_speed_10m,wind_gusts_10m,precipitation_probability,cloud_cover,visibility,temperature_2m' +
        '&daily=sunrise,sunset&timezone=Europe/London&start_date=' + dateStr + '&end_date=' + dateStr;
      var res = await fetch(url);
      var data = await res.json();
      if (!data.hourly || !data.hourly.time || !data.hourly.time.length) return null;

      // Working window: 07:00-19:00, clipped to actual daylight if sunrise/sunset returned
      var dayStartHr = 7, dayEndHr = 19;
      if (data.daily && data.daily.sunrise && data.daily.sunrise[0]) {
        dayStartHr = Math.max(dayStartHr, new Date(data.daily.sunrise[0]).getHours());
      }
      if (data.daily && data.daily.sunset && data.daily.sunset[0]) {
        dayEndHr = Math.min(dayEndHr, new Date(data.daily.sunset[0]).getHours());
      }

      var hours = [];
      for (var i = 0; i < data.hourly.time.length; i++) {
        var hr = new Date(data.hourly.time[i]).getHours();
        if (hr < dayStartHr || hr > dayEndHr) continue;
        var windMs = Math.round((data.hourly.wind_speed_10m[i] / 3.6) * 10) / 10;
        var gustMs = Math.round((data.hourly.wind_gusts_10m[i] / 3.6) * 10) / 10;
        var rainChance = data.hourly.precipitation_probability[i];
        var cloudPct = data.hourly.cloud_cover[i];
        var visM = data.hourly.visibility[i];
        var tempC = data.hourly.temperature_2m[i];
        // Matches the "Weather limits" card: 12m/s max, gusts cancel even if avg ok,
        // never fly in rain, fog/low cloud = no fly, clear visibility required.
        var hourRisk = 'ok';
        if (windMs > 12 || gustMs > 12 || rainChance > 50 || visM < 3000) hourRisk = 'red';
        else if (windMs > 10 || gustMs > 10 || rainChance > 20 || visM < 8000 || cloudPct > 90) hourRisk = 'amber';
        hours.push({ hr: hr, windMs: windMs, gustMs: gustMs, rainChance: rainChance, cloudPct: cloudPct, visM: visM, tempC: tempC, risk: hourRisk });
      }
      if (!hours.length) return null;

      // Find the longest window of a given risk tier, preferring 'ok' then 'amber'
      function bestWindow(tier) {
        var best = null, cur = [];
        hours.forEach(function(h, idx) {
          var qualifies = tier === 'ok' ? h.risk === 'ok' : (h.risk === 'ok' || h.risk === 'amber');
          if (qualifies) { cur.push(h); }
          else { if (cur.length && (!best || cur.length > best.length)) best = cur; cur = []; }
        });
        if (cur.length && (!best || cur.length > best.length)) best = cur;
        return best;
      }
      var okWindow = bestWindow('ok');
      var amberWindow = !okWindow ? bestWindow('amber') : null;
      var chosen = okWindow || amberWindow;
      var risk, summary, rep;
      if (chosen) {
        rep = chosen[Math.floor(chosen.length / 2)]; // representative hour from the middle of the window
        var label = chosen[0].hr + ':00-' + (chosen[chosen.length-1].hr + 1) + ':00';
        risk = okWindow ? 'ok' : 'amber';
        summary = okWindow
          ? 'Best window ' + label + ' — calm and dry'
          : 'Best window ' + label + ' — flyable but monitor closely';
        var windowLabel = label;
      } else {
        // No usable window at all — report the least-bad hour so the summary isn't empty
        rep = hours.reduce(function(a,b){ return (a.windMs+a.gustMs) < (b.windMs+b.gustMs) ? a : b; });
        risk = 'red';
        summary = 'No safe flying window today — reschedule';
        var windowLabel = null;
      }
      var coldWarning = hours.some(function(h){ return h.tempC < 0; });
      return {
        risk: risk, summary: summary, windowLabel: windowLabel,
        windSpeed: rep.windMs, gusts: rep.gustMs, cloudCover: rep.cloudPct,
        visibility: rep.visM, rainChance: rep.rainChance, coldWarning: coldWarning,
        date: dateStr
      };
    } catch(e) { return null; }
  }
  // ── Airspace screening ──────────────────────────────────────────────────
  // IMPORTANT: this is a proximity check against a hand-maintained list of the airports/
  // aerodromes most likely to matter for a Sussex-based business (protected aerodromes have a
  // legal Flight Restriction Zone, roughly 5km around the runway, where flying without ATC
  // permission is illegal). It is NOT the CAA/NATS's official, exhaustive, regularly-updated FRZ
  // dataset — that dataset requires a registered NATS AIS account to download and isn't fetchable
  // automatically. Treat this as a first-pass screen only. Always confirm with the official NATS
  // UAS Restrictions Map or the DJI Fly geo-zone map before flying, same as the manual step this
  // sits alongside on the safety case.
  const AERODROMES = [
    { name: 'Gatwick Airport', lat: 51.1481, lon: -0.1903 },
    { name: 'Heathrow Airport', lat: 51.4700, lon: -0.4543 },
    { name: 'Shoreham (Brighton City) Airport', lat: 50.8356, lon: -0.2971 },
    { name: 'Southampton Airport', lat: 50.9503, lon: -1.3568 },
    { name: 'Farnborough Airport', lat: 51.2757, lon: -0.7764 },
    { name: 'Biggin Hill Airport', lat: 51.3308, lon: 0.0325 },
    { name: 'London City Airport', lat: 51.5053, lon: 0.0553 },
    { name: 'Redhill Aerodrome', lat: 51.2064, lon: -0.1467 },
    { name: 'Goodwood Aerodrome', lat: 50.8564, lon: -0.7589 },
    { name: 'Lydd Airport', lat: 50.9558, lon: 0.9391 },
    { name: 'Manston (Kent International) Airport', lat: 51.3444, lon: 1.3489 },
    { name: 'Dunsfold Aerodrome', lat: 51.1150, lon: -0.5397 },
    { name: 'Blackbushe Airport', lat: 51.3237, lon: -0.8478 },
    { name: 'Stansted Airport', lat: 51.8860, lon: 0.2389 },
    { name: 'Luton Airport', lat: 51.8747, lon: -0.3683 },
  ];
  function haversineKm(lat1, lon1, lat2, lon2) {
    var R = 6371;
    var dLat = (lat2 - lat1) * Math.PI / 180;
    var dLon = (lon2 - lon1) * Math.PI / 180;
    var a = Math.sin(dLat/2)*Math.sin(dLat/2) +
      Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)*Math.sin(dLon/2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  }
  // Returns {risk:'restricted'|'caution'|'clear', nearest:{name,km}, note}
  async function getAirspaceCheck(propertyAddress) {
    try {
      var parts = (propertyAddress||'').split(',');
      var town = parts.length > 1 ? parts[parts.length-2].trim() : parts[0].trim();
      if (!town) return null;
      var geoRes = await fetch('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(town) + '&count=1&country=GB');
      var geoData = await geoRes.json();
      if (!geoData.results || !geoData.results[0]) return null;
      var lat = geoData.results[0].latitude, lon = geoData.results[0].longitude;
      var nearest = null;
      AERODROMES.forEach(function(a) {
        var km = Math.round(haversineKm(lat, lon, a.lat, a.lon) * 10) / 10;
        if (!nearest || km < nearest.km) nearest = { name: a.name, km: km };
      });
      var risk = 'clear', note;
      if (nearest.km <= 5) { risk = 'restricted'; note = 'Likely inside ' + nearest.name + '\'s Flight Restriction Zone — do not fly without ATC permission. Confirm on the NATS UAS Restrictions Map before this job.'; }
      else if (nearest.km <= 8) { risk = 'caution'; note = 'Close to ' + nearest.name + ' (' + nearest.km + 'km) — check the NATS UAS Restrictions Map or DJI Fly geo-zone layer before flying.'; }
      else { note = 'Nearest listed aerodrome is ' + nearest.name + ', ' + nearest.km + 'km away — no flag from this screen, but this list only covers major South East/national aerodromes and permanent restrictions, not NOTAMs. Always check the DJI Fly geo-zone map on site.'; }
      return { risk: risk, nearest: nearest, note: note };
    } catch(e) { return null; }
  }
  // Per the council review (2 Sep 2026): the airspace check needs to be a stored, write-time
  // result on the job record, not something recomputed silently at render-time off whatever's in
  // a UI box. This reads/writes four fields by NAME (not field ID, unlike the rest of this file)
  // so it works as soon as they're created in Airtable — no field-ID lookup round-trip needed:
  //   Airspace Risk            — Single select: Clear / Caution / Restricted
  //   Airspace Note            — Long text
  //   Airspace Checked Address — Long text (used to detect an address edit and re-check)
  //   Airspace Override Reason — Long text (Takhy's note on why he's proceeding on caution/red)
  // Returns {risk:'restricted'|'caution'|'clear', note, overrideReason, stale:bool} or null.
  async function ensureAirspaceCheck(recordId, address) {
    var token = getToken();
    if (!token || !recordId || !address) return null;
    try {
      var getRes = await fetch(BASE_URL + '/' + BASE_ID + '/' + TABLES.jobs + '/' + recordId + '?returnFieldsByFieldId=false', {
        headers: { Authorization: 'Bearer ' + token }
      });
      if (!getRes.ok) return null;
      var rec = await getRes.json();
      var f = rec.fields || {};
      var riskMap = { 'Clear': 'clear', 'Caution': 'caution', 'Restricted': 'restricted' };
      if (f['Airspace Checked Address'] === address && f['Airspace Risk']) {
        return { risk: riskMap[f['Airspace Risk']] || 'clear', note: f['Airspace Note'] || '', overrideReason: f['Airspace Override Reason'] || '' };
      }
      // Stale (address changed since last check) or never checked — recompute and write back.
      var fresh = await getAirspaceCheck(address);
      if (!fresh) return null;
      var writeBack = {
        'Airspace Risk': fresh.risk === 'restricted' ? 'Restricted' : (fresh.risk === 'caution' ? 'Caution' : 'Clear'),
        'Airspace Note': fresh.note,
        'Airspace Checked Address': address,
        'Airspace Override Reason': '' // address changed — any old override no longer applies
      };
      try {
        await fetch(BASE_URL + '/' + BASE_ID + '/' + TABLES.jobs + '/' + recordId, {
          method: 'PATCH',
          headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
          body: JSON.stringify({ fields: writeBack })
        });
      } catch(e) { /* screening result still returned even if the write-back fails */ }
      return { risk: fresh.risk, note: fresh.note, overrideReason: '' };
    } catch(e) { return null; }
  }
  // ── Job-claiming pool ───────────────────────────────────────────────────
  // Contractors claim their own scan/report jobs instead of being assigned one, which keeps the
  // arrangement genuinely self-employed (they choose whether to take a job) and gives a built-in
  // fallback: if nobody's taken a job, or someone claimed it and didn't action it, it's visible
  // again for someone else to pick up. Release timing is anchored to real-world triggers, not an
  // arbitrary "time since claimed": a scan release counts from the job's own Inspection Date
  // (since that's fixed at booking — if nobody's flown it by then, it needs to go back in the
  // pool), and a report release counts from when the scan was actually completed (there's no
  // fixed appointment for writing a report, so the scan's completion is the natural anchor).
  const RELEASE_HOURS = 24;
  function getActiveContractors() {
    return listRecords(
      TABLES.contractors,
      [FIELDS.contractors.name, FIELDS.contractors.role, FIELDS.contractors.email, FIELDS.contractors.phone],
      "{Active}=1",
      [{field: 'Name', dir: 'asc'}]
    );
  }
  // Jobs with a scan up for grabs (field blank counts as Unclaimed — older records predate this field)
  function getAvailableScanJobs() {
    return listRecords(
      TABLES.jobs,
      [FIELDS.jobs.client, FIELDS.jobs.address, FIELDS.jobs.propType, FIELDS.jobs.date, FIELDS.jobs.total, FIELDS.jobs.scanStatus],
      "OR({Scan Status}='Unclaimed',{Scan Status}='')",
      [{field: 'Inspection Date', dir: 'asc'}],
      50
    );
  }
  // Jobs with a report up for grabs (only ready once the scan's actually done)
  function getAvailableReportJobs() {
    return listRecords(
      TABLES.jobs,
      [FIELDS.jobs.client, FIELDS.jobs.address, FIELDS.jobs.propType, FIELDS.jobs.date, FIELDS.jobs.total, FIELDS.jobs.reportStatus, FIELDS.jobs.scanCompletedAt],
      "{Report Status}='Unclaimed'",
      [{field: 'Scan Completed At', dir: 'asc'}],
      50
    );
  }
  // Everything one contractor currently has claimed, scan or report side
  function getMyClaimedJobs(contractorId) {
    return listRecords(
      TABLES.jobs,
      [FIELDS.jobs.client, FIELDS.jobs.address, FIELDS.jobs.date, FIELDS.jobs.scanStatus, FIELDS.jobs.reportStatus, FIELDS.jobs.scanClaimedBy, FIELDS.jobs.reportClaimedBy],
      "OR(FIND('" + contractorId + "',ARRAYJOIN({Scan Claimed By})),FIND('" + contractorId + "',ARRAYJOIN({Report Claimed By})))",
      null,
      50
    );
  }
  function claimScan(jobId, contractorId) {
    return updateRecord(TABLES.jobs, jobId, {
      [FIELDS.jobs.scanStatus]: 'Claimed',
      [FIELDS.jobs.scanClaimedBy]: [contractorId],
      [FIELDS.jobs.scanReminderSent]: false,
    });
  }
  function claimReport(jobId, contractorId) {
    return updateRecord(TABLES.jobs, jobId, {
      [FIELDS.jobs.reportStatus]: 'Claimed',
      [FIELDS.jobs.reportClaimedBy]: [contractorId],
      [FIELDS.jobs.reportReminderSent]: false,
    });
  }
  // Marking the scan done also flips Report Status from "Not Ready" to "Unclaimed" — the
  // report-writer pool only ever shows jobs that genuinely have photos to write up.
  function completeScan(jobId) {
    return updateRecord(TABLES.jobs, jobId, {
      [FIELDS.jobs.scanStatus]: 'Completed',
      [FIELDS.jobs.scanCompletedAt]: new Date().toISOString(),
      [FIELDS.jobs.reportStatus]: 'Unclaimed',
    });
  }
  function completeReport(jobId) {
    return updateRecord(TABLES.jobs, jobId, {[FIELDS.jobs.reportStatus]: 'Completed'});
  }
  // Checks every currently-claimed job against its own release trigger and reopens any that have
  // gone stale. Called on load of the Available Jobs tab — there's no background cron here, so a
  // stale claim only actually gets released once someone next opens the app, which is an
  // acceptable trade-off for a small team rather than standing up a separate scheduled job.
  async function releaseStaleClaims() {
    const now = Date.now();
    const released = [];
    const claimedScans = await listRecords(
      TABLES.jobs,
      [FIELDS.jobs.date, FIELDS.jobs.scanStatus, FIELDS.jobs.client, FIELDS.jobs.scanClaimedBy, FIELDS.jobs.scanMissedBy],
      "{Scan Status}='Claimed'",
      null, 100
    );
    for (const j of claimedScans) {
      const insp = j.fields[FIELDS.jobs.date];
      if (insp && now - new Date(insp).getTime() > RELEASE_HOURS*60*60*1000) {
        // Whoever had it claimed missed it — stamp that as a strike before clearing the claim,
        // so it counts against their monthly clean-record bonus even after the job gets reclaimed.
        const missedBy = (j.fields[FIELDS.jobs.scanClaimedBy] || []).map(c => c.id);
        const priorMisses = (j.fields[FIELDS.jobs.scanMissedBy] || []).map(c => c.id);
        await updateRecord(TABLES.jobs, j.id, {
          [FIELDS.jobs.scanStatus]: 'Unclaimed',
          [FIELDS.jobs.scanClaimedBy]: [],
          [FIELDS.jobs.scanReminderSent]: false,
          [FIELDS.jobs.scanMissedBy]: [...new Set([...priorMisses, ...missedBy])],
          [FIELDS.jobs.scanMissedAt]: new Date().toISOString(),
        });
        released.push({id:j.id, client:j.fields[FIELDS.jobs.client], type:'scan'});
      }
    }
    const claimedReports = await listRecords(
      TABLES.jobs,
      [FIELDS.jobs.scanCompletedAt, FIELDS.jobs.reportStatus, FIELDS.jobs.client, FIELDS.jobs.reportClaimedBy, FIELDS.jobs.reportMissedBy],
      "{Report Status}='Claimed'",
      null, 100
    );
    for (const j of claimedReports) {
      const done = j.fields[FIELDS.jobs.scanCompletedAt];
      if (done && now - new Date(done).getTime() > RELEASE_HOURS*60*60*1000) {
        const missedBy = (j.fields[FIELDS.jobs.reportClaimedBy] || []).map(c => c.id);
        const priorMisses = (j.fields[FIELDS.jobs.reportMissedBy] || []).map(c => c.id);
        await updateRecord(TABLES.jobs, j.id, {
          [FIELDS.jobs.reportStatus]: 'Unclaimed',
          [FIELDS.jobs.reportClaimedBy]: [],
          [FIELDS.jobs.reportReminderSent]: false,
          [FIELDS.jobs.reportMissedBy]: [...new Set([...priorMisses, ...missedBy])],
          [FIELDS.jobs.reportMissedAt]: new Date().toISOString(),
        });
        released.push({id:j.id, client:j.fields[FIELDS.jobs.client], type:'report'});
      }
    }
    return released;
  }
  // In-app version of the same reminder the email sends — call this whenever the app loads with a
  // contractor selected, so the warning shows up even if they never check their inbox.
  async function getMyReminders(contractorId) {
    if (!contractorId) return [];
    const alerts = [];
    const myScans = await listRecords(
      TABLES.jobs,
      [FIELDS.jobs.client, FIELDS.jobs.address, FIELDS.jobs.scanClaimedBy, FIELDS.jobs.scanReminderDue, FIELDS.jobs.scanPayoutAtRisk],
      "{Scan Status}='Claimed'",
      null, 100
    );
    for (const j of myScans) {
      const mine = (j.fields[FIELDS.jobs.scanClaimedBy] || []).some(c => c.id === contractorId);
      if (mine && j.fields[FIELDS.jobs.scanReminderDue]) {
        alerts.push({
          id: j.id, type: 'scan',
          client: j.fields[FIELDS.jobs.client] || '',
          address: j.fields[FIELDS.jobs.address] || '',
          atRisk: j.fields[FIELDS.jobs.scanPayoutAtRisk] || 0,
        });
      }
    }
    const myReports = await listRecords(
      TABLES.jobs,
      [FIELDS.jobs.client, FIELDS.jobs.address, FIELDS.jobs.reportClaimedBy, FIELDS.jobs.reportReminderDue, FIELDS.jobs.reportPayoutAtRisk],
      "{Report Status}='Claimed'",
      null, 100
    );
    for (const j of myReports) {
      const mine = (j.fields[FIELDS.jobs.reportClaimedBy] || []).some(c => c.id === contractorId);
      if (mine && j.fields[FIELDS.jobs.reportReminderDue]) {
        alerts.push({
          id: j.id, type: 'report',
          client: j.fields[FIELDS.jobs.client] || '',
          address: j.fields[FIELDS.jobs.address] || '',
          atRisk: j.fields[FIELDS.jobs.reportPayoutAtRisk] || 0,
        });
      }
    }
    return alerts;
  }
  async function setAirspaceOverride(recordId, reason) {
    var token = getToken();
    if (!token || !recordId) return false;
    try {
      var res = await fetch(BASE_URL + '/' + BASE_ID + '/' + TABLES.jobs + '/' + recordId, {
        method: 'PATCH',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: { 'Airspace Override Reason': reason } })
      });
      return res.ok;
    } catch(e) { return false; }
  }
  // Expose public API
  return {
    TABLES, FIELDS, JOB_STATUSES, OUTREACH_STATUSES,
    getToken, setToken, hasToken, ownerLogin, ownerLogout, getAirspaceCheck, ensureAirspaceCheck, setAirspaceOverride,
    listRecords, updateRecord, createRecord, clearCache,
    getTodaysJobs, getActiveJobs, getRecentJobs, getJobsNeedingReport, getUpcomingJobs,
    getOutreachContacts, getRecentQuotes, getTradeAccounts,
    getUpcomingCarePlans, getStats,
    setJobStatus, setRoofScore, setOutreachStatus, createJob, getAlerts,
    setJobNotes, appendJobNotes, createQuote, setFlightData,
    getJobsAtAddress, findClientByEmail, getConversionStats, getDefectStats,
    getReferralStats, getSussexAverage, getCarePlanRenewals, duplicateJob,
    batchSetStatus, getPipelineForecast, getWeatherForJob,
    fmt, fmtDate, isToday, statusStyle, outreachStyle,
    getActiveContractors, getAvailableScanJobs, getAvailableReportJobs, getMyClaimedJobs,
    claimScan, claimReport, completeScan, completeReport, releaseStaleClaims, getMyReminders,
  };
})();
