/* Goodveri: header, dropdown, mobile menu, CCD2 bar and language switch. */
(function () {
  'use strict';
  var header = document.getElementById('site-header');
  if (!header) return;
  header.classList.add('gv-js');

  // remember the chosen language; the root index.html redirects by it
  Array.prototype.forEach.call(document.querySelectorAll('a[data-lang]'), function (a) {
    a.addEventListener('click', function () {
      try {
        localStorage.setItem('gv-lang', a.getAttribute('data-lang'));
      } catch (e) {}
      if (location.search) a.search = location.search;
    });
  });

  // CCD2 bar
  var bar = document.getElementById('gv-ccd2'),
    x = document.getElementById('gv-ccd2-x');
  try {
    if (bar && sessionStorage.getItem('gv-ccd2-closed') === '1') bar.hidden = true;
  } catch (e) {}
  if (x)
    x.addEventListener('click', function () {
      bar.hidden = true;
      try {
        sessionStorage.setItem('gv-ccd2-closed', '1');
      } catch (e) {}
    });

  // dropdown: hover, focus, click; Esc and outside click close
  var dd = header.querySelector('.gv-dd'),
    btn = document.getElementById('gv-dd-btn'),
    menu = document.getElementById('gv-dd-menu');
  var isOpen = false,
    pinned = false,
    suppress = false,
    timer = 0;
  function open() {
    clearTimeout(timer);
    if (isOpen) return;
    isOpen = true;
    btn.setAttribute('aria-expanded', 'true');
    menu.classList.add('is-open');
  }
  function close() {
    clearTimeout(timer);
    isOpen = false;
    pinned = false;
    btn.setAttribute('aria-expanded', 'false');
    menu.classList.remove('is-open');
  }
  function items() {
    return Array.prototype.slice.call(menu.querySelectorAll('a'));
  }
  dd.addEventListener('mouseenter', function () {
    if (!suppress) open();
  });
  dd.addEventListener('mouseleave', function () {
    suppress = false;
    if (!pinned) timer = setTimeout(close, 140);
  });
  btn.addEventListener('focus', function () {
    if (!suppress) open();
  });
  btn.addEventListener('click', function () {
    if (isOpen && pinned) {
      close();
      suppress = true;
      return;
    }
    open();
    pinned = true;
  });
  btn.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      open();
      pinned = true;
      var it = items();
      if (it[0]) it[0].focus();
    }
  });
  menu.addEventListener('keydown', function (e) {
    var it = items(),
      i = it.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      it[(i + 1) % it.length].focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (i <= 0) btn.focus();
      else it[i - 1].focus();
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen) {
      var inside = dd.contains(document.activeElement);
      close();
      if (inside) {
        suppress = true;
        btn.focus();
        setTimeout(function () {
          suppress = false;
        }, 0);
      }
    }
  });
  document.addEventListener('click', function (e) {
    if (isOpen && !dd.contains(e.target)) close();
  });
  dd.addEventListener('focusout', function (e) {
    if ((!e.relatedTarget || !dd.contains(e.relatedTarget)) && !dd.matches(':hover')) close();
  });

  // mobile drawer
  var m = document.getElementById('gv-menu'),
    mn = document.getElementById('gv-mob');
  function set(o) {
    m.setAttribute('aria-expanded', String(o));
    mn.setAttribute('data-open', String(o));
    m.textContent = m.getAttribute(o ? 'data-label-close' : 'data-label-open');
  }
  m.addEventListener('click', function () {
    set(m.getAttribute('aria-expanded') !== 'true');
  });
  mn.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('a')) set(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && m.getAttribute('aria-expanded') === 'true') {
      set(false);
      m.focus();
    }
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 960) set(false);
  });
})();
