/* taylon.kr: glyph pictures, typed session, caret cursor. Every effect is optional: the page reads fully without it. */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var css = getComputedStyle(document.documentElement);
  function v(n) { return css.getPropertyValue(n).trim(); }
  var GLYPH = []; for (var g = 0; g < 8; g++) GLYPH.push(v('--glyph-' + g));
  var ACCENT = v('--color-accent'), INK = v('--color-ink');
  var FONT = '"Martian Mono", "Nanum Gothic Coding", monospace';
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function onView(el, fn) {
    if (!('IntersectionObserver' in window)) return fn();
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); fn(); } }, { rootMargin: '0px 0px -10% 0px' });
    io.observe(el);
  }

  /* a glyph field on a canvas */
  function Field(fig, cols, rows, text) {
    var cv = fig.querySelector('canvas'); if (!cv || !cv.getContext) return null;
    var f = { fig: fig, cv: cv, cx: cv.getContext('2d'), cols: cols, rows: rows, text: text, flare: new Float32Array(cols * rows), mx: -99, my: -99, busy: false };
    f.size = function () {
      var r = fig.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
      f.cw = cv.width / cols; f.ch = cv.height / rows; f.d = d;
    };
    f.size();
    f.point = function (e) {
      var r = cv.getBoundingClientRect();
      f.mx = (e.clientX - r.left) / r.width * cols; f.my = (e.clientY - r.top) / r.height * rows;
    };
    f.stir = function (radius) {
      if (reduce) return;
      for (var y = Math.max(0, f.my - radius | 0); y < Math.min(rows, f.my + radius + 1); y++)
        for (var x = Math.max(0, f.mx - radius * 1.85 | 0); x < Math.min(cols, f.mx + radius * 1.85 + 1); x++) {
          var dx = (x - f.mx) / 1.85, dy = y - f.my, dd = Math.sqrt(dx * dx + dy * dy);
          if (dd < radius) f.flare[y * cols + x] = Math.max(f.flare[y * cols + x], 1 - dd / radius);
        }
    };
    f.cell = function (x, y, lvl, k) {
      var i = y * cols + x, fl = f.flare[i];
      if (fl > 0.02) { lvl = Math.min(8, Math.max(lvl, 2) + Math.round(fl * 3)); }
      if (lvl <= 0) return;
      var big = lvl >= 4, px = (big ? 0.92 : 0.62) * f.ch;
      f.cx.font = (big ? 500 : 400) + ' ' + px.toFixed(1) + 'px ' + FONT;
      f.cx.fillStyle = fl > 0.35 ? ACCENT : GLYPH[lvl - 1];
      f.cx.fillText(f.text[k % f.text.length], x * f.cw + f.cw / 2, y * f.ch + f.ch / 2);
    };
    f.begin = function () { f.cx.clearRect(0, 0, cv.width, cv.height); f.cx.textAlign = 'center'; f.cx.textBaseline = 'middle'; };
    f.decay = function () { var any = false; for (var i = 0; i < f.flare.length; i++) if (f.flare[i] > 0) { f.flare[i] = Math.max(0, f.flare[i] - 0.06); any = any || f.flare[i] > 0; } return any; };
    f.loop = function (draw) {
      if (f.busy) return; f.busy = true;
      (function tick() { draw(); var more = f.decay() || f.anim; if (more) requestAnimationFrame(tick); else f.busy = false; })();
    };
    addEventListener('resize', function () { f.size(); f.redraw && f.redraw(); });
    fig.classList.add('js-art');
    return f;
  }

  /* hero: ReShot's 1998 and 2026 pictures, wiped by the cursor */
  var art = document.getElementById('reshot-art');
  if (art) fetch('/js/reshot-glyph.json').then(function (r) { return r.json(); }).then(function (G) {
    if (art.getBoundingClientRect().width < 420) {
      var half = function (L) { return L.filter(function (_, i) { return i % 2 === 0; }).map(function (r) { return r.replace(/(.)./g, '$1'); }); };
      G = { then: half(G.then), now: half(G.now) };
    }
    var rows = G.now.length, cols = G.now[0].length;
    var f = Field(art, cols, rows, 'reshot1998taylon2026'); if (!f) return;
    var split = reduce ? 0.5 : 1, target = 0.5, t0 = performance.now(), intro = reduce ? 0 : 1500;
    function draw() {
      var now = performance.now(), age = now - t0;
      f.anim = age < intro + 900 || Math.abs(split - target) > 0.004;
      if (age > intro) split += (target - split) * 0.14; else split = 1;
      f.begin();
      var sx = Math.round(split * cols), resolved = intro ? (age / intro) * rows : rows;
      for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
        var k = y * cols + x;
        if (y > resolved) { if (Math.random() < 0.08) f.cell(x, y, 1 + (Math.random() * 3 | 0), k + (Math.random() * 20 | 0)); continue; }
        if (x === sx && age > intro) { f.cx.fillStyle = ACCENT; f.cx.fillRect(x * f.cw + f.cw / 2 - f.d / 2, y * f.ch, f.d, f.ch); continue; }
        f.cell(x, y, +(x < sx ? G.then[y][x] : G.now[y][x]), k);
      }
    }
    f.redraw = draw;
    var hero = document.querySelector('.hero');
    function move(e) {
      if (e.pointerType === 'mouse') moved = true;
      f.point(e); var r = f.cv.getBoundingClientRect();
      target = clamp((e.clientX - r.left) / r.width, 0, 1);
      if (e.clientY >= r.top && e.clientY <= r.bottom) f.stir(5);
      f.loop(draw);
    }
    art.addEventListener('pointermove', move);
    var handle = art.querySelector('.art-handle');
    function setTarget(x, fromKey) {
      target = clamp(x, 0, 1); f.loop(draw);
      if (handle) {
        var pct = Math.round(target * 100);
        handle.setAttribute('aria-valuenow', pct);
        handle.setAttribute('aria-valuetext', pct < 34 ? '그때가 더 많이 보임' : pct > 66 ? '지금이 더 많이 보임' : '가운데');
      }
    }
    if (handle) handle.addEventListener('keydown', function (e) {
      var k = e.key, step = e.shiftKey ? 0.2 : 0.05; moved = true;
      if (k === 'ArrowLeft' || k === 'ArrowDown') setTarget(target - step);
      else if (k === 'ArrowRight' || k === 'ArrowUp') setTarget(target + step);
      else if (k === 'Home') setTarget(0); else if (k === 'End') setTarget(1);
      else return;
      e.preventDefault();
    });
    art.addEventListener('pointerdown', function (e) { moved = true; if (e.pointerType !== 'mouse') { var r = f.cv.getBoundingClientRect(); setTarget((e.clientX - r.left) / r.width); } });
    var moved = false;
    if (!reduce) [[2300, 0.22], [3000, 0.8], [3700, 0.5]].forEach(function (s) { setTimeout(function () { if (!moved) setTarget(s[1]); }, s[0]); });
    f.loop(draw);
  }).catch(function () {});

  /* SoRoKi: a waveform typed in glyphs, louder where the cursor is */
  var wave = document.getElementById('soroki-art');
  if (wave) {
    var wcols = 84, wrows = 22, f2 = Field(wave, wcols, wrows, 'soroki');
    if (f2) {
      var amp = []; for (var i = 0; i < wcols; i++) { var t = i / (wcols - 1); amp.push(0.12 + 0.85 * Math.abs(Math.sin(i * 0.47) * Math.sin(i * 0.13 + 0.7)) * (0.35 + 0.65 * Math.sin(Math.PI * t))); }
      var boost = new Float32Array(wcols), grow = reduce ? 1 : 0.18, gt0 = 0, hover = -99;
      var drawWave = function () {
        if (gt0) grow = clamp((performance.now() - gt0) / 900, 0, 1);
        var active = false;
        for (var x = 0; x < wcols; x++) {
          var want = hover > -50 ? 0.7 * Math.exp(-Math.pow((x - hover) / 6, 2)) : 0;
          boost[x] += (want - boost[x]) * 0.2; if (Math.abs(want - boost[x]) > 0.01) active = true;
        }
        f2.anim = grow < 1 || active;
        f2.begin();
        for (var y = 0; y < wrows; y++) for (var x2 = 0; x2 < wcols; x2++) {
          var h = Math.min(1, (amp[x2] + boost[x2]) * grow) * (wrows / 2), d = Math.abs(y + 0.5 - wrows / 2);
          if (d > h) continue;
          var lvl = Math.round(8 - (d / Math.max(h, 0.5)) * 5) - (x2 / wcols > 0.74 ? 3 : 0);
          f2.cell(x2, y, clamp(lvl, 1, 8), y * wcols + x2);
        }
      };
      f2.redraw = drawWave;
      drawWave();
      onView(wave, function () { gt0 = performance.now(); f2.loop(drawWave); });
      wave.addEventListener('pointermove', function (e) { f2.point(e); hover = f2.mx; f2.stir(3); f2.loop(drawWave); });
      wave.addEventListener('pointerleave', function () { hover = -99; f2.loop(drawWave); });
    }
  }

  /* footer mast: the wordmark printed in its own letters */
  var mast = document.getElementById('mast');
  if (mast) {
    var mcols = 150, mrows = 12, f3 = Field(mast, mcols, mrows, 'taylon');
    if (f3) {
      var CW = 6, CH = 11, off = document.createElement('canvas'); off.width = mcols * CW; off.height = mrows * CH;
      var oc = off.getContext('2d'), lv = [];
      var sample = function () {
        oc.clearRect(0, 0, off.width, off.height); oc.fillStyle = '#fff'; oc.textBaseline = 'alphabetic';
        var size = off.height; oc.font = '700 ' + size + 'px ' + FONT;
        var w = oc.measureText('taylon_').width; size = size * Math.min(1.2, off.width * 0.98 / w); oc.font = '700 ' + size + 'px ' + FONT;
        w = oc.measureText('taylon_').width; oc.fillText('taylon_', (off.width - w) / 2, off.height * 0.8);
        var px = oc.getImageData(0, 0, off.width, off.height).data; lv = [];
        for (var y = 0; y < mrows; y++) for (var x = 0; x < mcols; x++) {
          var s2 = 0; for (var j = 0; j < CH; j += 2) for (var q = 0; q < CW; q += 2) s2 += px[((y * CH + j) * off.width + x * CW + q) * 4 + 3];
          lv.push(s2 / (Math.ceil(CH / 2) * Math.ceil(CW / 2)) / 255);
        }
      };
      var lastIdx = mcols * 0.84;
      var drawMast = function () { f3.begin(); for (var y = 0; y < mrows; y++) for (var x = 0; x < mcols; x++) { var a2 = lv[y * mcols + x]; if (a2 < 0.1) continue; var l = Math.round(2 + a2 * 4) + (x > lastIdx ? 2 : 0); f3.cell(x, y, clamp(l, 1, 8), y * mcols + x); } };
      f3.redraw = drawMast;
      sample(); drawMast();
      if (document.fonts && document.fonts.load) document.fonts.load('700 40px "Martian Mono"').then(function () { sample(); drawMast(); });
      mast.addEventListener('pointermove', function (e) { f3.point(e); f3.stir(3); f3.loop(drawMast); });
    }
  }

  /* the stack session types itself once */
  var stack = document.getElementById('stack');
  if (stack && !reduce) {
    var typed = stack.querySelector('.typed'), items = stack.querySelectorAll('.stack div');
    var cmd = typed.getAttribute('data-type'); typed.textContent = ''; stack.classList.add('js-typing');
    var caret = document.createElement('span'); caret.className = 'caret'; caret.setAttribute('aria-hidden', 'true'); typed.after(caret);
    onView(stack, function () {
      var k = 0;
      (function type() {
        if (k <= cmd.length) { typed.textContent = cmd.slice(0, k++); setTimeout(type, 80); return; }
        var n = 0; (function show() { if (n < items.length) { items[n++].classList.add('on'); setTimeout(show, 120); } })();
      })();
    });
  }


  /* hero ribbon: slow flowing light, brighter near the cursor */
  var ribbon = document.querySelector('.ribbon');
  if (ribbon && ribbon.getContext) {
    var rc = ribbon.getContext('2d'), rw = 0, rh = 0, rd = Math.min(devicePixelRatio || 1, 2), rmx = 0.7, rmy = 0.5, tmx = 0.7, tmy = 0.5, on = true, rt0 = performance.now();
    var cols = [v('--color-accent'), v('--color-sky'), v('--color-peach')];
    var rsize = function () { var r = ribbon.getBoundingClientRect(); rw = r.width; rh = r.height; ribbon.width = rw * rd; ribbon.height = rh * rd; };
    rsize(); addEventListener('resize', rsize);
    var paint = function (now) {
      var t = (now - rt0) / 1000; rmx += (tmx - rmx) * 0.05; rmy += (tmy - rmy) * 0.05;
      rc.setTransform(rd, 0, 0, rd, 0, 0); rc.clearRect(0, 0, rw, rh); rc.globalCompositeOperation = 'lighter';
      var g = rc.createLinearGradient(0, 0, rw, 0); g.addColorStop(0, cols[1]); g.addColorStop(0.5, cols[0]); g.addColorStop(1, cols[2]);
      rc.strokeStyle = g; rc.lineWidth = 1;
      for (var k = 0; k < 34; k++) {
        rc.globalAlpha = 0.08 + 0.06 * Math.sin(k * 0.4 + t * 0.6);
        rc.beginPath();
        for (var x = -20; x <= rw + 20; x += 16) {
          var u = x / rw, dm = Math.exp(-Math.pow((u - rmx) * 3, 2));
          var y = rh * (0.72 - 0.22 * u) + Math.sin(u * 5.2 + t * 0.35 + k * 0.09) * rh * 0.12 + Math.sin(u * 13 - t * 0.5 + k * 0.21) * rh * 0.025 + (k - 17) * (3 + 5 * dm) + dm * (rmy - 0.5) * rh * 0.25;
          x < 0 ? rc.moveTo(x, y) : rc.lineTo(x, y);
        }
        rc.stroke();
      }
      var glow = rc.createRadialGradient(rmx * rw, rmy * rh, 0, rmx * rw, rmy * rh, Math.max(rw, rh) * 0.35);
      glow.addColorStop(0, 'rgba(160,140,230,0.10)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
      rc.globalAlpha = 1; rc.fillStyle = glow; rc.fillRect(0, 0, rw, rh);
      if (on && !reduce) requestAnimationFrame(paint);
    };
    var heroEl = document.querySelector('.hero');
    heroEl.addEventListener('pointermove', function (e) { var r = heroEl.getBoundingClientRect(); tmx = (e.clientX - r.left) / r.width; tmy = (e.clientY - r.top) / r.height; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { var was = on; on = es[0].isIntersecting && !document.hidden; if (on && !was && !reduce) requestAnimationFrame(paint); }).observe(heroEl);
    document.addEventListener('visibilitychange', function () { var was = on; on = !document.hidden; if (on && !was && !reduce) requestAnimationFrame(paint); });
    requestAnimationFrame(paint);
  }

  /* hero board: drag the cards around (mouse and pen), last touched comes to the front */
  var board = document.getElementById('board');
  if (board) {
    if (!fine) document.documentElement.classList.add('no-drag');
    else {
      document.documentElement.classList.add('js-drag');
      var z = 10;
      Array.prototype.forEach.call(board.querySelectorAll('.card'), function (card) {
        var st = null, dx = 0, dy = 0;
        card.addEventListener('pointerdown', function (e) {
          if (e.button !== 0) return;
          e.preventDefault(); card.setPointerCapture(e.pointerId);
          st = { x: e.clientX, y: e.clientY, dx: dx, dy: dy };
          card.style.setProperty('--z', ++z); card.classList.add('dragging');
        });
        card.addEventListener('pointermove', function (e) {
          if (!st) return;
          dx = st.dx + e.clientX - st.x; dy = st.dy + e.clientY - st.y;
          card.style.setProperty('--dx', dx + 'px'); card.style.setProperty('--dy', dy + 'px');
        });
        var end = function () { st = null; card.classList.remove('dragging'); };
        card.addEventListener('pointerup', end); card.addEventListener('pointercancel', end);
      });
    }
  }

  /* nav marks the section in view */
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav nav a[href^="#"]'));
  if (links.length && 'IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { if (a.getAttribute('href') === '#' + e.target.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(function (a) { var t = document.querySelector(a.getAttribute('href')); if (t) spy.observe(t); });
  }

  /* copy the e-mail address */
  if (navigator.clipboard) document.querySelectorAll('.copy-btn').forEach(function (b) {
    b.hidden = false;
    b.addEventListener('click', function () {
      navigator.clipboard.writeText(b.getAttribute('data-copy')).then(function () {
        b.textContent = '복사됨'; b.classList.add('done');
        setTimeout(function () { b.textContent = '복사'; b.classList.remove('done'); }, 1400);
      });
    });
  });

})();
