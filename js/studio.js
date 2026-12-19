(function(){
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hero = document.querySelector('.hero');

  // 소로키 파형: 한 번만 그려지는 막대
  var wave = document.querySelector('.soroki .wave');
  if (wave) {
    var n = 40, w = 240 / n, ns = 'http://www.w3.org/2000/svg';
    for (var i = 0; i < n; i++) {
      var t = i / (n - 1);
      var h = 10 + 62 * Math.abs(Math.sin(i * 0.9) * Math.sin(i * 0.23 + 0.6)) * (0.35 + 0.65 * Math.sin(Math.PI * t));
      var r = document.createElementNS(ns, 'rect');
      r.setAttribute('x', (i * w + w * 0.2).toFixed(2));
      r.setAttribute('width', (w * 0.6).toFixed(2));
      r.setAttribute('y', (40 - h / 2).toFixed(2));
      r.setAttribute('height', h.toFixed(2));
      r.setAttribute('rx', (w * 0.3).toFixed(2));
      if (t > 0.72) r.setAttribute('class', 'dim');
      r.style.transitionDelay = (i * 22) + 'ms';
      wave.appendChild(r);
    }
  }

  // 스크롤하면 한 번 나타나기
  var items = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function(el){ el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    items.forEach(function(el){ io.observe(el); });
  }

  // 터미널: 명령어를 한 글자씩 입력
  var rows = Array.prototype.slice.call(document.querySelectorAll('#term .row'));
  function start(){
    if (hero) hero.classList.add('ready');
    if (reduce || !rows.length) return;
    rows.forEach(function(r){ r.classList.add('wait'); });
    var i = 0;
    function next(){
      if (i >= rows.length) return;
      var row = rows[i++], cmd = row.querySelector('.cmd');
      row.classList.remove('wait');
      if (cmd) {
        var text = cmd.getAttribute('data-type'), k = 0;
        cmd.textContent = '';
        (function type(){
          if (k <= text.length) { cmd.textContent = text.slice(0, k++); setTimeout(type, 70); }
          else setTimeout(next, 260);
        })();
      } else setTimeout(next, 140);
    }
    setTimeout(next, 700);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
