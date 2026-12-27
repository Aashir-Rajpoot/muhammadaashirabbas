// 6 effects: har page load par ek. Pehle 6 refresh mein 6 alag, phir naya random order.
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var NAMES = ['sand', 'embers', 'glass', 'laser', 'matrix', 'lightning'];

  function pick() {
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem('fx-bag')) || {}; } catch (e) {}
    var bag = (saved.bag || []).filter(function (n) { return NAMES.indexOf(n) > -1; });
    if (!bag.length) {
      bag = NAMES.slice();
      for (var i = bag.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1)), t = bag[i];
        bag[i] = bag[j]; bag[j] = t;
      }
      // naya round pichle wale effect se shuru na ho
      if (bag[bag.length - 1] === saved.last) bag.unshift(bag.pop());
    }
    var name = bag.pop();
    try { localStorage.setItem('fx-bag', JSON.stringify({ bag: bag, last: name })); }
    catch (e) { name = NAMES[Math.floor(Math.random() * NAMES.length)]; }
    return name;
  }

  var effect = pick();
  var canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:40';
  document.body.appendChild(canvas);
  var ctx = canvas.getContext('2d');
  var W, H, parts = [], timeLeft = 0, age = 0, target = null, color = '#e5161e', running = false, last = 0;

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = document.documentElement.clientWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  // menu bar ke left side ki jagah; right side mirror se banta hai
  function origin() {
    var r = document.querySelector('.nav').getBoundingClientRect();
    var edge = Math.max(r.left, 40);
    return { edge: edge, spread: Math.min(140, edge - 4), top: Math.max(r.top, 0), h: r.height };
  }

  function emit() {
    var o = origin(), small = W < 700;
    var count = { sand: 24, embers: 5, glass: 2, matrix: 1 }[effect] || 0;
    if (small) count = Math.ceil(count / 2);
    for (var i = 0; i < count; i++) {
      var p = {
        x: o.edge - 6 - Math.random() * o.spread,
        y: o.top + Math.random() * o.h,
        vx: -rand(0, 25), vy: rand(0, 120), g: 500,
        size: rand(1.2, 3.6), alpha: rand(0.5, 1), life: rand(2.2, 2.8),
        rot: rand(0, 6), spin: rand(-5, 5)
      };
      if (effect === 'embers') { p.g = 110; p.size = rand(1.5, 3.5); p.vx = rand(-35, 15); p.life = rand(1.8, 3); }
      if (effect === 'glass') { p.size = rand(5, 13); p.g = 420; }
      if (effect === 'matrix') { p.g = 0; p.vy = rand(260, 480); p.size = rand(12, 17); p.life = 3; }
      parts.push(p);
    }
  }

  function draw(p, x, dir) {
    if (effect === 'sand') {
      ctx.fillRect(x, p.y, p.size, p.size);
    } else if (effect === 'embers') {
      ctx.beginPath(); ctx.arc(x, p.y, p.size * (0.8 + Math.random() * 0.4), 0, 7);
      ctx.shadowBlur = 12; ctx.fill(); ctx.shadowBlur = 0;
    } else if (effect === 'glass') {
      ctx.save(); ctx.translate(x, p.y); ctx.scale(dir, 1); ctx.rotate(p.rot);
      ctx.beginPath(); ctx.moveTo(0, -p.size); ctx.lineTo(p.size * 0.7, p.size * 0.6);
      ctx.lineTo(-p.size * 0.4, p.size * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    } else {
      ctx.font = p.size + 'px monospace';
      for (var k = 0; k < 6; k++) {
        ctx.globalAlpha = p.alpha * (1 - k / 6) * Math.min(p.life, 1);
        ctx.fillText(Math.random() < 0.5 ? '0' : '1', x, p.y - k * p.size);
      }
    }
  }

  function laser() {
    var y = target.getBoundingClientRect().bottom;
    var half = W / 2 * Math.min(age / 0.5, 1);
    ctx.globalAlpha = Math.min(timeLeft / 0.5, 1);
    ctx.shadowBlur = 18;
    ctx.fillRect(W / 2 - half, y - 1, half * 2, 2);
    ctx.shadowBlur = 0;
  }

  // ek hi narm chamak, tez flashing nahi
  function lightning() {
    var o = origin(), pts = [], x = o.edge - 10;
    for (var y = o.top; y < H * 0.85; y += 34) {
      pts.push([x, y]);
      x = Math.max(4, Math.min(o.edge - 4, x + rand(-30, 26)));
    }
    parts = [{ pts: pts }];
  }

  function drawLightning() {
    ctx.globalAlpha = Math.max(timeLeft / 0.8, 0);
    ctx.lineWidth = 2.5; ctx.shadowBlur = 20;
    [false, true].forEach(function (mirror) {
      ctx.beginPath();
      parts[0].pts.forEach(function (q) { ctx.lineTo(mirror ? W - q[0] : q[0], q[1]); });
      ctx.stroke();
    });
    ctx.shadowBlur = 0;
  }

  function frame(now) {
    var dt = Math.min((now - last) / 1000, 0.033);
    last = now; age += dt; timeLeft -= dt;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = ctx.strokeStyle = ctx.shadowColor = color;
    ctx.lineWidth = 1;

    if (effect === 'laser') {
      if (timeLeft > 0) laser();
    } else if (effect === 'lightning') {
      if (timeLeft > 0) drawLightning(); else parts = [];
    } else {
      if (timeLeft > 0) emit();
      parts = parts.filter(function (p) {
        p.vy += p.g * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.rot += p.spin * dt; p.life -= dt;
        if (p.life <= 0 || p.y > H + 100) return false;
        ctx.globalAlpha = p.alpha * Math.min(p.life * 2, 1);
        draw(p, p.x, 1);
        ctx.globalAlpha = p.alpha * Math.min(p.life * 2, 1);
        draw(p, W - p.x, -1);
        return true;
      });
    }

    running = timeLeft > 0 || parts.length > 0;
    if (running) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, W, H);
  }

  function start(section) {
    var el = document.querySelector('.logo b');
    if (el) color = getComputedStyle(el).color;
    target = section; age = 0;
    timeLeft = { laser: 1.3, lightning: 0.8 }[effect] || 1.4;
    if (effect === 'lightning') lightning();
    if (!running) {
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    }
  }

  var sections = document.querySelectorAll('main > section');
  var previous = [];

  function check() {
    var line = window.innerHeight * 0.65, hit = null;
    sections.forEach(function (s, i) {
      var bottom = s.getBoundingClientRect().bottom;
      if (previous[i] > line && bottom <= line) hit = s;
      previous[i] = bottom;
    });
    if (hit) start(hit);
  }

  resize();
  check();
  window.addEventListener('resize', resize);
  window.addEventListener('scroll', check, { passive: true });
})();
