/* kralosan.tv — оформлення пакета і ДЕМО-оплата.
   Нічого нікуди не надсилається: усе відбувається в браузері.
   Справжня інтеграція (LiqPay): сервер формує data + signature,
   браузер відправляє форму на https://www.liqpay.ua/api/3/checkout,
   результат приходить на server_url (callback) — див. README. */
(function () {
  'use strict';
  var d = document;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var RATE = 41.5;          /* демо-курс $ → ₴ */
  var QUARTER_OFF = .15;
  var PROMOS = { KRALO10: .10 };

  var PLANS = {
    spark: { name: 'Spark', price: 149, desc: '1 нарізчик · 20 кліпів · 1 платформа', tag: 'Для старту' },
    surge: { name: 'Surge', price: 389, desc: '3 нарізчики · 60 кліпів · 3 платформи', tag: 'Популярний', hot: true },
    overdrive: { name: 'Overdrive', price: 790, desc: '6 нарізчиків + менеджер · 150 кліпів', tag: 'Максимум' }
  };

  /* ── параметри з посилання ── */
  var q = new URLSearchParams(location.search);
  var state = {
    plan: PLANS[q.get('plan')] || q.get('plan') === 'custom' ? q.get('plan') : 'surge',
    period: q.get('period') === 'quarter' ? 'quarter' : 'month',
    promo: null,
    method: 'card'
  };
  if (!state.plan) state.plan = 'surge';
  if (q.get('plan') === 'custom') {
    var price = Math.max(50, Math.min(5000, parseInt(q.get('price'), 10) || 300));
    var cl = parseInt(q.get('clippers'), 10) || 2, clips = parseInt(q.get('clips'), 10) || 40;
    var plats = (q.get('plats') || 'tt').split(',').filter(Boolean).length;
    PLANS.custom = { name: 'Свій пакет', price: price, desc: cl + ' нарізч. · ' + clips + ' кліпів · ' + plats + ' платф.', tag: 'Конструктор' };
  }

  var money = function (v) {
    var r = Math.round(v * 100) / 100, whole = r % 1 === 0;
    return '$' + r.toLocaleString('en-US', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 });
  };
  var uah = function (v) { return '₴' + Math.round(v * RATE).toLocaleString('uk-UA'); };

  /* ── вибір пакета ── */
  var plansBox = $('#plans');
  var keys = Object.keys(PLANS);
  if (PLANS.custom) plansBox.classList.add('has-custom');
  plansBox.innerHTML = keys.map(function (k) {
    var p = PLANS[k];
    return '<label class="pl"><input type="radio" name="plan" value="' + k + '"' + (k === state.plan ? ' checked' : '') + '>' +
      '<span><b>' + p.name + '</b><small>' + p.desc + '</small><em class="pl-p" style="font-style:normal">$' + p.price + ' <i>/міс</i></em></span></label>';
  }).join('');
  $$('input[name=plan]').forEach(function (i) { i.addEventListener('change', function () { state.plan = i.value; render(); }); });

  /* ── період ── */
  var perBtns = $$('.co-period button');
  perBtns.forEach(function (b) {
    b.setAttribute('aria-checked', b.getAttribute('data-period') === state.period);
    b.addEventListener('click', function () {
      state.period = b.getAttribute('data-period');
      perBtns.forEach(function (x) { x.setAttribute('aria-checked', x === b); });
      render();
    });
  });

  /* ── промокод ── */
  function applyPromo() {
    var code = $('#promo').value.trim().toUpperCase();
    if (!code) return;
    if (PROMOS[code]) { state.promo = code; toast('Промокод ' + code + ' застосовано: −' + PROMOS[code] * 100 + '%'); }
    else { state.promo = null; toast('Такого промокоду немає'); }
    render();
  }
  $('#promoBtn').addEventListener('click', applyPromo);
  $('#promo').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); applyPromo(); } });

  /* ── розрахунок ── */
  function calc() {
    var p = PLANS[state.plan];
    var months = state.period === 'quarter' ? 3 : 1;
    var sub = p.price * months;
    var disc = state.period === 'quarter' ? sub * QUARTER_OFF : 0;
    var promo = state.promo ? (sub - disc) * PROMOS[state.promo] : 0;
    return { p: p, months: months, sub: sub, disc: disc, promo: promo, total: Math.round((sub - disc - promo) * 100) / 100 };
  }
  function nextDate(months) {
    var n = new Date(); n.setMonth(n.getMonth() + months);
    return n.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  function render() {
    var c = calc();
    $('#sumName').textContent = c.p.name;
    $('#sumDesc').textContent = c.p.desc;
    $('#sumTag').textContent = c.p.tag;
    $('#sumTag').className = 'pack-tag' + (c.p.hot ? ' pack-tag-hot' : '');
    $('#sumPerLbl').textContent = 'Пакет, ' + (c.months === 3 ? '3 місяці' : '1 місяць');
    $('#sumSub').textContent = money(c.sub);
    $('#rowDisc').hidden = !c.disc; $('#sumDisc').textContent = '−' + money(c.disc);
    $('#rowPromo').hidden = !c.promo; $('#sumPromo').textContent = '−' + money(c.promo); $('#promoName').textContent = state.promo || '';
    $('#sumTotal').textContent = money(c.total);
    $('#sumUah').textContent = '≈ ' + uah(c.total) + ' за курсом ' + RATE.toFixed(2).replace('.', ',') + ' (списання в гривнях)';
    $('#sumNext').textContent = 'Наступне списання: ' + nextDate(c.months);
    $('#payAmt').textContent = money(c.total);
    $('#paySub').textContent = state.method === 'liqpay' ? 'Далі — сторінка LiqPay. Сума: ' + uah(c.total) : 'Списання ' + uah(c.total) + ' · кожні ' + (c.months === 3 ? '3 місяці' : 'місяць');
  }

  /* ── кроки в шапці ── */
  var stepLis = $$('.steps li');
  if ('IntersectionObserver' in window) {
    var so = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        var n = +e.target.getAttribute('data-step');
        stepLis.forEach(function (li, i) { li.classList.toggle('on', i === n - 1); li.classList.toggle('done', i < n - 1); });
      });
    }, { rootMargin: '-40% 0px -50% 0px' });
    $$('.co-sec').forEach(function (s) { so.observe(s); });
  }

  /* ── способи оплати ── */
  function setMethod(m) {
    state.method = m;
    $$('input[name=method]').forEach(function (i) { i.checked = i.value === m; });
    $$('.pay-pane').forEach(function (p) { p.hidden = p.getAttribute('data-pane') !== m; });
    var label = { card: 'Оплатити', liqpay: 'Перейти до LiqPay', apple: 'Оплатити з Apple Pay', google: 'Оплатити з Google Pay' }[m];
    $('#payBtn').firstChild.nodeValue = label + ' ';
    render();
  }
  $$('input[name=method]').forEach(function (i) { i.addEventListener('change', function () { setMethod(i.value); }); });

  /* ── картка: форматування й превʼю ── */
  var fNum = $('#fNum'), fExp = $('#fExp'), fCvv = $('#fCvv'), fName = $('#fName');
  function brand(n) {
    if (/^4/.test(n)) return 'visa';
    if (/^(5[1-5]|2[2-7])/.test(n)) return 'mc';
    return '';
  }
  function luhn(n) {
    var s = 0, alt = false;
    for (var i = n.length - 1; i >= 0; i--) {
      var x = +n[i]; if (alt) { x *= 2; if (x > 9) x -= 9; } s += x; alt = !alt;
    }
    return n.length >= 13 && s % 10 === 0;
  }
  function paintCard() {
    var n = fNum.value.replace(/\D/g, '');
    var shown = (n + '•'.repeat(Math.max(0, 16 - n.length))).slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
    $('#ccNum').textContent = shown;
    var b = brand(n), cc = $('#cc'), br = $('#ccBrand');
    cc.className = 'cc' + (b ? ' ' + b : '');
    if (b === 'visa') { br.className = 'cc-brand'; br.textContent = 'VISA'; }
    else if (b === 'mc') { br.className = 'cc-brand mc-logo'; br.innerHTML = '<i></i><i></i>'; }
    else { br.className = 'cc-brand'; br.textContent = ''; }
    $('#ccExp').textContent = fExp.value || 'MM/YY';
    $('#ccName').textContent = fName.value.trim().toUpperCase() || "ІМ'Я ПРІЗВИЩЕ";
  }
  fNum.addEventListener('input', function () {
    var n = fNum.value.replace(/\D/g, '').slice(0, 16);
    fNum.value = n.replace(/(.{4})/g, '$1 ').trim();
    paintCard();
  });
  fExp.addEventListener('input', function (e) {
    var v = fExp.value.replace(/\D/g, '').slice(0, 4);
    if (v.length >= 3) v = v.slice(0, 2) + '/' + v.slice(2);
    else if (v.length === 2 && e.inputType !== 'deleteContentBackward') v += '/';
    fExp.value = v; paintCard();
  });
  fCvv.addEventListener('input', function () { fCvv.value = fCvv.value.replace(/\D/g, '').slice(0, 3); });
  fName.addEventListener('input', paintCard);
  $$('.lf input').forEach(function (i) { i.addEventListener('input', function () { i.classList.remove('err'); $('#coErr').hidden = true; }); });

  /* клік по тестовій картці в смузі «демо» — підставляє дані */
  $$('[data-fill]').forEach(function (c) {
    c.addEventListener('click', function () {
      setMethod('card');
      fNum.value = c.getAttribute('data-fill').replace(/(.{4})/g, '$1 ').trim();
      var y = (new Date().getFullYear() + 2) % 100;
      fExp.value = '12/' + y; fCvv.value = '123';
      if (!fName.value) fName.value = 'IVAN PETRENKO';
      paintCard();
      $('[data-pane=card]').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      toast('Тестову картку підставлено');
    });
  });

  /* ── валідація ── */
  function validate() {
    var bad = [];
    var mark = function (el, ok) { el.classList.toggle('err', !ok); if (!ok) bad.push(el); };
    var nick = $('[name=nick]'), email = $('[name=email]');
    mark(nick, nick.value.trim().length > 1);
    mark(email, /^\S+@\S+\.\S+$/.test(email.value.trim()));
    if (state.method === 'card') {
      var n = fNum.value.replace(/\D/g, '');
      mark(fNum, luhn(n));
      var m = fExp.value.match(/^(\d{2})\/(\d{2})$/), okExp = false;
      if (m) {
        var mm = +m[1], yy = 2000 + +m[2], now = new Date();
        okExp = mm >= 1 && mm <= 12 && (yy > now.getFullYear() || (yy === now.getFullYear() && mm >= now.getMonth() + 1));
      }
      mark(fExp, okExp);
      mark(fCvv, /^\d{3}$/.test(fCvv.value));
    }
    var err = $('#coErr');
    if (!$('#agree').checked) { err.textContent = 'Потрібна згода з умовами та автопродовженням.'; err.hidden = false; return false; }
    if (bad.length) {
      err.textContent = bad.indexOf(fNum) > -1 ? 'Перевір номер картки — схоже, в ньому помилка.' : 'Заповни виділені поля.';
      err.hidden = false; bad[0].focus(); return false;
    }
    err.hidden = true; return true;
  }

  /* ── вікно оплати ── */
  var modal = $('#payModal'), lastFocus;
  function view(name) {
    $$('.pm-view', modal).forEach(function (v) { v.hidden = v.getAttribute('data-view') !== name; });
    var f = $('.pm-view[data-view="' + name + '"] input, .pm-view[data-view="' + name + '"] .btn', modal);
    if (f) setTimeout(function () { f.focus(); }, 50);
  }
  function openModal() { lastFocus = d.activeElement; modal.hidden = false; d.body.style.overflow = 'hidden'; }
  function closeModal() { modal.hidden = true; d.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); }
  modal.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !$('[data-view=process]', modal).hidden) return;
    if (e.key === 'Escape') closeModal();
  });
  $$('[data-close]', modal).forEach(function (b) { b.addEventListener('click', function () { closeModal(); fNum.focus(); }); });
  $$('[data-method]', modal).forEach(function (b) { b.addEventListener('click', function () { closeModal(); setMethod(b.getAttribute('data-method')); $('#payBtn').focus(); }); });

  function processing(text, ms, then) {
    $('#pmProcText').textContent = text;
    view('process');
    setTimeout(then, reduce ? 300 : ms);
  }

  function success() {
    var c = calc();
    var order = 'KR-' + Date.now().toString().slice(-7);
    var how = state.method === 'card' ? (brand(fNum.value.replace(/\D/g, '')) === 'mc' ? 'Mastercard' : 'Visa') + ' •••• ' + fNum.value.replace(/\D/g, '').slice(-4)
      : { liqpay: 'LiqPay', apple: 'Apple Pay', google: 'Google Pay' }[state.method];
    var rows = [
      ['Замовлення', order], ['Пакет', c.p.name + (c.months === 3 ? ' · 3 міс' : ' · 1 міс')],
      ['Сума', money(c.total) + ' (' + uah(c.total) + ')'], ['Оплата', how],
      ['Дата', new Date().toLocaleString('uk-UA', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })]
    ];
    $('#receipt').innerHTML = rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('');
    try { sessionStorage.setItem('kv-paid', JSON.stringify({ plan: c.p.name, total: money(c.total), order: order })); sessionStorage.setItem('cv-auth', '1'); } catch (e) {}
    view('ok');
  }

  $('#coForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validate()) return;
    openModal();
    var c = calc();
    $$('.pm-amt').forEach(function (s) { s.textContent = money(c.total) + ' (' + uah(c.total) + ')'; });
    if (state.method === 'card') {
      var n = fNum.value.replace(/\D/g, '');
      processing("Зв'язуємося з банком. Не закривай сторінку.", 1500, function () {
        if (n === '4000000000000002') view('fail'); else view('otp');
      });
    } else if (state.method === 'liqpay') {
      processing('Перенаправляємо на захищену сторінку LiqPay…', 1800, function () {
        processing('Повертаємось із LiqPay, перевіряємо статус платежу…', 1400, success);
      });
    } else {
      processing(state.method === 'apple' ? 'Підтверди оплату Face ID на пристрої…' : 'Обери картку у вікні Google Pay…', 1800, success);
    }
  });
  $('#otpForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('#otpIn').value.replace(/\D/g, '');
    if (v.length < 4) { $('#otpIn').classList.add('err'); $('#otpIn').focus(); return; }
    processing('Банк підтверджує платіж…', 1200, success);
  });
  $('#dlReceipt').addEventListener('click', function () { toast('Демо: тут завантажиться PDF-чек'); });

  /* ── сповіщення ── */
  var tT;
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(tT); tT = setTimeout(function () { t.classList.remove('on'); }, 2400);
  }

  setMethod('card');
  paintCard();
})();
