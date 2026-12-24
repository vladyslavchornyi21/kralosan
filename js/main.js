/* KRALOSAN — інтерфейс: меню, появи, кроки, заявка */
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

  /* підсвітка Twitch / Kick / YouTube синхронно з екраном у 3D-сцені */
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
  }

  /* ── заявка ── */
  /* Адреса, куди йде заявка (POST, поля форми). Поки порожня — заявка НЕ надсилається,
     і форма чесно каже про це. Токени й паролі сюди не писати: цей файл бачать усі. */
  var LEAD_ENDPOINT = '';
  var form = $('#leadForm');
  if (form) {
    var errBox = $('.lf-err', form), okBox = $('.lf-ok', form), sendBtn = $('[type=submit]', form);
    var problem = function (i) {
      var v = i.value.trim();
      if (!v) return i.required ? 'Заповни виділені поля.' : '';
      if (i.type === 'url' && !/^https?:\/\/\S+\.\S+/.test(v)) return 'Посилання на канал має починатися з https://';
      if (i.type === 'tel') {
        var n = v.replace(/\D/g, '').length;
        if (n < 10 || n > 15 || /[^\d\s()+.-]/.test(v)) return 'Перевір номер телефону: менеджер дзвонитиме саме на нього.';
      }
      return '';
    };
    var showErr = function (msg) { errBox.textContent = msg; errBox.hidden = !msg; };
    var done = function (msg) { okBox.textContent = msg; okBox.hidden = false; form.reset(); };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sendBtn.disabled) return;
      okBox.hidden = true;
      var bad = null, msg = '';
      $$('input', form).forEach(function (i) {
        var p = problem(i);
        i.classList.toggle('err', !!p);
        i.setAttribute('aria-invalid', !!p);
        if (p && !bad) { bad = i; msg = p; }
      });
      showErr(msg);
      if (bad) { bad.focus(); return; }

      if (!LEAD_ENDPOINT) { done('Демо: форма працює, але заявку ще нікуди не надіслано.'); return; }
      sendBtn.disabled = true;
      fetch(LEAD_ENDPOINT, { method: 'POST', body: new URLSearchParams(new FormData(form)) })
        .then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          done('Заявку прийнято! Менеджер передзвонить тобі.');
        })
        .catch(function () { showErr('Не вдалося надіслати заявку. Перевір інтернет і спробуй ще раз.'); })
        .then(function () { sendBtn.disabled = false; });
    });
    /* вікно заявки: його відкриває будь-яке посилання на #start, також з інших сторінок */
    var dlg = $('#leadDlg');
    var openLead = function () {
      if (dlg.open) return;
      okBox.hidden = true;
      dlg.showModal();
      d.body.style.overflow = 'hidden';
    };
    $$('a[href="#start"]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); openLead(); });
    });
    $('.ld-x', dlg).addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('close', function () { d.body.style.overflow = ''; });
    /* клік по затемненню закриває вікно; рахуємо лише натискання, яке почалося поза вікном */
    var outside = function (e) {
      var r = dlg.getBoundingClientRect();
      return e.target === dlg && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
    };
    var downOut = false;
    dlg.addEventListener('pointerdown', function (e) { downOut = outside(e); });
    dlg.addEventListener('click', function (e) { if (downOut && outside(e)) dlg.close(); });
    if (location.hash === '#start') openLead();

    $$('input', form).forEach(function (i) {
      i.addEventListener('input', function () { i.classList.remove('err'); i.removeAttribute('aria-invalid'); showErr(''); });
    });
  }
})();
