// Co-branded reports (9 Dec 2026, Takhy Ndiaye Marrero; terms section 13 "Trade accounts: passing reports to your clients").
// Shared by reports.html and thermal-report.html. When a job belongs to a Trade Accounts row with "Co-brand Reports" ticked
// and a "Report Logo" attached, the Worker (/contractor/cobrand) sends the firm's name and logo. This file checks the logo
// really is a picture, redraws it as a small PNG (so a huge, odd-shaped or broken file can never break the report), and
// builds the band that goes at the very top of the report: the firm's logo and name, and under it the line
// "Drone inspection and report by RoofScan UK", which is always printed with a co-branded report.
// No tick, no logo, or a logo that does not load: nothing is added and the report is exactly as before.
(function(){
  var LINE = 'Drone inspection and report by RoofScan UK';
  var MAX_PX_W = 800, MAX_PX_H = 300;     // the redrawn PNG, never bigger than this
  var BOX_W = 200, BOX_H = 70;            // the logo on the page, in docx pixels (about 5.3 x 1.85 cm)

  function cleanName(s){
    return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F￾￿]/g, '').replace(/\s+/g, ' ').trim().slice(0, 120);
  }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  // Fits w x h inside the box without stretching. Small logos are enlarged at most 3 times.
  function fit(w, h, bw, bh){
    w = Number(w) || 0; h = Number(h) || 0; bw = bw || BOX_W; bh = bh || BOX_H;
    if (w <= 0 || h <= 0) return null;
    var s = Math.min(bw / w, bh / h, 3);
    return { width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)) };
  }
  // Loads the data URL as an image (8 second limit) and redraws it as a PNG no bigger than MAX_PX_W x MAX_PX_H.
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
          var sz = fit(w, h, MAX_PX_W, MAX_PX_H); if (!sz) return finish(null);
          if (sz.width > w || sz.height > h) sz = { width: w, height: h };   // never enlarge the stored copy
          var c = document.createElement('canvas'); c.width = sz.width; c.height = sz.height;
          c.getContext('2d').drawImage(img, 0, 0, sz.width, sz.height);
          var out = c.toDataURL('image/png');
          var b64 = out.split(',')[1] || '';
          if (b64.length < 50) return finish(null);
          finish({ b64: b64, w: sz.width, h: sz.height });
        } catch(e) { finish(null); }
      };
      img.src = dataUrl;
    });
  }
  // Asks the Worker for the job's co-branding. Resolves { cb } (ready for the report) or { cb:null, note }.
  // Any failure (network, Worker error, bad logo) gives cb:null: the report is then made exactly as before.
  async function load(workerBase, jobId, token){
    if (!jobId || !token) return { cb: null };
    try {
      var r = await fetch(workerBase + '/contractor/cobrand?jobId=' + encodeURIComponent(jobId), { headers: { Authorization: 'Bearer ' + token } });
      if (!r.ok) return { cb: null };
      var d = await r.json();
      if (!d || !d.cobrand) return { cb: null, note: d && d.note ? String(d.note).slice(0, 300) : '' };
      var name = cleanName(d.cobrand.name);
      var pic = await redraw(d.cobrand.logo);
      if (!pic) return { cb: null, note: 'The Report Logo for ' + (name || 'this trade account') + ' could not be loaded, so the report is not co-branded. Check the logo is a PNG or JPG image.' };
      return { cb: { name: name, b64: pic.b64, w: pic.w, h: pic.h, size: fit(pic.w, pic.h) } };
    } catch(e) { return { cb: null }; }
  }
  // A short note for the writer or owner, above the form, saying whether the report will be co-branded.
  function showNote(anchor, res){
    try {
      var old = document.getElementById('rsCobrandNote'); if (old) old.remove();
      if (!anchor || !res || (!res.cb && !res.note)) return;
      var div = document.createElement('div');
      div.id = 'rsCobrandNote';
      div.style.cssText = 'margin:8px 0;padding:8px 10px;border:1px solid #DEDACE;background:#fff;font-size:13px;line-height:1.5;overflow-wrap:anywhere;word-break:break-word;max-width:100%;box-sizing:border-box;';
      div.innerHTML = res.cb
        ? 'Co-branded report: the top of the report will show <strong>' + esc(res.cb.name || 'the trade firm') + '</strong> and its logo, with the line "' + LINE + '".'
        : esc(res.note);
      anchor.parentNode.insertBefore(div, anchor.nextSibling);
    } catch(e) {}
  }
  function b64u(b64){ var bin = atob(b64), arr = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); return arr; }
  // The band at the top of the report: [logo] firm name / Drone inspection and report by RoofScan UK. W = content width in twips.
  // Returns [] when there is nothing to add, so the report is unchanged.
  // A firm picked by hand in the generator's Brand list may have no logo: then the band is its name and the line only.
  function docxBlock(D, cb, W){
    if (!D || !cb) return [];
    var hasLogo = !!(cb.b64 && cb.size);
    if (!hasLogo && !cb.name) return [];
    var NB = { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, NBS = { top: NB, bottom: NB, left: NB, right: NB };
    var LW = hasLogo ? 3300 : 0, TW = W - LW;   // logo column wide enough for the 200 px box (about 3000 twips)
    var data = null; if (hasLogo) { try { data = b64u(cb.b64); } catch(e) { if (!cb.name) return []; hasLogo = false; LW = 0; TW = W; } }
    var logoCell = !hasLogo ? null : new D.TableCell({ borders: NBS, width: { size: LW, type: D.WidthType.DXA }, verticalAlign: D.VerticalAlign.CENTER, margins: { top: 60, bottom: 60, left: 0, right: 200 },
      children: [new D.Paragraph({ spacing: { before: 0, after: 0 }, children: [new D.ImageRun({ data: data, transformation: { width: cb.size.width, height: cb.size.height }, type: 'png' })] })] });
    var textKids = [];
    if (cb.name) textKids.push(new D.Paragraph({ spacing: { before: 0, after: 60 }, children: [new D.TextRun({ text: cb.name, font: 'Arial', size: 28, bold: true, color: '1A1A2E' })] }));
    textKids.push(new D.Paragraph({ spacing: { before: 0, after: 0 }, children: [new D.TextRun({ text: LINE, font: 'Arial', size: 18, color: '4A5568' })] }));
    var textCell = new D.TableCell({ borders: NBS, width: { size: TW, type: D.WidthType.DXA }, verticalAlign: D.VerticalAlign.CENTER, margins: { top: 60, bottom: 60, left: hasLogo ? 100 : 0, right: 0 }, children: textKids });
    var table = hasLogo
      ? new D.Table({ width: { size: W, type: D.WidthType.DXA }, columnWidths: [LW, TW], rows: [new D.TableRow({ cantSplit: true, children: [logoCell, textCell] })] })
      : new D.Table({ width: { size: W, type: D.WidthType.DXA }, columnWidths: [W], rows: [new D.TableRow({ cantSplit: true, children: [textCell] })] });
    var rule = new D.Paragraph({ spacing: { before: 60, after: 200 }, border: { bottom: { style: D.BorderStyle.SINGLE, size: 6, color: 'CCCCCC', space: 1 } }, children: [] });
    return [table, rule];
  }
  // The same line in the page footer, so it is on every page of a co-branded report. [] when not co-branded.
  function footerParas(D, cb){
    if (!D || !cb || (!cb.name && !(cb.b64 && cb.size))) return [];
    return [new D.Paragraph({ alignment: D.AlignmentType.CENTER, spacing: { before: 40, after: 0 }, children: [new D.TextRun({ text: (cb.name ? cb.name + '  |  ' : '') + LINE, font: 'Arial', size: 15, color: '8899AA' })] })];
  }
  // A firm picked by hand in the Brand list (stored on this device only): name, and its logo if one was added.
  async function fromAgency(agency){
    if (!agency || !agency.name) return null;
    var name = cleanName(agency.name); if (!name) return null;
    var pic = agency.logoDataUrl ? await redraw(agency.logoDataUrl) : null;
    return pic ? { name: name, b64: pic.b64, w: pic.w, h: pic.h, size: fit(pic.w, pic.h), manual: true } : { name: name, manual: true };
  }
  window.RSCobrand = { footerParas: footerParas, fromAgency: fromAgency, esc: esc, LINE: LINE, load: load, showNote: showNote, docxBlock: docxBlock, fit: fit, cleanName: cleanName, redraw: redraw };
})();
