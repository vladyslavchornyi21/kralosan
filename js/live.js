/* KRALOSAN — «сторінка як ефір».
   Відеоанімація, що грає сама, коли блок на екрані: 4 години стріму → момент → розріз під 9:16 → три стрічки, і по колу.
   Усе малюється в одному canvas; стан повністю визначає p (0…1), а p — час із початку кола (KEYS). Дотик ставить на паузу. */
(function () {
  'use strict';
  var sec = document.getElementById('live'), cv = document.getElementById('liveCv');
  if (!sec || !cv || !cv.getContext) return;
  var X = cv.getContext('2d');
  var caps = Array.prototype.slice.call(sec.querySelectorAll('.live-caps li'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NICK = 'voltage_tv';

  /* ═════ справжній запис замість намальованої гри ═════
     src   — відео 16:9 без звуку, 6–8 секунд; кожен кадр ключовий, щоб перемотка була точною:
             ffmpeg -i in.mp4 -an -vf scale=1280:720,fps=30 -g 1 -crf 26 -pix_fmt yuv420p -movflags +faststart out.mp4
     cam   — де у кадрі вебка [x, y, ширина, висота] частками кадру; null, якщо її немає
     focus — центр вертикального кадру по ширині, 0…1
     sub   — два рядки субтитрів; title, cat, chat — назва стріму, гра і репліки чату
     На сайті грає запис із live: true; решту видно лише за посиланням ?video=назва. Показувати на сайті тільки те, на що є дозвіл. */
  var RECORDS = {
    /* матч CS2, автор FoxxieDoxxie, CC0, https://archive.org/details/counter-strike-2-chelsea-vs-rb-leipzig-cs-2-fps-espsoirts-tournament-1 */
    cs: { src: 'clips/cs-test.mp4', cam: null, focus: .62, sub: ['КРІЗЬ ДИМ', 'ВІН ЦЕ ЗРОБИВ?!'], post: ['Фраг крізь дим', '#cs2 #клатч'], live: true,
      title: 'Катаємо до ранку', cat: 'Counter-Strike 2',
      chat: [['nightowl', '#FF9B9B', 'всім привіт'], ['olya', '#FFD54F', 'яка мапа?'], ['krolik', '#81C784', 'я за чаєм'], ['b0bik', '#C39BFF', 'лол'], ['sasha', '#7FC8FF', 'довго ще?'],
        ['zhenya77', '#FFB74D', 'він у димі!'], ['mr_pixel', '#4FC3F7', 'та не видно ж нічого'], ['nightowl', '#FF9B9B', 'КРІЗЬ ДИМ???'], ['dasha.ua', '#C6FF3D', '%, ЯК?!'], ['vova_tv', '#F48FB1', 'КЛІП! КЛІП!'], ['krolik', '#81C784', 'пропустив усе через чай'], ['mr_pixel', '#4FC3F7', 'ріжте це в тікток']] }
  };
  var ask = new URLSearchParams(location.search).get('video'), REC = null, VID = null, ready = null, failed = false; /* ready — відео завантажилося, VID — грає в цьому колі */
  Object.keys(RECORDS).forEach(function (k) { if (k === ask || (!ask && RECORDS[k].live)) REC = RECORDS[k]; });
  if (REC) {
    var v0 = document.createElement('video');
    v0.muted = true; v0.playsInline = true; v0.loop = true; v0.preload = 'none'; v0.src = REC.src;
    v0.addEventListener('loadeddata', function () {
      ready = v0;
      if (reduce) { VID = v0; v0.addEventListener('seeked', still); v0.currentTime = v0.duration * .8; }
    });
    v0.addEventListener('error', function () { failed = true; });
    /* вантажимо, лише коли глядач наближається до блоку; коротке play() потрібне iPhone, інакше він не віддає кадри */
    var fetchVideo = function () {
      v0.preload = 'auto'; v0.load();
      if (!reduce) { var pr = v0.play(); if (pr) pr.then(function () { if (!running) v0.pause(); }).catch(function () {}); }
    };
    if ('IntersectionObserver' in window) {
      var near = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { near.disconnect(); fetchVideo(); } }, { rootMargin: '60% 0px' });
      near.observe(sec);
    } else fetchVideo();
  }
  /* запис грає сам; at — де він має бути зараз, у секундах. Якщо браузер не дозволив автозапуск, мотаємо кадри вручну */
  var running = false, RATE = .8;
  function syncVideo(at, run) {
    var end = VID.duration - .05;
    at = Math.min(at, end);
    if (run && at < end) {
      if (VID.paused) { VID.playbackRate = RATE; VID.play().catch(function () {}); }
      if (!VID.seeking && Math.abs(VID.currentTime - at) > (VID.paused ? .03 : .35)) VID.currentTime = at;
    } else {
      if (!VID.paused) VID.pause();
      if (!VID.seeking && Math.abs(VID.currentTime - at) > .06) VID.currentTime = at;
    }
  }

  var VIOLET = '#7C3AED', PURPLE = '#A855F7', LILAC = '#C084FC', CYAN = '#22E1FF', VOLT = '#C6FF3D', RED = '#FF3B5C', VOID = '#07040F';
  var DISP = '"Dela Gothic One", "Arial Black", sans-serif', TXT = 'Manrope, Arial, sans-serif', MONO = '"JetBrains Mono", monospace';

  var clamp = function (x, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a || 0, x)); };
  var seg = function (p, a, b) { return clamp((p - a) / (b - a)); };
  var ease = function (x) { return x * x * (3 - 2 * x); };
  var out = function (x) { return 1 - Math.pow(1 - x, 3); };
  var mix = function (a, b, k) { return a + (b - a) * k; };
  var rnd = function (n) { var s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  function rr(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function buf(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  /* ═════ гра: 1 HP проти трьох ═════ */
  var GW = 1280, GH = 720, HOR = 372;
  var game = buf(GW, GH), G = game.getContext('2d');
  /* нерухоме тло малюємо один раз */
  var back = buf(GW, GH);
  (function (g) {
    var sky = g.createLinearGradient(0, 0, 0, HOR);
    sky.addColorStop(0, '#0B0524'); sky.addColorStop(.6, '#3B1382'); sky.addColorStop(1, '#B14BFF');
    g.fillStyle = sky; g.fillRect(0, 0, GW, HOR);
    for (var i = 0; i < 90; i++) { g.fillStyle = 'rgba(255,255,255,' + (.15 + rnd(i) * .5) + ')'; g.fillRect(rnd(i + 200) * GW, rnd(i + 400) * 220, 2, 2); }
    var sun = g.createLinearGradient(0, HOR - 190, 0, HOR);
    sun.addColorStop(0, '#FFE3A8'); sun.addColorStop(.5, '#FF8AC4'); sun.addColorStop(1, '#A855F7');
    g.fillStyle = sun; g.beginPath(); g.arc(GW / 2, HOR - 20, 170, 0, 7); g.fill();
    /* місто двома шарами */
    [['#2A0F62', 70, 190, 31], ['#170838', 40, 130, 57]].forEach(function (L, li) {
      var x = -20, n = 0;
      while (x < GW) {
        var w = 44 + rnd(n + L[3]) * 70, mid = Math.abs(x + w / 2 - GW / 2) / (GW / 2);
        var h = L[1] + rnd(n + L[3] + 9) * L[2] * (.25 + mid);
        g.fillStyle = L[0]; g.fillRect(x, HOR - h, w - 4, h);
        for (var wy = HOR - h + 12; wy < HOR - 14; wy += 16) for (var wx = x + 8; wx < x + w - 14; wx += 14)
          if (rnd(wx * 3.1 + wy * 7.7) > .72) { g.fillStyle = rnd(wx + wy) > .5 ? 'rgba(34,225,255,.75)' : 'rgba(255,190,120,.7)'; g.globalAlpha = li ? .9 : .45; g.fillRect(wx, wy, 6, 7); g.globalAlpha = 1; }
        x += w; n++;
      }
    });
    var fl = g.createLinearGradient(0, HOR, 0, GH);
    fl.addColorStop(0, '#5B21B6'); fl.addColorStop(.25, '#220A52'); fl.addColorStop(1, '#0A0420');
    g.fillStyle = fl; g.fillRect(0, HOR, GW, GH - HOR);
    /* укриття по боках */
    [[60, 300, 250, 260], [970, 290, 260, 280]].forEach(function (b) {
      var q = g.createLinearGradient(0, b[1], 0, b[1] + b[3]); q.addColorStop(0, '#3A1580'); q.addColorStop(1, '#12062E');
      g.fillStyle = q; g.fillRect(b[0], b[1], b[2], b[3]);
      g.strokeStyle = 'rgba(34,225,255,.7)'; g.lineWidth = 3; g.strokeRect(b[0], b[1], b[2], b[3]);
      g.strokeStyle = 'rgba(192,132,252,.35)'; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(b[0] + b[2], b[1] + b[3]); g.moveTo(b[0] + b[2], b[1]); g.lineTo(b[0], b[1] + b[3]); g.stroke();
    });
  })(back.getContext('2d'));

  /* x, y ніг, розмір, момент пострілу */
  var FOES = [[548, 470, 1, .22], [735, 455, .86, .46], [640, 500, 1.22, .72]];
  function foe(g, x, y, s, hit) {
    if (hit >= 1) return;
    if (hit > 0) { /* розсипається на уламки */
      for (var i = 0; i < 46; i++) {
        var a = rnd(i) * 6.28, v = (30 + rnd(i + 50) * 190) * out(hit) * s;
        g.globalAlpha = 1 - hit; g.fillStyle = i % 3 ? RED : '#FFD0D8';
        var z = (4 + rnd(i + 90) * 11) * s * (1 - hit * .5);
        g.fillRect(x + (rnd(i + 7) - .5) * 50 * s + Math.cos(a) * v, y - (20 + rnd(i + 3) * 120) * s + Math.sin(a) * v * .8, z, z);
      }
      g.globalAlpha = 1; return;
    }
    g.save(); g.translate(x, y); g.scale(s, s);
    g.shadowColor = RED; g.shadowBlur = 26; g.fillStyle = '#1B0410'; g.strokeStyle = RED; g.lineWidth = 4; g.lineJoin = 'round';
    g.beginPath(); /* ноги, тулуб, плечі */
    g.moveTo(-26, 0); g.lineTo(-20, -58); g.lineTo(-34, -112); g.lineTo(-16, -128); g.lineTo(16, -128); g.lineTo(34, -112);
    g.lineTo(20, -58); g.lineTo(26, 0); g.lineTo(8, 0); g.lineTo(0, -44); g.lineTo(-8, 0); g.closePath(); g.fill(); g.stroke();
    rr(g, -16, -166, 32, 36, 12); g.fill(); g.stroke();
    g.fillStyle = RED; g.fillRect(-11, -153, 22, 6);
    g.strokeStyle = '#FFB3C0'; g.lineWidth = 7; g.beginPath(); g.moveTo(-26, -92); g.lineTo(30, -84); g.stroke();
    g.restore();
  }

  /* T — перебіг клатчу 0…1, a — секунди для дрібного руху */
  function drawGame(T, a) {
    var g = G, i;
    if (VID) { g.drawImage(VID, 0, 0, GW, GH); return; }
    var shake = 0;
    FOES.forEach(function (f) { var d = T - f[3]; if (d > 0 && d < .07) shake = (1 - d / .07); });
    g.save();
    g.translate(Math.sin(a * 60) * 7 * shake + Math.sin(a * .7) * 3, Math.cos(a * 47) * 6 * shake);
    g.drawImage(back, -8, -8, GW + 16, GH + 16);
    /* сітка підлоги біжить назустріч */
    g.strokeStyle = 'rgba(192,132,252,.5)'; g.lineWidth = 2; g.beginPath();
    for (i = -14; i <= 14; i++) { g.moveTo(GW / 2 + i * 26, HOR); g.lineTo(GW / 2 + i * 210, GH + 10); }
    for (i = 0; i < 9; i++) { var k = ((i + (a * .35 + T * 2) % 1) / 9), y = HOR + Math.pow(k, 2.3) * (GH - HOR); g.moveTo(-10, y); g.lineTo(GW + 10, y); }
    g.stroke();
    FOES.forEach(function (f, n) { foe(g, f[0] + (T < f[3] ? Math.sin(a * 1.6 + n * 2) * 7 : 0), f[1], f[2], T < f[3] ? 0 : clamp((T - f[3]) / .2, .001)); });

    /* приціл веде від ворога до ворога */
    var pts = [[0, 470, 300]].concat(FOES.map(function (f) { return [f[3], f[0], f[1] - 110 * f[2]]; }), [[1, 640, 380]]), cx = 640, cy = 380;
    for (i = 0; i < pts.length - 1; i++) if (T >= pts[i][0] && T <= pts[i + 1][0]) {
      var e = ease(clamp((T - pts[i][0]) / (pts[i + 1][0] - pts[i][0]) * 1.25));
      cx = mix(pts[i][1], pts[i + 1][1], e); cy = mix(pts[i][2], pts[i + 1][2], e);
    }
    /* зброя, спалах і трасер */
    var gx = 905 + (cx - 640) * .25, gy = 610 + shake * 22;
    if (shake) {
      g.globalAlpha = shake; g.strokeStyle = '#FFF6C8'; g.lineWidth = 5; g.beginPath(); g.moveTo(gx - 96, gy - 62); g.lineTo(cx, cy); g.stroke();
      var fg = g.createRadialGradient(gx - 100, gy - 66, 4, gx - 100, gy - 66, 120); fg.addColorStop(0, '#fff'); fg.addColorStop(.3, 'rgba(255,220,120,.9)'); fg.addColorStop(1, 'rgba(255,120,60,0)');
      g.fillStyle = fg; g.fillRect(gx - 230, gy - 190, 260, 260); g.globalAlpha = 1;
    }
    g.fillStyle = '#0D0622'; g.strokeStyle = CYAN; g.lineWidth = 3; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(gx - 98, gy - 74); g.lineTo(gx - 86, gy - 86); g.lineTo(gx + 90, gy - 20); g.lineTo(gx + 250, gy + 130); g.lineTo(gx + 40, gy + 130); g.lineTo(gx + 6, gy + 26); g.lineTo(gx - 98, gy - 54); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = VOLT; g.fillRect(gx - 4, gy - 22, 46, 6);

    g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath();
    var gp = 9 + shake * 14;
    g.moveTo(cx - gp - 16, cy); g.lineTo(cx - gp, cy); g.moveTo(cx + gp, cy); g.lineTo(cx + gp + 16, cy);
    g.moveTo(cx, cy - gp - 16); g.lineTo(cx, cy - gp); g.moveTo(cx, cy + gp); g.lineTo(cx, cy + gp + 16); g.stroke();
    g.restore();

    /* здоров'я: 1 HP */
    if (T > 0) { g.globalAlpha = .1 + .08 * Math.sin(a * 5); g.fillStyle = RED; g.fillRect(0, 0, GW, GH); g.globalAlpha = 1; }
    /* серія */
    var kills = FOES.filter(function (f) { return T >= f[3]; }).length;
    for (i = 0; i < kills; i++) {
      var pop = out(clamp((T - FOES[i][3]) / .08));
      g.fillStyle = VOLT; g.globalAlpha = pop; rr(g, 640 - 66 + i * 46, 128 - (1 - pop) * 20, 36, 10, 5); g.fill(); g.globalAlpha = 1;
    }
  }

  /* ═════ вебка ═════ */
  function drawCam(g, x, y, w, h, hype, a) {
    g.save(); rr(g, x, y, w, h, Math.min(w, h) * .1); g.clip();
    var bg = g.createLinearGradient(x, y, x + w, y + h); bg.addColorStop(0, '#3B1382'); bg.addColorStop(1, '#0E3A55');
    g.fillStyle = bg; g.fillRect(x, y, w, h);
    var u = h / 100, cx = x + w / 2 + Math.sin(a * 1.3) * 1.5 * u, cy = y + h * .5 - hype * (5 + Math.sin(a * 14) * 3) * u;
    g.fillStyle = 'rgba(34,225,255,.28)'; g.fillRect(x + w * .08, y + h * .12, w * .16, h * .5);
    g.fillStyle = 'rgba(198,255,61,.22)'; g.fillRect(x + w * .8, y + h * .2, w * .1, h * .4);
    /* худі, шия, голова */
    g.fillStyle = '#17102E'; g.beginPath(); g.moveTo(cx - 48 * u, y + h + 4); g.quadraticCurveTo(cx - 44 * u, cy + 27 * u, cx - 12 * u, cy + 23 * u); g.lineTo(cx + 12 * u, cy + 23 * u); g.quadraticCurveTo(cx + 44 * u, cy + 27 * u, cx + 48 * u, y + h + 4); g.fill();
    g.fillStyle = '#D79B7B'; g.fillRect(cx - 7 * u, cy + 12 * u, 14 * u, 15 * u);
    g.fillStyle = '#F0B896'; rr(g, cx - 17 * u, cy - 20 * u, 34 * u, 40 * u, 15 * u); g.fill();
    g.fillStyle = '#23123F'; g.beginPath(); g.moveTo(cx - 19 * u, cy - 4 * u); g.quadraticCurveTo(cx - 22 * u, cy - 30 * u, cx, cy - 29 * u); g.quadraticCurveTo(cx + 22 * u, cy - 30 * u, cx + 19 * u, cy - 4 * u); g.quadraticCurveTo(cx + 12 * u, cy - 15 * u, cx - 4 * u, cy - 13 * u); g.quadraticCurveTo(cx - 14 * u, cy - 13 * u, cx - 19 * u, cy - 4 * u); g.fill();
    /* очі й рот: реакція */
    var er = mix(2, 3.4, hype) * u;
    g.fillStyle = '#1A0B2E'; g.beginPath(); g.arc(cx - 7 * u, cy - 1 * u, er, 0, 7); g.arc(cx + 7 * u, cy - 1 * u, er, 0, 7); g.fill();
    g.fillStyle = '#5E1226'; g.beginPath(); g.ellipse(cx, cy + 11 * u, mix(4, 6, hype) * u, mix(.9, 6.5, hype) * u, 0, 0, 7); g.fill();
    /* навушники */
    g.strokeStyle = PURPLE; g.lineWidth = 4 * u; g.beginPath(); g.arc(cx, cy - 6 * u, 22 * u, Math.PI * 1.02, Math.PI * 1.98); g.stroke();
    g.fillStyle = VOLT; rr(g, cx - 25 * u, cy - 9 * u, 8 * u, 17 * u, 3 * u); g.fill(); rr(g, cx + 17 * u, cy - 9 * u, 8 * u, 17 * u, 3 * u); g.fill();
    g.restore();
    rr(g, x, y, w, h, Math.min(w, h) * .1); g.strokeStyle = PURPLE; g.lineWidth = Math.max(1.5, 2.2 * u); g.stroke();
  }

  /* ═════ готовий вертикальний кліп ═════ */
  var CW = 540, CH = 960, clip = buf(CW, CH), C = clip.getContext('2d');
  var CROP = GH * 9 / 16; /* ширина вертикального кадру в пікселях гри */
  function fit(g, text, size, max, font) {
    g.font = '400 ' + size + 'px ' + font; var w = g.measureText(text).width;
    if (w > max) g.font = '400 ' + (size * max / w) + 'px ' + font;
  }
  function drawClip(k, sub, hype, a, ui) { /* k — наскільки зібрано верх із вебкою; ui — субтитри відступають від кнопок площадки */
    C.save();
    var camH = VID && !REC.cam ? 0 : CH * .32 * k, fx = clamp(VID ? REC.focus : .5, .16, .84) * GW;
    /* геймплей займає все, що лишила вебка */
    var gh = CH - camH, sw = CROP, sh = GH * gh / CH;
    C.drawImage(game, fx - sw / 2, (GH - sh) * .35, sw, sh, 0, camH, CW, gh);
    if (camH > 1) {
      C.save(); C.beginPath(); C.rect(0, 0, CW, camH); C.clip();
      if (VID) { /* вебка з запису: заповнити верх без викривлення */
        var q0 = REC.cam, qw = q0[2] * GW, qh = q0[3] * GH, z0 = Math.max(CW / qw, CH * .32 / qh);
        C.drawImage(game, q0[0] * GW + (qw - CW / z0) / 2, q0[1] * GH + (qh - CH * .32 / z0) / 2, CW / z0, CH * .32 / z0, 0, 0, CW, CH * .32);
      } else drawCam(C, -8, -8, CW + 16, CH * .32 + 12, hype, a); C.restore();
      C.fillStyle = VOLT; C.fillRect(0, camH - 3, CW, 6);
    }
    var sd = C.createLinearGradient(0, CH * .72, 0, CH); sd.addColorStop(0, 'rgba(7,4,15,0)'); sd.addColorStop(1, 'rgba(7,4,15,.85)');
    C.globalAlpha = k; C.fillStyle = sd; C.fillRect(0, CH * .72, CW, CH * .28); C.globalAlpha = 1;
    /* субтитри вискакують по слову */
    C.textAlign = 'center'; C.textBaseline = 'middle'; C.lineJoin = 'round';
    var words = VID && REC.sub || ['ВІН', 'ЦЕ ЗРОБИВ?!'];
    [[words[0], 0], [words[1], .4]].forEach(function (w, i) {
      var q = clamp((sub - w[1]) / .3); if (!q) return;
      var s = 1 + (1 - out(q)) * .7;
      C.save(); C.translate(CW * mix(.5, .45, ui), CH * (.53 + i * .085)); C.scale(s * mix(1, .88, ui), s * mix(1, .88, ui)); C.rotate(-.035); C.globalAlpha = q;
      fit(C, w[0], 78, CW * .84, DISP);
      C.lineWidth = 18; C.strokeStyle = VOID; C.strokeText(w[0], 0, 0); C.fillStyle = i ? VOLT : '#fff'; C.fillText(w[0], 0, 0); C.restore();
    });
    C.restore();
  }

  /* ═════ розмітка сцени ═════ */
  var W = 0, H = 0, D = 1, L = {};
  function resize() {
    W = cv.clientWidth; H = cv.clientHeight; D = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * D); cv.height = Math.round(H * D);
    var m = W <= 900, gut = Math.max(16, Math.min(48, W * .04)), wrap = Math.min(W, 1240);
    L.m = m; L.x0 = (W - wrap) / 2 + gut; L.x1 = W - L.x0;
    var free = L.x1 - (L.x0 + Math.min(W * .32, 430) + 40);
    /* вікно Twitch: шапка, відео рівно 16:9, рядок каналу, чат окремою панеллю (праворуч, на телефоні — знизу) */
    var R = Math.round;
    L.bar = m ? 40 : 46;
    if (m) {
      var wy = 230, bottom = H - 122, ww = R(Math.min(W - gut * 2, (H - wy - 200) * 16 / 9)), room;
      L.pw = ww; L.ph = R(ww * 9 / 16); room = bottom - wy - L.bar - L.ph;
      L.info = room >= 150 ? 54 : 0;
      L.win = { x: R((W - ww) / 2), y: wy, w: ww, h: L.bar + L.ph + room };
      L.chat = { x: L.win.x, y: wy + L.bar + L.ph + L.info, w: ww, h: room - L.info };
      L.fx = W / 2;
    } else {
      var right = Math.min(W - gut, L.x1 + 120), left = L.x1 - free, full = right - left, availH = H - 100 - 140;
      L.info = 66;
      var cw0 = Math.max(190, Math.min(270, full * .27));
      L.pw = R(Math.min(full - cw0, (availH - L.bar - L.info) * 16 / 9)); L.ph = R(L.pw * 9 / 16); cw0 = R(cw0);
      var hh0 = L.bar + L.ph + L.info;
      L.win = { x: R(right - L.pw - cw0), y: R(100 + Math.max(0, availH - hh0) / 2), w: L.pw + cw0, h: hh0 };
      L.chat = { x: L.win.x + L.pw, y: L.win.y + L.bar, w: cw0, h: L.ph + L.info };
      L.fx = L.x1 - free / 2;
    }
    if (reduce) L.fx = W / 2;
    L.vx = L.win.x; L.vy = L.win.y + L.bar; L.cx = L.vx + L.pw / 2; L.cy = L.vy + L.ph / 2;
    /* фінал: висота центрального кліпу */
    if (reduce) L.ch = Math.min(H * .74, W * .58 * 16 / 9);
    else if (m) { var top = 232; L.ch = Math.min((H - top - 64) / 1.09, W * .58 * 16 / 9); L.ccy = top + (H - top) * .5 - 16; }
    else { L.ch = Math.min((H - 190) / 1.09, free * .345 * 16 / 9); L.ccy = 96 + (H - 96 - 44) / 2; }
    if (reduce) L.ccy = H * .5;
    L.cw = L.ch * 9 / 16;
  }

  /* гучність ефіру: рівно, а біля .84 — пік */
  var BARS = 160, PEAK = .84, vol = [];
  for (var b = 0; b < BARS; b++) { var bx = b / BARS, pk = Math.exp(-Math.pow((bx - PEAK) / .022, 2)); vol.push(clamp(.12 + rnd(b + 5) * .25 + Math.sin(b * .23) * .05 + pk * .8, .08)); }
  function hms(s) { s = Math.floor(s); var z = function (n) { return (n < 10 ? '0' : '') + n; }; return z(Math.floor(s / 3600)) + ':' + z(Math.floor(s / 60) % 60) + ':' + z(s % 60); }

  function timeline(pos, hot, alpha) {
    if (alpha <= 0) return;
    var x0 = L.x0, w = L.x1 - L.x0, y = H - (L.m ? 62 : 74) + (1 - alpha) * 60, hh = L.m ? 34 : 46, n = L.m ? 70 : BARS, bw = w / n;
    X.save(); X.globalAlpha = alpha;
    for (var i = 0; i < n; i++) {
      var f = i / n, v = 0, from = Math.floor(f * BARS), to = Math.max(from + 1, Math.floor((i + 1) / n * BARS));
      for (var q = from; q < to; q++) v = Math.max(v, vol[q]);
      var near = Math.abs(f - PEAK) < .035;
      X.fillStyle = f <= pos ? (near && hot > 0 ? VOLT : LILAC) : 'rgba(192,132,252,.24)';
      rr(X, x0 + i * bw + bw * .18, y - v * hh / 2 * (near ? 1 + hot * .5 : 1), bw * .64, v * hh * (near ? 1 + hot * .5 : 1), bw * .3); X.fill();
    }
    var px = x0 + pos * w;
    X.fillStyle = '#fff'; X.fillRect(px - 1, y - hh * .75, 2, hh * 1.5);
    var lab = hms(pos / PEAK * 13632); X.font = '700 13px ' + MONO; var lw = X.measureText(lab).width + 18;
    var lx = clamp(px - lw / 2, x0, L.x1 - lw);
    rr(X, lx, y - hh * .75 - 28, lw, 24, 7); X.fillStyle = hot > 0 ? VOLT : '#fff'; X.fill();
    X.fillStyle = VOID; X.textAlign = 'left'; X.textBaseline = 'middle'; X.fillText(lab, lx + 9, y - hh * .75 - 15.5);
    X.restore();
  }

  /* '%' — нік відвідувача; у запису можуть бути свої репліки */
  var CHAT = REC && REC.chat || [['nightowl', '#FF9B9B', 'всім привіт'], ['olya', '#FFD54F', 'що за гра?'], ['krolik', '#81C784', 'я за чаєм'], ['b0bik', '#C39BFF', 'лол'], ['sasha', '#7FC8FF', 'довго ще?'],
    ['zhenya77', '#FFB74D', 'тихо…'], ['mr_pixel', '#4FC3F7', 'ОДИН Є'], ['nightowl', '#FF9B9B', 'ДВА!!!'], ['dasha.ua', '#C6FF3D', '%, ЯК?!'], ['vova_tv', '#F48FB1', 'КЛІП! КЛІП!'], ['krolik', '#81C784', 'пропустив усе через чай'], ['mr_pixel', '#4FC3F7', 'ріжте це в тікток']];
  function wrap(text, first, max) { /* перший рядок коротший: перед ним стоїть нік */
    var lines = [''], room = first;
    text.split(' ').forEach(function (wd) {
      var cur = lines[lines.length - 1], next = cur ? cur + ' ' + wd : wd;
      if (X.measureText(next).width <= room) lines[lines.length - 1] = next; else { lines.push(wd); room = max; }
    });
    return lines;
  }
  function chatPanel(count, alpha) {
    var c = L.chat, fs = L.m ? 14 : 13.5, lh = fs * 1.42, pad = 14, head = L.m ? (c.h < 100 ? 0 : 30) : 38, box = L.m && c.h < 170 ? 0 : 46;
    if (alpha <= 0 || c.h < 40) return;
    X.save(); X.globalAlpha = alpha; X.textAlign = 'left';
    X.fillStyle = '#18181B'; X.fillRect(c.x, c.y, c.w, c.h);
    X.fillStyle = 'rgba(255,255,255,.1)'; if (L.m) X.fillRect(c.x, c.y, c.w, 1); else X.fillRect(c.x, c.y, 1, c.h);
    if (head) X.fillRect(c.x, c.y + head, c.w, 1);
    X.textBaseline = 'middle'; X.font = '800 13px ' + TXT; X.fillStyle = '#EFEFF1'; X.textAlign = 'center'; if (head) X.fillText('Чат стріму', c.x + c.w / 2, c.y + head / 2 + 1);
    X.textAlign = 'left';
    if (box) {
      rr(X, c.x + 10, c.y + c.h - box + 4, c.w - 20, box - 14, 6); X.strokeStyle = 'rgba(255,255,255,.28)'; X.lineWidth = 1; X.stroke();
      X.font = '600 13px ' + TXT; X.fillStyle = '#ADADB8'; X.fillText('Надіслати повідомлення', c.x + 20, c.y + c.h - box / 2 - 2, c.w - 40);
    }
    /* знизу вгору; повідомлення, яке не влазить повністю, не малюємо */
    var top = c.y + head + 6, y = c.y + c.h - box - 6, last = Math.floor(count), fr = Math.min(1, (count - last) * 3), max = c.w - pad * 2;
    X.textBaseline = 'alphabetic';
    for (var ix = last; ix >= 0; ix--) {
      var m = CHAT[ix % CHAT.length];
      X.font = '800 ' + fs + 'px ' + TXT; var nw = X.measureText(m[0] + ': ').width;
      X.font = '600 ' + fs + 'px ' + TXT; var ls = wrap(m[2].replace('%', NICK), max - nw, max), k = ix === last ? fr : 1;
      y -= (ls.length * lh + 5) * k; if (y < top) break;
      X.globalAlpha = alpha * clamp((k - .6) / .4); /* спершу звільняється місце, тоді з'являється текст */
      X.font = '800 ' + fs + 'px ' + TXT; X.fillStyle = m[1]; X.fillText(m[0] + ':', c.x + pad, y + fs);
      X.font = '600 ' + fs + 'px ' + TXT; X.fillStyle = '#EFEFF1';
      for (var li = 0; li < ls.length; li++) X.fillText(ls[li], c.x + pad + (li ? 0 : nw), y + fs + li * lh, max);
    }
    X.restore();
  }

  /* ═════ вікно Twitch навколо відео ═════ */
  var TW = '#9146FF', GLITCH = typeof Path2D === 'function' && new Path2D('M5 3 3.5 6.5V19h4.5v2.5h2.5L13 19h3.5l4.5-4.5V3H5zm14 10.5L16.5 16H12l-2.5 2.5V16H6V5h13v8.5zM14 7.5h2v5h-2zm-4.5 0h2v5h-2z');
  function clipWin() { rr(X, L.win.x, L.win.y, L.win.w, L.win.h, L.m ? 12 : 14); X.clip(); }
  function twitch(count, alpha) { /* усе, крім самого відео */
    if (alpha <= 0) return;
    var b = L.win, by = b.y + L.bar / 2, tt = REC && REC.title || 'Ранкед до ранку', cat = REC && REC.cat || 'Шутери';
    X.save(); X.globalAlpha = alpha;
    X.save(); X.shadowColor = TW; X.shadowBlur = 46 * D; rr(X, b.x, b.y, b.w, b.h, 14); X.fillStyle = '#0E0E10'; X.fill(); X.restore();
    X.save(); clipWin();
    X.fillStyle = '#0E0E10'; X.fillRect(b.x, b.y, b.w, b.h);
    X.fillStyle = '#1F1F23'; X.fillRect(b.x, b.y, b.w, L.bar);
    X.textBaseline = 'middle'; X.textAlign = 'left';
    if (GLITCH) { X.save(); X.translate(b.x + 12, by - 12); X.fillStyle = TW; X.fill(GLITCH); X.restore(); }
    X.font = '800 17px ' + TXT; X.fillStyle = '#fff'; X.fillText('Twitch', b.x + 42, by + 1);
    if (!L.m) {
      var sw = Math.min(260, b.w * .34), sx0 = b.x + b.w / 2 - sw / 2;
      rr(X, sx0, by - 14, sw, 28, 7); X.fillStyle = '#0E0E10'; X.fill(); X.strokeStyle = 'rgba(255,255,255,.2)'; X.lineWidth = 1; X.stroke();
      X.font = '600 13px ' + TXT; X.fillStyle = '#ADADB8'; X.fillText('Пошук', sx0 + 12, by + 1);
    }
    X.beginPath(); X.arc(b.x + b.w - 24, by, 12, 0, 7); X.fillStyle = TW; X.fill();
    if (L.info) {
      var iy = L.vy + L.ph, ic = iy + L.info / 2, ar = L.m ? 17 : 21, tx = b.x + 14 + ar * 2 + 12, bt = 'Підписатися';
      X.fillStyle = '#18181B'; X.fillRect(b.x, iy, L.pw, L.info);
      X.beginPath(); X.arc(b.x + 14 + ar, ic, ar, 0, 7); X.fillStyle = VOLT; X.fill(); X.lineWidth = 2; X.strokeStyle = TW; X.stroke();
      X.textAlign = 'center'; X.font = '800 ' + ar + 'px ' + TXT; X.fillStyle = VOID; X.fillText(NICK.charAt(0).toUpperCase(), b.x + 14 + ar, ic + 1);
      X.font = '800 13px ' + TXT; var bw = X.measureText(bt).width + 26, bx = b.x + L.pw - 14 - bw;
      rr(X, bx, ic - 16, bw, 32, 7); X.fillStyle = TW; X.fill(); X.fillStyle = '#fff'; X.fillText(bt, bx + bw / 2, ic + 1);
      X.textAlign = 'left'; X.font = '800 15px ' + TXT; X.fillStyle = '#EFEFF1'; X.fillText(NICK, tx, ic - 9, bx - tx - 12);
      X.font = '600 13px ' + TXT; X.fillStyle = '#ADADB8'; var full = tt + ' · ' + cat;
      X.fillText(X.measureText(full).width <= bx - tx - 12 ? full : cat, tx, ic + 11, bx - tx - 12);
    }
    chatPanel(count, alpha);
    X.restore();
    X.restore();
  }
  function frame() { var b = L.win; rr(X, b.x, b.y, b.w, b.h, L.m ? 12 : 14); X.strokeStyle = TW; X.lineWidth = 2; X.stroke(); }
  function controls(alpha) { /* кнопки плеєра поверх відео */
    if (alpha <= 0) return;
    var x = L.vx, w = L.pw, b = L.vy + L.ph, s = L.m ? 12 : 14, cy = b - s - 4;
    X.save(); X.globalAlpha = alpha;
    var g = X.createLinearGradient(0, b - 56, 0, b); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.7)'); X.fillStyle = g; X.fillRect(x, b - 56, w, 56);
    X.fillStyle = '#fff'; X.fillRect(x + 14, cy - s / 2, s * .3, s); X.fillRect(x + 14 + s * .55, cy - s / 2, s * .3, s);
    var vx = x + 14 + s * 2; X.beginPath(); X.moveTo(vx, cy - s * .2); X.lineTo(vx + s * .3, cy - s * .2); X.lineTo(vx + s * .7, cy - s * .55); X.lineTo(vx + s * .7, cy + s * .55); X.lineTo(vx + s * .3, cy + s * .2); X.lineTo(vx, cy + s * .2); X.closePath(); X.fill();
    X.strokeStyle = '#fff'; X.lineWidth = 1.8; X.beginPath(); X.arc(vx + s * .7, cy, s * .45, -.9, .9); X.stroke();
    var e = x + w - 14, q = s * .32; X.beginPath();
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (k) { var px = e - s / 2 + k[0] * s / 2, py = cy + k[1] * s / 2; X.moveTo(px - k[0] * q, py); X.lineTo(px, py); X.lineTo(px, py - k[1] * q); }); X.stroke();
    rr(X, x + 12, L.vy + 12, L.m ? 40 : 46, L.m ? 20 : 23, 4); X.fillStyle = '#EB0400'; X.fill();
    X.fillStyle = '#fff'; X.font = '800 ' + (L.m ? 12 : 13) + 'px ' + TXT; X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText('LIVE', x + 12 + (L.m ? 20 : 23), L.vy + 12 + (L.m ? 10.5 : 12));
    X.restore();
  }

  /* екран телефона з кліпом; ui — наскільки з'явився інтерфейс площадки (js/feeds.js) */
  var UI = window.KRALOSAN_FEEDS, GLOW = [CYAN, PURPLE, RED];
  function card(cx, cy, w, rot, ui, feed, alpha, a, side) { /* side — наскільки екран убік від середини */
    if (!UI) ui = 0;
    var post = VID && REC.post || ['1 проти 3 і 1 HP', '#клатч #стрім'];
    var h = w * 16 / 9, u = w / 100, full = h + (UI ? h * UI.NAV * ui : 0), top = -full / 2;
    X.save(); X.translate(cx, cy); X.rotate(rot); X.globalAlpha = alpha;
    X.shadowColor = ui ? GLOW[feed] : PURPLE; X.shadowBlur = 40 * D; rr(X, -w / 2, top, w, full, 8 * u); X.fillStyle = VOID; X.fill(); X.shadowBlur = 0;
    X.save(); rr(X, -w / 2, top, w, full, 8 * u); X.clip(); X.drawImage(clip, -w / 2, top, w, h);
    if (ui > 0) { X.globalAlpha = alpha * ui; X.translate(-w / 2, top); UI.draw(X, feed, w, { nick: NICK, title: post[0], tags: post[1], t: loopT, a: a }); }
    X.restore();
    if (ui > 0) { /* корпус телефона */
      X.globalAlpha = alpha * ui; rr(X, -w / 2 - u, top - u, w + 2 * u, full + 2 * u, 9 * u); X.strokeStyle = '#1C1826'; X.lineWidth = 2.4 * u; X.stroke();
      rr(X, -w / 2 - 2.2 * u, top - 2.2 * u, w + 4.4 * u, full + 4.4 * u, 10 * u); X.strokeStyle = 'rgba(255,255,255,.3)'; X.lineWidth = 1; X.stroke();
      if (L.m) X.globalAlpha *= clamp(1 - side * 2.5); /* на телефоні підпис лише під середнім */
      UI.label(X, feed, 0, full / 2 + 2.2 * u + 20);
    }
    X.restore();
  }

  /* ═════ кадр ═════ */
  var loopT = 0;
  function draw(p, a, tm) { /* tm — секунди від початку кола */
    X.setTransform(D, 0, 0, D, 0, 0); X.clearRect(0, 0, W, H);
    var scrub = seg(p, 0, .27), T = seg(p, .27, .46);          /* мотаємо → клатч */
    var laser = seg(p, .47, .53), apart = ease(seg(p, .53, .63)); /* різ → половинки розлітаються */
    var build = ease(seg(p, .57, .68)), sub = seg(p, .64, .71), feeds = out(seg(p, .75, .87));
    var hype = T > .22 ? 1 : 0;
    /* у фіналі кліп програється ще раз */
    var replay = tm === undefined ? 0 : Math.max(0, tm - REPLAY), again = replay > 0;
    var len = VID ? VID.duration / RATE : 5.4;
    loopT = again ? (replay % len) / len : tm === undefined ? .6 : 0;
    var gT = again ? loopT * 1.12 : T;
    if (VID && !reduce) syncVideo(again ? loopT * VID.duration : (scrub * .45 + T * .55) * VID.duration, running);
    drawGame(clamp(gT), a + scrub * 40);

    /* світло за плеєром */
    var hx = mix(L.win.x + L.win.w / 2, L.fx, apart), hy = mix(L.cy, L.ccy, apart), hr = L.pw * .85;
    var hl = X.createRadialGradient(hx, hy, 0, hx, hy, hr);
    hl.addColorStop(0, 'rgba(124,58,237,' + (.34 + hype * .16) + ')'); hl.addColorStop(1, 'rgba(124,58,237,0)');
    X.fillStyle = hl; X.fillRect(hx - hr, hy - hr, hr * 2, hr * 2);

    var x = L.vx, y = L.vy, w = L.pw, h = L.ph, cropW = Math.round(h * 9 / 16), cx0 = Math.round(x + clamp(VID ? REC.focus : .5, .16, .84) * w - cropW / 2);
    var chrome = 1 - seg(p, .5, .55);
    twitch(scrub * 5 + T * 6.9, chrome);
    var sx = GW / w;
    if (laser <= 0) { /* ще не ріжемо: кадр одним шматком, без швів */
      X.drawImage(game, x, y, w, h);
      if (!VID) drawCam(X, x + w * .02, y + h - w * .15 - 34, w * .19, w * .14, hype, a);
    } else if (apart < 1) {
      /* дві зайві половини кадру падають */
      [-1, 1].forEach(function (s) {
        X.save(); X.globalAlpha = 1 - apart;
        var px = s < 0 ? x : cx0 + cropW, pw = s < 0 ? cx0 - x : x + w - px;
        X.translate(px + pw / 2 + s * apart * w * .3, y + h / 2 + apart * apart * H * .45); X.rotate(s * apart * .5);
        X.beginPath(); X.rect(-pw / 2, -h / 2, pw, h); X.clip();
        X.drawImage(game, (px - x) * sx, 0, pw * sx, GH, -pw / 2, -h / 2, pw, h);
        X.fillStyle = 'rgba(7,4,15,' + laser * .45 + ')'; X.fillRect(-pw / 2, -h / 2, pw, h);
        if (s < 0 && !VID) drawCam(X, -pw / 2 + w * .02, h / 2 - w * .15 - 34, w * .19, w * .14, hype, a);
        X.restore();
      });
    }
    if (apart <= 0) {
      if (laser > 0) X.drawImage(game, (cx0 - x) * sx, 0, CROP, GH, cx0, y, cropW, h);
      if (T >= .74 && !VID) { /* «серія» над кадром */
        var bq = clamp((T - .74) / .12); X.save(); X.globalAlpha = bq * (1 - laser); X.translate(L.cx, y + h * .3); var bs = 1 + (1 - out(bq)) * 1.2; X.scale(bs, bs);
        X.font = '400 ' + w * .06 + 'px ' + DISP; X.textAlign = 'center'; X.textBaseline = 'middle'; X.lineJoin = 'round'; X.lineWidth = w * .012; X.strokeStyle = VOID; X.strokeText('1 ПРОТИ 3', 0, 0); X.fillStyle = VOLT; X.fillText('1 ПРОТИ 3', 0, 0); X.restore();
      }
      controls(1 - laser);
      X.save(); X.globalAlpha = chrome; frame(); X.restore();
      if (laser > 0) { /* лезо проходить згори вниз */
        X.save(); X.shadowColor = VOLT; X.shadowBlur = 24 * D; X.strokeStyle = VOLT; X.lineWidth = 3; var ly = y - 14 + (h + 28) * ease(laser);
        X.beginPath(); X.moveTo(cx0, y - 14); X.lineTo(cx0, ly); X.moveTo(cx0 + cropW, y - 14); X.lineTo(cx0 + cropW, ly); X.stroke();
        X.fillStyle = '#fff'; X.beginPath(); X.arc(cx0, ly, 5, 0, 7); X.arc(cx0 + cropW, ly, 5, 0, 7); X.fill(); X.restore();
      }
    } else {
      drawClip(build, sub, 1, a, feeds);
      var cw = mix(cropW, L.cw, apart), cyy = mix(L.cy, L.ccy, apart), sideW = L.cw * .84, dx = L.m ? L.cw * .72 : L.cw * 1.02;
      if (!L.m) dx = Math.min(dx, Math.min(L.fx, W - L.fx) - sideW / 2 - 16);
      if (feeds > 0) {
        /* на телефоні три екрани не влазять поруч, тож вони по черзі виходять на середину */
        var step = L.m ? len * 1.02 / 3 : 0, mid = 1;
        if (step) mid += ease(seg(replay, step - .3, step + .3)) + ease(seg(replay, step * 2 - .3, step * 2 + .3));
        [0, 1, 2].map(function (f) { var o = f - mid; while (o < -1.5) o += 3; return [f, o]; })
          .sort(function (q, z) { return Math.abs(z[1]) - Math.abs(q[1]); })
          .forEach(function (q) {
            var o = q[1] * feeds, far = Math.min(1, Math.abs(q[1]));
            card(L.fx + o * dx, cyy + L.ch * .02 * Math.abs(o), mix(cw, sideW, far), .05 * o, feeds, q[0], clamp((1.5 - Math.abs(q[1])) / .5), a, far);
          });
      } else card(mix(cx0 + cropW / 2, L.fx, apart), cyy, cw, 0, 0, 1, 1, a, 0);
    }
    if (!reduce) timeline(p < .27 ? scrub * (PEAK - .02) : PEAK - .02 + T * .02, T > 0 ? out(T) : 0, 1 - seg(p, .5, .58));
  }

  /* ═════ час ═════ */
  /* [секунда, p]: перші дві ділянки йдуть у темпі запису, далі — розріз і стрічки */
  var KEYS, REPLAY, TOTAL;
  function plan() {
    var n = VID ? VID.duration / RATE : 7.6;
    KEYS = [[0, 0], [n * .45, .27], [n, .46], [n + .3, .47], [n + 1.2, .53], [n + 2.2, .63], [n + 3.5, .72], [n + 4.3, .75], [n + 5.3, .87], [n + 5.8, 1]];
    REPLAY = n + 4.8; TOTAL = REPLAY + n * 1.02;
  }
  function pos(s) {
    for (var i = 1; i < KEYS.length; i++) if (s < KEYS[i][0]) return mix(KEYS[i - 1][1], KEYS[i][1], (s - KEYS[i - 1][0]) / (KEYS[i][0] - KEYS[i - 1][0]));
    return 1;
  }
  var time = -1, wait = 0, paused = false, enough = false, raf = 0, visible = false, t0 = performance.now(), prev = t0;
  var btn = sec.querySelector('.live-play');
  function caption(p) {
    var n = p < .27 ? 0 : p < .465 ? 1 : p < .74 ? 2 : 3;
    caps.forEach(function (c, i) { c.classList.toggle('on', i === n); c.classList.toggle('past', i < n); });
  }
  function loop(now) {
    raf = 0; if (!visible || document.hidden) return;
    var dt = Math.min(.1, (now - prev) / 1000); prev = now;
    running = enough && !paused;
    if (time < 0) { /* нове коло: трохи чекаємо на відео, а як його немає — намальована гра */
      wait += dt;
      if (REC && !ready && !failed && wait < 4) { raf = requestAnimationFrame(loop); return; }
      VID = ready; plan(); time = 0;
    } else if (running) time += dt;
    if (time >= TOTAL) { time = 0; VID = ready; plan(); }
    var p = pos(time);
    caption(p); draw(p, (now - t0) / 1000, time);
    /* м'який перехід між колами */
    var veil = Math.max(1 - time / .4, 1 - (TOTAL - time) / .4);
    if (veil > 0) { X.globalAlpha = Math.min(1, veil); X.fillStyle = VOID; X.fillRect(0, 0, W, H); X.globalAlpha = 1; }
    if (paused) { /* на паузі — значок посередині кадру */
      var qx = p < .5 ? L.cx : L.fx, qy = p < .5 ? L.cy : L.ccy;
      X.beginPath(); X.arc(qx, qy, 34, 0, 7); X.fillStyle = 'rgba(7,4,15,.75)'; X.fill();
      X.beginPath(); X.moveTo(qx - 9, qy - 14); X.lineTo(qx + 16, qy); X.lineTo(qx - 9, qy + 14); X.closePath(); X.fillStyle = '#fff'; X.fill();
    }
    raf = requestAnimationFrame(loop);
  }
  if (btn && !reduce) btn.addEventListener('click', function () {
    paused = !paused;
    btn.setAttribute('aria-label', paused ? 'Відтворити анімацію' : 'Поставити анімацію на паузу');
  });
  function still() { draw(1, 2.6); }
  window.addEventListener('resize', function () {
    /* на телефоні адресний рядок змінює лише висоту вікна: canvas від цього не залежить */
    if (cv.clientWidth === W && cv.clientHeight === H) return;
    resize(); if (reduce) still();
  });
  document.addEventListener('kralosan:nick', function (e) { NICK = e.detail || 'voltage_tv'; if (reduce) still(); });

  resize();
  var start = function () {
    if (reduce) { still(); return; }
    var wake = function () { if (visible && !document.hidden && !raf) { prev = performance.now(); raf = requestAnimationFrame(loop); } };
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) {
      var e = en[en.length - 1];
      visible = e.isIntersecting;
      enough = e.intersectionRatio >= .45; /* час іде, лише коли сцену справді видно */
      if (!visible) { time = -1; wait = 0; running = false; if (ready) ready.pause(); }
      wake();
    }, { threshold: [0, .45] }).observe(sec);
    else { visible = enough = true; wake(); }
    document.addEventListener('visibilitychange', function () { if (document.hidden && ready) ready.pause(); wake(); });
  };
  if (document.fonts && document.fonts.load) {
    Promise.all(['400 40px "Dela Gothic One"', '800 16px Manrope', '700 13px "JetBrains Mono"'].map(function (f) { return document.fonts.load(f, 'Абв'); })).then(start, start);
  } else start();
})();
