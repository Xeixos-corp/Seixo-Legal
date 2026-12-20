// Small touches only. Every page reads in full without this file: it adds the
// highlighted contents entry, the FAQ search, and the gentle reveal. Nothing
// here talks to the network.
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // A link to a question (faq.html#id) opens that question.
  function openFromHash() {
    if (!location.hash) return;
    var el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (el && el.tagName === 'DETAILS') { el.open = true; el.scrollIntoView(); }
  }
  window.addEventListener('hashchange', openFromHash);
  openFromHash();

  // FAQ search: hides the questions whose text does not contain every word.
  var search = document.querySelector('.faq-search');
  if (search) {
    var items = Array.prototype.slice.call(document.querySelectorAll('.qa'));
    var empty = document.querySelector('.faq-empty');
    var fold = function (s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
    var texts = items.map(function (d) { return fold(d.textContent); });
    search.addEventListener('input', function () {
      var words = fold(search.value).split(/\s+/).filter(Boolean);
      var shown = 0;
      items.forEach(function (d, i) {
        var hit = words.every(function (w) { return texts[i].indexOf(w) !== -1; });
        d.hidden = !hit;
        if (hit) shown++;
        if (words.length && hit) d.open = true;
      });
      if (empty) empty.style.display = shown ? 'none' : 'block';
    });
  }

  // Contents list: marks the section being read.
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc a'));
  if (tocLinks.length && 'IntersectionObserver' in window) {
    var byId = {};
    tocLinks.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        tocLinks.forEach(function (a) { a.classList.remove('active'); });
        var a = byId[e.target.id];
        if (a) a.classList.add('active');
      });
    }, { rootMargin: '-80px 0px -70% 0px' });
    Object.keys(byId).forEach(function (id) { var h = document.getElementById(id); if (h) obs.observe(h); });
    // On phones the contents box starts folded.
    var box = document.querySelector('.toc details');
    if (box && window.innerWidth > 960) box.open = true;
  }

  // Sections rise in as they arrive.
  if (!reduce && 'IntersectionObserver' in window) {
    var blocks = document.querySelectorAll('.doc > h2, .doc > .qa, .doc > .card, .doc > .contact-box, .doc > video');
    var rev = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rev.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    Array.prototype.forEach.call(blocks, function (b) {
      if (b.getBoundingClientRect().top > window.innerHeight) { b.classList.add('reveal'); rev.observe(b); }
    });
  }
})();
