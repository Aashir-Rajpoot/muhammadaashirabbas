/* theme-red.js — shared by every page: ambient particles, floating nav with Pages menu (sub-pages) and dropdown logic (index). */
(function () {
  'use strict';
  var d = document, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = d.documentElement, mode = root.getAttribute('data-rt');
  var PAGES = [
    ['index.html', 'Home', 'Main portfolio', 'H'],
    ['gallery.html', 'My Gallery', 'Personal photos', 'P'],
    ['aboutus.html', 'About Me', 'Story & background', 'A'],
    ['vlogs.html', 'Mini Vlogs', 'Daily life on Facebook', 'V'],
    ['classic.html', 'Classic / Aashir OS', 'Original interactive homepage', 'C'],
    ['SocialMedia.html', 'Social Media', 'All my profiles', 'S'],
    ['download-app.html', 'Download App', 'Install the web app', 'D'],
    ['Happy Birthday dear.html', 'Happy Birthday', 'A birthday journey', 'B'],
    ['AashirOslogin.html', 'Aashir OS Login', 'Enter the OS desktop', 'O'],
    ['admin.html', 'Admin', 'Private dashboard', '#']
  ];
  var here = decodeURIComponent((location.pathname.split('/').pop() || 'index.html'));
  function enc(h) { return h.replace(/ /g, '%20'); }

  /* ---------- sub-page nav ---------- */
  var NAV_ON = { style: 1, social: 1 };
  if (mode && NAV_ON[mode] && !d.querySelector('.rt-nav, .nav')) {
    var links = PAGES.map(function (p) {
      return '<a href="' + enc(p[0]) + '"' + (p[0] === here ? ' aria-current="page"' : '') + '><i>' + p[3] + '</i><span>' + p[1] + '<small>' + p[2] + '</small></span></a>';
    }).join('');
    var mob = PAGES.map(function (p) { return '<a class="sm" href="' + enc(p[0]) + '">' + p[1] + '</a>'; }).join('');
    var nav = d.createElement('header');
    nav.innerHTML =
      '<nav class="rt-nav" aria-label="Primary"><a class="rt-logo" href="index.html"><b>A</b>ASHIR.RAJPOOT</a>' +
      '<div class="rt-links"><a href="index.html#work">Work</a><a href="index.html#about">About</a><a href="index.html#services">Services</a><a href="index.html#skills">Skills</a><a href="gallery.html">Gallery</a><a href="index.html#contact">Contact</a>' +
      '<div class="nav-pages"><button class="pages-btn" type="button" aria-expanded="false" aria-haspopup="true">Pages<svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M1 3l4 4 4-4"/></svg></button><div class="pages-menu" role="menu">' + links + '</div></div></div>' +
      '<a class="rt-cta" href="index.html#contact">Let’s Talk</a>' +
      '<button class="rt-burger" type="button" aria-expanded="false" aria-label="Open menu"><span></span><span></span><span></span></button></nav>' +
      '<div class="rt-mobile" id="rt-mobile"><h4>Sections</h4><a href="index.html#work">Work</a><a href="index.html#about">About</a><a href="index.html#services">Services</a><a href="index.html#skills">Skills</a><a href="gallery.html">Gallery</a><a href="index.html#contact">Contact</a><h4>All pages</h4>' + mob + '</div>';
    d.body.insertBefore(nav, d.body.firstChild);
    var b = nav.querySelector('.rt-burger'), m = nav.querySelector('.rt-mobile');
    b.addEventListener('click', function () {
      var o = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', o); m.classList.toggle('open', o); b.setAttribute('aria-label', o ? 'Close menu' : 'Open menu');
    });
  }

  /* ---------- Pages dropdown (index + sub-pages) ---------- */
  d.querySelectorAll('.nav-pages').forEach(function (wrap) {
    var btn = wrap.querySelector('.pages-btn');
    function set(o) { btn.setAttribute('aria-expanded', o ? 'true' : 'false'); }
    btn.addEventListener('click', function (e) { e.stopPropagation(); set(btn.getAttribute('aria-expanded') !== 'true'); });
    d.addEventListener('click', function (e) { if (!wrap.contains(e.target)) set(false); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') { set(false); btn.focus(); } });
    wrap.addEventListener('focusout', function (e) { if (!wrap.contains(e.relatedTarget)) set(false); });
  });

  /* ---------- ambient + particles (sub-pages only; index has its own) ---------- */
  if (!mode || mode === 'birthday' || mode === 'os' || mode === 'classic' || reduce || d.getElementById('particles')) return;
  var amb = d.createElement('div'); amb.className = 'rt-ambient'; amb.setAttribute('aria-hidden', 'true'); d.body.insertBefore(amb, d.body.firstChild);
  var c = d.createElement('canvas'); c.className = 'rt-particles'; c.setAttribute('aria-hidden', 'true'); d.body.insertBefore(c, d.body.firstChild);
  var x = c.getContext('2d'), W, H, dpr = Math.min(devicePixelRatio || 1, 2), P = [], run = true;
  var N = innerWidth < 800 ? 20 : 48;
  function size() { W = c.width = innerWidth * dpr; H = c.height = innerHeight * dpr; }
  function mk() { return { x: Math.random() * W, y: Math.random() * H, r: (2 + Math.random() * 8) * dpr, vx: (Math.random() - .5) * .18 * dpr, vy: (-.05 - Math.random() * .22) * dpr, a: .15 + Math.random() * .5, p: Math.random() * 6.28 }; }
  size(); for (var i = 0; i < N; i++) P.push(mk());
  addEventListener('resize', size);
  d.addEventListener('visibilitychange', function () { run = !d.hidden; if (run) tick(); });
  function tick() {
    if (!run) return; x.clearRect(0, 0, W, H);
    P.forEach(function (q) {
      q.x += q.vx; q.y += q.vy; q.p += .012;
      if (q.y < -20) { q.y = H + 20; q.x = Math.random() * W; } if (q.x < -20) q.x = W + 20; if (q.x > W + 20) q.x = -20;
      var al = q.a * (.65 + .35 * Math.sin(q.p)), g = x.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.r);
      g.addColorStop(0, 'rgba(255,42,42,' + al + ')'); g.addColorStop(1, 'rgba(229,22,30,0)');
      x.fillStyle = g; x.beginPath(); x.arc(q.x, q.y, q.r, 0, 6.283); x.fill();
    });
    requestAnimationFrame(tick);
  }
  tick();
})();
