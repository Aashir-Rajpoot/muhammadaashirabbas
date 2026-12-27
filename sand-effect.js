// Sand effect: jab koi section khatam ho, left aur right se barabar rait girti hai.
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:40';
  document.body.appendChild(canvas);
  var ctx = canvas.getContext('2d');

  var W, H, grains = [], pours = [], running = false, last = 0;

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = document.documentElement.clientWidth; // scrollbar ke baghair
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

  // Rait menu bar ke dono taraf se nikalti hai
  function emit(p) {
    var nav = document.querySelector('.nav').getBoundingClientRect();
    var edge = Math.max(nav.left, 40);             // mobile par screen ke andar rahe
    var spread = Math.min(140, edge - 4);          // rait ki dhaar ki chorai
    var count = W < 700 ? 10 : 24;                 // miqdar

    for (var i = 0; i < count; i++) {
      grains.push({
        x: edge - 6 - Math.random() * spread,
        y: Math.max(nav.top, 0) + Math.random() * nav.height,
        vx: -Math.random() * 25,                   // halka sa bahar ki taraf
        vy: Math.random() * 120,
        size: 1.2 + Math.random() * 2.4,
        alpha: 0.5 + Math.random() * 0.5,
        life: 2.2 + Math.random() * 0.6,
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

  function pour() {
    pours = [{ time: 1.4, color: themeColor() }];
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
    var hit = false;
    sections.forEach(function (s, i) {
      var bottom = s.getBoundingClientRect().bottom;
      // sirf neeche scroll karte waqt, jab section ka end line cross kare
      if (previous[i] > line && bottom <= line) hit = true;
      previous[i] = bottom;
    });
    if (hit) pour();
  }

  resize();
  check();
  window.addEventListener('resize', resize);
  window.addEventListener('scroll', check, { passive: true });
})();
