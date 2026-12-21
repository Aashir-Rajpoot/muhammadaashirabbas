/* =========================================================================
   AASHIR RAJPOOT — portfolio engine (vanilla JS, no dependencies)
   Preloader · particles · hero exit · pinned/scrubbed gallery · reveals
   counters · skill bars · marquee · nav · FAQ · contact form
   ========================================================================= */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };
  var easeInOut = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var desktopMQ = window.matchMedia('(min-width: 901px)');
  var body = document.body;

  /* ------------------------------------------------------------ PRELOADER */
  function runPreloader() {
    var pre = $('#preloader');
    var num = $('#pl-num');
    function finish() {
      body.classList.remove('is-loading');
      body.classList.add('is-ready');
      if (pre) { pre.classList.add('is-done'); }
      kickoff();
    }
    if (!pre || reduce.matches) { finish(); return; }

    var dur = 1500, t0 = null;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = clamp((ts - t0) / dur, 0, 1);
      var v = Math.round(easeOut(p) * 100);
      if (num) num.textContent = v;
      if (p < 1) { requestAnimationFrame(step); return; }
      pre.classList.add('is-line');                       // thin red line
      setTimeout(function () {
        pre.classList.add('is-open');                     // split-wipe to the hero
        body.classList.remove('is-loading');
        body.classList.add('is-ready');
        kickoff();
        setTimeout(function () { pre.classList.add('is-done'); }, 800);
      }, 460);
    }
    requestAnimationFrame(step);
  }

  /* ------------------------------------------------------------ PARTICLES */
  function particles() {
    var cv = $('#particles');
    if (!cv || reduce.matches) return;
    var ctx = cv.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, list = [], running = true;
    var count = window.innerWidth < 760 ? 20 : 52;

    function size() {
      W = window.innerWidth; H = window.innerHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function make(init) {
      return {
        x: Math.random() * W, y: init ? Math.random() * H : H + 20,
        r: 1.5 + Math.random() * 4.5, vy: -(.08 + Math.random() * .3), vx: (Math.random() - .5) * .18,
        a: .15 + Math.random() * .5, ph: Math.random() * 6.28, sp: .004 + Math.random() * .01
      };
    }
    size();
    for (var i = 0; i < count; i++) list.push(make(true));
    window.addEventListener('resize', size);
    document.addEventListener('visibilitychange', function () {
      running = !document.hidden; if (running) requestAnimationFrame(tick);
    });
    function tick() {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < list.length; i++) {
        var p = list[i];
        p.x += p.vx; p.y += p.vy; p.ph += p.sp;
        if (p.y < -20 || p.x < -20 || p.x > W + 20) { list[i] = make(false); continue; }
        var a = p.a * (.6 + .4 * Math.sin(p.ph * 40));
        var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.6);
        g.addColorStop(0, 'rgba(255,42,42,' + a + ')');
        g.addColorStop(.45, 'rgba(229,22,30,' + a * .45 + ')');
        g.addColorStop(1, 'rgba(229,22,30,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 2.6, 0, 6.2832); ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------ REVEALS */
  var io;
  function reveals() {
    var els = $$('[data-reveal]');
    if (!('IntersectionObserver' in window) || reduce.matches) {
      els.forEach(function (e) { e.classList.add('in'); });
      $$('.bar').forEach(function (e) { e.classList.add('in'); });
      return;
    }
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: .15, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ------------------------------------------------------------ COUNTERS */
  function counters() {
    var els = $$('[data-count]');
    function run(el) {
      var to = parseFloat(el.getAttribute('data-count')), suf = el.getAttribute('data-suffix') || '';
      if (reduce.matches) { el.textContent = to + suf; return; }
      var t0 = null, dur = 1200;
      (function step(ts) {
        if (t0 === null) t0 = ts;
        var p = clamp((ts - t0) / dur, 0, 1);
        el.textContent = Math.round(easeOut(p) * to) + suf;
        if (p < 1) requestAnimationFrame(step);
      })(performance.now());
    }
    if (!('IntersectionObserver' in window)) { els.forEach(run); return; }
    var o = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { run(e.target); o.unobserve(e.target); } });
    }, { threshold: .6 });
    els.forEach(function (e) { o.observe(e); });
  }

  /* ------------------------------------------------------------ SCROLL-DRIVEN: hero exit + pinned gallery */
  var hero = $('.hero-panel'), work = $('#work'), tiles = $$('.tile'), ticking = false;

  // deterministic "fly-in" starting poses per tile: [dx(vw), dy(vh), scale, rotate(deg), rotY(deg), start]
  var seeds = [
    [-.55, -.35, .12, -22, 28, .10], [-.18, -.62, .10, 14, -18, .15], [.52, -.40, .13, 20, -26, .20],
    [-.62, .05, .11, -14, 30, .13], [0, 0, .08, 0, 0, 0],
    [.62, .12, .12, 18, -30, .18], [-.48, .55, .10, 16, 22, .24], [.08, .66, .12, -12, -14, .28], [.55, .48, .11, -20, -24, .26], [.20, .62, .11, 18, 24, .22]
  ];
  var FEATURE = 2;

  function frame() {
    ticking = false;
    var sy = window.scrollY || window.pageYOffset, vh = window.innerHeight, vw = window.innerWidth;

    // hero exits upward and fades as the page scrolls into the stats panel
    if (hero) {
      var hp = clamp(sy / (vh * .9), 0, 1);
      hero.style.transform = 'translate3d(0,' + (-hp * 7) + '%,0) scale(' + (1 - hp * .05) + ')';
      hero.style.opacity = String(1 - hp * .65);
    }

    // pinned + scrubbed gallery
    if (work && desktopMQ.matches && !reduce.matches && tiles.length) {
      var rect = work.getBoundingClientRect();
      var total = work.offsetHeight - vh;
      var p = clamp(-rect.top / total, 0, 1);
      for (var i = 0; i < tiles.length; i++) {
        var s = seeds[i % seeds.length], t = tiles[i], e, sc, op, tz = 0, z = 10;
        if (i === FEATURE) {
          // featured tile: flies in, enlarges to centre, then settles back into the grid
          var a = easeOut(clamp(p / .26, 0, 1));
          var b = easeInOut(clamp((p - .46) / .36, 0, 1));
          sc = lerp(.08, 2.15, a);
          sc = lerp(sc, 1, b);
          op = clamp(p / .1, 0, 1);
          z = 20;
          t.style.transform = 'translate3d(0,' + ((1 - b) * (t.offsetHeight / 2 + 7)) + 'px,0) scale(' + sc + ')';
          t.style.opacity = op;
          t.style.zIndex = z;
          continue;
        }
        e = easeOut(clamp((p - (.12 + s[5])) / .5, 0, 1));
        sc = lerp(s[2], 1, e);
        op = clamp(e * 2.2, 0, 1);
        t.style.transform = 'translate3d(' + (s[0] * vw * (1 - e)) + 'px,' + (s[1] * vh * (1 - e)) + 'px,' + (-300 * (1 - e)) + 'px) rotate(' + (s[3] * (1 - e)) + 'deg) rotateY(' + (s[4] * (1 - e)) + 'deg) scale(' + sc + ')';
        t.style.opacity = op;
        t.style.zIndex = 10;
      }
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

  function resetTiles() {
    tiles.forEach(function (t) { t.style.transform = ''; t.style.opacity = ''; t.style.zIndex = ''; });
  }
  function bindScroll() {
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', function () {
      if (!desktopMQ.matches || reduce.matches) resetTiles();
      onScroll();
    });
    onScroll();
  }

  /* ------------------------------------------------------------ MARQUEE */
  function marquee() {
    $$('.mq-track').forEach(function (track) {
      var clone = track.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      $$('a,button', clone).forEach(function (n) { n.tabIndex = -1; });
      track.parentNode.appendChild(clone);
    });
  }

  /* ------------------------------------------------------------ NAV */
  function nav() {
    var burger = $('.nav-burger'), menu = $('#mobile-menu');
    function setMenu(open) {
      if (!burger || !menu) return;
      menu.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      body.style.overflow = open ? 'hidden' : '';
    }
    if (burger) burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
    if (menu) $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', function () { if (desktopMQ.matches) setMenu(false); });

    // active link while scrolling
    var links = $$('.nav-links a');
    if (!('IntersectionObserver' in window)) return;
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var so = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (e.isIntersecting && map[e.target.id]) {
          links.forEach(function (l) { l.classList.remove('is-active'); });
          map[e.target.id].classList.add('is-active');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) so.observe(s); });
  }

  /* ------------------------------------------------------------ FAQ accordion */
  function faq() {
    var items = $$('.faq-item');
    items.forEach(function (item) {
      var btn = $('.faq-question', item);
      if (!btn) return;
      btn.addEventListener('click', function () {
        var open = !item.classList.contains('open');
        items.forEach(function (o) {
          o.classList.remove('open');
          var b = $('.faq-question', o); if (b) b.setAttribute('aria-expanded', 'false');
        });
        if (open) { item.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
      });
    });
  }

  /* ------------------------------------------------------------ SERVICES → contact prefill */
  function services() {
    $$('[data-service]').forEach(function (a) {
      a.addEventListener('click', function () {
        var msg = $('#f-msg');
        if (msg && !msg.value.trim()) msg.value = 'Hi Aashir, I\u2019m interested in: ' + a.getAttribute('data-service') + '.\n\n';
      });
    });
  }

  /* ------------------------------------------------------------ CONTACT FORM (opens the visitor's mail app — no backend needed) */
  function form() {
    var f = $('#contact-form'); if (!f) return;
    var out = $('#form-msg');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#f-name').value.trim(), mail = $('#f-mail').value.trim(), msg = $('#f-msg').value.trim();
      if (!name || !mail || !msg) { out.className = 'form-msg err'; out.textContent = 'Please fill in your name, email and message.'; return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { out.className = 'form-msg err'; out.textContent = 'That email address doesn\u2019t look right.'; return; }
      var to = f.getAttribute('data-to');
      var subject = 'Portfolio enquiry from ' + name;
      var text = msg + '\n\n\u2014 ' + name + ' (' + mail + ')';
      out.className = 'form-msg';
      out.textContent = 'Opening your email app\u2026 if nothing opens, write to ' + to + ' directly.';
      window.location.href = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text);
    });
  }

  /* ------------------------------------------------------------ misc */
  function year() { var y = $('#year'); if (y) y.textContent = new Date().getFullYear(); }

  var started = false;
  function kickoff() {
    if (started) return; started = true;
    reveals(); counters();
  }

  function init() {
    year(); marquee(); nav(); faq(); services(); form(); particles(); bindScroll();
    runPreloader();
    // hard safety net: never leave a visitor stuck behind the loader
    setTimeout(function () { if (!started) { var p = $('#preloader'); if (p) p.classList.add('is-done'); body.classList.remove('is-loading'); body.classList.add('is-ready'); kickoff(); } }, 6000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
