/* KRALOSAN — 3D-сцена першого екрана.
   Ідея: горизонтальний «екран стріму» (16:9), з якого відлітають вертикальні
   кліпи (9:16) і кружляють на неонових орбітах — стрім перетворюється на стрічку. */
(function () {
  'use strict';
  var canvas = document.getElementById('scene');
  if (!canvas || typeof THREE === 'undefined') return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);
  if ('outputEncoding' in renderer) renderer.outputEncoding = THREE.sRGBEncoding;

  var scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x07040f, 0.055);
  var camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  var root = new THREE.Group();
  scene.add(root);

  /* ── текстури, що малюються в canvas ── */
  var MAX_ANISO = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4;
  /* s — у скільки разів малювати детальніше (для чіткості на телефонах) */
  function tex(w, h, draw, s) {
    s = s || 1;
    var c = document.createElement('canvas');
    c.width = w * s; c.height = h * s;
    var g = c.getContext('2d'); g.scale(s, s);
    var paint = function () { g.save(); g.clearRect(0, 0, w, h); draw(g, w, h); g.restore(); };
    paint();
    var t = new THREE.CanvasTexture(c);
    t.repaint = function () { paint(); t.needsUpdate = true; };
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = MAX_ANISO;
    return t;
  }
  function rr(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  var NICK = 'voltage_tv'; /* відвідувач може вписати свій */

  var palettes = [
    ['#7C3AED', '#9D5CFF'], ['#22E1FF', '#7C3AED'], ['#A855F7', '#C6FF3D'],
    ['#9D5CFF', '#22E1FF'], ['#5B21B6', '#9D5CFF'], ['#C084FC', '#22E1FF']
  ];
  var hooks = ['ВІН ЦЕ ЗРОБИВ?!', '1 HP КЛАТЧ', 'ЧАТ У ШОЦІ', 'НАЙКРАЩИЙ ФЕЙЛ', 'ДОНАТ НА 10К', 'ЦЕ ЛЕГЕНДА', 'ACE ЗА 6 СЕК', 'НЕ ВІРЮ'];
  var plats = [['TikTok', '#22E1FF'], ['Reels', '#9D5CFF'], ['Shorts', '#FF3B5C']];

  function clipTexture(i) {
    var p = palettes[i % palettes.length];
    var pl = plats[i % 3];
    return tex(288, 512, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, w, h);
      gr.addColorStop(0, p[0]); gr.addColorStop(1, '#0B0618');
      rr(g, 0, 0, w, h, 34); g.fillStyle = gr; g.fill();
      g.save(); rr(g, 0, 0, w, h, 34); g.clip();
      var rg = g.createRadialGradient(w * .5, h * .38, 10, w * .5, h * .38, w * .9);
      rg.addColorStop(0, p[1] + 'AA'); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.fillRect(0, 0, w, h);
      g.globalAlpha = .08; g.fillStyle = '#fff';
      for (var k = -h; k < w; k += 22) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + h, h); g.lineTo(k + h + 8, h); g.lineTo(k + 8, 0); g.fill(); }
      g.globalAlpha = 1;
      /* «вебка» */
      rr(g, 20, 64, 92, 70, 12); g.fillStyle = 'rgba(0,0,0,.45)'; g.fill();
      g.strokeStyle = p[1]; g.lineWidth = 3; g.stroke();
      g.fillStyle = p[1]; g.beginPath(); g.arc(66, 92, 14, 0, 7); g.fill(); g.fillRect(48, 112, 36, 18);
      /* play */
      g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.moveTo(w / 2 - 18, h / 2 - 24); g.lineTo(w / 2 + 24, h / 2); g.lineTo(w / 2 - 18, h / 2 + 24); g.fill();
      /* субтитр */
      g.font = '900 26px "Dela Gothic One", Arial Black, sans-serif'; g.textAlign = 'center';
      var t = hooks[i % hooks.length];
      g.lineWidth = 7; g.strokeStyle = '#000'; g.strokeText(t, w / 2, h * .7);
      g.fillStyle = '#fff'; g.fillText(t, w / 2, h * .7);
      /* прогрес */
      g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(20, h - 34, w - 40, 5);
      g.fillStyle = pl[1]; g.fillRect(20, h - 34, (w - 40) * (.25 + (i % 5) * .15), 5);
      /* платформа */
      g.font = '800 18px Manrope, Arial, sans-serif'; g.textAlign = 'left';
      rr(g, 20, 20, g.measureText(pl[0]).width + 26, 32, 16); g.fillStyle = 'rgba(0,0,0,.5)'; g.fill();
      g.fillStyle = pl[1]; g.fillText(pl[0], 33, 42);
      /* чий кліп */
      g.fillStyle = '#fff'; g.font = '800 22px Manrope, Arial, sans-serif';
      g.fillText('@' + NICK, 22, h - 52, w - 44);
      g.restore();
      rr(g, 2, 2, w - 4, h - 4, 32); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.35)'; g.stroke();
    });
  }

  /* ── плеєр стріму: Twitch / Kick / YouTube (по черзі) ── */
  var PLATFORMS = {
    twitch: { name: 'TWITCH', accent: '#9146FF', ink: '#FFFFFF', chrome: '#18181B', panel: '#1F1F23', hex: 0x9146FF,
      game: ['#2A1659', '#120A26'], sun: ['#B58CFF', '#7C3AED'], title: 'Ранкед до ранку · день 47', cat: 'Valorant', viewers: '2 481', chat: 0 },
    kick: { name: 'KICK', accent: '#53FC18', ink: '#0B0E0F', chrome: '#0B0E0F', panel: '#141718', hex: 0x53FC18,
      game: ['#0F2A1A', '#07120C'], sun: ['#9BFF6B', '#2FB80C'], title: 'IRL по нічному Києву', cat: 'IRL', viewers: '1 936', chat: 4 },
    youtube: { name: 'YouTube', accent: '#FF0033', ink: '#FFFFFF', chrome: '#0F0F0F', panel: '#1C1C1C', hex: 0xFF0033,
      game: ['#3A0D1C', '#16060C'], sun: ['#FFB199', '#FF0033'], title: 'Проходимо хорор наосліп', cat: 'Хорор', viewers: '3 127', chat: 7 }
  };
  var ORDER = Object.keys(PLATFORMS);
  var chatLines = [
    ['nightowl', '#FF6B6B', 'КЛАТЧ!!! 🔥'], ['mr_pixel', '#4FC3F7', 'ріжте це в тікток'], ['dasha.ua', '#C6FF3D', 'ахахах чат зламався'],
    ['zhenya77', '#FFB74D', 'GG WP'], ['b0bik', '#BA68C8', '% легенда'], ['krolik', '#81C784', '1 hp і виграв 😱'],
    ['vova_tv', '#F06292', 'кліп! кліп! кліп!'], ['sasha', '#64B5F6', '+1000 соціал кредит'], ['olya', '#FFD54F', '% як?!']
  ];
  function streamTexture(kind) {
    var P = PLATFORMS[kind];
    return tex(1024, 576, function (g, w, h) {
      var F = function (wt, px) { return wt + ' ' + px + 'px Manrope, Arial, sans-serif'; };
      g.fillStyle = P.chrome; g.fillRect(0, 0, w, h);
      /* верхня панель */
      g.fillStyle = P.panel; g.fillRect(0, 0, w, 64);
      g.font = F(800, 34); var nw = g.measureText(P.name).width;
      rr(g, 14, 9, nw + 36, 46, 10); g.fillStyle = P.accent; g.fill();
      g.fillStyle = P.ink; g.fillText(P.name, 32, 45);
      rr(g, 420, 16, 300, 32, 16); g.fillStyle = 'rgba(255,255,255,.08)'; g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)'; g.font = F(600, 16); g.fillText('Пошук', 438, 38);
      g.fillStyle = P.accent; g.beginPath(); g.arc(w - 34, 32, 17, 0, 7); g.fill();

      /* відео */
      var vx = 0, vy = 64, vw = 744, vh = 400;
      g.save(); g.beginPath(); g.rect(vx, vy, vw, vh); g.clip();
      var gr = g.createLinearGradient(0, vy, 0, vy + vh);
      gr.addColorStop(0, P.game[0]); gr.addColorStop(1, P.game[1]);
      g.fillStyle = gr; g.fillRect(vx, vy, vw, vh);
      var hy = vy + vh * .52, cx = vw / 2;
      var sg = g.createLinearGradient(0, hy - 120, 0, hy);
      sg.addColorStop(0, P.sun[0]); sg.addColorStop(1, P.sun[1]);
      g.fillStyle = sg; g.beginPath(); g.arc(cx, hy, 112, Math.PI, 0); g.fill();
      g.fillStyle = P.game[0]; for (var s = 0; s < 5; s++) g.fillRect(cx - 120, hy - 70 + s * 15, 240, 3 + s * 1.4);
      g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2;
      for (var i = 0; i < 16; i++) { g.beginPath(); g.moveTo(cx, hy); g.lineTo(i / 15 * vw * 1.8 - vw * .4, vy + vh); g.stroke(); }
      for (var j = 1; j < 7; j++) { var ly = hy + Math.pow(j / 6, 1.8) * (vy + vh - hy); g.beginPath(); g.moveTo(0, ly); g.lineTo(vw, ly); g.stroke(); }
      var glow = g.createRadialGradient(cx, hy, 10, cx, hy, vw * .6);
      glow.addColorStop(0, P.accent + '40'); glow.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = glow; g.fillRect(vx, vy, vw, vh);
      /* приціл-HUD */
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(cx - 14, hy + 70); g.lineTo(cx - 5, hy + 70); g.moveTo(cx + 5, hy + 70); g.lineTo(cx + 14, hy + 70);
      g.moveTo(cx, hy + 56); g.lineTo(cx, hy + 65); g.moveTo(cx, hy + 75); g.lineTo(cx, hy + 84); g.stroke();
      rr(g, 20, vy + vh - 56, 150, 34, 8); g.fillStyle = 'rgba(0,0,0,.5)'; g.fill();
      g.fillStyle = '#FF5A5A'; g.fillRect(30, vy + vh - 44, 34, 10);
      g.fillStyle = '#fff'; g.font = F(800, 16); g.fillText('1 HP', 74, vy + vh - 33);
      /* LIVE + глядачі */
      rr(g, 16, vy + 14, 72, 30, 6); g.fillStyle = '#EB0400'; g.fill();
      g.fillStyle = '#fff'; g.font = F(900, 17); g.fillText('LIVE', 31, vy + 35);
      rr(g, 96, vy + 14, 110, 30, 6); g.fillStyle = 'rgba(0,0,0,.55)'; g.fill();
      g.fillStyle = '#FF6B6B'; g.beginPath(); g.arc(112, vy + 29, 5, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.font = F(800, 16); g.fillText(P.viewers, 124, vy + 35);
      /* вебка */
      var cwx = vw - 190, cwy = vy + vh - 140;
      rr(g, cwx, cwy, 172, 124, 12); g.fillStyle = 'rgba(0,0,0,.6)'; g.fill(); g.strokeStyle = P.accent; g.lineWidth = 3; g.stroke();
      g.fillStyle = P.accent; g.beginPath(); g.arc(cwx + 86, cwy + 52, 24, 0, 7); g.fill();
      rr(g, cwx + 50, cwy + 82, 72, 42, 18); g.fill();
      g.restore();

      /* інфо під відео */
      var iy = vy + vh;
      g.fillStyle = P.chrome; g.fillRect(0, iy, vw, h - iy);
      g.fillStyle = P.accent; g.beginPath(); g.arc(46, iy + 56, 30, 0, 7); g.fill();
      g.fillStyle = '#C6FF3D'; g.beginPath(); g.arc(46, iy + 56, 24, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.font = F(900, 22); g.fillText(NICK, 90, iy + 46, vw - 330);
      g.fillStyle = 'rgba(255,255,255,.7)'; g.font = F(600, 16); g.fillText(P.title, 90, iy + 72);
      g.font = F(700, 13); var tw = g.measureText(P.cat).width;
      rr(g, 90, iy + 84, tw + 18, 22, 11); g.fillStyle = 'rgba(255,255,255,.12)'; g.fill();
      g.fillStyle = P.accent; g.fillText(P.cat, 99, iy + 100);
      g.font = F(800, 17); var bw = g.measureText('Підписатися').width + 36;
      rr(g, vw - bw - 20, iy + 36, bw, 40, 8); g.fillStyle = P.accent; g.fill();
      g.fillStyle = P.ink; g.fillText('Підписатися', vw - bw - 2, iy + 62);

      /* чат */
      var chx = vw, chw = w - vw;
      g.fillStyle = P.panel; g.fillRect(chx, 64, chw, h - 64);
      g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(chx, 64, 2, h - 64); g.fillRect(chx, 104, chw, 2);
      g.fillStyle = '#fff'; g.font = F(800, 16); g.fillText('ЧАТ СТРІМУ', chx + 18, 90);
      g.font = F(700, 15);
      for (var c = 0; c < chatLines.length; c++) {
        var L = chatLines[(c + P.chat) % chatLines.length], ly2 = 136 + c * 40;
        g.fillStyle = L[1]; g.fillText(L[0] + ':', chx + 16, ly2);
        var nx = chx + 22 + g.measureText(L[0] + ':').width;
        g.fillStyle = 'rgba(255,255,255,.88)'; g.font = F(600, 15); g.fillText(L[2].replace('%', NICK), nx, ly2, w - nx - 10);
        g.font = F(700, 15);
      }
      rr(g, chx + 12, h - 52, chw - 92, 38, 8); g.fillStyle = 'rgba(255,255,255,.08)'; g.fill();
      g.fillStyle = 'rgba(255,255,255,.4)'; g.font = F(600, 13); g.fillText('Повідомлення…', chx + 24, h - 28);
      rr(g, w - 72, h - 52, 60, 38, 8); g.fillStyle = P.accent; g.fill();
      g.fillStyle = P.ink; g.font = F(800, 14); g.fillText('Чат', w - 56, h - 28);
      g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
    }, 2);
  }
  /* великий ярлик платформи над екраном — щоб назву було видно навіть на телефоні */
  function badgeTexture(kind) {
    var P = PLATFORMS[kind];
    return tex(520, 150, function (g, w, h) {
      rr(g, 6, 6, w - 12, h - 12, 34); g.fillStyle = P.accent; g.fill();
      g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.55)'; g.stroke();
      g.fillStyle = P.ink;
      g.beginPath(); g.arc(70, h / 2, 20, 0, 7); g.fill();
      g.font = '800 80px Manrope, Arial, sans-serif'; g.textBaseline = 'middle';
      g.fillText(P.name, 112, h / 2 + 4, w - 112 - 36);
    }, 2);
  }
  var streamTexs = {}, badgeTexs = {};
  ORDER.forEach(function (k) { streamTexs[k] = streamTexture(k); badgeTexs[k] = badgeTexture(k); });
  var streamTex = streamTexs.twitch;

  function glowTex(color) {
    return tex(128, 128, function (g, w, h) {
      var rg = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      rg.addColorStop(0, color); rg.addColorStop(.25, color + '88'); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.fillRect(0, 0, w, h);
    });
  }

  /* ── екран стріму ── */
  var stream = new THREE.Group();
  var sw = 6.6, sh = sw * 9 / 16;
  var screen = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: streamTex, transparent: true }));
  stream.add(screen);
  var frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(sw + .16, sh + .16)),
    new THREE.LineBasicMaterial({ color: PLATFORMS.twitch.hex, transparent: true, opacity: .9 }));
  stream.add(frame);
  var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('#A855F7'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .85 }));
  halo.scale.set(sw * 2.2, sw * 1.6, 1); halo.position.z = -.4;
  stream.add(halo);
  var bW = 2.3, bH = bW * 150 / 520;
  var badge = new THREE.Mesh(new THREE.PlaneGeometry(bW, bH), new THREE.MeshBasicMaterial({ map: badgeTexs.twitch, transparent: true }));
  badge.position.set(-sw / 2 + bW / 2, sh / 2 + bH / 2 + .14, .06);
  stream.add(badge);
  stream.rotation.y = -.32; stream.rotation.x = .06;
  root.add(stream);

  /* ── неонові орбіти ── */
  function ring(r, color, tilt, op) {
    var m = new THREE.Mesh(new THREE.TorusGeometry(r, .012, 8, 180),
      new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.x = Math.PI / 2 + tilt[0]; m.rotation.y = tilt[1];
    root.add(m); return m;
  }
  var rings = [
    ring(4.4, 0x9D5CFF, [.28, .18], .55),
    ring(5.4, 0xA855F7, [-.2, -.12], .45),
    ring(6.5, 0x22E1FF, [.12, .3], .25)
  ];

  /* ── кліпи на орбітах ── */
  var N = window.innerWidth < 700 ? 9 : 14;
  var clips = [];
  var geo = new THREE.PlaneGeometry(1.08, 1.92);
  for (var i = 0; i < N; i++) {
    var mat = new THREE.MeshBasicMaterial({ map: clipTexture(i), transparent: true, side: THREE.DoubleSide, depthWrite: false });
    var m = new THREE.Mesh(geo, mat);
    var ringIx = i % 3;
    m.userData = {
      r: [4.4, 5.4, 6.5][ringIx],
      tilt: [[.28, .18], [-.2, -.12], [.12, .3]][ringIx],
      a: (i / N) * Math.PI * 2 + ringIx * .6,
      sp: (.06 + (ringIx === 1 ? -.02 : .03)) * (ringIx === 1 ? -1 : 1),
      bob: Math.random() * 6.28,
      born: i * .09
    };
    m.scale.setScalar(.001);
    root.add(m); clips.push(m);
  }

  /* ── частинки ── */
  var P = window.innerWidth < 700 ? 500 : 1100;
  var pos = new Float32Array(P * 3), col = new Float32Array(P * 3);
  var cA = new THREE.Color(0xA855F7), cB = new THREE.Color(0x9D5CFF), cC = new THREE.Color(0x22E1FF), tmp = new THREE.Color();
  for (var p = 0; p < P; p++) {
    var rad = 3 + Math.random() * 12, th = Math.random() * 6.283, ph = (Math.random() - .5) * 1.6;
    pos[p * 3] = Math.cos(th) * rad; pos[p * 3 + 1] = Math.sin(ph) * rad * .6; pos[p * 3 + 2] = Math.sin(th) * rad - 3;
    var q = Math.random(); tmp.copy(q < .55 ? cA : q < .85 ? cB : cC);
    col[p * 3] = tmp.r; col[p * 3 + 1] = tmp.g; col[p * 3 + 2] = tmp.b;
  }
  var pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  var dots = new THREE.Points(pg, new THREE.PointsMaterial({ size: .05, vertexColors: true, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, map: glowTex('#ffffff') }));
  scene.add(dots);

  /* ── розміри / компоновка ── */
  var W = 0, H = 0, layoutX = 0;
  /* на телефоні сцена переїжджає в окремий блок .hero-stage між текстом і кнопками */
  var stage = document.querySelector('.hero-stage'), heroSec = canvas.parentNode, stageMode = false;
  var mqStage = window.matchMedia('(max-width: 900px)');
  function place() {
    var target = mqStage.matches && stage ? stage : heroSec;
    if (canvas.parentNode !== target) target.insertBefore(canvas, target.firstChild);
    stageMode = canvas.parentNode === stage;
  }
  function resize() {
    place();
    var w = canvas.clientWidth, h = canvas.clientHeight;
    /* на телефоні вікно «міняє розмір» щоразу, як ховається адресний рядок: сцена від цього не залежить */
    if (!w || !h || (w === W && h === H)) return;
    W = w; H = h;
    /* у блоці на телефоні рендеримо з повною щільністю екрана — так текст на плеєрі чіткіший */
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, stageMode ? 3 : 1.75));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    if (stageMode) {
      camera.fov = 40;
      layoutX = 0;
      root.position.set(0, 0, 4.2);
      root.scale.setScalar(.9);
    } else {
      var mobile = W < 900;
      camera.fov = mobile ? 52 : 38;
      var wide = W / H;
      layoutX = mobile ? 0 : Math.min(5.6, 2.62 * wide);
      root.position.set(layoutX, mobile ? -3.2 : -.2, mobile ? -5 : 0);
      root.scale.setScalar(mobile ? .9 : .78);
    }
    camera.updateProjectionMatrix();
    badge.visible = stageMode; /* великий ярлик потрібен лише на телефоні */
  }
  window.addEventListener('resize', resize);
  resize();

  /* ── курсор і скрол ── */
  var mx = 0, my = 0, tx = 0, ty = 0, scrollK = 0;
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    mx = (e.clientX / window.innerWidth) * 2 - 1;
    my = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });
  window.addEventListener('scroll', function () {
    scrollK = stageMode ? 0 : Math.min(1, window.scrollY / Math.max(1, H));
  }, { passive: true });

  /* ── рендер лише коли видно ── */
  var visible = true, raf = 0;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    }).observe(canvas);
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && visible && !raf) raf = requestAnimationFrame(loop);
  });

  var t0 = performance.now(), last = t0;
  function easeOut(x) { return 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3); }

  var axis = new THREE.Vector3(), q = new THREE.Quaternion(), e3 = new THREE.Euler();
  function placeClip(m, t) {
    var u = m.userData;
    var a = u.a + t * u.sp + spin * (u.sp < 0 ? -1 : 1);
    var x = Math.cos(a) * u.r, z = Math.sin(a) * u.r;
    e3.set(u.tilt[0], u.tilt[1], 0);
    var v = new THREE.Vector3(x, Math.sin(t * .8 + u.bob) * .12, z).applyEuler(e3);
    var intro = easeOut((t - .3 - u.born) / 1.3);
    /* виліт з екрана стріму */
    m.position.set(v.x * intro, v.y * intro, v.z * intro);
    m.scale.setScalar(Math.max(.001, intro));
    /* на телефоні камера близько: дивимось далі за неї, щоб кліпи не ставали ребром */
    m.lookAt(camera.position.x - root.position.x, m.position.y * .3, (camera.position.z - root.position.z) * (stageMode ? 3 : 1));
    m.rotateZ(Math.sin(t * .6 + u.bob) * .08);
    var op = .25 + .75 * Math.max(0, (z + u.r) / (2 * u.r));
    /* ліворуч від екрана стоїть текст: кліпи там згасають, щоб його не перекривати */
    if (!stageMode) op *= Math.min(1, Math.max(0, (m.position.x + 4.1) / 1.2));
    m.material.opacity = op;
  }

  /* новий нік: перемалювати екран і кліпи та крутнути їх по орбітах */
  var spin = 0, boost = 0;
  document.addEventListener('kralosan:nick', function (e) {
    NICK = e.detail || 'voltage_tv';
    clips.forEach(function (m) { m.material.map.repaint(); });
    ORDER.forEach(function (k) { streamTexs[k].repaint(); });
    if (reduce && !raf) raf = requestAnimationFrame(loop);
  });
  document.addEventListener('kralosan:burst', function () { if (!reduce) boost = 5; });

  var curPlat = 'twitch';
  function setPlatform(kind) {
    if (kind === curPlat) return;
    curPlat = kind;
    screen.material.map = streamTexs[kind];
    frame.material.color.setHex(PLATFORMS[kind].hex);
    badge.material.map = badgeTexs[kind];
    document.dispatchEvent(new CustomEvent('kralosan:platform', { detail: kind }));
  }

  function loop(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    var t = (now - t0) / 1000;
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    if (reduce) t = 6; /* статичний кадр */

    boost *= Math.exp(-dt * 1.6); spin += boost * dt;
    tx += (mx - tx) * Math.min(1, dt * 3);
    ty += (my - ty) * Math.min(1, dt * 3);

    /* на телефоні екран стоїть нерухомо: погойдування там виглядає так, ніби він ширшає і вужчає */
    root.rotation.y = stageMode ? 0 : tx * .22 + (reduce ? 0 : Math.sin(t * .15) * .06);
    root.rotation.x = stageMode ? 0 : ty * .1;
    camera.position.y = -scrollK * 2.2;
    camera.position.z = 14 + scrollK * 3;
    camera.lookAt(layoutX * .35, -scrollK * 1.6, 0);

    var introS = easeOut(t / 1.4);
    stream.scale.setScalar(stageMode ? 1 : .6 + .4 * introS);
    screen.material.opacity = introS;
    badge.material.opacity = introS;
    frame.material.opacity = .9 * introS * (.85 + .15 * Math.sin(t * 3));
    stream.position.y = stageMode ? 0 : Math.sin(t * .7) * .08;
    /* кожні 6 с екран перемикається: Twitch → Kick → YouTube */
    if (!reduce) setPlatform(ORDER[Math.floor(t / 6) % ORDER.length]);

    for (var i = 0; i < clips.length; i++) placeClip(clips[i], t);
    for (var r = 0; r < rings.length; r++) rings[r].rotation.z = t * (.04 + r * .015) * (r % 2 ? -1 : 1);
    dots.rotation.y = t * .015;

    renderer.render(scene, camera);
    if (!reduce) raf = requestAnimationFrame(loop);
  }

  /* дочекатись шрифтів, щоб текст на кліпах був фірмовим */
  var go = function () { document.documentElement.classList.add('has-3d'); raf = requestAnimationFrame(loop); };
  if (document.fonts && document.fonts.ready) {
    var done = false;
    document.fonts.ready.then(function () {
      if (done) return; done = true;
      clips.forEach(function (m) { m.material.map.repaint(); });
      ORDER.forEach(function (k) { streamTexs[k].repaint(); badgeTexs[k].repaint(); });
      go();
    });
    setTimeout(function () { if (!done) { done = true; go(); } }, 1200);
  } else go();
})();
