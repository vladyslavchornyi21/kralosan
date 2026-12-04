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
  function tex(w, h, draw) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c);
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }
  function rr(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  var palettes = [
    ['#7C3AED', '#FF2BD6'], ['#22E1FF', '#7C3AED'], ['#A855F7', '#C6FF3D'],
    ['#FF2BD6', '#22E1FF'], ['#5B21B6', '#FF2BD6'], ['#C084FC', '#22E1FF']
  ];
  var hooks = ['ВІН ЦЕ ЗРОБИВ?!', '1 HP КЛАТЧ', 'ЧАТ У ШОЦІ', 'НАЙКРАЩИЙ ФЕЙЛ', 'ДОНАТ НА 10К', 'ЦЕ ЛЕГЕНДА', 'ACE ЗА 6 СЕК', 'НЕ ВІРЮ'];
  var plats = [['TikTok', '#22E1FF'], ['Reels', '#FF2BD6'], ['Shorts', '#FF3B5C']];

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
      /* лайки */
      g.textAlign = 'right'; g.fillStyle = '#fff'; g.font = '800 20px Manrope, Arial, sans-serif';
      g.fillText('♥ ' + (12 + i * 7) + 'K', w - 22, h - 52);
      g.restore();
      rr(g, 2, 2, w - 4, h - 4, 32); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.35)'; g.stroke();
    });
  }

  var streamTex = tex(1024, 576, function (g, w, h) {
    var gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, '#1A0B3A'); gr.addColorStop(.6, '#0A0518'); gr.addColorStop(1, '#2A0B3F');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    var rg = g.createRadialGradient(w * .5, h * .55, 20, w * .5, h * .55, w * .6);
    rg.addColorStop(0, 'rgba(168,85,247,.6)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, w, h);
    /* сітка-«гра» */
    g.strokeStyle = 'rgba(192,132,252,.25)'; g.lineWidth = 2;
    for (var i = 0; i < 14; i++) { g.beginPath(); g.moveTo(w / 2, h * .48); g.lineTo(i / 13 * w * 1.6 - w * .3, h); g.stroke(); }
    for (var j = 0; j < 7; j++) { var y = h * .5 + Math.pow(j / 6, 1.8) * h * .5; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    /* сонце */
    var sg = g.createLinearGradient(0, h * .12, 0, h * .48);
    sg.addColorStop(0, '#FF2BD6'); sg.addColorStop(1, '#7C3AED');
    g.fillStyle = sg; g.beginPath(); g.arc(w / 2, h * .48, 130, Math.PI, 0); g.fill();
    g.fillStyle = '#0A0518'; for (var s = 0; s < 5; s++) g.fillRect(w / 2 - 140, h * .3 + s * 18, 280, 4 + s * 1.5);
    /* LIVE + вебка */
    rr(g, 28, 28, 104, 42, 8); g.fillStyle = '#FF3B5C'; g.fill();
    g.fillStyle = '#fff'; g.font = '800 24px Manrope, Arial, sans-serif'; g.fillText('● LIVE', 40, 58);
    rr(g, w - 228, h - 168, 200, 140, 14); g.fillStyle = 'rgba(0,0,0,.55)'; g.fill(); g.strokeStyle = '#C6FF3D'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#C6FF3D'; g.beginPath(); g.arc(w - 128, h - 112, 28, 0, 7); g.fill(); g.fillRect(w - 168, h - 76, 80, 40);
    /* чат */
    for (var c = 0; c < 5; c++) { rr(g, 28, h - 200 + c * 34, 160 + (c * 53 % 90), 22, 11); g.fillStyle = 'rgba(255,255,255,' + (.08 + c * .03) + ')'; g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  });

  function glowTex(color) {
    return tex(128, 128, function (g, w, h) {
      var rg = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      rg.addColorStop(0, color); rg.addColorStop(.25, color + '88'); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.fillRect(0, 0, w, h);
    });
  }

  /* ── екран стріму ── */
  var stream = new THREE.Group();
  var sw = 5.6, sh = sw * 9 / 16;
  var screen = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: streamTex, transparent: true }));
  stream.add(screen);
  var frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(sw + .16, sh + .16)),
    new THREE.LineBasicMaterial({ color: 0xC084FC, transparent: true, opacity: .9 }));
  stream.add(frame);
  var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('#A855F7'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .85 }));
  halo.scale.set(sw * 2.2, sw * 1.6, 1); halo.position.z = -.4;
  stream.add(halo);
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
    ring(4.4, 0xFF2BD6, [.28, .18], .55),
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
  var cA = new THREE.Color(0xA855F7), cB = new THREE.Color(0xFF2BD6), cC = new THREE.Color(0x22E1FF), tmp = new THREE.Color();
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
  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    if (!W || !H) return;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    var mobile = W < 900;
    camera.fov = mobile ? 52 : 38;
    camera.updateProjectionMatrix();
    var wide = W / H;
    layoutX = mobile ? 0 : Math.min(5.4, 2.75 * wide);
    root.position.set(layoutX, mobile ? -3.2 : -.2, mobile ? -5 : 0);
    root.scale.setScalar(mobile ? .9 : .78);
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
    scrollK = Math.min(1, window.scrollY / Math.max(1, H));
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
    var a = u.a + t * u.sp;
    var x = Math.cos(a) * u.r, z = Math.sin(a) * u.r;
    e3.set(u.tilt[0], u.tilt[1], 0);
    var v = new THREE.Vector3(x, Math.sin(t * .8 + u.bob) * .12, z).applyEuler(e3);
    var intro = easeOut((t - .3 - u.born) / 1.3);
    /* виліт з екрана стріму */
    m.position.set(v.x * intro, v.y * intro, v.z * intro);
    m.scale.setScalar(Math.max(.001, intro));
    m.lookAt(camera.position.x - root.position.x, m.position.y * .3, camera.position.z - root.position.z);
    m.rotateZ(Math.sin(t * .6 + u.bob) * .08);
    m.material.opacity = .25 + .75 * Math.max(0, (z + u.r) / (2 * u.r));
  }

  function loop(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    var t = (now - t0) / 1000;
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    if (reduce) t = 6; /* статичний кадр */

    tx += (mx - tx) * Math.min(1, dt * 3);
    ty += (my - ty) * Math.min(1, dt * 3);

    root.rotation.y = tx * .22 + (reduce ? 0 : Math.sin(t * .15) * .06);
    root.rotation.x = ty * .1;
    camera.position.y = -scrollK * 2.2;
    camera.position.z = 14 + scrollK * 3;
    camera.lookAt(layoutX * .35, -scrollK * 1.6, 0);

    var introS = easeOut(t / 1.4);
    stream.scale.setScalar(.6 + .4 * introS);
    screen.material.opacity = introS;
    frame.material.opacity = .9 * introS * (.85 + .15 * Math.sin(t * 3));
    stream.position.y = Math.sin(t * .7) * .08;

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
      clips.forEach(function (m, i) { m.material.map.dispose(); m.material.map = clipTexture(i); });
      go();
    });
    setTimeout(function () { if (!done) { done = true; go(); } }, 1200);
  } else go();
})();
