/* Rams Nation — small progressive enhancements. Everything works without this file. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };

  /* ---- mobile menu ---- */
  var btn = d.querySelector('.menu-btn'), nav = d.getElementById('nav');
  function setMenu(open) {
    root.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.querySelector('span').textContent = open ? 'Close' : 'Menu';
  }
  if (btn && nav) {
    btn.addEventListener('click', function () { setMenu(!root.classList.contains('menu-open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); btn.focus(); } });
    window.addEventListener('resize', function () { if (window.innerWidth >= 900) setMenu(false); });
  }

  /* ---- scroll reveal (hidden state only exists under html.js) ---- */
  var rv = $('.rv');
  function showAll() { rv.forEach(function (el) { el.classList.add('in'); }); }
  if (reduce || !('IntersectionObserver' in window)) showAll();
  else {
    var ro = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    rv.forEach(function (el) { ro.observe(el); });
    /* safety net: anything already above the fold line after load gets shown */
    window.addEventListener('load', function () {
      setTimeout(function () {
        rv.forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in'); });
      }, 600);
    });
  }

  /* ---- videos: play only while on screen; never autoplay under reduced motion ---- */
  var vids = $('video');
  vids.forEach(function (v) { v.muted = true; });
  if (reduce) {
    vids.forEach(function (v) { v.removeAttribute('autoplay'); v.pause(); v.setAttribute('controls', ''); });
  } else if ('IntersectionObserver' in window) {
    var vo = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) {
          v.removeAttribute('controls');
          var p = v.play();
          if (p && p.catch) p.catch(function () { v.setAttribute('controls', ''); });
        } else if (!v.paused) v.pause();
      });
    }, { threshold: 0.35 });
    vids.forEach(function (v) { vo.observe(v); });
  }

  /* ---- registration windows: status is computed from today's date ---- */
  var WIN = {
    lacrosse:   { name: 'Lacrosse',    from: [11, 1],  to: [2, 15],  approx: 'early November', close: 'Feb 15' },
    spirit:     { name: 'Spirit Team', from: [4, 1],   to: [5, 31],  open: 'Apr 1',  close: 'May 31' },
    football:   { name: 'Football',    from: [5, 1],   to: [7, 15],  open: 'May 1',  close: 'Jul 15' },
    basketball: { name: 'Basketball',  from: [8, 15],  to: [10, 10], open: 'Aug 15', close: 'Oct 10' }
  };
  var now = new Date(), key = function (m, dd) { return m * 100 + dd; }, today = key(now.getMonth() + 1, now.getDate());
  function inRange(a, b) { var x = key(a[0], a[1]), y = key(b[0], b[1]); return x <= y ? (today >= x && today <= y) : (today >= x || today <= y); }
  function daysUntil(a) {
    var t = new Date(now.getFullYear(), a[0] - 1, a[1]), n = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (t < n) t.setFullYear(t.getFullYear() + 1);
    return Math.round((t - n) / 864e5);
  }
  var openNow = [];
  Object.keys(WIN).forEach(function (k) {
    var w = WIN[k]; w.isOpen = inRange(w.from, w.to);
    if (w.isOpen) openNow.push(k);
    $('[data-win="' + k + '"]').forEach(function (el) {
      var chip = el.querySelector('.chip');
      if (w.isOpen) { el.classList.add('is-open'); if (chip) chip.textContent = 'Open now'; }
      else if (chip) {
        var n = daysUntil(w.from);
        chip.textContent = w.approx ? 'Opens ' + w.approx : (n === 1 ? 'Opens tomorrow' : 'Opens in ' + n + ' days');
      }
    });
  });
  $('[data-from]').forEach(function (el) {
    var a = el.getAttribute('data-from').split('-').map(Number), b = el.getAttribute('data-to').split('-').map(Number);
    if (inRange(a, b)) el.classList.add('now');
  });
  var bar = d.getElementById('now-text');
  if (bar) {
    if (openNow.length) {
      var parts = openNow.map(function (k) {
        var w = WIN[k], extra = '';
        if (k === 'lacrosse' && now.getMonth() + 1 >= 11) extra = ' Early bird is $185 through Dec 31.';
        return '<a href="' + k + '.html#register">' + w.name + ' sign-ups are open</a> until ' + w.close + '.' + extra;
      });
      bar.innerHTML = parts.join(' ');
    } else {
      var next = null;
      Object.keys(WIN).forEach(function (k) { var n = daysUntil(WIN[k].from); if (!next || n < next.n) next = { k: k, n: n }; });
      var w = WIN[next.k];
      bar.innerHTML = 'Next up: <a href="' + next.k + '.html#register">' + w.name + ' sign-ups</a> open ' + (w.approx ? 'in ' + w.approx : w.open) + '.';
    }
  }
  var mark = d.querySelector('.today');
  if (mark) {
    var start = new Date(now.getFullYear(), 0, 1), pct = ((now - start) / 864e5) / 365 * 100;
    mark.style.left = Math.min(99.6, Math.max(0.4, pct)).toFixed(2) + '%';
    mark.classList.add('on'); if (pct > 88) mark.classList.add('r');
  }

  /* ---- highlights rail arrows ---- */
  $('.rail').forEach(function (rail) {
    var sec = rail.closest('section');
    $('[data-rail]', sec).forEach(function (b) {
      b.addEventListener('click', function () {
        var card = rail.querySelector('.story'), step = card ? card.getBoundingClientRect().width + 20 : 300;
        rail.scrollBy({ left: step * (b.getAttribute('data-rail') === 'next' ? 1 : -1) * (window.innerWidth >= 900 ? 2 : 1), behavior: reduce ? 'auto' : 'smooth' });
      });
    });
  });

  /* ---- contact form: preview only ---- */
  $('form[data-preview]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var m = f.querySelector('.form-msg');
      if (m) { m.classList.add('on'); m.focus(); }
    });
  });
})();
