/* Future Owasso Rams — Option 1. Vanilla JS, no dependencies. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- header + mobile menu ---------- */
  var hdr = $('.hdr'), btn = $('.menu-btn'), nav = $('#nav');
  function stuck() { if (hdr) hdr.classList.toggle('is-stuck', window.scrollY > 30); }
  stuck(); window.addEventListener('scroll', stuck, { passive: true });
  function menu(open) {
    nav.classList.toggle('is-open', open);
    root.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  if (btn && nav) {
    btn.addEventListener('click', function () { menu(!nav.classList.contains('is-open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { menu(false); btn.focus(); } });
    window.addEventListener('resize', function () { if (window.innerWidth >= 1020) menu(false); });
    if (location.hash === '#menu') menu(true); // lets a link (or a reviewer) open the menu directly
  }

  /* ---------- registration engine ----------
     Windows come from the club's published dates. Lacrosse opens "early November";
     Nov 1 is used as the start of that window. ?date=YYYY-MM-DD previews another day. */
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var SPORTS = [
    { id: 'lacrosse', name: 'Lacrosse', open: [11, 1], openTxt: 'early Nov', close: [2, 15],
      tiers: [{ l: 'early bird', p: '$185', until: [12, 31] }, { l: 'regular', p: '$210', until: [2, 15] }] },
    { id: 'spirit', name: 'Spirit Team', open: [4, 1], close: [5, 31], tiers: [] },
    { id: 'football', name: 'Football', open: [5, 1], close: [7, 15],
      tiers: [{ l: 'tackle early bird', p: '$160', until: [5, 31] }, { l: 'tackle', p: '$210', until: [6, 30] }, { l: 'tackle', p: '$260', until: [7, 15] }] },
    { id: 'basketball', name: 'Basketball', open: [8, 15], close: [10, 10],
      tiers: [{ l: 'early bird', p: '$125', until: [8, 31] }, { l: 'regular', p: '$150', until: [9, 30] }, { l: 'late', p: '$200', until: [10, 10] }] }
  ];
  function now() {
    var m = /[?&]date=(\d{4})-(\d{2})-(\d{2})/.exec(location.search);
    return m ? new Date(+m[1], +m[2] - 1, +m[3], 12) : new Date();
  }
  function fmt(d) { return MON[d.getMonth()] + ' ' + d.getDate(); }
  function days(ms) { return Math.max(0, Math.ceil(ms / 864e5)); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function state(s, t) {
    var wrap = s.close[0] < s.open[0], y = t.getFullYear() - 1, st, en;
    for (; y <= t.getFullYear() + 1; y++) {
      st = new Date(y, s.open[0] - 1, s.open[1]);
      en = new Date(y + (wrap ? 1 : 0), s.close[0] - 1, s.close[1], 23, 59, 59);
      if (t <= en) break;
    }
    var o = { s: s, start: st, end: en, open: t >= st, tier: -1, tierEnd: en };
    if (o.open) {
      for (var i = 0; i < s.tiers.length; i++) {
        var u = s.tiers[i].until;
        var ty = st.getFullYear() + (wrap && u[0] < s.open[0] ? 1 : 0);
        var te = new Date(ty, u[0] - 1, u[1], 23, 59, 59);
        if (t <= te) { o.tier = i; o.tierEnd = te; break; }
      }
    }
    return o;
  }
  var ST = {}, target = null, targetLabel = '';
  function compute() {
    var t = now(), list = SPORTS.map(function (s) { return (ST[s.id] = state(s, t)); });
    var open = list.filter(function (o) { return o.open; });
    var up = list.filter(function (o) { return !o.open; }).sort(function (a, b) { return a.start - b.start; });
    var nextId = up.length ? up[0].s.id : null;
    list.forEach(function (o) {
      var id = o.s.id, dl = days(o.end - t), du = days(o.start - t);
      var label = o.open ? 'Open' : (id === nextId ? 'Next up' : 'Closed');
      var cls = o.open ? 'is-open' : (id === nextId ? 'is-next' : '');
      $$('[data-reg-stat="' + id + '"]').forEach(function (el) {
        el.className = 'stat ' + cls; el.innerHTML = '<i class="lamp' + (o.open ? ' is-open' : '') + '"></i>' + label;
      });
      $$('[data-reg-row="' + id + '"]').forEach(function (el) { el.classList.toggle('is-open', o.open); });
      var detail = o.open ? 'Closes ' + fmt(o.end) + ' · ' + plural(dl, 'day') + ' left'
        : 'Opens ' + (o.s.openTxt || fmt(o.start)) + ' · in ' + plural(du, 'day');
      $$('[data-reg-detail="' + id + '"]').forEach(function (el) { el.textContent = detail; });
      if (o.open && o.tier > -1) {
        var tr = o.s.tiers[o.tier];
        $$('[data-reg-price="' + id + '"]').forEach(function (el) { el.textContent = 'Now ' + tr.p + ' · ' + tr.l + ' through ' + fmt(o.tierEnd); });
      }
      $$('[data-tier^="' + id + ':"]').forEach(function (el) {
        var i = +el.getAttribute('data-tier').split(':')[1];
        el.classList.toggle('is-current', o.open && i === o.tier);
        el.classList.toggle('is-past', o.open && o.tier > -1 && i < o.tier);
      });
    });
    // countdown target: the nearest deadline among open sports, else the next opening
    var cands = open.map(function (o) {
      var last = o.tier === -1 || o.tier === o.s.tiers.length - 1;
      return { at: o.tierEnd, label: last ? o.s.name + ' registration closes ' + fmt(o.tierEnd) : o.s.name + ' ' + o.s.tiers[o.tier].l + ' price ends ' + fmt(o.tierEnd), o: o };
    }).sort(function (a, b) { return a.at - b.at; });
    if (cands.length) { target = cands[0].at; targetLabel = cands[0].label; }
    else if (up.length) { target = up[0].start; targetLabel = up[0].s.name + ' registration opens ' + (up[0].s.openTxt || fmt(up[0].start)); }
    $$('[data-cd-label]').forEach(function (el) { el.innerHTML = '<b>Next deadline</b> · ' + targetLabel; if (!cands.length) el.innerHTML = '<b>Next kickoff</b> · ' + targetLabel; });
    $$('[data-today]').forEach(function (el) { el.textContent = 'Today · ' + fmt(t) + ', ' + t.getFullYear(); });
    // headline strings (hero strip + sticky bar)
    var title, sub;
    if (open.length) {
      var names = open.map(function (o) { return o.s.name; }).join(' + ');
      title = names + ' registration is open';
      sub = cands[0].label.replace(cands[0].o.s.name + ' ', '');
      sub = sub.charAt(0).toUpperCase() + sub.slice(1);
    } else if (up.length) {
      title = 'Next up: ' + up[0].s.name; sub = 'Registration opens ' + (up[0].s.openTxt || fmt(up[0].start));
    }
    if (title) {
      $$('[data-reg-headline]').forEach(function (el) {
        el.innerHTML = '<i class="lamp' + (open.length ? ' is-open' : '') + '"></i><span>' + title + ' <em>' + sub + '</em></span>';
      });
      $$('[data-bar]').forEach(function (el) {
        el.innerHTML = '<i class="lamp' + (open.length ? ' is-open' : '') + '"></i>' + (open.length ? open.map(function (o) { return o.s.name; }).join(' + ') + ' open' : 'Next: ' + up[0].s.name) + '<small>' + sub + '</small>';
      });
    }
    // per-page status (sport pages)
    $$('[data-page-live]').forEach(function (el) {
      var o = ST[el.getAttribute('data-page-live')]; if (!o) return;
      var dl = days(o.end - t), du = days(o.start - t);
      el.innerHTML = '<span class="stat ' + (o.open ? 'is-open' : (o.s.id === nextId ? 'is-next' : '')) + '"><i class="lamp' + (o.open ? ' is-open' : '') + '"></i>' +
        (o.open ? 'Registration open' : 'Registration closed') + '</span><span class="d">' +
        (o.open ? 'Closes ' + fmt(o.end) + ' — ' + plural(dl, 'day') + ' left' + (o.tier > -1 && o.tier < o.s.tiers.length - 1 ? '. ' + o.s.tiers[o.tier].p + ' ' + o.s.tiers[o.tier].l + ' through ' + fmt(o.tierEnd) + '.' : '.')
          : 'Next window opens ' + (o.s.openTxt || fmt(o.start)) + ' — in ' + plural(du, 'day') + '.') + '</span>';
    });
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tick() {
    if (!target) return;
    var t = now(), ms = Math.max(0, target - t);
    if (ms === 0) { compute(); }
    var d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
    var v = { d: pad(d), h: pad(h), m: pad(m), s: pad(s) };
    $$('[data-cd]').forEach(function (el) { el.textContent = v[el.getAttribute('data-cd')]; });
  }
  compute(); tick();
  if ($('[data-cd]')) setInterval(tick, 1000);

  /* ---------- video: pick source, lazy start, respect reduced motion ---------- */
  var small = window.matchMedia && matchMedia('(max-width: 700px)').matches;
  function arm(v) {
    if (v.getAttribute('data-armed')) return;
    v.setAttribute('data-armed', '1');
    var src = (small && v.getAttribute('data-src-tall')) || v.getAttribute('data-src');
    if (src) { v.src = src; v.load(); }
  }
  function play(v) { arm(v); var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  $$('video[data-src]').forEach(function (v) {
    v.muted = true;
    if (small && v.getAttribute('data-poster-tall')) v.poster = v.getAttribute('data-poster-tall');
    var clip = v.closest('.clip');
    v.addEventListener('playing', function () { if (clip) clip.classList.add('is-playing'); });
    v.addEventListener('pause', function () { if (clip) clip.classList.remove('is-playing'); });
  });
  var autos = $$('video[data-auto]');
  if (!reduce && 'IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { if (!v.hasAttribute('data-user-paused')) play(v); }
        else if (!v.paused) v.pause();
      });
    }, { threshold: 0.25 });
    autos.forEach(function (v) { vio.observe(v); });
  } else if (!reduce) { autos.forEach(play); }
  $$('.clip__btn').forEach(function (b) {
    var v = $('video', b.parentNode);
    function lab() { b.setAttribute('aria-label', (v.paused ? 'Play' : 'Pause') + ' clip'); }
    b.addEventListener('click', function () {
      if (v.paused) { v.removeAttribute('data-user-paused'); play(v); } else { v.setAttribute('data-user-paused', ''); v.pause(); }
    });
    v.addEventListener('playing', lab); v.addEventListener('pause', lab); lab();
  });

  /* ---------- clip carousel dots ---------- */
  $$('.clips').forEach(function (sc) {
    var dots = $$('.dots i', sc.parentNode), items = $$('.clip', sc);
    if (!dots.length) return;
    function upd() {
      var i = Math.round(sc.scrollLeft / (items[0].offsetWidth + 14));
      if (sc.scrollLeft >= sc.scrollWidth - sc.clientWidth - 4) i = items.length - 1;
      dots.forEach(function (d, k) { d.classList.toggle('on', k === Math.min(i, dots.length - 1)); });
    }
    sc.addEventListener('scroll', upd, { passive: true }); upd();
  });

  /* ---------- reveal + sport cards lighting up as they cross the screen ---------- */
  var rv = $$('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    // content is only hidden once this script is running, so a slow or failed script never leaves a blank page
    rv.forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in'); });
    root.classList.add('rv-on');
    rv.forEach(function (el) { if (!el.classList.contains('in')) rio.observe(el); });
    setTimeout(function () { rv.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < window.innerHeight) el.classList.add('in'); }); }, 1200);
    if (window.matchMedia('(hover: none)').matches) {
      var lio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { e.target.classList.toggle('is-lit', e.isIntersecting); });
      }, { rootMargin: '-38% 0px -38% 0px' });
      $$('.sport').forEach(function (el) { lio.observe(el); });
    }
  } else { rv.forEach(function (el) { el.classList.add('in'); }); }

  /* ---------- contact form (design preview only) ---------- */
  $$('form[data-preview]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var m = $('.form__msg', f); if (m) { m.classList.add('on'); m.focus(); }
    });
  });
})();
