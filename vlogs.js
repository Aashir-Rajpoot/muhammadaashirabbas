/* =========================================================================
   vlogs.js — Mini Vlogs page (vlogs.html)

   Facebook's official Embedded Video Player is an iframe served from
   https://www.facebook.com/plugins/video.php?href=<video URL>. Each card is
   a "click-to-load" facade: nothing from Facebook is requested until the
   visitor presses play, which keeps the page fast and avoids third-party
   cookies on first paint. The "Watch on Facebook" link on every card is plain
   HTML, so it works even if the embed is blocked or the video is not public.

   To add another video, copy one <article class="vl-card"> in vlogs.html and
   change data-video, data-title, the number and the Facebook links.
   ========================================================================= */
(function () {
  'use strict';

  var doc = document;
  doc.documentElement.classList.remove('no-js');

  var cards = Array.prototype.slice.call(doc.querySelectorAll('.vl-card'));

  // keep the hero counter in sync with the number of cards on the page
  Array.prototype.forEach.call(doc.querySelectorAll('[data-vl-count]'), function (el) {
    el.textContent = (cards.length < 10 ? '0' : '') + cards.length;
  });

  var EMBED = 'https://www.facebook.com/plugins/video.php';
  var SLOW_MS = 9000;

  function track(title) {
    try { if (typeof window.gtag === 'function') window.gtag('event', 'mini_vlog_play', { video_title: title }); } catch (e) { /* analytics is optional */ }
  }

  function openPlayer(card) {
    var player = card.querySelector('.vl-player');
    var start = card.querySelector('.vl-start');
    var note = card.querySelector('.vl-fallback');
    var href = card.getAttribute('data-video');
    var title = card.getAttribute('data-title') || 'Mini Vlog';
    if (!player || !href || player.querySelector('iframe')) return;

    var w = Math.max(220, Math.round(player.clientWidth) || 360);
    var h = Math.max(220, Math.round(player.clientHeight) || 640);
    var src = EMBED + '?href=' + encodeURIComponent(href) +
      '&show_text=false&t=0&autoplay=true&width=' + w + '&height=' + h;

    var loading = doc.createElement('div');
    loading.className = 'vl-loading';
    loading.setAttribute('role', 'status');
    loading.innerHTML = '<span>Loading player…</span>';

    var frame = doc.createElement('iframe');
    frame.title = title + ' — Facebook video by Aashir Rajpoot';
    frame.setAttribute('allowfullscreen', '');
    frame.setAttribute('scrolling', 'no');
    frame.setAttribute('allow', 'autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share; fullscreen');
    frame.addEventListener('load', function () { loading.classList.add('is-done'); });

    if (start) start.hidden = true;
    player.appendChild(frame);
    player.appendChild(loading);
    frame.src = src;
    card.classList.add('is-open');
    if (note) {
      note.hidden = false;
      // if the player is slow (or Facebook refuses to render it), make the fallback link more prominent
      window.setTimeout(function () { note.classList.add('is-slow'); }, SLOW_MS);
    }
    try { frame.focus(); } catch (e) { /* focus is a nicety only */ }
    track(title);
  }

  cards.forEach(function (card) {
    var btn = card.querySelector('.vl-start');
    if (btn) btn.addEventListener('click', function () { openPlayer(card); });
  });
})();
