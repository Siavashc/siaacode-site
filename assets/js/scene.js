/* ==========================================================================
   siaacode — hero scene: a 3D edit timeline
   Four tracks of clips, a ruler, and a playhead that runs across them.
   Flat materials, warm off-black fog, one vermilion accent. No wireframes.
   Uses the vendored three.js r149 UMD build (global THREE).
   ========================================================================== */
(function () {
  'use strict';

  var canvas = document.getElementById('scene');
  if (!canvas || !window.THREE) return;

  var conn = navigator.connection;
  if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''))) {
    canvas.style.display = 'none';
    return;
  }

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.matchMedia('(max-width: 760px)').matches;

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: !small,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch (err) {
    canvas.style.display = 'none';
    return;
  }

  var dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  var scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0c0b09, 0.075);

  var camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 60);
  camera.position.set(0, 1.25, 6.2);
  camera.lookAt(0, -0.35, 0);

  var group = new THREE.Group();
  group.rotation.set(0.06, -0.28, 0);
  scene.add(group);

  var W = 6.3;                 /* timeline width */
  var trackY = [0.95, 0.65, 0.35, 0.05];
  var clipGeo = new THREE.BoxGeometry(1, 0.17, 0.05);
  var clipColors = [0x1c1a16, 0x24211c, 0x2b2721, 0x1f1d18];
  var accent = 0xe8502a;

  /* ---- ruler ticks ---- */
  var tickMat = new THREE.MeshBasicMaterial({ color: 0x4a4438 });
  var ticks = 0;
  for (var x = -W / 2; x <= W / 2; x += 0.18) {
    var big = Math.round((x + W / 2) / 0.18) % 5 === 0;
    var tick = new THREE.Mesh(
      new THREE.BoxGeometry(0.006, big ? 0.07 : 0.035, 0.006),
      tickMat
    );
    tick.position.set(x, 1.14, 0);
    group.add(tick);
    ticks++;
  }

  /* ---- tracks and clips ---- */
  var trackMat = new THREE.MeshBasicMaterial({ color: 0x3a352d });
  var accentLeft = 3;
  var clipCount = 0;

  trackY.forEach(function (y, ti) {
    var line = new THREE.Mesh(new THREE.BoxGeometry(W, 0.006, 0.01), trackMat);
    line.position.set(0, y - 0.1, -0.01);
    group.add(line);

    var cx = -W / 2 + 0.02;
    while (cx < W / 2 - 0.1) {
      var w = 0.12 + Math.random() * (ti === 0 ? 0.55 : 0.8);
      if (cx + w > W / 2) w = W / 2 - cx;

      /* occasional empty space between clips */
      if (Math.random() < 0.12) {
        cx += w + 0.06;
        continue;
      }

      var useAccent = accentLeft > 0 && Math.random() < 0.06;
      var mat = new THREE.MeshBasicMaterial({
        color: useAccent ? accent : clipColors[Math.floor(Math.random() * clipColors.length)]
      });
      if (useAccent) accentLeft--;

      var clip = new THREE.Mesh(clipGeo, mat);
      clip.scale.x = w;
      clip.position.set(cx + w / 2, y, 0);
      group.add(clip);
      clipCount++;

      cx += w + 0.03 + Math.random() * 0.08;
    }
  });

  /* ---- playhead ---- */
  var head = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 1.34, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xede8df })
  );
  head.position.set(-W / 2, 0.52, 0.03);
  group.add(head);

  var handle = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.05, 0.07),
    new THREE.MeshBasicMaterial({ color: 0xe8502a })
  );
  handle.position.set(-W / 2, 1.21, 0.03);
  group.add(handle);

  /* ---- pointer parallax ---- */
  var pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!reduced && !small) {
    window.addEventListener('pointermove', function (e) {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });
  }

  /* ---- scroll: fade out and dolly ---- */
  var progress = 0;
  function onScroll() {
    var h = window.innerHeight || 1;
    progress = Math.min(1, Math.max(0, window.scrollY / (h * 1.05)));
    canvas.style.opacity = String(1 - Math.min(1, progress * 1.3));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });

  /* ---- loop ---- */
  var clock = new THREE.Clock();
  var rafId = null;
  var running = false;

  function frame() {
    rafId = null;
    var t = clock.getElapsedTime();

    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;

    var cycle = (t * 0.14) % 1;
    var px = -W / 2 + cycle * W;
    head.position.x = px;
    handle.position.x = px;

    group.rotation.y = -0.28 + pointer.x * 0.06 + progress * 0.18;
    group.rotation.x = 0.06 - pointer.y * 0.03;

    camera.position.x = pointer.x * 0.22;
    camera.position.y = 1.25 - pointer.y * 0.15 - progress * 0.4;
    camera.position.z = 6.2 + progress * 2.2;
    camera.lookAt(0, -0.35 - progress * 0.2, 0);

    renderer.render(scene, camera);
    if (running) rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (reduced || running) return;
    running = true;
    if (rafId === null) rafId = requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else start();
  });

  window.addEventListener('scroll', function () {
    if (progress >= 0.85) stop();
    else if (!document.hidden) start();
  }, { passive: true });

  if (reduced) {
    head.position.x = -0.8;
    handle.position.x = -0.8;
    renderer.render(scene, camera);
  } else {
    start();
  }
})();
