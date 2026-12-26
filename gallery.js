(function () {
  var box = document.querySelector('.gal-box'), section = document.getElementById('gallery');
  if (!box || !section || !box.showModal) return;
  var items = Array.prototype.slice.call(section.querySelectorAll('.gal-item'));
  var current = 0, opener = null;
  var q = function (s) { return box.querySelector(s); };
  function live() { return items.filter(function (li) { return !li.hidden; }); }
  function fail(li) {
    li.hidden = true;
    section.querySelector('.gal-empty').hidden = live().length > 0;
  }
  function show(i) {
    var list = live();
    current = (i + list.length) % list.length;
    var li = list[current], img = li.querySelector('img'), src = img.getAttribute('src');
    q('.gal-big').src = src;
    q('.gal-big').alt = img.alt;
    q('#gal-box-title').textContent = li.querySelector('figcaption h2, figcaption h3').textContent;
    q('.gal-desc').textContent = li.querySelector('p').textContent;
    q('.gal-dl').href = src;
    q('.gal-dl').setAttribute('download', src.split('/').pop());
    q('.gal-fb').href = li.querySelector('.gal-open').dataset.fb;
  }
  items.forEach(function (li) {
    var img = li.querySelector('img'), btn = li.querySelector('.gal-open');
    img.addEventListener('error', function () { fail(li); });
    if (img.complete && !img.naturalWidth && img.loading !== 'lazy') fail(li);
    btn.addEventListener('click', function () {
      opener = btn;
      show(live().indexOf(li));
      box.showModal();
      document.body.style.overflow = 'hidden';
    });
  });
  q('.gal-close').addEventListener('click', function () { box.close(); });
  q('.gal-prev').addEventListener('click', function () { show(current - 1); });
  q('.gal-next').addEventListener('click', function () { show(current + 1); });
  box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
  box.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(current - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); show(current + 1); }
  });
  box.addEventListener('close', function () {
    document.body.style.overflow = '';
    if (opener) opener.focus();
  });
})();
