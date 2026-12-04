/* KRALOSAN — особистий кабінет (макет із демо-даними, без бекенда) */
(function () {
  'use strict';
  var d = document;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var store = {
    get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) {} }
  };

  /* ── вхід / вихід ── */
  var login = $('#login'), app = $('#app');
  function enter() {
    store.set('cv-auth', '1');
    login.hidden = true; app.hidden = false;
    window.scrollTo(0, 0);
    openTab(store.get('cv-tab') || 'overview');
  }
  function leave() {
    store.set('cv-auth', null);
    app.hidden = true; login.hidden = false;
  }
  $('#loginForm').addEventListener('submit', function (e) { e.preventDefault(); enter(); });
  $$('[data-demo]').forEach(function (b) { b.addEventListener('click', enter); });
  $('#logout').addEventListener('click', leave);

  /* ── вкладки ── */
  var tabs = $$('.side-nav [role=tab]');
  var started = {};
  function openTab(name) {
    if (!$('#tab-' + name)) name = 'overview';
    tabs.forEach(function (t) { t.setAttribute('aria-selected', t.getAttribute('data-tab') === name); });
    $$('.panel').forEach(function (p) { p.hidden = p.id !== 'tab-' + name; });
    store.set('cv-tab', name);
    if (!started[name]) { started[name] = true; init[name] && init[name](); }
  }
  tabs.forEach(function (t) {
    t.addEventListener('click', function () { openTab(t.getAttribute('data-tab')); window.scrollTo(0, 0); });
  });
  $$('[data-go]').forEach(function (b) { b.addEventListener('click', function () { openTab(b.getAttribute('data-go')); }); });

  /* ── сповіщення ── */
  var toastT;
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2400);
  }
  $$('.mate .btn, .conn .btn, .pn-act button, .icon-btn').forEach(function (b) {
    b.addEventListener('click', function () { toast('У макеті це поки лише кнопка 🙂'); });
  });

  /* ── числа ── */
  function fmt(v, f) {
    if (f === 'm') return v >= 1e6 ? (v / 1e6).toFixed(2).replace('.', ',') + ' млн' : Math.round(v / 1e3) + ' тис';
    if (f === '%') return Math.round(v) + '%';
    return Math.round(v).toLocaleString('uk-UA');
  }
  function countUp(el) {
    var to = +el.getAttribute('data-count'), f = el.getAttribute('data-fmt');
    if (reduce) { el.textContent = fmt(to, f); return; }
    var t0 = performance.now(), dur = 1100;
    (function step(now) {
      var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 4);
      el.textContent = fmt(to * e, f);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
    setTimeout(function () { el.textContent = fmt(to, f); }, dur + 100);
  }

  /* ── демо-дані ── */
  var clips = [
    { t: '1 HP клатч на останньому раунді', cap: '1 HP КЛАТЧ', st: 'live', v: 412000, dur: '0:27', p: ['TT', 'IG', 'YT'], a: '#7C3AED', b: '#9D5CFF' },
    { t: 'Чат вирішив за мене — і це був фейл', cap: 'ЧАТ, ЧОМУ?!', st: 'live', v: 288000, dur: '0:34', p: ['TT', 'IG'], a: '#22E1FF', b: '#7C3AED' },
    { t: 'Донат на 10К під час босфайту', cap: 'ДОНАТ НА 10К', st: 'live', v: 196000, dur: '0:22', p: ['TT', 'YT'], a: '#9D5CFF', b: '#22E1FF' },
    { t: 'Ace за 6 секунд', cap: 'ACE ЗА 6 СЕК', st: 'review', v: 0, dur: '0:18', p: ['TT', 'IG', 'YT'], a: '#A855F7', b: '#C6FF3D' },
    { t: 'Реакція на новий трейлер', cap: 'ЦЕ ЛЕГЕНДА', st: 'review', v: 0, dur: '0:41', p: ['TT', 'IG'], a: '#5B21B6', b: '#9D5CFF' },
    { t: 'Кіт пройшов по клавіатурі в ранкеді', cap: 'КІТ-САБОТАЖНИК', st: 'review', v: 0, dur: '0:19', p: ['TT', 'IG', 'YT'], a: '#C084FC', b: '#22E1FF' },
    { t: 'Найдовший стрім року: 14 годин', cap: '14 ГОДИН', st: 'edit', v: 0, dur: '—', p: ['YT'], a: '#22E1FF', b: '#9D5CFF' },
    { t: 'Дуель з глядачем на 1 000 ₴', cap: '1v1 З ЧАТОМ', st: 'edit', v: 0, dur: '—', p: ['TT', 'IG'], a: '#9D5CFF', b: '#7C3AED' },
    { t: 'Секретний спот, про який ніхто не знав', cap: 'СЕКРЕТНИЙ СПОТ', st: 'sched', v: 0, dur: '0:31', when: 'завтра 18:00', p: ['TT', 'IG', 'YT'], a: '#7C3AED', b: '#C6FF3D' },
    { t: 'Найгірший старт сезону', cap: 'НЕ ВІРЮ', st: 'sched', v: 0, dur: '0:24', when: 'пт 20:30', p: ['TT'], a: '#A855F7', b: '#9D5CFF' },
    { t: 'Розіграш скінів у прямому ефірі', cap: 'РОЗІГРАШ', st: 'live', v: 141000, dur: '0:29', p: ['IG', 'YT'], a: '#C084FC', b: '#9D5CFF' },
    { t: 'Перший ранг Immortal', cap: 'НАРЕШТІ!!!', st: 'live', v: 97000, dur: '0:36', p: ['TT', 'IG', 'YT'], a: '#22E1FF', b: '#C6FF3D' }
  ];
  var stName = { review: 'На погодженні', edit: 'На монтажі', sched: 'Заплановано', live: 'Опубліковано' };

  function updBadge() {
    var n = clips.filter(function (c) { return c.st === 'review'; }).length;
    $('#pendingBadge').textContent = n || '';
  }

  /* ── графік ── */
  function series(days, seed, base, grow) {
    var out = [], s = seed;
    for (var i = 0; i < days; i++) {
      s = (s * 9301 + 49297) % 233280;
      var noise = (s / 233280 - .5) * base * .5;
      var spike = (i % 9 === 4) ? base * .9 : 0;
      out.push(Math.max(0, Math.round(base + grow * i + noise + spike)));
    }
    return out;
  }
  var data30 = {
    tt: series(30, 7, 22000, 900),
    ig: series(30, 13, 12000, 520),
    yt: series(30, 29, 7000, 330)
  };
  var colors = { tt: '#22E1FF', ig: '#9D5CFF', yt: '#FF3B5C' };
  var names = { tt: 'TikTok', ig: 'Reels', yt: 'Shorts' };

  function drawChart(range) {
    var box = $('#chart');
    var W = box.clientWidth || 600, H = box.clientHeight || 260;
    var padL = 44, padB = 26, padT = 10, padR = 8;
    var keys = ['tt', 'ig', 'yt'];
    var data = {};
    keys.forEach(function (k) { data[k] = data30[k].slice(-range); });
    var n = range, max = 0;
    keys.forEach(function (k) { data[k].forEach(function (v) { if (v > max) max = v; }); });
    max = Math.ceil(max / 20000) * 20000;
    var x = function (i) { return padL + (W - padL - padR) * (n === 1 ? 0 : i / (n - 1)); };
    var y = function (v) { return padT + (H - padT - padB) * (1 - v / max); };
    var ns = 'http://www.w3.org/2000/svg';
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><defs>';
    keys.forEach(function (k) {
      svg += '<linearGradient id="g-' + k + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + colors[k] + '" stop-opacity=".28"/><stop offset="1" stop-color="' + colors[k] + '" stop-opacity="0"/></linearGradient>';
    });
    svg += '</defs>';
    for (var g = 0; g <= 4; g++) {
      var gv = max / 4 * g, gy = y(gv);
      svg += '<line class="gl" x1="' + padL + '" x2="' + (W - padR) + '" y1="' + gy + '" y2="' + gy + '"/>';
      svg += '<text class="ax" x="' + (padL - 8) + '" y="' + (gy + 4) + '" text-anchor="end">' + (gv >= 1000 ? Math.round(gv / 1000) + 'K' : 0) + '</text>';
    }
    var step = n > 10 ? 5 : 1;
    for (var i = 0; i < n; i += step) {
      var day = new Date(2026, 11, 4 - (n - 1 - i));
      svg += '<text class="ax" x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle">' + day.getDate() + '.' + String(day.getMonth() + 1).padStart(2, '0') + '</text>';
    }
    keys.slice().reverse().forEach(function (k) {
      var pts = data[k].map(function (v, i) { return [x(i), y(v)]; });
      var dPath = pts.map(function (p, i) {
        if (!i) return 'M' + p[0] + ',' + p[1];
        var pr = pts[i - 1], cx = (pr[0] + p[0]) / 2;
        return 'C' + cx + ',' + pr[1] + ' ' + cx + ',' + p[1] + ' ' + p[0] + ',' + p[1];
      }).join('');
      svg += '<path d="' + dPath + 'L' + x(n - 1) + ',' + y(0) + 'L' + x(0) + ',' + y(0) + 'Z" fill="url(#g-' + k + ')"/>';
      svg += '<path class="ln' + (reduce ? '' : ' draw') + '" d="' + dPath + '" stroke="' + colors[k] + '" style="filter:drop-shadow(0 0 6px ' + colors[k] + ')"/>';
    });
    svg += '<line class="vline" y1="' + padT + '" y2="' + (H - padB) + '"/></svg><div class="tip"></div>';
    box.innerHTML = svg;
    $$('.ln', box).forEach(function (p) { p.style.setProperty('--len', Math.ceil(p.getTotalLength())); });

    var tip = $('.tip', box), vl = $('.vline', box);
    box.onpointermove = function (e) {
      var r = box.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width * W;
      var i = Math.round((px - padL) / (W - padL - padR) * (n - 1));
      i = Math.max(0, Math.min(n - 1, i));
      var day = new Date(2026, 11, 4 - (n - 1 - i));
      var tot = data.tt[i] + data.ig[i] + data.yt[i];
      tip.innerHTML = '<b>' + day.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' }) + ' · ' + fmt(tot) + '</b>' +
        keys.map(function (k) { return '<span style="color:' + colors[k] + '">●</span> ' + names[k] + ': ' + fmt(data[k][i]); }).join('<br>');
      var left = x(i) / W * r.width;
      tip.style.left = Math.max(80, Math.min(r.width - 80, left)) + 'px';
      tip.style.top = (y(Math.max(data.tt[i], data.ig[i], data.yt[i])) / H * r.height) + 'px';
      tip.style.opacity = 1;
      vl.setAttribute('x1', x(i)); vl.setAttribute('x2', x(i)); vl.style.opacity = .7;
    };
    box.onpointerleave = function () { tip.style.opacity = 0; vl.style.opacity = 0; };
  }

  var curRange = 30;
  $$('.seg button').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.seg button').forEach(function (x) { x.setAttribute('aria-checked', x === b); });
      curRange = +b.getAttribute('data-range');
      drawChart(curRange);
    });
  });
  var rT;
  window.addEventListener('resize', function () {
    clearTimeout(rT);
    rT = setTimeout(function () { if (!$('#tab-overview').hidden) drawChart(curRange); }, 150);
  });

  /* ── топ кліпів ── */
  function renderTop() {
    var top = clips.filter(function (c) { return c.st === 'live'; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 5);
    $('#topClips').innerHTML = top.map(function (c) {
      return '<li><span class="thumb" style="--a:' + c.a + ';--b:' + c.b + '"></span><span class="tc-t"><b>' + c.t + '</b><small>' + c.p.join(' · ') + ' · ' + c.dur + '</small></span><span class="tc-v">' + fmt(c.v, 'm') + '</span></li>';
    }).join('');
  }

  /* ── список кліпів ── */
  var curF = 'all';
  function renderClips() {
    var list = clips.filter(function (c) { return curF === 'all' || c.st === curF; });
    var grid = $('#clipGrid');
    if (!list.length) { grid.innerHTML = '<p class="empty">Тут поки порожньо</p>'; return; }
    grid.innerHTML = list.map(function (c) {
      var i = clips.indexOf(c);
      var meta = c.st === 'live' ? '👁 ' + fmt(c.v, 'm') : c.st === 'sched' ? '🕒 ' + c.when : c.st === 'edit' ? 'монтаж ~2 год' : 'чекає на тебе';
      var act = c.st === 'review'
        ? '<div class="clip-act"><button class="btn btn-neon" data-ok="' + i + '">Погодити</button><button class="btn btn-ghost" data-fix="' + i + '">Правки</button></div>'
        : '';
      return '<article class="clip"><div class="clip-v" style="--a:' + c.a + ';--b:' + c.b + '"><span class="st st-' + c.st + '">' + stName[c.st] + '</span><span class="dur">' + c.dur + '</span><span class="play"></span><span class="cap">' + c.cap + '</span></div>' +
        '<div class="clip-b"><h3>' + c.t + '</h3><div class="clip-meta"><span>' + meta + '</span><span class="pls">' + c.p.map(function (p) { return '<i>' + p + '</i>'; }).join('') + '</span></div>' + act + '</div></article>';
    }).join('');
  }
  $('#clipGrid').addEventListener('click', function (e) {
    var ok = e.target.closest('[data-ok]'), fix = e.target.closest('[data-fix]');
    if (ok) {
      var c = clips[+ok.getAttribute('data-ok')];
      c.st = 'sched'; c.when = 'сьогодні 21:00';
      toast('Погоджено — «' + c.cap + '» вийде сьогодні о 21:00');
    } else if (fix) {
      var c2 = clips[+fix.getAttribute('data-fix')];
      c2.st = 'edit'; c2.dur = '—';
      toast('Правки відправлено команді');
    } else return;
    updBadge(); renderClips();
  });
  $$('.filters button').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.filters button').forEach(function (x) { x.setAttribute('aria-checked', x === b); });
      curF = b.getAttribute('data-f'); renderClips();
    });
  });

  var init = {
    overview: function () {
      $$('[data-count]').forEach(countUp);
      drawChart(curRange);
      renderTop();
    },
    clips: renderClips
  };
  /* при поверненні на «Огляд» оновити графік під поточну ширину */
  tabs[0].addEventListener('click', function () { drawChart(curRange); renderTop(); });

  updBadge();

  /* повернення з демо-оплати: показуємо новий пакет */
  var paid = null;
  try { paid = JSON.parse(store.get('kv-paid') || 'null'); } catch (e) {}
  if (paid && paid.plan) {
    $('.sp-lbl b').textContent = paid.plan;
    $('.pn-t').textContent = paid.plan;
    $('.pn-price').innerHTML = '<b>' + paid.total + '</b> · оплачено щойно · замовлення ' + paid.order;
    var tb = $('.tbl tbody');
    if (tb) tb.insertAdjacentHTML('afterbegin', '<tr><td>' + new Date().toLocaleDateString('uk-UA') + '</td><td>' + paid.plan +
      '</td><td>' + paid.total + '</td><td><span class="st st-live">Оплачено</span></td><td><a href="#" class="lnk">PDF</a></td></tr>');
    store.set('kv-paid', null);
    setTimeout(function () { toast('Оплату отримано — пакет ' + paid.plan + ' активний'); }, 400);
    store.set('cv-tab', 'pack');
  }

  if (store.get('cv-auth') === '1' || location.hash === '#demo') enter();
})();
