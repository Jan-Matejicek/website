/* Root page: send visitors to the language they chose before, otherwise by browser language. */
(function () {
  var lang = '';
  try {
    lang = localStorage.getItem('gv-lang') || '';
  } catch (e) {}
  if (lang !== 'cs' && lang !== 'en') lang = /^(cs|sk)/i.test(navigator.language || '') ? 'cs' : 'en';
  location.replace(lang + '/' + location.search + location.hash);
})();
