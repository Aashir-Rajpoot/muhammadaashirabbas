// Sand effect: jab koi section khatam ho, left aur right se barabar rait girti hai.
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40';
  document.body.appendChild(canvas);
  var ctx = canvas.getContext('2d');

  var W, H, grains = [], pours = [], running = false, last = 0;

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Theme ka rang logo ke "A" se liya jata hai, is liye daily theme ke sath badalta hai
  function themeColor() {
    var el = document.querySelector('.logo b');
    return el ? getComputedStyle(el).color : '#e5161e';
  }

  function emit(p) {
    var count = W < 700 ? 4 : 9;
    for (var i = 0; i < count; i++) {
      grains.push({
        x: Math.random() * 14,                      // kinare se doori
        y: p.y + Math.random() * 10,
        vx: 20 + Math.random() * (W < 700 ? 60 : 150), // andar ki taraf
        vy: Math.random() * 60,
        size: 1 + Math.random() * 2.2,
        alpha: 0.45 + Math.random() * 0.55,
        life: 1.6 + Math.random() * 0.8,
        color: p.color
      });
    }
  }

  function frame(now) {
    var dt = Math.min((now - last) / 1000, 0.033);
    last = now;
    ctx.clearRect(0, 0, W, H);

    pours = pours.filter(function (p) {
      p.time -= dt;
      emit(p);
      return p.time > 0;
    });

    grains = grains.filter(function (g) {
      g.vy += 700 * dt;           // gravity
      g.vx *= 1 - 1.2 * dt;       // hawa ki rukawat
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.life -= dt;
      if (g.life <= 0 || g.y > H) return false;

      ctx.globalAlpha = g.alpha * Math.min(g.life * 2, 1);
      ctx.fillStyle = g.color;
      ctx.fillRect(g.x, g.y, g.size, g.size);              // left
      ctx.fillRect(W - g.x - g.size, g.y, g.size, g.size); // right (mirror)
      return true;
    });

    running = grains.length > 0 || pours.length > 0;
    if (running) requestAnimationFrame(frame);
  }

  function pour(y) {
    pours = [{ y: Math.max(y - 120, 0), time: 1.1, color: themeColor() }];
    if (!running) {
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    }
  }

  var sections = document.querySelectorAll('main > section');
  var previous = [];

  function check() {
    var line = window.innerHeight * 0.65;
    var hit = null;
    sections.forEach(function (s, i) {
      var bottom = s.getBoundingClientRect().bottom;
      // sirf neeche scroll karte waqt, jab section ka end line cross kare
      if (previous[i] > line && bottom <= line) hit = bottom;
      previous[i] = bottom;
    });
    if (hit !== null) pour(hit);
  }

  resize();
  check();
  window.addEventListener('resize', resize);
  window.addEventListener('scroll', check, { passive: true });
})();
