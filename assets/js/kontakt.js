/* Contact form and the enquiry source line on the thank-you page. */
(function () {
  'use strict';

  /* Form backend. Set the URL that should receive the enquiry (CRM webhook, form handler, serverless function).
     The fields are sent as JSON by POST: jmeno, email, spolecnost, telefon, zajem, zprava, souhlas, zdroj, jazyk.
     While it is empty, nothing can be sent: the form validates and then asks the visitor to write by email. */
  var FORM_ENDPOINT = '';

  var lang = document.documentElement.lang === 'en' ? 'en' : 'cs';

  var SOURCE_NAMES = {
    cs: {
      index: 'Úvodní stránka',
      identyc: 'Ověření identity',
      finspector: 'Ověření úvěruschopnosti',
      signature: 'Podpis smlouvy',
      'pripadove-studie': 'Případové studie',
      'pripadove-studie-bencont': 'Případová studie Bencont',
      'pripadove-studie-zaplo': 'Případová studie Zaplo',
      'pripadove-studie-comfort-money-group': 'Případová studie Comfort Money Group',
      'pripadove-studie-trinity-bank': 'Případová studie Trinity Bank',
      blog: 'Blog',
      'blog-ccd2': 'Blog: CCD2',
      'o-nas': 'O nás',
      'ochrana-osobnich-udaju': 'Ochrana osobních údajů',
    },
    en: {
      index: 'Home page',
      identyc: 'Identity verification',
      finspector: 'Creditworthiness assessment',
      signature: 'Contract signing',
      'pripadove-studie': 'Case studies',
      'pripadove-studie-bencont': 'Bencont case study',
      'pripadove-studie-zaplo': 'Zaplo case study',
      'pripadove-studie-comfort-money-group': 'Comfort Money Group case study',
      'pripadove-studie-trinity-bank': 'Trinity Bank case study',
      blog: 'Blog',
      'blog-ccd2': 'Blog: CCD2',
      'o-nas': 'About us',
      'ochrana-osobnich-udaju': 'Privacy policy',
    },
  }[lang];

  var MSG = {
    cs: {
      jmeno: 'Vyplňte své jméno a příjmení.',
      emailEmpty: 'Vyplňte e-mail, na který se vám ozveme.',
      emailBad: 'Zkontrolujte e-mail. Má mít tvar jmeno@firma.cz.',
      spolecnost: 'Vyplňte název společnosti.',
      telefon: 'Zkontrolujte telefon. Stačí číslice, mezery a předvolba, například +420 123 456 789.',
      souhlas: 'Pro odeslání poptávky potřebujeme váš souhlas se zpracováním údajů.',
      sending: 'Odesíláme…',
      sendError:
        'Poptávku se nepodařilo odeslat. Zkuste to prosím znovu za chvíli, nebo nám napište na hello@goodveri.com.',
    },
    en: {
      jmeno: 'Please enter your full name.',
      emailEmpty: 'Please enter the email address we should reply to.',
      emailBad: 'Please check the email address. It should look like name@company.com.',
      spolecnost: 'Please enter your company name.',
      telefon:
        'Please check the phone number. Use digits, spaces and a country code, for example +420 123 456 789.',
      souhlas: 'We need your consent to data processing to handle the enquiry.',
      sending: 'Sending…',
      sendError:
        'Your enquiry could not be sent. Please try again in a moment or write to us at hello@goodveri.com.',
    },
  }[lang];

  function param(name) {
    var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search);
    if (!m) return '';
    var v = '';
    try {
      v = decodeURIComponent(m[1].replace(/\+/g, ' '));
    } catch (e) {
      return '';
    }
    return /^[a-z0-9-]{1,60}$/.test(v) ? v : '';
  }

  var zdroj = param('zdroj');

  /* thank-you page: where the enquiry came from */
  var srcLine = document.getElementById('src-line');
  if (srcLine && SOURCE_NAMES[zdroj]) {
    document.getElementById('src-name').textContent = SOURCE_NAMES[zdroj];
    srcLine.hidden = false;
  }

  var form = document.getElementById('demo-form');
  if (!form) return;

  var fields = {
    jmeno: document.getElementById('f-jmeno'),
    email: document.getElementById('f-email'),
    spolecnost: document.getElementById('f-spolecnost'),
    telefon: document.getElementById('f-telefon'),
    souhlas: document.getElementById('f-souhlas'),
  };
  var zajem = document.getElementById('f-zajem');
  var zprava = document.getElementById('f-zprava');
  var web = document.getElementById('f-web');
  var zdrojInput = document.getElementById('f-zdroj');
  var summary = document.getElementById('err-sum');
  var summaryList = document.getElementById('err-list');
  var sendErr = document.getElementById('send-err');
  var submitBtn = document.getElementById('submit-btn');
  var submitLabel = submitBtn.textContent;
  var busy = false;

  /* source (?zdroj=): hidden field and pre-selected interest */
  if (zdroj) {
    zdrojInput.value = zdroj;
    var interest = { finspector: 2, identyc: 1, signature: 3 }[zdroj];
    if (interest) zajem.selectedIndex = interest;
  }

  /* validators: return '' when valid, else the message */
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var rules = {
    jmeno: function (el) {
      return el.value.trim() ? '' : MSG.jmeno;
    },
    email: function (el) {
      var v = el.value.trim();
      if (!v) return MSG.emailEmpty;
      return EMAIL.test(v) ? '' : MSG.emailBad;
    },
    spolecnost: function (el) {
      return el.value.trim() ? '' : MSG.spolecnost;
    },
    telefon: function (el) {
      var v = el.value.trim();
      if (!v) return '';
      var digits = v.replace(/\D/g, '');
      return /^[+()\d\s.\-\/]+$/.test(v) && digits.length >= 7 && digits.length <= 15 ? '' : MSG.telefon;
    },
    souhlas: function (el) {
      return el.checked ? '' : MSG.souhlas;
    },
  };
  var order = ['jmeno', 'email', 'spolecnost', 'telefon', 'souhlas'];

  function errEl(name) {
    return document.getElementById('e-' + name);
  }
  function describedBase(el) {
    return (el.getAttribute('data-desc') || '').trim();
  }

  function setError(name, message) {
    var el = fields[name],
      box = errEl(name),
      base = describedBase(el);
    if (message) {
      el.setAttribute('aria-invalid', 'true');
      box.textContent = message;
      box.hidden = false;
      el.setAttribute('aria-describedby', (base + ' e-' + name).trim());
    } else {
      el.removeAttribute('aria-invalid');
      box.textContent = '';
      box.hidden = true;
      if (base) el.setAttribute('aria-describedby', base);
      else el.removeAttribute('aria-describedby');
    }
  }
  function check(name) {
    var m = rules[name](fields[name]);
    setError(name, m);
    return m;
  }

  function renderSummary(errors) {
    if (!errors.length) {
      summary.hidden = true;
      summaryList.innerHTML = '';
      return;
    }
    summaryList.innerHTML = '';
    errors.forEach(function (e) {
      var li = document.createElement('li'),
        a = document.createElement('a');
      a.href = '#f-' + e.name;
      a.textContent = e.message;
      a.addEventListener('click', function (ev) {
        ev.preventDefault();
        fields[e.name].focus();
      });
      li.appendChild(a);
      summaryList.appendChild(li);
    });
    summary.hidden = false;
  }

  function validateAll() {
    var errors = [];
    order.forEach(function (n) {
      var m = check(n);
      if (m) errors.push({ name: n, message: m });
    });
    return errors;
  }

  /* inline validation: on blur once the field has been touched; clear the error while typing */
  order.forEach(function (n) {
    var el = fields[n];
    el.addEventListener('blur', function () {
      if (el.value !== '' || el.checked || el.getAttribute('aria-invalid')) check(n);
    });
    var ev = el.type === 'checkbox' ? 'change' : 'input';
    el.addEventListener(ev, function () {
      if (el.getAttribute('aria-invalid') && !rules[n](el)) {
        setError(n, '');
        refreshSummary();
      }
    });
  });
  function refreshSummary() {
    var errors = order
      .filter(function (n) {
        return fields[n].getAttribute('aria-invalid') === 'true';
      })
      .map(function (n) {
        return { name: n, message: errEl(n).textContent };
      });
    renderSummary(errors);
  }

  function goThanks() {
    location.href = form.getAttribute('action') + (zdroj ? '?zdroj=' + encodeURIComponent(zdroj) : '');
  }

  function showSendError() {
    sendErr.textContent = MSG.sendError;
    sendErr.hidden = false;
    sendErr.focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    sendErr.hidden = true;
    var errors = validateAll();
    renderSummary(errors);
    if (errors.length) {
      summary.focus();
      return;
    }

    // honeypot: bots fill the hidden field; pretend success, send nothing
    if (web && web.value) {
      goThanks();
      return;
    }

    if (!FORM_ENDPOINT) {
      showSendError();
      return;
    }

    busy = true;
    submitBtn.disabled = true;
    submitBtn.textContent = MSG.sending;
    var payload = {
      jmeno: fields.jmeno.value.trim(),
      email: fields.email.value.trim(),
      spolecnost: fields.spolecnost.value.trim(),
      telefon: fields.telefon.value.trim(),
      zajem: zajem.value,
      zprava: zprava.value.trim(),
      souhlas: true,
      zdroj: zdroj,
      jazyk: lang,
    };
    fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        goThanks();
      })
      .catch(function () {
        busy = false;
        submitBtn.disabled = false;
        submitBtn.textContent = submitLabel;
        showSendError();
      });
  });
})();
