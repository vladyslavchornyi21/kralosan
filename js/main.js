/* KRALOSAN — інтерфейс: меню, появи, кроки, пакети, конструктор, заявка */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };

  root.classList.add('js');
  var markLoaded = function () { root.classList.add('loaded'); };
  requestAnimationFrame(function () { requestAnimationFrame(markLoaded); });
  setTimeout(markLoaded, 300); /* якщо вкладка у фоні й rAF не спрацьовує */
  var yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();

  /* підсвітка Twitch / Kick синхронно з екраном у 3D-сцені */
  var markPlat = function (kind) { $$('.hp').forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-plat') === kind); }); };
  markPlat('twitch');
  d.addEventListener('kralosan:platform', function (e) { markPlat(e.detail); });

  /* ── шапка ── */
  var hdr = $('.hdr');
  var onScroll = function () { hdr.classList.toggle('scrolled', window.scrollY > 40); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ── мобільне меню ── */
  var burger = $('.burger'), mnav = $('#mnav');
  function setMenu(open) {
    burger.setAttribute('aria-expanded', open);
    mnav.hidden = !open;
    d.body.style.overflow = open ? 'hidden' : '';
  }
  burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
  $$('a', mnav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mnav.hidden) { setMenu(false); burger.focus(); } });
  window.addEventListener('resize', function () { if (window.innerWidth > 900 && !mnav.hidden) setMenu(false); });

  /* ── поява блоків ── */
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px', threshold: .08 });
    $$('.reveal').forEach(function (el) { io.observe(el); });
  } else $$('.reveal').forEach(function (el) { el.classList.add('in'); });

  /* ── кроки «як працює» → екран телефона ── */
  var screen = $('.phone-screen'), steps = $$('.how-step');
  var mobile = window.matchMedia('(max-width: 860px)');
  if (screen && steps.length && 'IntersectionObserver' in window) {
    var so = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting || mobile.matches) return; /* на телефоні кроки гортаються вбік */
        steps.forEach(function (s) { s.classList.toggle('on', s === e.target); });
        screen.setAttribute('data-step', e.target.getAttribute('data-step'));
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(function (s) { so.observe(s); });
    steps[0].classList.add('on');
  }

  /* ── каруселі вбік на телефоні: крапки + активна картка ── */
  $$('.swipe').forEach(function (box) {
    var kids = Array.prototype.slice.call(box.children);
    if (kids.length < 2) return;
    var dots = d.createElement('div');
    dots.className = 'swipe-dots';
    dots.innerHTML = kids.map(function (k, i) { return '<button type="button" aria-label="Картка ' + (i + 1) + ' з ' + kids.length + '"></button>'; }).join('');
    box.insertAdjacentElement('afterend', dots);
    var btns = $$('button', dots), cur = -1;
    var padL = function () { return parseFloat(getComputedStyle(box).paddingLeft) || 0; };
    var go = function (i, smooth) {
      box.scrollTo({ left: kids[i].offsetLeft - kids[0].offsetLeft, behavior: smooth && !reduce ? 'smooth' : 'auto' });
    };
    var mark = function () {
      if (!mobile.matches) return;
      var bl = box.getBoundingClientRect().left + padL(), best = 0, bd = Infinity;
      kids.forEach(function (k, i) { var dd = Math.abs(k.getBoundingClientRect().left - bl); if (dd < bd) { bd = dd; best = i; } });
      if (best === cur) return;
      cur = best;
      btns.forEach(function (b, i) { b.classList.toggle('on', i === best); b.setAttribute('aria-current', i === best); });
      if (box.classList.contains('how-steps')) {
        steps.forEach(function (s, i) { s.classList.toggle('on', i === best); });
        if (screen) screen.setAttribute('data-step', kids[best].getAttribute('data-step'));
      }
    };
    btns.forEach(function (b, i) { b.addEventListener('click', function () { go(i, true); }); });
    var t; box.addEventListener('scroll', function () { cancelAnimationFrame(t); t = requestAnimationFrame(mark); }, { passive: true });
    var init = function () {
      if (!mobile.matches) return;
      var s = +box.getAttribute('data-start') || 0;
      go(s, false); cur = -1; mark();
    };
    init();
    if (mobile.addEventListener) mobile.addEventListener('change', init);
  });

  /* ── світло за курсором ── */
  var glow = $('.cursor-glow');
  if (glow && fine && !reduce) {
    var gx = -999, gy = -999, cx = gx, cy = gy, moving = false;
    window.addEventListener('pointermove', function (e) {
      gx = e.clientX; gy = e.clientY;
      if (!moving) { moving = true; requestAnimationFrame(follow); }
    }, { passive: true });
    var follow = function () {
      cx += (gx - cx) * .18; cy += (gy - cy) * .18;
      glow.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)';
      if (Math.abs(gx - cx) + Math.abs(gy - cy) > .5) requestAnimationFrame(follow); else moving = false;
    };
  }

  /* ── «магнітні» кнопки ── */
  if (fine && !reduce) {
    $$('.magnetic').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * .18, y = (e.clientY - r.top - r.height / 2) * .3;
        b.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });

    /* нахил карток пакетів */
    $$('.tilt').forEach(function (c) {
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
        c.style.transform = 'rotateY(' + px * 7 + 'deg) rotateX(' + -py * 7 + 'deg) translateZ(0)';
      });
      c.addEventListener('pointerleave', function () { c.style.transform = ''; });
    });
  }

  /* ── плавна зміна числа ── */
  function countTo(el, to, fmt) {
    fmt = fmt || function (v) { return Math.round(v).toLocaleString('uk-UA'); };
    var from = parseFloat(el.getAttribute('data-v') || '0');
    el.setAttribute('data-v', to);
    if (reduce || from === to) { el.textContent = fmt(to); return; }
    var t0 = performance.now(), dur = 450;
    (function step(now) {
      var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ── період оплати ── */
  var periodBtns = $$('.period button');
  var period = 'month';
  /* кнопки «Обрати …» ведуть на оформлення з вибраним пакетом і періодом */
  var setPackLinks = function () {
    $$('[data-pick]').forEach(function (a) {
      a.href = 'checkout.html?plan=' + a.getAttribute('data-pick').toLowerCase() + '&period=' + period;
    });
  };
  periodBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      periodBtns.forEach(function (x) { x.setAttribute('aria-checked', x === b); });
      period = b.getAttribute('data-period');
      var q = period === 'quarter';
      $$('.pack').forEach(function (p) {
        var base = +p.getAttribute('data-base');
        countTo($('.amt', p), q ? Math.round(base * .85) : base);
      });
      setPackLinks();
    });
  });
  setPackLinks();
  var packSel = $('#packSel');

  /* ── конструктор ── */
  var bc = $('#bClippers'), bk = $('#bClips');
  if (bc && bk) {
    var oc = $('#oClippers'), ok = $('#oClips');
    var price = $('#bPrice'), posts = $('#bPosts'), reach = $('#bReach'), meter = $('#bMeter');
    var fill = function (r) { r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%'); };
    var fmtK = function (v) {
      if (v >= 1e6) return (v / 1e6).toFixed(1).replace('.', ',') + ' млн';
      if (v >= 1e3) return Math.round(v / 1e3) + ' тис';
      return Math.round(v);
    };
    var calc = function () {
      /* кліпів не може бути більше, ніж реально зроблять нарізчики (≈8 на людину на тиждень) */
      var cl = +bc.value;
      var maxClips = cl * 8;
      if (+bk.value > maxClips) bk.value = maxClips;
      oc.textContent = cl; ok.textContent = bk.value;
      fill(bc); fill(bk);
      var plats = $$('input[name=plat]:checked').length || 1;
      if (!$$('input[name=plat]:checked').length) $('input[name=plat]').checked = true;
      var adds = $$('input[name=add]:checked').reduce(function (s, i) { return s + +i.value; }, 0);
      var clipsMonth = Math.round(+bk.value * 4.33);
      var total = 59 * cl + clipsMonth * 4.2 + (plats - 1) * 45 + adds;
      var pubs = clipsMonth * plats;
      var lo = pubs * 900, hi = pubs * 6500;
      countTo(price, Math.round(total / 5) * 5);
      countTo(posts, pubs);
      reach.textContent = fmtK(lo) + '–' + fmtK(hi);
      meter.style.width = Math.min(100, pubs / 650 * 100) + '%';
      /* «Хочу такий пакет» → оформлення зі зібраною конфігурацією */
      $('#bPick').href = 'checkout.html?plan=custom&price=' + Math.round(total / 5) * 5 + '&clippers=' + cl +
        '&clips=' + clipsMonth + '&plats=' + $$('input[name=plat]:checked').map(function (i) { return i.value; }).join(',') +
        '&adds=' + $$('input[name=add]:checked').length;
    };
    $$('#builderForm input').forEach(function (i) { i.addEventListener('input', calc); i.addEventListener('change', calc); });
    calc();
  }

  /* ── заявка ── */
  var form = $('#leadForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = null;
      $$('input[required]', form).forEach(function (i) {
        var okv = i.value.trim() && (i.type !== 'url' || /^https?:\/\/\S+\.\S+/.test(i.value.trim()));
        i.classList.toggle('err', !okv);
        i.setAttribute('aria-invalid', !okv);
        if (!okv && !bad) bad = i;
      });
      if (bad) { bad.focus(); return; }
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = v; });
      /* TODO: підключити відправку (Telegram-бот, e-mail або CRM). Поки що — лише в консоль. */
      console.info('Заявка KRALOSAN', data);
      $('.lf-ok', form).hidden = false;
      form.reset();
      if (packSel) packSel.value = 'Surge';
    });
    $$('input', form).forEach(function (i) { i.addEventListener('input', function () { i.classList.remove('err'); i.removeAttribute('aria-invalid'); }); });
  }
})();
