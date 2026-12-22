/* Future Owasso Rams — "Game Day Program" (option 2). Small, dependency-free. */
(function () {
  'use strict';
  window.__forReady = true;
  if (!/\bjs\b/.test(document.documentElement.className)) document.documentElement.className += ' js'; /* script arrived after the no-JS fallback fired */
  var d = document, w = window;
  var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var each = function (sel, fn, root) { Array.prototype.forEach.call((root || d).querySelectorAll(sel), fn); };

  /* ---- mobile menu ---- */
  var btn = d.querySelector('.menu-btn'), nav = d.getElementById('nav');
  if (btn && nav) {
    var setMenu = function (open) {
      nav.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.lastChild.textContent = open ? 'Close' : 'Menu';
    };
    btn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); btn.focus(); } });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    d.addEventListener('click', function (e) { if (nav.classList.contains('open') && !e.target.closest('.site-head')) setMenu(false); });
  }

  /* ---- registration windows: everything "open now" is computed from today's date ---- */
  var now = new Date();
  var today = (now.getMonth() + 1) * 100 + now.getDate();
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var num = function (s) { var p = s.split('-'); return (+p[0]) * 100 + (+p[1]); };
  var inWin = function (str) {
    var p = str.split(','), a = num(p[0]), b = num(p[1]);
    return a <= b ? (today >= a && today <= b) : (today >= a || today <= b);
  };
  var openNames = [];
  each('[data-win]', function (el) {
    var open = inWin(el.getAttribute('data-win'));
    el.classList.toggle('is-open', open);
    var st = el.querySelector('[data-status]');
    if (st) st.textContent = open ? 'Open now' : (el.getAttribute('data-opens') || st.textContent);
    if (open && el.hasAttribute('data-name') && openNames.indexOf(el.getAttribute('data-name')) < 0) openNames.push(el.getAttribute('data-name'));
  });
  each('[data-tier]', function (el) { if (inWin(el.getAttribute('data-tier'))) el.classList.add('now'); });

  /* which sports are open today (same table on every page) */
  var SPORTS = [
    { n: 'Lacrosse', w: '11-01,02-15', h: 'lacrosse.html', next: 'early November' },
    { n: 'Spirit Team', w: '04-01,05-31', h: 'spirit.html', next: 'April 1st' },
    { n: 'Football', w: '05-01,07-15', h: 'football.html', next: 'May 1st' },
    { n: 'Basketball', w: '08-15,10-10', h: 'basketball.html', next: 'August 15th' }
  ];
  var openNow = SPORTS.filter(function (s) { return inWin(s.w); });
  var upcoming = SPORTS.slice().sort(function (a, b) {
    var da = (num(a.w.split(',')[0]) - today + 1300) % 1300, db = (num(b.w.split(',')[0]) - today + 1300) % 1300;
    return da - db;
  })[0];
  var names = openNow.map(function (s) { return s.n; }).join(' & ');
  each('[data-regmsg]', function (el) {
    if (openNow.length) el.innerHTML = '<b>Open now</b>' + names + ' sign-ups';
    else el.innerHTML = '<b>Next up</b>' + upcoming.n + ' opens ' + upcoming.next;
  });
  each('[data-open-note]', function (el) {
    var t = el.querySelector('[data-open-text]');
    if (!t) return;
    if (openNow.length) {
      t.innerHTML = openNow.map(function (s) { return '<a href="' + s.h + '">' + s.n + '</a>'; }).join(' and ') +
        ' registration is open today, ' + MONTHS[now.getMonth()] + ' ' + now.getDate() + '.';
    } else {
      el.querySelector('b').textContent = 'Next sign-up window';
      t.innerHTML = '<a href="' + upcoming.h + '">' + upcoming.n + '</a> registration typically opens ' + upcoming.next + '.';
    }
    el.classList.add('show');
  });

  /* "today" marker on the year calendar */
  each('.year__today', function (el) {
    var start = new Date(now.getFullYear(), 0, 1);
    var pct = Math.min(99.6, Math.max(0.4, ((now - start) / 864e5) / 365 * 100));
    el.style.left = pct + '%';
    if (pct > 85) el.classList.add('r');
    el.classList.add('show');
  });

  /* ---- video: right file for the screen, lazy start, pause control, reduced motion ---- */
  var small = w.matchMedia && w.matchMedia('(max-width: 700px)').matches;
  each('video[data-auto]', function (v) {
    var tallPoster = v.getAttribute('data-poster-tall');
    if (small && tallPoster) v.poster = tallPoster;
    var box = v.closest('.vid') || v.parentNode;
    var tg = box.querySelector('.vid__toggle');
    var userPaused = reduce;
    var sync = function () {
      if (!tg) return;
      tg.setAttribute('aria-pressed', v.paused ? 'true' : 'false');
      tg.lastChild.textContent = v.paused ? 'Play' : 'Pause';
    };
    v.muted = true;
    if (reduce) { v.removeAttribute('autoplay'); v.pause(); }
    var play = function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); };
    if (tg) tg.addEventListener('click', function () { if (v.paused) { userPaused = false; play(); } else { userPaused = true; v.pause(); } });
    v.addEventListener('play', sync); v.addEventListener('pause', sync);
    if ('IntersectionObserver' in w) {
      new IntersectionObserver(function (en) {
        en.forEach(function (e) {
          if (e.isIntersecting) { if (!userPaused) play(); } else if (!v.paused) v.pause();
        });
      }, { threshold: 0.25 }).observe(v);
    } else if (!userPaused) play();
    sync();
  });

  /* ---- scroll reveal (hidden state only exists under html.js) ---- */
  var revs = d.querySelectorAll('.reveal');
  var showAll = function () { each('.reveal', function (el) { el.classList.add('in'); }); };
  if (reduce || !('IntersectionObserver' in w)) showAll();
  else {
    var fired = false;
    var io = new IntersectionObserver(function (en) {
      fired = true;
      en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    Array.prototype.forEach.call(revs, function (el) { io.observe(el); });
    /* safety net: never leave anything hidden */
    w.addEventListener('load', function () { setTimeout(function () {
      each('.reveal:not(.in)', function (el) { if (el.getBoundingClientRect().top < w.innerHeight) el.classList.add('in'); });
    }, 400); });
    setTimeout(function () { if (!fired) showAll(); }, 3000);
  }

  /* ---- contact form: design preview only ---- */
  each('form[data-preview]', function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var m = f.querySelector('.form__msg');
      if (m) { m.classList.add('show'); m.focus(); }
    });
  });
})();
