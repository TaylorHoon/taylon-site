/* 테일온 마우스 반응 효과 — 데스크톱(마우스) 전용, 움직임 줄이기 설정 존중 */
(function(){
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var root = document.documentElement;
  function $(s, c){ return (c||document).querySelector(s); }
  function $$(s, c){ return Array.prototype.slice.call((c||document).querySelectorAll(s)); }
  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }

  // 1) 스크롤 진행 막대 (모든 기기)
  var bar = document.createElement('div'); bar.className = 'progress'; document.body.appendChild(bar);
  function onScroll(){
    var h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (h > 0 ? scrollY / h : 0) + ')';
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  if (reduce) return;

  // 2) 제목 글자 해독 효과 (모든 기기)
  var pool = '가나다라마바사아자차카타파하기억소리사진앱만듭니다0123456789#$%&@';
  $$('.hero h1 .line').forEach(function(line, li){
    var text = line.textContent; line.textContent = '';
    var spans = text.split('').map(function(ch){
      var s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; line.appendChild(s); return { el: s, ch: ch };
    });
    spans.forEach(function(o, i){
      if (o.ch === ' ') return;
      var start = 250 + li * 260 + i * 45, end = start + 420, t0 = performance.now();
      o.el.classList.add('scr');
      (function tick(now){
        var t = now - t0;
        if (t < end) {
          if (t > start - 200) o.el.textContent = pool[(Math.random() * pool.length) | 0];
          requestAnimationFrame(tick);
        } else { o.el.textContent = o.ch; o.el.classList.remove('scr'); }
      })(t0);
    });
  });

  // 3) 섹션 라벨 타이핑 (// apps 등)
  if ('IntersectionObserver' in window) {
    var lio = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if (!e.isIntersecting) return; lio.unobserve(e.target);
        var el = e.target, full = el.getAttribute('data-full'), k = 0;
        (function type(){ el.textContent = full.slice(0, k++) + (k <= full.length ? '▍' : ''); if (k <= full.length + 1) setTimeout(type, 45); })();
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    $$('.sec-label').forEach(function(el){ el.setAttribute('data-full', el.textContent); el.textContent = '\u00a0'; lio.observe(el); });
  }

  if (!fine) return;
  root.classList.add('fx');

  // 4) 커서: 초록 점 + 따라오는 링
  var dot = document.createElement('div'), ring = document.createElement('div');
  dot.className = 'cur-dot'; ring.className = 'cur-ring';
  document.body.appendChild(ring); document.body.appendChild(dot);
  var mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my, seen = false;
  addEventListener('mousemove', function(e){
    mx = e.clientX; my = e.clientY;
    if (!seen) { seen = true; rx = mx; ry = my; root.classList.add('cur-on'); }
  }, { passive: true });
  document.addEventListener('mouseleave', function(){ root.classList.remove('cur-on'); seen = false; });
  document.addEventListener('mouseover', function(e){
    var t = e.target.closest('a,button,.stack span');
    ring.classList.toggle('hot', !!t);
    ring.classList.toggle('ext', !!(t && t.target === '_blank'));
  });
  addEventListener('mousedown', function(){ ring.classList.add('down'); });
  addEventListener('mouseup', function(){ ring.classList.remove('down'); });

  // 5) 클릭하면 퍼지는 파동
  addEventListener('click', function(e){
    var w = document.createElement('i'); w.className = 'ripple';
    w.style.left = e.clientX + 'px'; w.style.top = e.clientY + 'px';
    document.body.appendChild(w); setTimeout(function(){ w.remove(); }, 700);
  });

  // 6) 첫 화면: 커서 주변 격자가 빛나고, 터미널이 마우스 쪽으로 기울어짐
  var hero = $('.hero'), term = $('.term');
  setTimeout(function(){ if (term) term.classList.add('live'); }, 1200);
  if (hero) hero.addEventListener('mousemove', function(e){
    var r = hero.getBoundingClientRect();
    hero.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    hero.style.setProperty('--my', (e.clientY - r.top) + 'px');
    if (term) {
      var tr = term.getBoundingClientRect();
      var dx = (e.clientX - (tr.left + tr.width / 2)) / r.width, dy = (e.clientY - (tr.top + tr.height / 2)) / r.height;
      term.style.setProperty('--ry', clamp(dx * 16, -9, 9).toFixed(2) + 'deg');
      term.style.setProperty('--rx', clamp(-dy * 16, -9, 9).toFixed(2) + 'deg');
      term.style.setProperty('--gx', ((e.clientX - tr.left) / tr.width * 100).toFixed(1) + '%');
      term.style.setProperty('--gy', ((e.clientY - tr.top) / tr.height * 100).toFixed(1) + '%');
    }
  });
  if (hero) hero.addEventListener('mouseleave', function(){
    if (term) { term.style.setProperty('--rx', '0deg'); term.style.setProperty('--ry', '0deg'); }
  });


  // 6-1) 첫 화면: 커서를 따라 흩날리는 빛 입자
  if (hero) {
    var cv = document.createElement('canvas'); cv.className = 'trail'; hero.insertBefore(cv, hero.firstChild);
    var cx = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2), parts = [], lx = null, ly = null, running = false;
    function size(){ cv.width = hero.clientWidth * dpr; cv.height = hero.clientHeight * dpr; }
    size(); addEventListener('resize', size);
    var cols = ['124,242,156', '108,184,255', '232,234,239'];
    hero.addEventListener('mousemove', function(e){
      var r = hero.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      var dist = lx === null ? 0 : Math.hypot(x - lx, y - ly), n = Math.min(4, 1 + (dist / 14) | 0);
      for (var i = 0; i < n && parts.length < 160; i++) {
        var a = Math.random() * Math.PI * 2, sp = 0.2 + Math.random() * 0.9;
        parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.25, life: 1, s: 1 + Math.random() * 2.2, c: cols[Math.random() < .7 ? 0 : (Math.random() < .5 ? 1 : 2)] });
      }
      lx = x; ly = y;
      if (!running) { running = true; requestAnimationFrame(draw); }
    });
    hero.addEventListener('mouseleave', function(){ lx = ly = null; });
    function draw(){
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
      cx.globalCompositeOperation = 'lighter';
      for (var i = parts.length - 1; i >= 0; i--) {
        var q = parts[i]; q.x += q.vx; q.y += q.vy; q.vy += 0.004; q.vx *= 0.985; q.life -= 0.016;
        if (q.life <= 0) { parts.splice(i, 1); continue; }
        cx.fillStyle = 'rgba(' + q.c + ',' + (q.life * 0.85).toFixed(3) + ')';
        cx.beginPath(); cx.arc(q.x, q.y, q.s * q.life + 0.3, 0, 6.283); cx.fill();
      }
      if (parts.length) requestAnimationFrame(draw); else { running = false; cx.clearRect(0, 0, cv.width, cv.height); }
    }
  }

  // 7) 자석 버튼: 커서 쪽으로 살짝 끌려옴
  $$('.btn, nav a, .logo, .go, .stack span, footer .links a').forEach(function(el){
    var power = el.classList.contains('btn') ? 0.35 : 0.22;
    el.classList.add('mag');
    el.addEventListener('mousemove', function(e){
      var r = el.getBoundingClientRect();
      el.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * power).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * power).toFixed(1) + 'px)';
    });
    el.addEventListener('mouseleave', function(){ el.style.transform = ''; });
  });

  // 8) 앱 카드: 3D 기울기 + 빛 반사, 소로키 파형은 커서에 반응, 리샷 사진은 커서를 따라 움직임
  $$('.app').forEach(function(card){
    var bars = $$('.wave rect', card), cover = $('.cover', card);
    var then = $('.pola.then', card), now = $('.pola.now', card);
    card.addEventListener('mousemove', function(e){
      var r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.classList.add('tilt');
      card.style.setProperty('--ry', ((px - .5) * 10).toFixed(2) + 'deg');
      card.style.setProperty('--rx', ((.5 - py) * 8).toFixed(2) + 'deg');
      card.style.setProperty('--x', (px * 100).toFixed(1) + '%');
      card.style.setProperty('--y', (py * 100).toFixed(1) + '%');
      if (bars.length && card.classList.contains('in')) {
        var cr = cover.getBoundingClientRect(), wr = bars[0].ownerSVGElement.getBoundingClientRect();
        var fx = (e.clientX - wr.left) / wr.width, near = e.clientY < cr.bottom;
        bars.forEach(function(b, i){
          var d = Math.abs(i / (bars.length - 1) - fx);
          var s = near ? 1 + 0.9 * Math.exp(-d * d * 60) : 1;
          b.style.transitionDelay = '0ms'; b.style.transform = 'scaleY(' + s.toFixed(3) + ')';
        });
      }
      if (then && now && card.classList.contains('in')) {
        var ox = (px - .5) * 24, oy = (py - .5) * 16;
        then.style.transform = 'translate(' + (-82 - ox * .6).toFixed(1) + 'px,' + (-oy * .6).toFixed(1) + 'px) rotate(' + (-8 - ox * .1).toFixed(2) + 'deg)';
        now.style.transform = 'translate(' + (82 + ox).toFixed(1) + 'px,' + (oy).toFixed(1) + 'px) rotate(' + (5 + ox * .12).toFixed(2) + 'deg)';
      }
    });
    card.addEventListener('mouseleave', function(){
      card.classList.remove('tilt');
      card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg');
      bars.forEach(function(b){ b.style.transform = ''; });
      if (then) then.style.transform = ''; if (now) now.style.transform = '';
    });
  });

  // 9) 소개 상자: 커서를 따라 테두리에 빛이 흐름
  var grid = $('.grid3');
  if (grid) grid.addEventListener('mousemove', function(e){
    $$('.box', grid).forEach(function(b){
      var r = b.getBoundingClientRect();
      b.style.setProperty('--x', (e.clientX - r.left) + 'px');
      b.style.setProperty('--y', (e.clientY - r.top) + 'px');
    });
  });

  // 커서 애니메이션 루프
  (function loop(){
    rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
    dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
    ring.style.transform = 'translate(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px)';
    requestAnimationFrame(loop);
  })();
})();
