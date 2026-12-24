/* RoofScan UK: QR codes drawn in the browser (report quality build, 22 Dec 2026).
   Used by reports.html for the "check this report" code in the report footer. Nothing is sent anywhere: the code is
   worked out here from the text and drawn on a canvas, so no outside QR service ever sees the report reference.
   Byte mode, error correction level M, versions 1 to 10 (up to 213 bytes), mask chosen by the usual penalty rules.
   window.RSQR.make(text) -> { size, dark(x, y) } or null if the text is too long
   window.RSQR.pngB64(text, scale, margin) -> base64 PNG (no data: prefix) or null */
(function(){
  'use strict';
  var ECC_PER_BLOCK = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26];   // level M, versions 1..10
  var BLOCKS = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5];

  function rawModules(ver){
    var r = (16 * ver + 128) * ver + 64;
    if(ver >= 2){ var n = Math.floor(ver / 7) + 2; r -= (25 * n - 10) * n - 55; if(ver >= 7) r -= 36; }
    return r;
  }
  function dataCodewords(ver){ return Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[ver - 1] * BLOCKS[ver - 1]; }
  function gfMul(x, y){
    var z = 0;
    for(var i = 7; i >= 0; i--){ z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; }
    return z & 0xFF;
  }
  function rsDivisor(deg){
    var res = []; for(var i = 0; i < deg - 1; i++) res.push(0); res.push(1);
    var root = 1;
    for(var k = 0; k < deg; k++){
      for(var j = 0; j < deg; j++){ res[j] = gfMul(res[j], root); if(j + 1 < deg) res[j] ^= res[j + 1]; }
      root = gfMul(root, 0x02);
    }
    return res;
  }
  function rsRemainder(data, div){
    var res = div.map(function(){ return 0; });
    data.forEach(function(b){
      var f = b ^ res.shift(); res.push(0);
      for(var i = 0; i < div.length; i++) res[i] ^= gfMul(div[i], f);
    });
    return res;
  }
  function utf8(text){
    var s = unescape(encodeURIComponent(String(text))), out = [];
    for(var i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
    return out;
  }
  function alignPos(ver, size){
    if(ver === 1) return [];
    var n = Math.floor(ver / 7) + 2, step = Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2, res = [6];
    for(var pos = size - 7; res.length < n; pos -= step) res.splice(1, 0, pos);
    return res;
  }
  var MASKS = [
    function(x, y){ return (x + y) % 2 === 0; },
    function(x, y){ return y % 2 === 0; },
    function(x, y){ return x % 3 === 0; },
    function(x, y){ return (x + y) % 3 === 0; },
    function(x, y){ return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; },
    function(x, y){ return x * y % 2 + x * y % 3 === 0; },
    function(x, y){ return (x * y % 2 + x * y % 3) % 2 === 0; },
    function(x, y){ return ((x + y) % 2 + x * y % 3) % 2 === 0; }
  ];

  function make(text){
    var bytes = utf8(text), ver = 0;
    for(var v = 1; v <= 10; v++){ var cc = v < 10 ? 8 : 16; if(4 + cc + bytes.length * 8 <= dataCodewords(v) * 8){ ver = v; break; } }
    if(!ver) return null;
    var size = ver * 4 + 17, cap = dataCodewords(ver) * 8, bits = [];
    var put = function(val, n){ for(var i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(function(b){ put(b, 8); });
    put(0, Math.min(4, cap - bits.length));
    put(0, (8 - bits.length % 8) % 8);
    for(var pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) put(pad, 8);
    var data = []; for(var i = 0; i < bits.length; i += 8){ var b = 0; for(var j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; data.push(b); }
    // split into blocks, add error correction, interleave
    var nb = BLOCKS[ver - 1], ecl = ECC_PER_BLOCK[ver - 1], raw = Math.floor(rawModules(ver) / 8);
    var nShort = nb - raw % nb, shortLen = Math.floor(raw / nb), div = rsDivisor(ecl), blocks = [], k = 0;
    for(var bi = 0; bi < nb; bi++){
      var dat = data.slice(k, k + shortLen - ecl + (bi < nShort ? 0 : 1)); k += dat.length;
      var ecc = rsRemainder(dat, div);
      if(bi < nShort) dat.push(0);
      blocks.push(dat.concat(ecc));
    }
    var all = [];
    for(var ci = 0; ci < blocks[0].length; ci++) for(var bj = 0; bj < blocks.length; bj++) if(ci !== shortLen - ecl || bj >= nShort) all.push(blocks[bj][ci]);
    // modules
    var mod = [], fn = [];
    for(var y = 0; y < size; y++){ mod.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
    var setF = function(x, y, d){ mod[y][x] = !!d; fn[y][x] = true; };
    for(var t = 0; t < size; t++){ setF(6, t, t % 2 === 0); setF(t, 6, t % 2 === 0); }
    var finder = function(cx, cy){
      for(var dy = -4; dy <= 4; dy++) for(var dx = -4; dx <= 4; dx++){
        var d = Math.max(Math.abs(dx), Math.abs(dy)), xx = cx + dx, yy = cy + dy;
        if(xx >= 0 && xx < size && yy >= 0 && yy < size) setF(xx, yy, d !== 2 && d !== 4);
      }
    };
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    var ap = alignPos(ver, size);
    for(var a = 0; a < ap.length; a++) for(var bb = 0; bb < ap.length; bb++){
      if((a === 0 && bb === 0) || (a === 0 && bb === ap.length - 1) || (a === ap.length - 1 && bb === 0)) continue;
      for(var ay = -2; ay <= 2; ay++) for(var ax = -2; ax <= 2; ax++) setF(ap[a] + ax, ap[bb] + ay, Math.max(Math.abs(ax), Math.abs(ay)) !== 1);
    }
    var drawFormat = function(mask){
      var dataF = (0 << 3) | mask, rem = dataF;   // level M has format bits 00
      for(var i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      var fb = ((dataF << 10) | rem) ^ 0x5412, g = function(i){ return (fb >>> i) & 1; };
      for(var i2 = 0; i2 <= 5; i2++) setF(8, i2, g(i2));
      setF(8, 7, g(6)); setF(8, 8, g(7)); setF(7, 8, g(8));
      for(var i3 = 9; i3 < 15; i3++) setF(14 - i3, 8, g(i3));
      for(var i4 = 0; i4 < 8; i4++) setF(size - 1 - i4, 8, g(i4));
      for(var i5 = 8; i5 < 15; i5++) setF(8, size - 15 + i5, g(i5));
      setF(8, size - 8, 1);
    };
    drawFormat(0);
    if(ver >= 7){
      var vr = ver; for(var q = 0; q < 12; q++) vr = (vr << 1) ^ ((vr >>> 11) * 0x1F25);
      var vb = (ver << 12) | vr;
      for(var vi = 0; vi < 18; vi++){ var bit = (vb >>> vi) & 1, va = size - 11 + vi % 3, vb2 = Math.floor(vi / 3); setF(va, vb2, bit); setF(vb2, va, bit); }
    }
    // data bits, zig-zag from the bottom right
    var n = 0, total = all.length * 8;
    for(var right = size - 1; right >= 1; right -= 2){
      if(right === 6) right = 5;
      for(var vert = 0; vert < size; vert++) for(var jj = 0; jj < 2; jj++){
        var x = right - jj, up = ((right + 1) & 2) === 0, yy2 = up ? size - 1 - vert : vert;
        if(!fn[yy2][x] && n < total){ mod[yy2][x] = ((all[n >>> 3] >>> (7 - (n & 7))) & 1) === 1; n++; }
      }
    }
    var applyMask = function(m){ for(var y = 0; y < size; y++) for(var x = 0; x < size; x++) if(!fn[y][x] && MASKS[m](x, y)) mod[y][x] = !mod[y][x]; };
    var best = 0, bestP = Infinity;
    for(var m = 0; m < 8; m++){
      applyMask(m); drawFormat(m);
      var p = penalty(mod, size);
      if(p < bestP){ bestP = p; best = m; }
      applyMask(m);
    }
    applyMask(best); drawFormat(best);
    return { size: size, version: ver, mask: best, dark: function(x, y){ return x >= 0 && y >= 0 && x < size && y < size && mod[y][x]; } };
  }
  // Standard penalty score (lower is easier to scan). Any mask decodes; this only picks the cleanest one.
  function penalty(mod, size){
    var p = 0, dark = 0, x, y;
    var line = function(get){
      var s = 0, run = 1, seq = [];
      for(var i = 0; i < size; i++){
        var c = get(i); seq.push(c ? 1 : 0);
        if(i > 0 && c === get(i - 1)){ run++; if(run === 5) s += 3; else if(run > 5) s += 1; } else run = 1;
      }
      var str = '0000' + seq.join('') + '0000';
      var re = /(?=(00001011101|10111010000))/g, mm; while((mm = re.exec(str))){ s += 40; re.lastIndex++; }
      return s;
    };
    for(y = 0; y < size; y++) p += line(function(i){ return mod[y][i]; });
    for(x = 0; x < size; x++) p += line(function(i){ return mod[i][x]; });
    for(y = 0; y < size - 1; y++) for(x = 0; x < size - 1; x++){ var c = mod[y][x]; if(c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) p += 3; }
    for(y = 0; y < size; y++) for(x = 0; x < size; x++) if(mod[y][x]) dark++;
    var total = size * size, kk = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
    return p + Math.max(0, kk) * 10;
  }
  function pngB64(text, scale, margin){
    var q = make(text); if(!q) return null;
    scale = scale || 8; margin = margin == null ? 4 : margin;
    var px = (q.size + margin * 2) * scale, c = document.createElement('canvas'); c.width = px; c.height = px;
    var g = c.getContext('2d'); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, px, px); g.fillStyle = '#000000';
    for(var y = 0; y < q.size; y++) for(var x = 0; x < q.size; x++) if(q.dark(x, y)) g.fillRect((x + margin) * scale, (y + margin) * scale, scale, scale);
    try { return c.toDataURL('image/png').split(',')[1]; } catch(e) { return null; }
  }
  window.RSQR = { make: make, pngB64: pngB64 };
})();
