/* Contract signing: approval-to-signature animation. */
(function () {
  var root = document.getElementById('flow');
  if (!root) return;
  var vp = document.getElementById('vp'),
    track = document.getElementById('track');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* reduced motion: the stage starts still (no autoplay, no motion), but the controls stay and Play overrides the OS setting */
  root.classList.add('live');
  vp.setAttribute(
    'aria-hidden',
    'true',
  ); /* the text transcript below carries the content for assistive tech */
  var N = 4,
    scenes = [0, 1, 2, 3].map(function (i) {
      return document.getElementById('s' + i);
    });
  var done = document.getElementById('done');
  var steps = [].slice.call(root.querySelectorAll('.step')),
    play = document.getElementById('play'),
    playT = document.getElementById('play-t'),
    bar = document.getElementById('bar');
  var HOLD = [2200, 2200, 2600, 2200]; /* about 9.2 s per loop */
  var cur = 0,
    timer = null,
    running = !reduce,
    t0 = 0,
    raf = 0,
    pending = [];
  function size() {
    var w = vp.clientWidth,
      sw = Math.min(680, Math.max(240, w - 32)),
      dw = Math.min(860, Math.max(240, w - 32));
    root.style.setProperty('--sw', sw + 'px');
    root.style.setProperty('--dw', dw + 'px');
    var fl = root.querySelector('.flow');
    if (fl) root.style.setProperty('--pw', fl.offsetWidth + 'px');
    place(false);
  }
  function mark() {
    scenes.forEach(function (e) {
      e.removeAttribute('data-cur');
    });
    scenes[cur].setAttribute('data-cur', '');
  }
  function place(animate) {
    var s = scenes[cur],
      x = vp.clientWidth / 2 - (s.offsetLeft + s.offsetWidth / 2);
    if (!animate || (reduce && !root.classList.contains('played'))) {
      track.style.transition = 'none';
      track.style.transform = 'translateX(' + x + 'px)';
      track.offsetHeight;
      track.style.transition = '';
    } else track.style.transform = 'translateX(' + x + 'px)';
    /* stage height is fixed in CSS (--vh per breakpoint): no jump of the page below */
    mark();
  }
  function later(fn, ms) {
    var id = setTimeout(fn, ms);
    pending.push(id);
  }
  function popIn(els, delay, gap) {
    els.forEach(function (el) {
      el.classList.add('out');
    });
    els.forEach(function (el, k) {
      later(
        function () {
          el.classList.remove('out');
        },
        delay + k * (gap || 110),
      );
    });
  }
  function reveal(i) {
    var sc = scenes[i];
    if (i === 3) {
      done.classList.add('out');
      later(function () {
        done.classList.remove('out');
      }, 450);
      return;
    }
    popIn([].slice.call(sc.querySelectorAll('.tile,.pop')), 450, 70);
  }
  function go(i, o) {
    o = o || {};
    var animate = o.animate !== false,
      pop = o.pop !== false && !(reduce && !root.classList.contains('played'));
    pending.forEach(clearTimeout);
    pending = [];
    [].slice.call(root.querySelectorAll('.out')).forEach(function (el) {
      el.classList.remove('out');
    });
    cur = i;
    steps.forEach(function (bt, k) {
      if (k === i) bt.setAttribute('aria-current', 'step');
      else bt.removeAttribute('aria-current');
    });
    place(animate);
    if (pop) reveal(i);
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    bar.style.width = '0';
    if (!running) return;
    t0 = performance.now();
    var d = HOLD[cur];
    var tick = function (n) {
      bar.style.width = Math.min(100, ((n - t0) / d) * 100) + '%';
      if (n - t0 < d) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    timer = setTimeout(function () {
      go((cur + 1) % N);
    }, d);
  }
  function setRunning(r) {
    running = r;
    play.dataset.paused = String(!r);
    playT.textContent = r ? play.dataset.labelPause : play.dataset.labelPlay;
    root.classList.toggle('paused', !r);
    var sn = root.querySelectorAll('.snip');
    for (var k = 0; k < sn.length; k++) sn[k].style.animationPlayState = r ? 'running' : 'paused';
    schedule();
  }
  steps.forEach(function (bt) {
    bt.addEventListener('click', function () {
      go(+bt.dataset.go);
    });
  });
  play.addEventListener('click', function () {
    if (reduce && !running) {
      root.classList.add('played');
    }
    setRunning(!running);
  });
  if ('ResizeObserver' in window) new ResizeObserver(size).observe(vp);
  else window.addEventListener('resize', size);
  size();
  var first = 0;
  if (reduce) {
    running = false;
    play.dataset.paused = 'true';
    playT.textContent = play.dataset.labelPlay;
    root.classList.add('paused');
    [].forEach.call(root.querySelectorAll('.snip'), function (s) {
      s.style.animationPlayState = 'paused';
    });
    first = N - 1;
  }
  go(first, { animate: false, pop: false });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
})();
