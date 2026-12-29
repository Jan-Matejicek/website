/* Goodveri prototype: contact form (kontakt.html). Plain JS, no dependencies, works from file://.
   Prototype behaviour: client-side validation, then a redirect to kontakt-dekujeme.html?zdroj=...
   Nothing is stored or sent anywhere unless FORM_ENDPOINT is set. */
(function () {
  'use strict';

  /* ===================================================================================
     BACKEND / CMS INTEGRATION POINT
     Put the real form endpoint (CMS form handler, CRM webhook, serverless function) here.
       ''  (empty)  = prototype mode: validate, then redirect to the thank-you page. No data is sent or stored.
       'https://...' = the validated fields are sent as JSON with fetch() (POST, application/json);
                       the redirect to the thank-you page happens only after a 2xx answer,
                       otherwise the error message "Poptávku se nepodařilo odeslat..." is shown.
     JSON fields: jmeno, email, spolecnost, telefon, zajem, zprava, souhlas (true), zdroj.
     =================================================================================== */
  var FORM_ENDPOINT = '';

  var THANKS = 'kontakt-dekujeme.html';
  var SOURCE_NAMES = {
    'index': 'Úvodní stránka', 'identyc': 'Ověření identity', 'finspector': 'Ověření úvěruschopnosti',
    'signature': 'Podpis smlouvy', 'pripadove-studie': 'Případové studie',
    'pripadove-studie-bencont': 'Případová studie Bencont', 'pripadove-studie-zaplo': 'Případová studie Zaplo', 'pripadove-studie-comfort-money-group': 'Případová studie Comfort Money Group', 'pripadove-studie-trinity-bank': 'Případová studie Trinity Bank',
    'pripadove-studie-flexifin': 'Případová studie FlexiFin', 'blog': 'Blog', 'blog-ccd2': 'Blog: CCD2',
    'o-nas': 'O nás', 'ochrana-osobnich-udaju': 'Ochrana osobních údajů'
  };
  var INTEREST_BY_SOURCE = { 'identyc': 'Ověření identity', 'finspector': 'Ověření úvěruschopnosti', 'signature': 'Podpis smlouvy' };

  var MSG = {
    jmeno: 'Vyplňte své jméno a příjmení.',
    emailEmpty: 'Vyplňte e-mail, na který se vám ozveme.',
    emailBad: 'Zkontrolujte e-mail. Má mít tvar jmeno@firma.cz.',
    spolecnost: 'Vyplňte název společnosti.',
    telefon: 'Zkontrolujte telefon. Stačí číslice, mezery a předvolba, například +420 123 456 789.',
    souhlas: 'Pro odeslání poptávky potřebujeme váš souhlas se zpracováním údajů.',
    summary: 'Některá pole nejsou vyplněná správně. Opravte prosím označená pole.',
    sending: 'Odesíláme…',
    sendError: 'Poptávku se nepodařilo odeslat. Zkuste to prosím znovu za chvíli, nebo nám napište na hello@goodveri.com.'
  };

  var form = document.getElementById('demo-form');
  if (!form) return;

  function param(name) {
    var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search);
    if (!m) return '';
    var v = '';
    try { v = decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch (e) { return ''; }
    return /^[a-z0-9-]{1,60}$/.test(v) ? v : '';
  }

  var fields = {
    jmeno: document.getElementById('f-jmeno'),
    email: document.getElementById('f-email'),
    spolecnost: document.getElementById('f-spolecnost'),
    telefon: document.getElementById('f-telefon'),
    souhlas: document.getElementById('f-souhlas')
  };
  var zajem = document.getElementById('f-zajem');
  var zprava = document.getElementById('f-zprava');
  var web = document.getElementById('f-web');
  var zdrojInput = document.getElementById('f-zdroj');
  var summary = document.getElementById('err-sum');
  var summaryList = document.getElementById('err-list');
  var sendErr = document.getElementById('send-err');
  var submitBtn = document.getElementById('submit-btn');
  var busy = false;

  /* source (?zdroj=): hidden field, muted line, pre-selected interest */
  var zdroj = param('zdroj');
  if (zdroj) {
    zdrojInput.value = zdroj;
    var line = document.getElementById('src-line');
    if (line) {
      document.getElementById('src-name').textContent = SOURCE_NAMES[zdroj] || zdroj;
      line.hidden = false;
    }
    if (INTEREST_BY_SOURCE[zdroj]) {
      for (var i = 0; i < zajem.options.length; i++) {
        if (zajem.options[i].text === INTEREST_BY_SOURCE[zdroj]) { zajem.selectedIndex = i; break; }
      }
    }
  }

  /* validators: return '' when valid, else the message */
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var rules = {
    jmeno: function (el) { return el.value.trim() ? '' : MSG.jmeno; },
    email: function (el) {
      var v = el.value.trim();
      if (!v) return MSG.emailEmpty;
      return EMAIL.test(v) ? '' : MSG.emailBad;
    },
    spolecnost: function (el) { return el.value.trim() ? '' : MSG.spolecnost; },
    telefon: function (el) {
      var v = el.value.trim();
      if (!v) return '';
      var digits = v.replace(/\D/g, '');
      return (/^[+()\d\s.\-\/]+$/.test(v) && digits.length >= 7 && digits.length <= 15) ? '' : MSG.telefon;
    },
    souhlas: function (el) { return el.checked ? '' : MSG.souhlas; }
  };
  var order = ['jmeno', 'email', 'spolecnost', 'telefon', 'souhlas'];

  function errEl(name) { return document.getElementById('e-' + name); }
  function describedBase(el) { return (el.getAttribute('data-desc') || '').trim(); }

  function setError(name, message) {
    var el = fields[name], box = errEl(name), base = describedBase(el);
    if (message) {
      el.setAttribute('aria-invalid', 'true');
      box.textContent = message; box.hidden = false;
      el.setAttribute('aria-describedby', (base + ' e-' + name).trim());
    } else {
      el.removeAttribute('aria-invalid');
      box.textContent = ''; box.hidden = true;
      if (base) el.setAttribute('aria-describedby', base); else el.removeAttribute('aria-describedby');
    }
  }
  function check(name) { var m = rules[name](fields[name]); setError(name, m); return m; }

  function labelOf(name) {
    var l = form.querySelector('label[for="f-' + name + '"]');
    return l ? l.firstChild.textContent.trim() : name;
  }

  function renderSummary(errors) {
    if (!errors.length) { summary.hidden = true; summaryList.innerHTML = ''; return; }
    summaryList.innerHTML = '';
    errors.forEach(function (e) {
      var li = document.createElement('li'), a = document.createElement('a');
      a.href = '#f-' + e.name; a.textContent = e.message;
      a.addEventListener('click', function (ev) { ev.preventDefault(); fields[e.name].focus(); });
      li.appendChild(a); summaryList.appendChild(li);
    });
    summary.hidden = false;
  }

  function validateAll() {
    var errors = [];
    order.forEach(function (n) { var m = check(n); if (m) errors.push({ name: n, message: m }); });
    return errors;
  }

  /* inline validation: on blur once the field has been touched; clear the error while typing */
  order.forEach(function (n) {
    var el = fields[n], touched = false;
    el.addEventListener('blur', function () { touched = true; if (el.value !== '' || el.checked || el.getAttribute('aria-invalid')) check(n); });
    var ev = (el.type === 'checkbox') ? 'change' : 'input';
    el.addEventListener(ev, function () { if (el.getAttribute('aria-invalid') && !rules[n](el)) { setError(n, ''); refreshSummary(); } });
  });
  function refreshSummary() {
    var errors = order.filter(function (n) { return fields[n].getAttribute('aria-invalid') === 'true'; })
      .map(function (n) { return { name: n, message: errEl(n).textContent }; });
    renderSummary(errors);
  }

  function goThanks() {
    location.href = THANKS + (zdroj ? '?zdroj=' + encodeURIComponent(zdroj) : '');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    sendErr.hidden = true;
    var errors = validateAll();
    renderSummary(errors);
    if (errors.length) { summary.focus(); return; }

    // honeypot: bots fill the hidden field; pretend success, send nothing
    if (web && web.value) { goThanks(); return; }

    if (!FORM_ENDPOINT) { goThanks(); return; }   // prototype mode: nothing is sent or stored

    busy = true; submitBtn.disabled = true; submitBtn.textContent = MSG.sending;
    var payload = {
      jmeno: fields.jmeno.value.trim(), email: fields.email.value.trim(), spolecnost: fields.spolecnost.value.trim(),
      telefon: fields.telefon.value.trim(), zajem: zajem.value, zprava: zprava.value.trim(), souhlas: true, zdroj: zdroj
    };
    fetch(FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); goThanks(); })
      .catch(function () {
        busy = false; submitBtn.disabled = false; submitBtn.textContent = 'Odeslat';
        sendErr.textContent = MSG.sendError; sendErr.hidden = false; sendErr.focus();
      });
  });

  /* thank-you page uses the same ?zdroj= parsing: see the inline script in kontakt-dekujeme.html */
})();
