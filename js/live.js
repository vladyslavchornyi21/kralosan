/* KRALOSAN — «сторінка як ефір».
   Скрол мотає запис стріму: 4 години → момент → розріз під 9:16 → три стрічки.
   Усе малюється в одному canvas; стан повністю визначає прокрутка p (0…1), тож мотати можна в обидва боки. */
(function () {
  'use strict';
  var sec = document.getElementById('live'), cv = document.getElementById('liveCv');
  if (!sec || !cv || !cv.getContext) return;
  var X = cv.getContext('2d');
  var caps = Array.prototype.slice.call(sec.querySelectorAll('.live-caps li'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NICK = 'voltage_tv';

  /* ═════ справжній запис замість намальованої гри ═════
     src   — відео 16:9 без звуку, де кожен кадр ключовий (інакше скрол смикатиметься):
             ffmpeg -i in.mp4 -an -vf scale=1280:720,fps=30 -g 1 -crf 26 -pix_fmt yuv420p -movflags +faststart out.mp4
     cam   — де у кадрі вебка [x, y, ширина, висота] частками кадру; null, якщо її немає
     focus — центр вертикального кадру по ширині, 0…1
     sub   — два рядки субтитрів
     На сайті грає запис із live: true; решту видно лише за посиланням ?video=назва. Показувати на сайті тільки те, на що є дозвіл. */
  var RECORDS = {
    /* матч CS2, автор FoxxieDoxxie, CC0, https://archive.org/details/counter-strike-2-chelsea-vs-rb-leipzig-cs-2-fps-espsoirts-tournament-1 */
    cs: { src: 'clips/cs-test.mp4', cam: null, focus: .62, sub: ['КРІЗЬ ДИМ', 'ВІН ЦЕ ЗРОБИВ?!'], live: true }
  };
  var ask = new URLSearchParams(location.search).get('video'), REC = null, VID = null;
  Object.keys(RECORDS).forEach(function (k) { if (k === ask || (!ask && RECORDS[k].live)) REC = RECORDS[k]; });
  if (REC) {
    var v0 = document.createElement('video');
    v0.muted = true; v0.playsInline = true; v0.loop = true; v0.preload = 'none'; v0.src = REC.src;
    /* поки відео не готове або не відкрилося, лишається намальована гра */
    v0.addEventListener('loadeddata', function () { VID = v0; if (reduce) { v0.addEventListener('seeked', still); v0.currentTime = v0.duration * .8; } });
    /* вантажимо, лише коли глядач наближається до блоку; коротке play() потрібне iPhone, інакше він не віддає кадри */
    var fetchVideo = function () {
      v0.preload = 'auto'; v0.load();
      if (!reduce) { var pr = v0.play(); if (pr) pr.then(function () { if (!playing) v0.pause(); }).catch(function () {}); }
    };
    if ('IntersectionObserver' in window) {
      var near = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { near.disconnect(); fetchVideo(); } }, { rootMargin: '60% 0px' });
      near.observe(sec);
    } else fetchVideo();
  }
  /* k — місце в записі 0…1; run — грати самостійно */
  var playing = false;
  function seekVideo(k, run) {
    playing = run;
    if (reduce) return;
    if (run) { if (VID.paused) VID.play().catch(function () {}); return; }
    if (!VID.paused) VID.pause();
    var at = k * Math.max(0, VID.duration - .05);
    if (!VID.seeking && Math.abs(VID.currentTime - at) > .02) VID.currentTime = at;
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
  function drawClip(k, sub, hype, a) { /* k — наскільки зібрано верх із вебкою */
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
      C.save(); C.translate(CW / 2, CH * (.53 + i * .085)); C.scale(s, s); C.rotate(-.035); C.globalAlpha = q;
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
    if (reduce) { L.pw = Math.min(W - gut * 2, 900); L.cx = W / 2; L.cy = H * .5; }
    else if (m) { L.pw = Math.min(W - gut * 2, (H * .4) * 16 / 9); L.cx = W / 2; L.cy = 250 + (H - 250 - 110) * .42; }
    else { var free = L.x1 - (L.x0 + Math.min(W * .32, 430) + 40); L.pw = Math.min(free, H * .56 * 16 / 9); L.cx = L.x1 - L.pw / 2; L.cy = H * .47; }
    L.ph = L.pw * 9 / 16;
    /* фінал: висота центрального кліпу */
    if (reduce) L.ch = H * .8;
    else if (m) { var top = 232; L.ch = Math.min(H - top - 40, W * .5 * 16 / 9); L.ccy = top + (H - top) * .5 - 8; }
    else { L.ch = Math.min(H * .68, free * .34 * 16 / 9 * 1.15); L.ccy = H * .52; }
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

  var CHAT = [['nightowl', '#FF9B9B', 'всім привіт'], ['olya', '#FFD54F', 'що за гра?'], ['krolik', '#81C784', 'я за чаєм'], ['b0bik', '#C39BFF', 'лол'], ['sasha', '#7FC8FF', 'довго ще?'],
    ['zhenya77', '#FFB74D', 'тихо…'], ['mr_pixel', '#4FC3F7', 'ОДИН Є'], ['nightowl', '#FF9B9B', 'ДВА!!!'], ['dasha.ua', '#C6FF3D', '%, ЯК?!'], ['vova_tv', '#F48FB1', 'КЛІП! КЛІП!'], ['krolik', '#81C784', 'пропустив усе через чай'], ['mr_pixel', '#4FC3F7', 'ріжте це в тікток']];
  function chat(x, y, w, n, fs, count, alpha) { /* y — низ останнього рядка */
    if (alpha <= 0) return;
    X.save(); X.globalAlpha = alpha; X.textBaseline = 'alphabetic'; X.textAlign = 'left';
    var last = Math.floor(count), fr = count - last;
    for (var i = 0; i < n; i++) {
      var ix = last - i; if (ix < 0) break;
      var c = CHAT[ix % CHAT.length], yy = y - (i + Math.min(1, fr * 3) - 1) * fs * 1.7;
      X.globalAlpha = alpha * (i === 0 ? Math.min(1, fr * 3) : 1 - i / n * .75);
      X.shadowColor = '#000'; X.shadowBlur = 6;
      X.font = '800 ' + fs + 'px ' + TXT; X.fillStyle = c[1]; X.fillText(c[0], x, yy);
      var nw = X.measureText(c[0] + ' ').width; X.font = '600 ' + fs + 'px ' + TXT; X.fillStyle = '#fff'; X.fillText(c[2].replace('%', NICK), x + nw, yy, w - nw);
    }
    X.restore();
  }

  function icon(g, kind, x, y, s) {
    g.beginPath();
    if (kind === 0) { g.moveTo(x, y + s * .9); g.bezierCurveTo(x - s * 1.5, y - s * .1, x - s * .8, y - s * 1.1, x, y - s * .35); g.bezierCurveTo(x + s * .8, y - s * 1.1, x + s * 1.5, y - s * .1, x, y + s * .9); g.fill(); }
    else if (kind === 1) { g.arc(x, y, s * .85, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - s * .7, y + s * .3); g.lineTo(x - s * .8, y + s * 1.15); g.lineTo(x + s * .1, y + s * .7); g.fill(); }
    else { g.moveTo(x + s, y - s * .05); g.lineTo(x + s * .1, y - s * .85); g.lineTo(x + s * .1, y - s * .35); g.quadraticCurveTo(x - s * .9, y - s * .2, x - s, y + s * .85); g.quadraticCurveTo(x - s * .4, y + s * .2, x + s * .1, y + s * .25); g.lineTo(x + s * .1, y + s * .75); g.closePath(); g.fill(); }
  }
  var FEEDS = [['TikTok', CYAN], ['Reels', PURPLE], ['Shorts', RED]];
  function card(cx, cy, w, rot, ui, feed, alpha) {
    var h = w * 16 / 9, u = w / 100;
    X.save(); X.translate(cx, cy); X.rotate(rot); X.globalAlpha = alpha;
    X.shadowColor = ui ? FEEDS[feed][1] : PURPLE; X.shadowBlur = 40 * D; rr(X, -w / 2, -h / 2, w, h, 7 * u); X.fillStyle = VOID; X.fill(); X.shadowBlur = 0;
    X.save(); rr(X, -w / 2, -h / 2, w, h, 7 * u); X.clip(); X.drawImage(clip, -w / 2, -h / 2, w, h);
    if (ui > 0) {
      X.globalAlpha = alpha * ui; X.fillStyle = '#fff';
      for (var i = 0; i < 3; i++) icon(X, i, w / 2 - 10 * u, h * .16 + i * 17 * u, 5 * u);
      X.textAlign = 'left'; X.textBaseline = 'middle'; X.font = '800 ' + 7.4 * u + 'px ' + TXT; X.fillText('@' + NICK, -w / 2 + 7 * u, h / 2 - 13 * u, w * .7);
      X.fillStyle = 'rgba(255,255,255,.3)'; X.fillRect(-w / 2, h / 2 - 1.6 * u, w, 1.6 * u);
      X.fillStyle = FEEDS[feed][1]; X.fillRect(-w / 2, h / 2 - 1.6 * u, w * loopT, 1.6 * u);
      X.font = '800 ' + 7.4 * u + 'px ' + TXT; var tw = X.measureText(FEEDS[feed][0]).width;
      rr(X, -w / 2 + 6 * u, -h / 2 + 6 * u, tw + 10 * u, 13 * u, 6.5 * u); X.fillStyle = FEEDS[feed][1]; X.fill();
      X.fillStyle = feed ? '#fff' : VOID; X.fillText(FEEDS[feed][0], -w / 2 + 11 * u, -h / 2 + 12.8 * u);
    }
    X.restore(); X.restore();
  }

  /* ═════ кадр ═════ */
  var loopT = 0;
  function draw(p, a) {
    X.setTransform(D, 0, 0, D, 0, 0); X.clearRect(0, 0, W, H);
    var scrub = seg(p, 0, .27), T = seg(p, .27, .46);          /* мотаємо → клатч */
    var laser = seg(p, .47, .53), apart = ease(seg(p, .53, .63)); /* різ → половинки розлітаються */
    var build = ease(seg(p, .57, .68)), sub = seg(p, .64, .71), feeds = out(seg(p, .75, .87));
    var hype = T > .22 ? 1 : 0;
    /* у фіналі кліп програється по колу */
    loopT = (a % 5) / 5;
    var gT = feeds > .5 && !reduce ? loopT * 1.12 : T;
    if (VID) { seekVideo(scrub * .45 + T * .55, feeds > .5); if (feeds > .5) loopT = VID.currentTime / VID.duration; }
    drawGame(clamp(gT), a + scrub * 40);

    /* світло за плеєром */
    var hx = L.cx, hy = mix(L.cy, L.ccy, apart), hr = L.pw * .85;
    var hl = X.createRadialGradient(hx, hy, 0, hx, hy, hr);
    hl.addColorStop(0, 'rgba(124,58,237,' + (.34 + hype * .16) + ')'); hl.addColorStop(1, 'rgba(124,58,237,0)');
    X.fillStyle = hl; X.fillRect(hx - hr, hy - hr, hr * 2, hr * 2);

    var x = L.cx - L.pw / 2, y = L.cy - L.ph / 2, w = L.pw, h = L.ph, cropW = h * 9 / 16, cx0 = x + clamp(VID ? REC.focus : .5, .16, .84) * w - cropW / 2, r = L.m ? 12 : 18;
    /* шапка плеєра */
    var chrome = 1 - seg(p, .5, .55);
    if (chrome > 0) {
      X.save(); X.globalAlpha = chrome; X.textBaseline = 'middle'; X.textAlign = 'left';
      var fs = L.m ? 13 : 15, ty = y - fs * 1.35;
      X.font = '800 ' + fs + 'px ' + TXT; X.fillStyle = RED; rr(X, x, ty - fs * .8, fs * 3.2, fs * 1.6, 5); X.fill();
      X.fillStyle = '#fff'; X.textAlign = 'center'; X.fillText('LIVE', x + fs * 1.6, ty + 1); X.textAlign = 'left'; X.fillText(NICK, x + fs * 3.9, ty + 1, w * .6);
      X.restore();
    }
    var sx = GW / w;
    if (apart < 1) {
      /* дві зайві половини кадру падають */
      [-1, 1].forEach(function (s) {
        X.save(); X.globalAlpha = 1 - apart;
        var px = s < 0 ? x : cx0 + cropW, pw = s < 0 ? cx0 - x : x + w - px;
        X.translate(px + pw / 2 + s * apart * w * .3, y + h / 2 + apart * apart * H * .45); X.rotate(s * apart * .5);
        X.beginPath(); X.rect(-pw / 2 - (s > 0 ? 0 : 2), -h / 2, pw + 2, h); X.clip();
        rr(X, s < 0 ? -pw / 2 : -pw / 2 - r * 2, -h / 2, pw + r * 2, h, r); X.clip();
        X.drawImage(game, (px - x) * sx, 0, pw * sx, GH, -pw / 2, -h / 2, pw, h);
        X.fillStyle = 'rgba(7,4,15,' + laser * .45 + ')'; X.fillRect(-pw / 2, -h / 2, pw, h);
        if (s < 0 && !VID) drawCam(X, -pw / 2 + w * .02, h / 2 - w * .16, w * .19, w * .14, hype, a);
        X.restore();
      });
      if (!L.m) { X.save(); X.globalAlpha = 1 - laser; var gx = x + w, gy = y + h, cg = X.createRadialGradient(gx, gy, 0, gx, gy, w * .42); cg.addColorStop(0, 'rgba(7,4,15,.8)'); cg.addColorStop(.55, 'rgba(7,4,15,.55)'); cg.addColorStop(1, 'rgba(7,4,15,0)'); X.fillStyle = cg; rr(X, x, y, w, h, r); X.fill(); X.restore(); }
      if (!L.m) chat(x + w * .735, y + h - 16, w * .25, 6, Math.max(12, w * .0165), scrub * 5 + T * 6.9, 1 - laser);
    }
    if (apart <= 0) {
      X.drawImage(game, (cx0 - x) * sx, 0, CROP, GH, cx0 - .5, y, cropW + 1, h);
      if (T >= .74 && !VID) { /* «серія» над кадром */
        var bq = clamp((T - .74) / .12); X.save(); X.globalAlpha = bq * (1 - laser); X.translate(L.cx, y + h * .3); var bs = 1 + (1 - out(bq)) * 1.2; X.scale(bs, bs);
        X.font = '400 ' + w * .06 + 'px ' + DISP; X.textAlign = 'center'; X.textBaseline = 'middle'; X.lineJoin = 'round'; X.lineWidth = w * .012; X.strokeStyle = VOID; X.strokeText('1 ПРОТИ 3', 0, 0); X.fillStyle = VOLT; X.fillText('1 ПРОТИ 3', 0, 0); X.restore();
      }
      rr(X, x, y, w, h, r); X.strokeStyle = 'rgba(192,132,252,' + .5 * (1 - laser) + ')'; X.lineWidth = 1.5; X.stroke();
      if (laser > 0) { /* лезо проходить згори вниз */
        X.save(); X.shadowColor = VOLT; X.shadowBlur = 24 * D; X.strokeStyle = VOLT; X.lineWidth = 3; var ly = y - 14 + (h + 28) * ease(laser);
        X.beginPath(); X.moveTo(cx0, y - 14); X.lineTo(cx0, ly); X.moveTo(cx0 + cropW, y - 14); X.lineTo(cx0 + cropW, ly); X.stroke();
        X.fillStyle = '#fff'; X.beginPath(); X.arc(cx0, ly, 5, 0, 7); X.arc(cx0 + cropW, ly, 5, 0, 7); X.fill(); X.restore();
      }
    } else {
      drawClip(build, sub, 1, a);
      var cw = mix(cropW, L.cw, apart), cyy = mix(L.cy, L.ccy, apart), sideW = L.cw * .84, dx = L.m ? L.cw * .56 : L.cw * .97;
      dx = Math.min(dx, (Math.min(L.cx, W - L.cx) - sideW / 2 - (L.m ? -W * .06 : 12)));
      if (feeds > 0) {
        card(L.cx - dx * feeds, cyy + L.ch * .03 * feeds, sideW, -.07 * feeds, feeds, 0, 1);
        card(L.cx + dx * feeds, cyy + L.ch * .03 * feeds, sideW, .07 * feeds, feeds, 2, 1);
      }
      card(mix(cx0 + cropW / 2, L.cx, apart), cyy, cw, 0, feeds, 1, 1);
    }
    if (L.m) { /* рядків стільки, скільки влазить до шкали часу */
      var rows = Math.max(0, Math.min(5, Math.floor((H - 122 - (y + h)) / 24)));
      chat(L.x0, y + h + 4 + rows * 23.8, w, rows, 14, scrub * 5 + T * 6.9, 1 - laser);
    }
    if (!reduce) timeline(p < .27 ? scrub * (PEAK - .02) : PEAK - .02 + T * .02, T > 0 ? out(T) : 0, 1 - seg(p, .5, .58));
  }

  /* ═════ скрол ═════ */
  var cur = -1, target = 0, raf = 0, visible = false, t0 = performance.now(), prev = t0;
  function read() { var b = sec.getBoundingClientRect(); target = clamp(-b.top / Math.max(1, b.height - H)); }
  function caption(p) {
    var n = p < .27 ? 0 : p < .485 ? 1 : p < .74 ? 2 : 3;
    caps.forEach(function (c, i) { c.classList.toggle('on', i === n); c.classList.toggle('past', i < n); });
  }
  function loop(now) {
    raf = 0; if (!visible || document.hidden) return;
    read();
    var dt = Math.min(.1, (now - prev) / 1000); prev = now;
    cur = cur < 0 ? target : cur + (target - cur) * (1 - Math.exp(-dt * 12));
    caption(cur); draw(cur, (now - t0) / 1000);
    raf = requestAnimationFrame(loop);
  }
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
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (!visible) { cur = -1; if (VID) VID.pause(); } wake(); }).observe(sec);
    else { visible = true; wake(); }
    document.addEventListener('visibilitychange', wake);
  };
  if (document.fonts && document.fonts.load) {
    Promise.all(['400 40px "Dela Gothic One"', '800 16px Manrope', '700 13px "JetBrains Mono"'].map(function (f) { return document.fonts.load(f, 'Абв'); })).then(start, start);
  } else start();
})();
