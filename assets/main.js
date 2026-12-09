/* Md. Ataullha - personal site
   Small, dependency-free enhancements. Everything except the verse of the day
   works without this file. */
(function () {
  'use strict';

  var root = document.documentElement;
  var live = document.getElementById('live');
  var header = document.querySelector('.site-header');

  function $(id) { return document.getElementById(id); }

  function announce(message) {
    if (!live) return;
    live.textContent = '';
    window.setTimeout(function () { live.textContent = message; }, 30);
  }

  function onMedia(query, handler) {
    if (!window.matchMedia) return null;
    var mq = window.matchMedia(query);
    if (mq.addEventListener) mq.addEventListener('change', handler);
    else if (mq.addListener) mq.addListener(handler);
    return mq;
  }

  /* ---------- Footer year ---------- */
  var year = $('year');
  if (year) year.textContent = '2025–' + new Date().getFullYear();

  /* ---------- Local time in Dhaka (decorative chip on the portrait) ---------- */
  var clock = $('local-time');
  if (clock) {
    var clockFormat = null;
    try {
      clockFormat = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      });
    } catch (e) { clockFormat = null; }

    var tick = function () {
      if (!clockFormat) return;
      var text = clockFormat.format(new Date());
      clock.textContent = text;
      clock.setAttribute('datetime', text);
    };

    if (clockFormat) {
      tick();
      /* Re-draw on the minute, not on a fixed interval, so it never lags. */
      var schedule = function () {
        var wait = 60000 - (Date.now() % 60000) + 50;
        window.setTimeout(function () { tick(); schedule(); }, wait);
      };
      schedule();
      document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
    } else if (clock.parentNode) {
      clock.parentNode.hidden = true;
    }
  }

  /* ---------- Theme ---------- */
  var themeBtn = $('theme-toggle');
  var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function isDark() {
    var chosen = root.getAttribute('data-theme');
    if (chosen) return chosen === 'dark';
    return !!(darkQuery && darkQuery.matches);
  }

  function syncThemeButton() {
    if (themeBtn) themeBtn.setAttribute('aria-pressed', String(isDark()));
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = isDark() ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) { /* storage unavailable */ }
      syncThemeButton();
    });
    syncThemeButton();
    onMedia('(prefers-color-scheme: dark)', syncThemeButton);
  }

  /* ---------- Mobile menu ---------- */
  var menuBtn = $('menu-toggle');
  var nav = $('site-nav');

  function setMenu(open) {
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? 'Close' : 'Menu';
  }

  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      setMenu(!nav.classList.contains('open'));
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        setMenu(false);
        menuBtn.focus();
      }
    });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('open') && !nav.contains(e.target) && !menuBtn.contains(e.target)) {
        setMenu(false);
      }
    });
    onMedia('(min-width: 980px)', function (e) { if (e.matches) setMenu(false); });
  }

  /* ---------- Current section, header state, progress, back-to-top ---------- */
  var navLinks = {};
  var order = [];
  if (nav) {
    [].forEach.call(nav.querySelectorAll('a[href^="#"]'), function (a) {
      var id = a.getAttribute('href').slice(1);
      if (document.getElementById(id)) { navLinks[id] = a; order.push(id); }
    });
  }
  var inBand = {};
  var toTop = document.querySelector('.to-top');
  var ticking = false;

  function atBottom() {
    return window.innerHeight + window.scrollY >= root.scrollHeight - 4;
  }

  function markCurrent() {
    var current = null;
    order.forEach(function (id) { if (inBand[id]) current = id; });
    if (order.length && atBottom()) current = order[order.length - 1];
    order.forEach(function (id) {
      if (id === current) navLinks[id].setAttribute('aria-current', 'true');
      else navLinks[id].removeAttribute('aria-current');
    });
  }

  if ('IntersectionObserver' in window && order.length) {
    /* A thin band about a third of the way down the window: the section
       crossing it is the one being read. */
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { inBand[entry.target.id] = entry.isIntersecting; });
      markCurrent();
    }, { rootMargin: '-32% 0px -67% 0px', threshold: 0 });
    order.forEach(function (id) { spy.observe(document.getElementById(id)); });
  }

  function onScroll() {
    ticking = false;
    var y = window.scrollY;
    var max = root.scrollHeight - window.innerHeight;
    if (header) {
      header.classList.toggle('is-scrolled', y > 8);
      header.style.setProperty('--p', max > 0 ? Math.min(1, y / max).toFixed(4) : '0');
    }
    if (toTop) toTop.classList.toggle('show', y > 700);
    markCurrent();
  }

  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Copy helpers ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(area);
      ok ? resolve() : reject(new Error('copy failed'));
    });
  }

  function flash(button, message) {
    if (!button.hasAttribute('data-label')) button.setAttribute('data-label', button.textContent);
    button.textContent = message;
    window.clearTimeout(button._timer);
    button._timer = window.setTimeout(function () {
      button.textContent = button.getAttribute('data-label');
    }, 1600);
    announce(message);
  }

  function copyWithFeedback(button, text) {
    copyText(text).then(
      function () { flash(button, 'Copied'); },
      function () { flash(button, 'Copy failed'); }
    );
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-copy]');
    if (btn) copyWithFeedback(btn, btn.getAttribute('data-copy'));
  });

  /* ---------- Publications: search, filter, copy citation ---------- */
  var list = $('pub-list');
  if (list) {
    var items = [].slice.call(list.children);
    var input = $('pub-search');
    var filters = [].slice.call(document.querySelectorAll('.filter'));
    var count = $('pub-count');
    var empty = $('pub-empty');
    var clear = $('pub-clear');
    var type = 'all';

    /* The headline number in the hero is simply how many entries are listed. */
    var statPubs = $('stat-pubs');
    if (statPubs) statPubs.textContent = String(items.length);

    var read = function (li, selector) {
      var el = li.querySelector(selector);
      return el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
    };
    var normalise = function (s) {
      return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    };
    var haystack = items.map(function (li) {
      return normalise([
        read(li, '.pub-title'), read(li, '.pub-authors'), read(li, '.pub-venue'), li.getAttribute('data-type')
      ].join(' '));
    });

    filters.forEach(function (btn) {
      var t = btn.getAttribute('data-filter');
      var n = t === 'all' ? items.length : items.filter(function (li) {
        return li.getAttribute('data-type') === t;
      }).length;
      btn.querySelector('.n').textContent = n;
    });

    var apply = function () {
      var terms = normalise(input.value).split(/\s+/).filter(Boolean);
      var shown = 0;
      items.forEach(function (li, i) {
        var ok = (type === 'all' || li.getAttribute('data-type') === type) &&
          terms.every(function (term) { return haystack[i].indexOf(term) !== -1; });
        li.hidden = !ok;
        if (ok) shown++;
      });
      count.textContent = shown === items.length
        ? 'Showing all ' + items.length + ' publications'
        : 'Showing ' + shown + ' of ' + items.length + ' publications';
      empty.hidden = shown !== 0;
    };

    var setType = function (next) {
      type = next;
      filters.forEach(function (btn) {
        btn.setAttribute('aria-pressed', String(btn.getAttribute('data-filter') === type));
      });
    };

    filters.forEach(function (btn) {
      btn.addEventListener('click', function () {
        setType(btn.getAttribute('data-filter'));
        apply();
      });
    });

    input.addEventListener('input', apply);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && input.value) { input.value = ''; apply(); }
    });

    clear.addEventListener('click', function () {
      input.value = '';
      setType('all');
      apply();
      input.focus();
    });

    list.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-cite]');
      if (!btn) return;
      var li = btn.closest('li');
      var venue = read(li, '.pub-venue');
      var id = read(li, '.pub-id');
      var citation = read(li, '.pub-authors') + '. ' + read(li, '.pub-title') + '. ' +
        venue + (/[.?!]$/.test(venue) ? '' : '.') + (id ? ' ' + id : '');
      copyWithFeedback(btn, citation);
    });

    apply();
  }

  /* ---------- Fade-in on scroll ----------
     Only elements that start below the fold are given .reveal, and only when the
     visitor has not asked for reduced motion, so nothing is ever hidden that the
     reader can already see. The effect is opacity and transform only: no layout
     shift. If anything goes wrong the class is simply never added. */
  (function () {
    if (!('IntersectionObserver' in window)) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var targets = [].slice.call(document.querySelectorAll(
      '.section-head, .group-title, .about-text, .glance, .interests, .entry, .project, .skills > .card, ' +
      '.cards-2 > .card, .pub-wrap > .pub-intro, .pub-tools, .contact-main, .link-card, .ref'
    ));
    var below = window.innerHeight;
    var seen = [];

    targets.forEach(function (node) {
      if (seen.indexOf(node) !== -1) return;
      seen.push(node);
      if (node.getBoundingClientRect().top < below) return;
      var siblings = node.parentNode ? [].filter.call(node.parentNode.children, function (n) {
        return n.tagName === node.tagName && n.className === node.className;
      }) : [node];
      node.style.setProperty('--i', String(Math.min(siblings.indexOf(node), 4)));
      node.classList.add('reveal');
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });

    [].forEach.call(document.querySelectorAll('.reveal'), function (node) { io.observe(node); });

    /* Printing and find-in-page must never meet hidden text. */
    window.addEventListener('beforeprint', function () {
      [].forEach.call(document.querySelectorAll('.reveal'), function (node) { node.classList.add('in'); });
    });
  })();

  /* ---------- Verse of the day ----------
     assets/verses.js lists the verses in a fixed, shuffled order. The verse for a
     day is entry (days since 1970-01-01, by the visitor's local date) modulo the
     number of entries, so everyone sees the same verse on the same date and it
     changes at local midnight. */
  var band = $('verse');
  var data = window.QURAN_VERSES;

  if (band) {
    if (!data || !data.verses || !data.verses.length) {
      band.hidden = true;
    } else {
      initVerse();
    }
  }

  function initVerse() {
    var verses = data.verses;
    var total = verses.length;
    var els = {
      arabic: $('verse-ar'), english: $('verse-en'), ref: $('verse-ref'), date: $('verse-date'),
      quote: $('verse-quote'), prev: $('verse-prev'), next: $('verse-next'), today: $('verse-today'),
      copy: $('verse-copy'), link: $('verse-link')
    };
    var offset = 0;                 /* days away from today that are on show */
    var plain = '';                 /* text for the Copy button */
    var longDate;
    try {
      longDate = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    } catch (e) { longDate = null; }

    function dayNumber(d) {
      return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    }
    function dateAt(off) {
      var now = new Date();
      return new Date(now.getFullYear(), now.getMonth(), now.getDate() + off);
    }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function arabicDigits(n) {
      return String(n).replace(/\d/g, function (d) { return String.fromCharCode(0x0660 + Number(d)); });
    }
    function el(tag, className, text) {
      var node = document.createElement(tag);
      if (className) node.className = className;
      if (text) node.textContent = text;
      return node;
    }

    function render(speak) {
      var date = dateAt(offset);
      var index = ((dayNumber(date) % total) + total) % total;
      var verse = verses[index];
      var parts = verse.p;
      var first = parts[0][0];
      var last = parts[parts.length - 1][0];
      var multi = parts.length > 1;
      var surah = verse.n.replace(/'/g, '’');
      var numbers = verse.s + ':' + first + (last > first ? '–' + last : '');

      els.arabic.textContent = '';
      els.english.textContent = '';
      var arabicPlain = [];
      var englishPlain = [];
      parts.forEach(function (part, i) {
        if (i) {
          els.arabic.appendChild(document.createTextNode(' '));
          els.english.appendChild(document.createTextNode(' '));
        }
        els.arabic.appendChild(document.createTextNode(part[1] + ' '));
        els.arabic.appendChild(el('span', 'ayah-end', '۝' + arabicDigits(part[0]))).setAttribute('aria-hidden', 'true');
        if (multi) els.english.appendChild(el('sup', 'vn', String(part[0])));
        els.english.appendChild(document.createTextNode(part[2]));
        arabicPlain.push(part[1] + ' ۝' + arabicDigits(part[0]));
        englishPlain.push((multi ? '[' + part[0] + '] ' : '') + part[2]);
      });

      var refText = 'Surah ' + surah + ' · ' + numbers;
      els.ref.textContent = refText;

      var iso = date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
      var label = longDate ? longDate.format(date) : date.toDateString();
      els.date.textContent = label;
      els.date.setAttribute('datetime', iso);

      var url = 'https://quran.com/' + verse.s + '/' + first;
      els.link.setAttribute('href', url);
      els.quote.setAttribute('cite', url);
      els.today.hidden = offset === 0;

      plain = arabicPlain.join(' ') + '\n\n' + englishPlain.join(' ') + '\n\n' +
        '— ' + refText.replace(' · ', ' ') + ' (' + data.translation + ')';

      if (speak) announce('Verse for ' + label + ': ' + refText + '.');
    }

    render(false);

    /* Show the verse once its Arabic font is ready, so it never flashes in a fallback face. */
    var shown = false;
    function reveal() {
      if (shown) return;
      shown = true;
      band.classList.add('is-ready');
    }
    if (document.fonts && document.fonts.load) {
      var wait = new Promise(function (resolve) { window.setTimeout(resolve, 1500); });
      Promise.race([document.fonts.load('1em "Amiri Quran"', els.arabic.textContent.slice(0, 24)), wait]).then(reveal, reveal);
    } else {
      reveal();
    }

    els.prev.addEventListener('click', function () { offset -= 1; render(true); });
    els.next.addEventListener('click', function () { offset += 1; render(true); });
    els.today.addEventListener('click', function () { offset = 0; render(true); els.next.focus(); });
    els.copy.addEventListener('click', function () { copyWithFeedback(els.copy, plain); });

    /* Keep "today" correct if the page stays open past midnight. */
    var shownDay = dayNumber(new Date());
    function rolloverCheck() {
      var nowDay = dayNumber(new Date());
      if (nowDay === shownDay) return;
      var passed = nowDay - shownDay;
      shownDay = nowDay;
      if (offset !== 0) offset -= passed;   /* keep the date the reader is on; "today" just moves on */
      render(false);
    }
    function scheduleRollover() {
      var now = new Date();
      var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2);
      window.setTimeout(function () { rolloverCheck(); scheduleRollover(); }, Math.max(1000, next - now));
    }
    scheduleRollover();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) rolloverCheck(); });
  }
})();
