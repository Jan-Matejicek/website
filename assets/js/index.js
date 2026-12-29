/* Home page: industry carousel dots and the hero journey animation. */
(function () {
  const ind = document.getElementById('ind'),
    dots = document.getElementById('ind-dots'),
    cards = [...ind.children];
  cards.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', dots.dataset.label + ' ' + (i + 1));
    b.addEventListener('click', () =>
      ind.scrollTo({ left: c.offsetLeft - ind.offsetLeft, behavior: 'smooth' }),
    );
    dots.appendChild(b);
  });
  function upd() {
    const i = Math.round(ind.scrollLeft / ((cards[1]?.offsetLeft || 1) - cards[0].offsetLeft));
    [...dots.children].forEach((b, k) =>
      b.setAttribute('aria-current', String(k === Math.min(i, cards.length - 1))),
    );
    dots.hidden = ind.scrollWidth <= ind.clientWidth + 4;
  }
  ind.addEventListener('scroll', upd, { passive: true });
  new ResizeObserver(upd).observe(ind);
  upd();
})();

(function () {
  const vp = document.getElementById('vp'),
    track = document.getElementById('track');
  const N = 5,
    scenes = [...Array(N)].map((_, i) => document.getElementById('s' + i));
  const subA = document.getElementById('s3a'),
    subB = document.getElementById('s3b');
  const steps = [...document.querySelectorAll('.step')],
    play = document.getElementById('play'),
    bar = document.getElementById('bar');
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOLD = [3200, 3200, 2600, 5200, 3000],
    SUB_AT = 2200;
  let cur = 0,
    sub = 0,
    timer = null,
    subTimer = null,
    running = !reduce,
    t0 = 0,
    raf = 0,
    pending = [];

  function size() {
    const w = vp.clientWidth,
      mobile = window.matchMedia('(max-width:640px)').matches;
    const u = mobile ? Math.min(96, (w - 24) / 4) : Math.min(124, Math.max(62, w / 7.4));
    track.style.setProperty('--u', u + 'px');
    vp.style.setProperty('--vh', 3 * u + 12 + 'px');
    place(false);
  }
  const fits = () => scenes[3].offsetWidth <= vp.clientWidth - 24;
  function target() {
    if (cur !== 3) return scenes[cur];
    return sub ? subB : subA;
  }
  function place(animate) {
    const s = target(),
      x = vp.clientWidth / 2 - (s.offsetLeft + s.offsetWidth / 2);
    if (!animate || reduce) {
      track.style.transition = 'none';
      track.style.transform = 'translateX(' + x + 'px)';
      track.offsetHeight;
      track.style.transition = '';
    } else track.style.transform = 'translateX(' + x + 'px)';
  }
  function later(fn, ms) {
    const id = setTimeout(fn, ms);
    pending.push(id);
  }
  function popIn(els, delay) {
    els.forEach((el) => el.classList.add('out'));
    els.forEach((el, k) => later(() => el.classList.remove('out'), delay + k * 110));
  }
  function reveal(i) {
    if (i === 4) {
      const d = document.getElementById('done');
      d.classList.add('out');
      later(() => d.classList.remove('out'), 700);
      return;
    }
    if (i === 3) {
      popIn([...subA.querySelectorAll('.tile')], 650);
      subB.querySelectorAll('.tile').forEach((t) => t.classList.add('out'));
      return;
    }
    popIn([...scenes[i].querySelectorAll('.tile')], 650);
  }
  function setSub(n, { pop = true } = {}) {
    sub = n;
    steps[3].dataset.sub = String(n);
    if (n === 1) {
      if (pop && !reduce) popIn([...subB.querySelectorAll('.tile')], 450);
      else subB.querySelectorAll('.tile').forEach((t) => t.classList.remove('out'));
      place(true);
    }
  }
  function go(i, { animate = true, pop = true } = {}) {
    pending.forEach(clearTimeout);
    pending = [];
    clearTimeout(subTimer);
    document.querySelectorAll('.tile.out').forEach((el) => el.classList.remove('out'));
    cur = i;
    sub = 0;
    steps.forEach((b, k) => {
      if (k === i) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
    delete steps[3].dataset.sub;
    if (i === 3) steps[3].dataset.sub = '0';
    place(animate);
    if (pop && !reduce) reveal(i);
    if (i === 3) subTimer = setTimeout(() => setSub(1, { pop }), reduce ? 1500 : SUB_AT);
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    bar.style.width = '0';
    if (!running) return;
    t0 = performance.now();
    const d = HOLD[cur];
    const tick = (n) => {
      bar.style.width = Math.min(100, ((n - t0) / d) * 100) + '%';
      if (n - t0 < d) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    timer = setTimeout(() => go((cur + 1) % N), d);
  }
  function setRunning(r) {
    running = r;
    play.setAttribute('aria-pressed', String(!r));
    play.setAttribute('aria-label', r ? play.dataset.labelPause : play.dataset.labelPlay);
    schedule();
  }
  steps.forEach((b) => b.addEventListener('click', () => go(+b.dataset.go)));
  play.addEventListener('click', () => setRunning(!running));
  if (reduce) setRunning(false);
  new ResizeObserver(size).observe(vp);
  size();
  go(0, { animate: false, pop: false });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => place(false));
})();
