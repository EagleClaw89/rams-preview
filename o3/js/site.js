/* The Parent Playbook — Future Owasso Rams design preview (option 3)
   Everything on the page works without this file; it adds the live bits:
   date-aware registration status, the grade finder, the timeline marker,
   the Sports sheet, story videos and the contact-form notice. */
(function () {
  'use strict';

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DAY = 86400000;

  /* Registration windows and price tiers, from the club's published dates (month-day, every year).
     "soft" = the club says "early November" rather than a fixed day. */
  var PROGRAMS = {
    lacrosse:   { name: 'Lacrosse',        page: 'lacrosse.html',   open: '11-01', close: '02-15', soft: 'early November',
                  tiers: [{ to: '12-31', price: 185, label: 'early bird' }, { to: '02-15', price: 210 }] },
    spirit:     { name: 'Cheer & Pom',     page: 'spirit.html',     open: '04-01', close: '05-31', tiers: [] },
    tackle:     { name: 'Tackle Football', page: 'football.html',   open: '05-01', close: '07-15',
                  tiers: [{ to: '05-31', price: 160, label: 'early bird' }, { to: '06-30', price: 210 }, { to: '07-15', price: 260 }] },
    flag:       { name: 'Flag Football',   page: 'football.html',   open: '05-01', close: '07-15', tiers: [{ to: '07-15', price: 125 }] },
    football:   { name: 'Football',        page: 'football.html',   open: '05-01', close: '07-15', tiers: [] },
    basketball: { name: 'Basketball',      page: 'basketball.html', open: '08-15', close: '10-10',
                  tiers: [{ to: '08-31', price: 125, label: 'early bird' }, { to: '09-30', price: 150 }, { to: '10-10', price: 200 }] }
  };
  var SEASONS = ['lacrosse', 'spirit', 'football', 'basketball'];

  /* "Today" — add ?today=2027-06-10 to any page to preview another date. */
  var today = (function () {
    var m = /[?&]today=(\d{4})-(\d{2})-(\d{2})/.exec(location.search);
    var d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  })();

  function md(s, year) { var p = s.split('-'); return new Date(year, +p[0] - 1, +p[1]); }
  function days(a, b) { return Math.round((b - a) / DAY); }
  function fmt(d) { return MONTHS[d.getMonth()] + ' ' + d.getDate(); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  /* Where are we relative to a program's window? */
  function state(key) {
    var p = PROGRAMS[key];
    var close = md(p.close, today.getFullYear());
    if (close < today) close = md(p.close, today.getFullYear() + 1);
    var open = md(p.open, close.getFullYear());
    if (open > close) open = md(p.open, close.getFullYear() - 1);
    var isOpen = today >= open;
    var s = { key: key, p: p, open: open, close: close, isOpen: isOpen, daysLeft: days(today, close), daysUntil: days(today, open), tier: -1 };
    if (isOpen) {
      var from = open;
      for (var i = 0; i < p.tiers.length; i++) {
        var to = md(p.tiers[i].to, from.getFullYear());
        if (to < from) to = md(p.tiers[i].to, from.getFullYear() + 1);
        if (today <= to) { s.tier = i; s.tierEnds = to; break; }
        from = new Date(to.getTime() + DAY);
      }
    }
    s.opensText = p.soft ? 'Opens ' + p.soft : 'Opens ' + fmt(open);
    return s;
  }

  var each = function (sel, fn, root) { Array.prototype.forEach.call((root || document).querySelectorAll(sel), fn); };

  /* ---------- Status pills ---------- */
  each('[data-status]', function (el) {
    var s = state(el.getAttribute('data-status'));
    var long = el.hasAttribute('data-long');
    if (s.isOpen) {
      el.classList.add('is-open');
      el.textContent = long ? 'Open now · closes ' + fmt(s.close) : 'Open now';
    } else {
      el.textContent = s.opensText;
    }
  });
  each('[data-open-class]', function (el) {
    if (state(el.getAttribute('data-open-class')).isOpen) el.classList.add('is-open');
  });

  /* ---------- Price tiers: highlight today's price ---------- */
  each('[data-tier]', function (el) {
    var ref = el.getAttribute('data-tier').split(':');
    var s = state(ref[0]);
    var i = +ref[1];
    if (!s.isOpen) return;
    if (i === s.tier) el.classList.add('is-current');
    else if (i < s.tier) el.classList.add('is-past');
  });
  each('[data-tier-note]', function (el) {
    var s = state(el.getAttribute('data-tier-note'));
    var t = s.p.tiers;
    if (!s.isOpen) {
      el.textContent = 'Registration is closed right now. ' + s.opensText.replace('Opens', 'It opens') +
        (t.length > 1 ? ' at the early-bird price of $' + t[0].price + '.' : '.');
    } else if (s.tier > -1 && s.tier < t.length - 1) {
      var n = days(today, s.tierEnds);
      el.innerHTML = '<b>Today\u2019s price is $' + t[s.tier].price + '.</b> It goes up to $' + t[s.tier + 1].price + ' after ' + fmt(s.tierEnds) +
        (n === 0 ? ' \u2014 today is the last day.' : ' \u2014 ' + plural(n, 'day') + ' left.');
    } else if (s.tier > -1) {
      el.innerHTML = '<b>Today\u2019s price is $' + t[s.tier].price + '.</b> Last day to register is ' + fmt(s.close) + '.';
    }
  });

  /* ---------- What's open right now (hero chip + phone header) ---------- */
  var seasons = SEASONS.map(state).sort(function (a, b) {
    return (a.isOpen === b.isOpen) ? (a.isOpen ? a.daysLeft - b.daysLeft : a.daysUntil - b.daysUntil) : (a.isOpen ? -1 : 1);
  });
  var lead = seasons[0];
  each('[data-live]', function (el) {
    var label = el.querySelector('span');
    if (lead.isOpen) {
      var detail = ' \u00b7 closes ' + fmt(lead.close);
      var priced = state(lead.key === 'football' ? 'tackle' : lead.key);
      if (priced.tier === 0 && priced.p.tiers.length > 1) detail = ' \u00b7 early bird ends ' + fmt(priced.tierEnds);
      label.textContent = lead.p.name + ' registration is open' + detail;
      el.classList.add('is-open');
    } else {
      label.textContent = 'Next up: ' + lead.p.name + ' registration ' + lead.opensText.replace(/^Opens/, 'opens');
    }
    el.setAttribute('href', lead.p.page + '#register');
  });
  each('[data-header-live]', function (el) {
    if (!lead.isOpen) return;
    el.querySelector('span').textContent = lead.p.name + ' open';
    el.setAttribute('href', lead.p.page + '#register');
    el.classList.add('is-on');
  });

  /* ---------- Timeline: today marker + "next up" order ---------- */
  each('[data-timeline]', function (tl) {
    var start = new Date(today.getFullYear(), 0, 1);
    var len = days(start, new Date(today.getFullYear() + 1, 0, 1));
    var pct = (days(start, today) + 0.5) / len * 100;
    var mark = tl.querySelector('.tl-today');
    if (mark) {
      mark.style.left = pct.toFixed(2) + '%';
      mark.querySelector('b').textContent = 'Today \u00b7 ' + fmt(today);
      if (pct > 84) mark.classList.add('is-right');
      if (pct < 16) mark.classList.add('is-left');
      mark.hidden = false;
    }
  });
  each('[data-season-list]', function (list) {
    seasons.forEach(function (s) {
      var li = list.querySelector('[data-season="' + s.key + '"]');
      if (li) list.appendChild(li);
    });
  });

  /* ---------- Find your sport ---------- */
  var finder = document.querySelector('[data-finder]');
  if (finder) {
    var cards = Array.prototype.slice.call(finder.querySelectorAll('.prog'));
    var results = finder.querySelector('.results');
    var summary = finder.querySelector('.finder-summary');
    var none = finder.querySelector('.finder-none');
    var out = finder.querySelector('.finder-out');
    var ORD = ['Kindergarten', '1st grade', '2nd grade', '3rd grade', '4th grade', '5th grade', '6th grade', '7th grade', '8th grade', '9th grade', '10th grade', '11th grade', '12th grade'];

    /* open programs first, then whichever opens soonest */
    cards.map(function (c) { return { c: c, s: state(c.getAttribute('data-prog')) }; })
      .sort(function (a, b) {
        return (a.s.isOpen === b.s.isOpen) ? (a.s.isOpen ? a.s.daysLeft - b.s.daysLeft : a.s.daysUntil - b.s.daysUntil) : (a.s.isOpen ? -1 : 1);
      })
      .forEach(function (x) { results.insertBefore(x.c, finder.querySelector('.prog-help') || none); });

    var update = function (animate) {
      var gEl = finder.querySelector('input[name="grade"]:checked');
      var kEl = finder.querySelector('input[name="kid"]:checked');
      var g = gEl ? gEl.value : 'all';
      var kid = kEl ? kEl.value : 'any';
      var shown = 0, missed = [];
      cards.forEach(function (c) {
        var min = +c.getAttribute('data-min'), max = +c.getAttribute('data-max');
        var girlsMax = c.hasAttribute('data-girls-max') ? +c.getAttribute('data-girls-max') : max;
        var note = c.querySelector('.prog-note');
        var ok = true;
        if (g !== 'all') {
          var n = +g;
          ok = n >= min && n <= (kid === 'girl' ? girlsMax : max);
          if (note) note.hidden = !(ok && kid === 'any' && n > girlsMax);
        } else if (note) { note.hidden = true; }
        if (c.hidden === ok && ok && animate) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
        c.hidden = !ok;
        if (ok) shown++; else missed.push(c.getAttribute('data-name') + ' (' + c.getAttribute('data-grades') + ')');
      });
      var who = g === 'all' ? '' : ORD[+g];
      if (g === 'all') {
        summary.innerHTML = 'Showing all ' + cards.length + ' programs<small>Tap a grade to see only what your athlete can play.</small>';
      } else if (shown) {
        summary.innerHTML = plural(shown, 'program') + ' for ' + (kid === 'any' ? '' : 'a ' + kid + ' in ') + who +
          '<small>Sorted by what you can sign up for soonest.</small>';
      } else {
        summary.textContent = 'Nothing for ' + (kid === 'any' ? '' : 'a ' + kid + ' in ') + who + ' right now';
      }
      none.hidden = shown > 0;
      out.hidden = !(missed.length && shown > 0);
      if (!out.hidden) out.textContent = 'Not offered for ' + who + ': ' + missed.join(', ') + '.';
      try { sessionStorage.setItem('for-grade', g); sessionStorage.setItem('for-kid', kid); } catch (e) {}
    };
    try {
      /* remembered for the visit; ?grade=2&kid=girl deep-links a result */
      var q = /[?&]grade=(k|\d{1,2})/i.exec(location.search), qk = /[?&]kid=(boy|girl)/.exec(location.search);
      var g0 = q ? (q[1].toLowerCase() === 'k' ? '0' : q[1]) : sessionStorage.getItem('for-grade');
      var k0 = qk ? qk[1] : (q ? 'any' : sessionStorage.getItem('for-kid'));
      var gi = g0 && finder.querySelector('input[name="grade"][value="' + g0 + '"]');
      var ki = k0 && finder.querySelector('input[name="kid"][value="' + k0 + '"]');
      if (gi) gi.checked = true;
      if (ki) ki.checked = true;
    } catch (e) {}
    finder.addEventListener('change', function () { update(true); });
    update(false);
  }

  /* ---------- Sports sheet (phone tab bar) ---------- */
  var sheetBtn = document.querySelector('[data-sheet-open]');
  var sheet = document.getElementById('sports-sheet');
  if (sheetBtn && sheet) {
    var root = document.documentElement;
    var setSheet = function (open) {
      root.classList.toggle('sheet-open', open);
      sheetBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) { setTimeout(function () { var first = sheet.querySelector('a'); if (first) first.focus({ preventScroll: true }); }, 80); }
    };
    sheetBtn.setAttribute('role', 'button');
    sheetBtn.setAttribute('aria-expanded', 'false');
    sheetBtn.setAttribute('aria-controls', 'sports-sheet');
    sheetBtn.addEventListener('click', function (e) { e.preventDefault(); setSheet(!root.classList.contains('sheet-open')); });
    sheetBtn.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); sheetBtn.click(); } });
    each('.sheet-backdrop, .sheet a', function (el) { el.addEventListener('click', function () { setSheet(false); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && root.classList.contains('sheet-open')) { setSheet(false); sheetBtn.focus(); }
    });
  }

  /* ---------- Videos ---------- */
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  each('video[autoplay]', function (v) {
    if (calm) { v.removeAttribute('autoplay'); v.pause(); }
  });
  each('.tile video', function (v) {
    var tile = v.closest('.tile');
    var btn = tile.querySelector('.tile-btn');
    var bar = tile.querySelector('.tile-bar i');
    var userPaused = calm;
    v.removeAttribute('controls');
    v.addEventListener('play', function () { tile.classList.add('is-playing'); btn.setAttribute('aria-label', 'Pause video'); });
    v.addEventListener('pause', function () { tile.classList.remove('is-playing'); btn.setAttribute('aria-label', 'Play video'); });
    v.addEventListener('timeupdate', function () { if (bar && v.duration) bar.style.width = (v.currentTime / v.duration * 100) + '%'; });
    var toggle = function () {
      if (v.paused) { userPaused = false; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      else { userPaused = true; v.pause(); }
    };
    btn.addEventListener('click', toggle);
    v.addEventListener('click', toggle);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting && e.intersectionRatio >= 0.6) {
            if (!userPaused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
          } else if (!v.paused) { v.pause(); }
        });
      }, { threshold: [0, 0.6] }).observe(tile);
    }
  });

  /* ---------- Contact form (preview only) ---------- */
  each('form[data-preview]', function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = f.querySelector('.form-msg');
      msg.hidden = false;
      msg.focus();
    });
  });

  /* ---------- "All 4 options" pill: tuck away while scrolling down so it never sits on what you're reading ---------- */
  (function () {
    var root = document.documentElement, last = window.pageYOffset, tick = false;
    window.addEventListener('scroll', function () {
      if (tick) return; tick = true;
      requestAnimationFrame(function () {
        var y = window.pageYOffset, max = root.scrollHeight - window.innerHeight;
        if (window.innerWidth >= 960 || y < 120 || y > max - 70) root.classList.remove('pill-away');
        else if (y > last + 4) root.classList.add('pill-away');
        else if (y < last - 4) root.classList.remove('pill-away');
        last = y; tick = false;
      });
    }, { passive: true });
  })();

  /* ---------- Scroll reveal ----------
     The hidden start state only applies once this script is running (class "rv"),
     so content is never stuck invisible if the script is slow or fails to load. */
  var revs = document.querySelectorAll('.reveal');
  var show = function (el) { el.classList.add('in'); };
  each('.reveal', function (el) { if (el.getBoundingClientRect().top < window.innerHeight) show(el); });
  document.documentElement.classList.add('rv');
  if (calm || !('IntersectionObserver' in window)) {
    each('.reveal', show);
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    Array.prototype.forEach.call(revs, function (el) { io.observe(el); });
    /* safety net: never leave content hidden */
    setTimeout(function () {
      each('.reveal:not(.in)', function (el) { if (el.getBoundingClientRect().top < window.innerHeight) show(el); });
    }, 1200);
    window.addEventListener('load', function () { setTimeout(function () { each('.reveal:not(.in)', function (el) { if (el.getBoundingClientRect().top < window.innerHeight * 1.2) show(el); }); }, 400); });
  }
})();
