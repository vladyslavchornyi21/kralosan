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

  /* ── нік: з поля або з посилання ?nick=…; показують його 3D-екран, ефір і заявка ── */
  var nickIn = $('#nickIn'), nickForm = $('#nickForm'), nickT = 0, nickNow = '';
  var cleanNick = function (v) { return v.trim().replace(/^@+/, '').replace(/\s+/g, '_').slice(0, 20); };
  var setNick = function (v) {
    v = cleanNick(v);
    if (v === nickNow) return;
    var lead = $('#leadForm [name=nick]');
    if (lead && (!lead.value || lead.value === nickNow)) lead.value = v;
    nickNow = v;
    d.dispatchEvent(new CustomEvent('kralosan:nick', { detail: v }));
  };
  if (nickIn) {
    nickIn.addEventListener('input', function () { clearTimeout(nickT); nickT = setTimeout(function () { setNick(nickIn.value); }, 220); });
    nickForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!cleanNick(nickIn.value)) { nickIn.focus(); return; }
      clearTimeout(nickT); setNick(nickIn.value); nickIn.blur();
      d.dispatchEvent(new CustomEvent('kralosan:burst'));
    });
    var fromUrl = cleanNick(new URLSearchParams(location.search).get('nick') || '');
    if (fromUrl) nickIn.value = fromUrl;
    if (nickIn.value) setNick(nickIn.value);
  }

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
      if (i.name === 'url' && !/^(https?:\/\/)?[^\s\/]+\.[^\s\/]+\/\S+$/i.test(v)) return 'Встав посилання на канал, наприклад twitch.tv/нік.';
      if (i.type === 'tel') {
        var n = v.replace(/\D/g, '').length;
        if (n < 10 || n > 15 || /[^\d\s()+.-]/.test(v)) return 'Перевір номер телефону: менеджер дзвонитиме саме на нього.';
      }
      return '';
    };
    var showErr = function (msg) { errBox.textContent = msg; errBox.hidden = !msg; };
    var done = function (msg) { okBox.textContent = msg; okBox.hidden = false; form.reset(); form.elements.nick.value = nickNow; };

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
      var body = new URLSearchParams(new FormData(form));
      if (!/^https?:/i.test(body.get('url'))) body.set('url', 'https://' + body.get('url').trim());
      sendBtn.disabled = true;
      fetch(LEAD_ENDPOINT, { method: 'POST', body: body })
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
