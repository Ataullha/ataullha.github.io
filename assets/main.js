/* Md. Ataullha - personal site
   Small, dependency-free enhancements. The page is fully readable without this file. */
(function () {
  'use strict';

  var root = document.documentElement;
  var live = document.getElementById('live');

  function announce(message) {
    if (!live) return;
    live.textContent = '';
    window.setTimeout(function () { live.textContent = message; }, 30);
  }

  /* ---------- Footer year ---------- */
  var year = document.getElementById('year');
  if (year) year.textContent = '2025–' + new Date().getFullYear();

  /* ---------- Theme ---------- */
  var themeBtn = document.getElementById('theme-toggle');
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
    if (darkQuery) {
      if (darkQuery.addEventListener) darkQuery.addEventListener('change', syncThemeButton);
      else if (darkQuery.addListener) darkQuery.addListener(syncThemeButton);
    }
  }

  /* ---------- Mobile menu ---------- */
  var menuBtn = document.getElementById('menu-toggle');
  var nav = document.getElementById('site-nav');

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
    if (window.matchMedia) {
      var wide = window.matchMedia('(min-width: 820px)');
      var onWide = function (e) { if (e.matches) setMenu(false); };
      if (wide.addEventListener) wide.addEventListener('change', onWide);
      else if (wide.addListener) wide.addListener(onWide);
    }
  }

  /* ---------- Current-section highlight and back-to-top ---------- */
  var sections = [].slice.call(document.querySelectorAll('main section[id]'));
  var navLinks = {};
  if (nav) {
    [].forEach.call(nav.querySelectorAll('a[href^="#"]'), function (a) {
      navLinks[a.getAttribute('href').slice(1)] = a;
    });
  }
  var toTop = document.querySelector('.to-top');
  var ticking = false;

  function update() {
    ticking = false;
    var line = window.innerHeight * 0.3;
    var current = null;
    sections.forEach(function (s) {
      if (s.getBoundingClientRect().top <= line) current = s.id;
    });
    var atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (atBottom && sections.length) current = sections[sections.length - 1].id;

    Object.keys(navLinks).forEach(function (id) {
      if (id === current) navLinks[id].setAttribute('aria-current', 'true');
      else navLinks[id].removeAttribute('aria-current');
    });
    if (toTop) toTop.classList.toggle('show', window.scrollY > 700);
  }

  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
  }, { passive: true });
  window.addEventListener('resize', update);
  update();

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
  var list = document.getElementById('pub-list');
  if (list) {
    var items = [].slice.call(list.children);
    var input = document.getElementById('pub-search');
    var filters = [].slice.call(document.querySelectorAll('.filter'));
    var count = document.getElementById('pub-count');
    var empty = document.getElementById('pub-empty');
    var clear = document.getElementById('pub-clear');
    var type = 'all';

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
})();
