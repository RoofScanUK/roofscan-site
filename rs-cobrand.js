// Firm branded reports (9 Dec 2026, 1 Jan 2027, Takhy Ndiaye Marrero; terms section 13 "Trade accounts: passing reports to your clients").
// Shared by reports.html, thermal-report.html, trade-portal.html and trade-signup.html.
// When a job belongs to a Trade Accounts row with "Co-brand Reports" ticked and an approved "Report Logo", the Worker
// (/contractor/cobrand) sends the firm's name, logo, phone and email. This file checks the logo really is a picture, redraws it
// as a small PNG (so a huge, odd-shaped or broken file can never break the report) and builds the firm branded parts:
// cover, the logo at the top of every page, the section title pages, and the "Questions about this report?" block at the end.
// "Powered by RoofScan" with our small logo at the bottom of every page is the only place RoofScan is named.
// No tick, no logo, or a logo that does not load: nothing is added and the report is exactly as before.
(function(){
  // THE ONE SETTING. false = neutral greys. true = headings, lines and map pins use the main colour of the firm's logo
  // (greys again when the logo is grey, black, white or too pale). Ratings and thermal colours never change.
  var SETTINGS = { accent: false };

  var LINE = 'Powered by RoofScan';
  // icons/roofscanuk-logo.png with its empty edges cut off, kept here so the footer never depends on a download.
  var RS_LOGO = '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', RS_LOGO_W = 132, RS_LOGO_H = 97;
  // Neutral greys that go with any firm's logo. The red, amber and green ratings do not change.
  var GREYS = { dark: '33373D', mid: '5B6168', light: 'E2E4E7', tint: 'F6F6F7', text: '222428', muted: '555A61', num: '7C828A', sub: 'D3D6DA' };
  var MAX_PX_W = 1260, MAX_PX_H = 450;    // the redrawn PNG, never bigger than this
  var BOX_W = 420, BOX_H = 150;           // the logo on the cover, in docx pixels (about 11 x 4 cm)
  var HEAD_W = 190, HEAD_H = 36;          // the logo at the top of every other page (about 5 x 1 cm at most)
  var PANEL_W = 230, PANEL_H = 84;        // the logo on the section title pages
  var ASK_W = 170, ASK_H = 80;            // the logo in the "Questions about this report?" block
  var ASK_TITLE = 'Questions about this report?';
  var MAX_FILE = 2 * 1024 * 1024;

  function cleanName(s){
    return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\uFFFE\uFFFF]/g, '').replace(/\s+/g, ' ').trim().slice(0, 120);
  }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  // Fits w x h inside the box without stretching. Small logos are enlarged at most 1.5 times, so they stay sharp.
  function fit(w, h, bw, bh){
    w = Number(w) || 0; h = Number(h) || 0; bw = bw || BOX_W; bh = bh || BOX_H;
    if (w <= 0 || h <= 0) return null;
    var s = Math.min(bw / w, bh / h, 1.5);
    return { width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)) };
  }

  // ── Colour sums ──
  function lin(v){ v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function lum(c){ return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); }
  function contrast(a, b){ var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function rgb(hex){ return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)]; }
  function hex(c){ return c.map(function(v){ return ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2); }).join('').toUpperCase(); }
  function mix(c, to, k){ return [0, 1, 2].map(function(i){ return c[i] + (to[i] - c[i]) * k; }); }
  var WHITE = [255, 255, 255], DARK_PANEL = rgb(GREYS.dark), MID_PANEL = [122, 128, 136];
  function darken(c, want){ for (var i = 0; i < 40 && contrast(c, WHITE) < want; i++) c = mix(c, [0, 0, 0], 0.06); return c; }

  // Looks at the picture itself: can it be seen on a white page, and what is its main colour?
  //   blank = nothing in it; pale = white or very pale; panel = the colour to put behind a see-through pale logo; accent = 'RRGGBB' or ''
  function inspect(src, w, h){
    var k = Math.min(1, 220 / Math.max(w, h)), cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
    var c = document.createElement('canvas'); c.width = cw; c.height = ch;
    var g = c.getContext('2d'); g.drawImage(src, 0, 0, cw, ch);
    var d = g.getImageData(0, 0, cw, ch).data, n = cw * ch, x, y, i;
    var solid = 0, clear = 0, marks = 0, ink = 0, edge = 0, edgeW = 0, edgeD = 0, lo = [255, 255, 255], hi = [0, 0, 0], colour = 0, bins = [];
    for (i = 0; i < 24; i++) bins.push([0, 0, 0, 0]);
    var see = function(X, Y){ return X >= 0 && Y >= 0 && X < cw && Y < ch ? d[(Y * cw + X) * 4 + 3] >= 128 : false; };
    for (y = 0; y < ch; y++) for (x = 0; x < cw; x++) {
      i = (y * cw + x) * 4;
      if (d[i + 3] < 128) { clear++; continue; }
      solid++;
      var p = [d[i], d[i + 1], d[i + 2]], cW = contrast(p, WHITE), mx = Math.max(p[0], p[1], p[2]), mn = Math.min(p[0], p[1], p[2]), j;
      for (j = 0; j < 3; j++) { if (p[j] < lo[j]) lo[j] = p[j]; if (p[j] > hi[j]) hi[j] = p[j]; }
      if (cW >= 1.08) marks++;
      if (cW >= 1.5) ink++;
      // The outline of a see-through logo is what the page shows through to.
      if ((x > 0 && !see(x - 1, y)) || (x < cw - 1 && !see(x + 1, y)) || (y > 0 && !see(x, y - 1)) || (y < ch - 1 && !see(x, y + 1))) { edge++; if (cW >= 1.5) edgeW++; if (contrast(p, DARK_PANEL) >= 1.8) edgeD++; }
      if (mx - mn >= 40 && (mx - mn) / mx >= 0.3) {
        colour++;
        var dl = mx - mn, hue = mx === p[0] ? ((p[1] - p[2]) / dl + 6) % 6 : (mx === p[1] ? (p[2] - p[0]) / dl + 2 : (p[0] - p[1]) / dl + 4);
        var b = bins[Math.floor(hue * 4) % 24], wt = dl / 255; b[0] += p[0] * wt; b[1] += p[1] * wt; b[2] += p[2] * wt; b[3] += wt;
      }
    }
    var seeThrough = clear / n > 0.02, out = { blank: false, pale: false, panel: '', accent: '' };
    var flat = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) < 8;
    if (!solid || (!seeThrough && (flat || marks / n < 0.001))) { out.blank = true; return out; }
    if (seeThrough) {
      if (edge && edgeW / edge < 0.6) { out.pale = true; out.panel = hex(edgeD / edge >= 0.7 ? DARK_PANEL : MID_PANEL); }
    } else if (ink / marks < 0.15 && ink / n < 0.02) out.pale = true;   // dark lettering on a light grey or cream background reads fine
    if (colour / Math.max(1, marks) >= 0.05) {
      var best = 0; for (i = 1; i < 24; i++) if (bins[i][3] > bins[best][3]) best = i;
      var t = [0, 0, 0, 0]; [best, (best + 1) % 24, (best + 23) % 24].forEach(function(q){ for (var z = 0; z < 4; z++) t[z] += bins[q][z]; });
      if (t[3]) out.accent = hex([t[0] / t[3], t[1] / t[3], t[2] / t[3]]);
    }
    return out;
  }
  // The report's colours for this firm. Greys unless the accent setting is on and the logo has a colour that reads well on white.
  function palette(cb){
    if (!SETTINGS.accent || !cb || !cb.accent) return GREYS;
    var a = rgb(cb.accent); if (contrast(a, WHITE) < 2.2) return GREYS;      // yellow and pale colours: too faint, so the dark greys
    var mid = darken(a, 4.6), dark = darken(mid, 8);
    return { dark: hex(dark), mid: hex(mid), light: hex(mix(mid, WHITE, 0.82)), tint: hex(mix(mid, WHITE, 0.95)), text: GREYS.text, muted: GREYS.muted, num: hex(mix(mid, WHITE, 0.45)), sub: hex(mix(mid, WHITE, 0.8)) };
  }

  // Loads the data URL as an image (8 second limit), checks it, and redraws it as a PNG no bigger than MAX_PX_W x MAX_PX_H.
  // A white or very pale see-through logo is put on a dark panel, so it shows on the white page. null = not a usable picture.
  function redraw(dataUrl){
    return new Promise(function(resolve){
      if (!/^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+\/=]+$/i.test(String(dataUrl || ''))) return resolve(null);
      var done = false, img = new Image();
      var finish = function(v){ if (!done){ done = true; resolve(v); } };
      var timer = setTimeout(function(){ finish(null); }, 8000);
      img.onerror = function(){ clearTimeout(timer); finish(null); };
      img.onload = function(){
        clearTimeout(timer);
        try {
          var w = img.naturalWidth, h = img.naturalHeight;
          if (!w || !h) return finish(null);
          var look = inspect(img, w, h);
          var sz = fit(w, h, MAX_PX_W, MAX_PX_H); if (!sz) return finish(null);
          if (sz.width > w || sz.height > h) sz = { width: w, height: h };   // never enlarge the stored copy
          var pad = look.panel ? Math.max(4, Math.round(sz.height * 0.14)) : 0;
          var c = document.createElement('canvas'); c.width = sz.width + pad * 2; c.height = sz.height + pad * 2;
          var g = c.getContext('2d');
          if (pad) { g.fillStyle = '#' + look.panel; g.fillRect(0, 0, c.width, c.height); }
          g.drawImage(img, pad, pad, sz.width, sz.height);
          var b64 = c.toDataURL('image/png').split(',')[1] || '';
          if (b64.length < 50) return finish(null);
          finish({ b64: b64, w: c.width, h: c.height, srcW: w, srcH: h, blank: look.blank, pale: look.pale, panel: look.panel, accent: look.accent });
        } catch(e) { finish(null); }
      };
      img.src = dataUrl;
    });
  }
  function brand(name, pic, more){
    var cb = { name: name };
    if (pic) { cb.b64 = pic.b64; cb.w = pic.w; cb.h = pic.h; cb.size = fit(pic.w, pic.h); cb.accent = pic.accent || ''; }
    for (var k in (more || {})) cb[k] = more[k];
    return cb;
  }
  // Asks the Worker for the job's branding. Resolves { cb } (ready for the report) or { cb:null, note }.
  // Any failure (network, Worker error, bad logo) gives cb:null: the report is then made exactly as before, and the note says so.
  var NOT_CHECKED = 'We could not check whether this job carries a trade firm\'s logo, so the report is in RoofScan branding. If this is a trade job, reload the page before you send it.';
  async function load(workerBase, jobId, token){
    if (!jobId || !token) return { cb: null };
    try {
      var r = await fetch(workerBase + '/contractor/cobrand?jobId=' + encodeURIComponent(jobId), { headers: { Authorization: 'Bearer ' + token } });
      if (!r.ok) return { cb: null, note: NOT_CHECKED };
      var d = await r.json();
      if (!d || !d.cobrand) return { cb: null, note: d && d.note ? String(d.note).slice(0, 300) : '' };
      var o = d.cobrand, name = cleanName(o.name), pic = await redraw(o.logo);
      if (!pic || pic.blank) return { cb: null, note: 'The Report Logo for ' + (name || 'this trade account') + ' could not be used, so the report is in RoofScan branding. Check the logo is a PNG or JPG image.' };
      return { cb: brand(name, pic, { phone: cleanName(o.phone).slice(0, 40), email: cleanName(o.email).slice(0, 160), roofer: o.roofer === true }) };
    } catch(e) { return { cb: null, note: NOT_CHECKED }; }
  }
  // Waits for that answer, at most 12 seconds. Resolves true when it came in time.
  function wait(p){ return Promise.race([p.then(function(){ return true; }), new Promise(function(r){ setTimeout(function(){ r(false); }, 12000); })]).catch(function(){ return false; }); }
  var NOT_ADDED = 'The firm\'s branding could not be added this time, so this report is in RoofScan branding. Tell RoofScan before it goes to the client.';
  // A short note for the writer or owner, above the form, saying whether the report will carry a firm's branding.
  function showNote(anchor, res){
    try {
      var old = document.getElementById('rsCobrandNote'); if (old) old.remove();
      if (!anchor || !res || (!res.cb && !res.note)) return;
      var div = document.createElement('div');
      div.id = 'rsCobrandNote';
      div.style.cssText = 'margin:8px 0;padding:8px 10px;border:1px solid #DEDACE;background:#fff;font-size:13px;line-height:1.5;overflow-wrap:anywhere;word-break:break-word;max-width:100%;box-sizing:border-box;';
      div.innerHTML = res.cb
        ? 'Firm branded report: it will carry the logo and name of <strong>' + esc(res.cb.name || 'the trade firm') + '</strong> on every page, with "' + LINE + '" at the bottom. Do not mention RoofScan in your wording.'
        : esc(res.note);
      anchor.parentNode.insertBefore(div, anchor.nextSibling);
    } catch(e) {}
  }

  // ── Word document parts ──
  function b64u(b64){ var bin = atob(b64), arr = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); return arr; }
  function pic(D, cb, bw, bh, head){
    var b = head && cb.head ? cb.head : cb; if (!b.b64) return null;
    var s = fit(b.w, b.h, bw, bh); if (!s) return null;
    return new D.ImageRun({ data: b64u(b.b64), transformation: s, type: 'png' });
  }
  function run(D, text, size, bold, color){ return new D.TextRun({ text: text, font: 'Arial', size: size, bold: !!bold, color: color }); }
  // The top of the cover: the firm's logo, its name, then the report title, on plain white. Returns [] when there is no firm.
  // A firm picked by hand in the generator's Brand list may have no logo: then its name stands alone in large type.
  // Long names are set smaller, so the cover always stays on one page.
  function docxBlock(D, cb, title, sub){
    if (!D || !cb) return [];
    var P = palette(cb), n = (cb.name || '').length, line = function(text, size, bold, color, before, after){ return new D.Paragraph({ spacing: { before: before, after: after }, children: [run(D, text, size, bold, color)] }); };
    var img = pic(D, cb, BOX_W, n > 60 ? 120 : BOX_H), out = [];
    if (img) out.push(new D.Paragraph({ spacing: { before: 200, after: 160 }, children: [img] }));
    if (cb.name) out.push(img ? line(cb.name, n > 90 ? 20 : (n > 45 ? 23 : 28), true, GREYS.text, 0, 0) : line(cb.name, n > 90 ? 28 : (n > 45 ? 36 : 56), true, GREYS.text, 200, 120));
    out.push(new D.Paragraph({ spacing: { before: 60, after: 160 }, border: { bottom: { style: D.BorderStyle.SINGLE, size: P === GREYS ? 6 : 12, color: P === GREYS ? 'C4C7CC' : P.mid, space: 1 } }, children: [] }));
    out.push(line(title, 40, true, P.dark, 0, sub ? 60 : 0));
    if (sub) out.push(line(sub, 22, false, GREYS.mid, 0, 0));
    return out;
  }
  // How tall the cover photo may be (docx pixels), so the cover stays on one page with a tall logo, a long name or a sample note.
  function coverPhotoMax(cb, o){
    var n = (cb.name || '').length, s = cb.size ? fit(cb.w, cb.h, BOX_W, n > 60 ? 120 : BOX_H) : null;
    var used = (s ? 360 + s.height * 15 : 320) + Math.ceil(n / (s ? (n > 90 ? 64 : 50) : (n > 45 ? 34 : 24))) * (s ? 320 : 640) + 7000 + Math.max(0, Math.ceil(String(o.address || '').length / 36) - 1) * 260 + (o.sample ? 900 : 0) + (o.credits ? 420 : 0) + (o.repair ? 1000 : 0);
    return Math.max(140, Math.min(300, Math.floor((14004 - used) / 15)));
  }
  // The line at the top of every page after the cover: the firm's logo on the left, the report and its reference on the right.
  // One line whatever the length of the firm's name, so a long name can never push anything to a new page.
  function headerPara(D, cb, right, width, cover){
    var P = palette(cb), left = [], img = cover ? null : pic(D, cb, HEAD_W, HEAD_H, true);
    if (img) left.push(img); else if (!cover && cb.name) left.push(run(D, cb.name.length > 40 ? cb.name.slice(0, 38).trim() + '…' : cb.name, 18, true, P.dark));
    return new D.Paragraph({ spacing: { before: 0, after: 0 }, tabStops: [{ type: D.TabStopType.RIGHT, position: width }], border: { bottom: { style: D.BorderStyle.SINGLE, size: 4, color: P.light, space: 4 } },
      children: left.concat([new D.TextRun({ children: [new D.Tab(), right], font: 'Arial', size: 17, color: GREYS.num })]) });
  }
  function box(D, cb, width, cells, left){
    var P = palette(cb), L = { style: D.BorderStyle.SINGLE, size: 4, color: P.light };
    return new D.Table({ width: { size: width, type: D.WidthType.DXA }, columnWidths: cells.map(function(c){ return c.w; }), rows: [new D.TableRow({ cantSplit: true, children: cells.map(function(c, i){
      var none = { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' };
      return new D.TableCell({ borders: { top: L, bottom: L, left: i ? none : (left ? { style: D.BorderStyle.SINGLE, size: 16, color: P.dark } : L), right: i < cells.length - 1 ? none : L }, width: { size: c.w, type: D.WidthType.DXA },
        verticalAlign: D.VerticalAlign.CENTER, margins: { top: 200, bottom: 200, left: i ? 200 : 300, right: 200 }, children: c.kids });
    }) })] });
  }
  // The band under the title on each section title page: the firm's logo and name.
  function sectionBand(D, cb, width, sub){
    var P = palette(cb), img = pic(D, cb, PANEL_W, PANEL_H), n = (cb.name || '').length, kids = [], lw = 4200;
    if (cb.name) kids.push(new D.Paragraph({ spacing: { before: 0, after: 40 }, children: [run(D, cb.name, n > 60 ? 20 : 26, true, GREYS.text)] }));
    kids.push(new D.Paragraph({ spacing: { before: 0, after: 0 }, children: [run(D, sub, 17, false, GREYS.mid)] }));
    return box(D, cb, width, img ? [{ w: lw, kids: [new D.Paragraph({ children: [img] })] }, { w: width - lw, kids: kids }] : [{ w: width, kids: kids }]);
  }
  // The last thing in the report. Phone and email come from the firm's trade account; blank ones are left out.
  // With no phone and no email there is nobody to contact, so there is no block.
  function askBlock(D, cb, width){
    if (!D || !cb || !(cb.phone || cb.email)) return [];
    var P = palette(cb), img = pic(D, cb, ASK_W, ASK_H), lw = 3300;
    var row = function(l, v){ return new D.Paragraph({ spacing: { before: 20, after: 20 }, children: [run(D, l + ':  ', 19, true, P.mid), run(D, v, 19, false, GREYS.text)] }); };
    var kids = [new D.Paragraph({ spacing: { before: 0, after: 80 }, children: [run(D, ASK_TITLE, 24, true, P.dark)] })];
    if (cb.name) kids.push(new D.Paragraph({ spacing: { before: 0, after: 40 }, children: [run(D, cb.name, 19, true, GREYS.text)] }));
    if (cb.phone) kids.push(row('Phone', cb.phone));
    if (cb.email) kids.push(row('Email', cb.email));
    return [new D.Paragraph({ spacing: { before: 240, after: 120 }, children: [] }), box(D, cb, width, img ? [{ w: lw, kids: [new D.Paragraph({ children: [img] })] }, { w: width - lw, kids: kids }] : [{ w: width, kids: kids }], true)];
  }
  // "Powered by RoofScan" with our small logo, under the page number on every page. [] when there is no firm.
  function footerParas(D, cb){
    if (!D || !cb) return [];
    return [new D.Paragraph({ alignment: D.AlignmentType.CENTER, spacing: { before: 60, after: 0 }, children: [
      new D.ImageRun({ data: b64u(RS_LOGO), transformation: { width: 26, height: Math.round(26 * RS_LOGO_H / RS_LOGO_W) }, type: 'png' }),
      new D.TextRun({ text: '  ' + LINE, font: 'Arial', size: 15, color: GREYS.mid, position: '6' })] })];   // raised 3 pt, to the middle of the logo
  }
  // The title inside the file (shown in the PDF tab and in Word's properties) and the file name, both with the firm's name.
  function docTitle(cb, title){ return title + (cb && cb.name ? ' - ' + cb.name : ''); }
  function fileName(cb, kind, parts){
    var c = function(s, n){ return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^A-Za-z0-9-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, n).replace(/_+$/, ''); };
    return [c(cb && cb.name, 40), kind].concat((parts || []).map(function(x){ return c(x, 30); })).filter(Boolean).join('_') + '.docx';
  }
  // Said once in the limitations, so a firm branded report never reads as the firm's own inspection.
  function madeFor(cb){ return 'The drone inspection and this report were carried out' + (cb && cb.name ? ' for ' + cb.name : '') + ' by a separate inspection company.'; }
  // Typed or AI wording that names RoofScan. parts = [[label, text], ...]. Throws, so the report is not made until it is taken out.
  function checkWords(parts){
    var bad = parts.filter(function(x){ return /roofscan/i.test(String(x[1] || '')); }).map(function(x){ return x[0]; });
    if (bad.length) { var e = new Error('this report carries the trade firm\'s branding, so the wording must not mention RoofScan. Take it out of: ' + bad.join(', ')); e.rsWords = true; throw e; }
  }
  // A firm picked by hand in the Brand list (stored on this device only): name, and its logo if one was added.
  async function fromAgency(agency){
    if (!agency || !agency.name) return null;
    var name = cleanName(agency.name); if (!name) return null;
    var p = agency.logoDataUrl ? await redraw(agency.logoDataUrl) : null;
    return brand(name, p && !p.blank ? p : null, { manual: true });
  }

  // ── "Your company branding" sample (for showing a firm what its reports would look like; never a real firm's logo) ──
  function drawn(w, h, size){
    var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'), m = Math.round(h * 0.03) + 3;
    g.fillStyle = '#' + GREYS.tint; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#' + GREYS.num; g.lineWidth = Math.max(3, h * 0.014); g.setLineDash([h * 0.09, h * 0.06]); g.strokeRect(m, m, w - 2 * m, h - 2 * m);
    g.fillStyle = '#' + GREYS.mid; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold ' + size + 'px Arial, sans-serif'; g.fillText('Your company branding', w / 2, h / 2);
    return { b64: c.toDataURL('image/png').split(',')[1], w: w, h: h };
  }
  function placeholder(){ return brand('Your company name', drawn(1260, 450, 100), { head: drawn(760, 180, 62), phone: 'Your phone number', email: 'Your email', placeholder: true }); }

  // ── For the trade portal and the sign-up page ──
  // Reads a picked file. Resolves { b64, type, name, pic } or { error }. The Worker checks the bytes again.
  function readFile(file){
    return new Promise(function(resolve){
      var bad = 'That file is not a PNG or JPG image. Please choose your logo as a PNG or JPG.';
      if (!file) return resolve({ error: 'Please choose your logo file first.' });
      if (file.size > MAX_FILE) return resolve({ error: 'That logo is too big. Please keep it under 2 MB.' });
      var rd = new FileReader();
      rd.onerror = function(){ resolve({ error: 'That file could not be read. Please try another one.' }); };
      rd.onload = function(){
        var b = new Uint8Array(rd.result), png = b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47, jpg = b.length > 3 && b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF;
        if (!png && !jpg) return resolve({ error: bad });
        var s = ''; for (var i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
        var b64 = btoa(s), type = png ? 'image/png' : 'image/jpeg';
        redraw('data:' + type + ';base64,' + b64).then(function(p){
          if (!p) return resolve({ error: 'That picture is damaged and will not open. Please try another file.' });
          if (p.blank) return resolve({ error: 'We cannot see anything in that picture. Please choose another file.' });
          resolve({ b64: b64, type: type, name: file.name || 'logo', pic: p });
        });
      };
      rd.readAsArrayBuffer(file);
    });
  }
  // Plain-words warnings about a logo. Empty when it is fine.
  function warnings(p){
    var out = []; if (!p) return out;
    var s = fit(p.srcW, p.srcH);
    if (s && Math.min(p.srcW / s.width, p.srcH / s.height) < 1.1) out.push('This logo is small (' + p.srcW + ' by ' + p.srcH + ' pixels), so it may look blurred in print. If you have a bigger one, use that. Around 800 pixels wide is ideal.');
    if (p.pale) out.push(p.panel ? 'This logo is white or very pale, so it would not show on a white page. We have put it on a dark panel. If you have a darker version, use that instead.'
      : 'This logo is very pale, so it will be hard to see on a white page. If you have a darker version, use that instead.');
    return out;
  }
  // Draws the cover and one inside page into el, as the client would see them. The pages shrink to fit the screen.
  function preview(el, cb){
    var P = palette(cb), src = function(b){ return 'data:image/png;base64,' + b.b64; };
    var img = function(bw, bh, head){ var b = head && cb.head ? cb.head : cb; if (!b.b64) return ''; var s = fit(b.w, b.h, bw, bh); return '<img src="' + src(b) + '" alt="" width="' + s.width + '" height="' + s.height + '" style="display:block;width:' + s.width + 'px;height:' + s.height + 'px;max-width:none">'; };
    var name = esc(cb.name), n = (cb.name || '').length, bar = function(w){ return '<div style="height:7px;border-radius:3px;background:#E6E8EB;margin:9px 0;width:' + w + '%"></div>'; };
    var foot = function(pg){ return '<div style="position:absolute;left:76px;right:76px;bottom:38px;border-top:1px solid #' + P.light + ';padding-top:7px;font-size:11px;color:#767C84"><div style="display:flex;justify-content:space-between"><span>Example client</span><span>Page ' + pg + '</span></div><div style="display:flex;justify-content:center;align-items:center;gap:7px;margin-top:6px;color:#' + GREYS.mid + '"><img src="data:image/png;base64,' + RS_LOGO + '" alt="" width="26" height="19" style="width:26px;height:19px">' + LINE + '</div></div>'; };
    var page = function(label, inner){ return '<figure style="margin:0;min-width:0"><div class="rsc-fit" style="position:relative;width:100%;overflow:hidden;background:#fff;border:1px solid #C9CDD3;aspect-ratio:794/1123"><div class="rsc-page" aria-hidden="true" style="position:absolute;left:0;top:0;width:794px;height:1123px;transform-origin:0 0;background:#fff;color:#' + GREYS.text + ';font:13px/1.45 Arial,Helvetica,sans-serif;text-align:left">' + inner + '</div></div><figcaption style="font-size:14px;margin-top:6px;text-align:center">' + label + '</figcaption></figure>'; };
    var head = '<div style="position:absolute;left:76px;right:76px;top:30px;display:flex;justify-content:space-between;align-items:flex-end;border-bottom:1px solid #' + P.light + ';padding-bottom:6px;min-height:36px;font-size:11.5px;color:#767C84">';
    var kv = function(a, b){ return '<div style="margin:5px 0"><b>' + a + ':</b>&nbsp; ' + b + '</div>'; };
    var cover = head + '<span></span><span>Drone Roof Inspection Report &nbsp;|&nbsp; Example</span></div><div style="position:absolute;left:76px;right:76px;top:96px">' + img(BOX_W, n > 60 ? 120 : BOX_H)
      + '<div style="font-weight:700;font-size:' + (n > 90 ? 13.5 : (n > 45 ? 15.5 : 18.5)) + 'px;margin-top:12px;overflow-wrap:anywhere">' + name + '</div><div style="border-bottom:' + (P === GREYS ? '1px solid #C4C7CC' : '2px solid #' + P.mid) + ';margin:12px 0 14px"></div>'
      + '<div style="font-weight:700;font-size:27px;color:#' + P.dark + '">Drone Roof Inspection Report</div><div style="display:flex;gap:24px;margin-top:34px"><div style="flex:1"><div style="font-weight:700;font-size:11.5px;color:#' + P.mid + '">PROPERTY</div><div style="font-weight:700;font-size:15px;margin-top:5px">Example property</div></div><div style="flex:1;border-left:1px solid #' + P.light + ';padding-left:20px"><div style="font-weight:700;font-size:11.5px;color:#' + P.mid + '">REPORT DETAILS</div>' + kv('Flight date', 'Example date') + kv('Client', 'Example client') + '</div></div>'
      + '<div style="margin-top:34px;height:300px;background:#F1F2F4;border:1px solid #' + P.light + ';display:flex;align-items:center;justify-content:center;color:#767C84">Photo of the property goes here</div></div>' + foot(1);
    var ask = cb.phone || cb.email ? '<div style="display:flex;gap:24px;align-items:center;border:1px solid #' + P.light + ';border-left:3px solid #' + P.dark + ';padding:18px 20px;margin-top:34px">' + (cb.b64 ? '<div style="flex:none">' + img(ASK_W, ASK_H) + '</div>' : '') + '<div style="min-width:0;overflow-wrap:anywhere"><div style="font-weight:700;font-size:16px;color:#' + P.dark + ';margin-bottom:5px">' + ASK_TITLE + '</div><b>' + name + '</b>' + (cb.phone ? '<div><b style="color:#' + P.mid + '">Phone:</b>&nbsp; ' + esc(cb.phone) + '</div>' : '') + (cb.email ? '<div><b style="color:#' + P.mid + '">Email:</b>&nbsp; ' + esc(cb.email) + '</div>' : '') + '</div></div>' : '';
    var inside = head + '<span>' + (img(HEAD_W, HEAD_H, true) || '<b>' + name + '</b>') + '</span><span>Drone Roof Inspection Report &nbsp;|&nbsp; Example</span></div><div style="position:absolute;left:76px;right:76px;top:112px"><div style="font-weight:700;font-size:19px;color:#' + P.dark + '">Findings</div><div style="border-bottom:1.5px solid #' + P.mid + ';margin:12px 0 18px"></div>'
      + bar(96) + bar(90) + bar(64) + '<div style="display:flex;gap:18px;margin:22px 0"><div style="flex:1;height:170px;background:#F1F2F4;border:1px solid #' + P.light + ';display:flex;align-items:center;justify-content:center;color:#767C84">Photo</div><div style="flex:1;height:170px;background:#F1F2F4;border:1px solid #' + P.light + ';display:flex;align-items:center;justify-content:center;color:#767C84">Photo</div></div><div style="font-weight:700;font-size:15px;color:#' + P.mid + '">What was seen</div>' + bar(94) + bar(88) + bar(72) + ask + '</div>' + foot(2);
    el.innerHTML = '<div class="rsc-pages" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:16px">' + page('Cover', cover) + page('Inside page', inside) + '</div>';
    var size = function(){ el.querySelectorAll('.rsc-fit').forEach(function(f){ var w = f.clientWidth; if (w) f.firstChild.style.transform = 'scale(' + (w / 794) + ')'; }); };
    size(); if (window.ResizeObserver) { if (el._rsc) el._rsc.disconnect(); el._rsc = new ResizeObserver(size); el._rsc.observe(el); } else window.addEventListener('resize', size);
  }
  window.RSCobrand = { SETTINGS: SETTINGS, palette: palette, headerPara: headerPara, coverPhotoMax: coverPhotoMax, sectionBand: sectionBand, askBlock: askBlock, docTitle: docTitle, fileName: fileName, placeholder: placeholder, readFile: readFile, warnings: warnings, preview: preview, brand: brand, NOT_CHECKED: NOT_CHECKED, NOT_ADDED: NOT_ADDED, wait: wait,
    footerParas: footerParas, fromAgency: fromAgency, esc: esc, LINE: LINE, GREYS: GREYS, madeFor: madeFor, checkWords: checkWords, load: load, showNote: showNote, docxBlock: docxBlock, fit: fit, cleanName: cleanName, redraw: redraw };
})();
