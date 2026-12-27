// Section khatam hone par: red laser line + menu ke dono taraf matrix code rain
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // ---- yahan se size badlein ----
  var WIDTH = 300;    // chorai (px)
  var TAIL = 16;      // lambai (har dhaar mein kitne 0/1)
  var AMOUNT = 2;     // har frame mein nayi dhaarein (har side)
  var TIME = 2;       // kitne second tak nikalti rahe

  var canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:40';
  document.body.appendChild(canvas);
  var ctx = canvas.getContext('2d');
  var W, H, drops = [], timeLeft = 0, age = 0, target = null, color = '#e5161e', running = false, last = 0;

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = document.documentElement.clientWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function emit() {
    var r = document.querySelector('.nav').getBoundingClientRect();
    var small = W < 700;
    var edge = Math.max(r.left, small ? 50 : 40);
    var spread = Math.min(WIDTH, edge - 8);
    for (var i = 0; i < (small ? 1 : AMOUNT); i++) {
      drops.push({
        x: edge - 6 - Math.random() * spread,
        y: Math.max(r.top, 0) + Math.random() * r.height,
        speed: 320 + Math.random() * 260,
        size: 12 + Math.random() * 6,
        alpha: 0.5 + Math.random() * 0.5
      });
    }
  }

  function frame(now) {
    var dt = Math.min((now - last) / 1000, 0.033);
    last = now; age += dt; timeLeft -= dt;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = ctx.shadowColor = color;

    // laser line: section ke end ke sath chalti hai
    if (age < 1.6) {
      var y = target.getBoundingClientRect().bottom;
      var half = W / 2 * Math.min(age / 0.5, 1);
      ctx.globalAlpha = Math.min((1.6 - age) / 0.5, 1);
      ctx.shadowBlur = 18;
      ctx.fillRect(W / 2 - half, y - 1, half * 2, 2);
      ctx.shadowBlur = 0;
    }

    // matrix rain: left aur right barabar
    if (timeLeft > 0) emit();
    drops = drops.filter(function (d) {
      d.y += d.speed * dt;
      if (d.y - TAIL * d.size > H) return false;
      ctx.font = d.size + 'px monospace';
      for (var k = 0; k < TAIL; k++) {
        var ch = Math.random() < 0.5 ? '0' : '1';
        ctx.globalAlpha = d.alpha * (1 - k / TAIL);
        ctx.fillText(ch, d.x, d.y - k * d.size);
        ctx.fillText(ch, W - d.x - d.size * 0.6, d.y - k * d.size);
      }
      return true;
    });

    running = timeLeft > 0 || age < 1.6 || drops.length > 0;
    if (running) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, W, H);
  }

  function start(section) {
    var el = document.querySelector('.logo b');
    if (el) color = getComputedStyle(el).color;
    target = section; age = 0; timeLeft = TIME;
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
