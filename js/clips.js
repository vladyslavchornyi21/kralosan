/* KRALOSAN — справжні кліпи.
   Поклади відео (вертикальне 9:16, mp4) у папку clips/ і додай рядок сюди. Блок з'явиться на сайті сам.
   Показувати лише кліпи, на які стример дав дозвіл.
     { src: 'clips/1.mp4', poster: 'clips/1.jpg', nick: 'voltage_tv', title: '1 HP клатч', url: 'https://www.tiktok.com/...' }
   poster, title і url можна не вказувати. Щоб побачити порожній блок до появи кліпів, відкрий сайт із ?preview=clips */
(function () {
  'use strict';
  var CLIPS = [];

  var d = document, sec = d.getElementById('clips'), row = d.getElementById('clipRow');
  var preview = new URLSearchParams(location.search).get('preview') === 'clips';
  if (!sec || (!CLIPS.length && !preview)) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var el = function (tag, cls, text) { var n = d.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  var videos = [];
  var label = function (v) { v.btn.firstChild.textContent = v.paused ? 'Дивитися' : v.muted ? 'Звук' : 'Без звуку'; };

  (CLIPS.length ? CLIPS : [{ nick: 'кліп 1' }, { nick: 'кліп 2' }, { nick: 'кліп 3' }]).forEach(function (c) {
    var li = el('li', 'clip');
    if (c.src) {
      var v = el('video');
      v.src = c.src; if (c.poster) v.poster = c.poster;
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'metadata';
      v.btn = el('button', 'clip-snd'); v.btn.type = 'button';
      v.btn.setAttribute('aria-label', 'Кліп ' + c.nick + ': відтворення і звук');
      v.btn.appendChild(el('span'));
      v.btn.addEventListener('click', function () {
        var on = v.paused || v.muted;
        videos.forEach(function (o) { o.muted = true; });
        v.muted = !on;
        if (v.paused) v.play();
        videos.forEach(label);
      });
      v.addEventListener('play', function () { label(v); });
      v.addEventListener('pause', function () { label(v); });
      label(v); videos.push(v);
      li.appendChild(v); li.appendChild(v.btn);
    }
    var by = el('div', 'clip-by');
    by.appendChild(el('b', '', c.nick));
    if (c.title) by.appendChild(el('span', '', c.title + ' '));
    if (/^https:\/\//.test(c.url || '')) {
      var a = el('a', '', 'Відкрити'); a.href = c.url; a.target = '_blank'; a.rel = 'noopener'; by.appendChild(a);
    }
    li.appendChild(by); row.appendChild(li);
  });
  sec.hidden = false;
  d.querySelectorAll('[data-clips-link]').forEach(function (a) { a.hidden = false; });

  /* грає лише те, що видно; без звуку, доки глядач сам його не ввімкне */
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) e.target.play().catch(function () {}); else e.target.pause(); });
    }, { threshold: .5 });
    videos.forEach(function (v) { io.observe(v); });
  }
})();
