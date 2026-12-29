/* Solution pages: sticky demo button and the rotating phone preview. */
(function () {
  var s = document.getElementById('stk'),
    h = document.querySelector('.hero .ctas');
  if (s && h && 'IntersectionObserver' in window) {
    s.classList.add('off');
    new IntersectionObserver(function (en) {
      en.forEach(function (i) {
        s.classList.toggle('off', i.isIntersecting || i.boundingClientRect.top > 0);
      });
    }).observe(h);
    ['demo2'].forEach(function (id) {
      var f = document.getElementById(id);
      if (f)
        new IntersectionObserver(function (en) {
          en.forEach(function (i) {
            if (i.isIntersecting) s.classList.add('off');
          });
        }).observe(f);
    });
  }
  /* rotating phone mock: five screens, about 2 s each; reduced motion keeps screen 1 */
  var scr = [].slice.call(document.querySelectorAll('.phone .scr'));
  if (scr.length && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    var k = 0;
    setInterval(function () {
      scr[k].classList.remove('on');
      k = (k + 1) % scr.length;
      scr[k].classList.add('on');
    }, 2000);
  }
})();
