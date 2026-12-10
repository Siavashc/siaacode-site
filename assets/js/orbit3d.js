/* 3D icons orbit the portrait.
   Icon art: Microsoft Fluent Emoji — https://github.com/microsoft/fluentui-emoji
   Copyright (c) Microsoft Corporation. MIT License.
   The PNGs were trimmed, tinted to the site palette and saved in assets/img/orbit/. */
(function () {
  var canvas = document.getElementById('orbit3d');
  if (!canvas || !window.THREE) return;

  var portrait = document.getElementById('portrait');
  var img = portrait && portrait.querySelector('.portrait-frame img');
  if (!portrait || !img) return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch (e) {
    canvas.style.display = 'none';
    return;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  if (THREE.SRGBColorSpace !== undefined) renderer.outputColorSpace = THREE.SRGBColorSpace;

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
  camera.position.set(0, 0, 2.92);

  /* the portrait, used only as an invisible depth mask */
  var plateTex = new THREE.TextureLoader().load('assets/img/siavash.webp');
  if (THREE.SRGBColorSpace !== undefined) plateTex.colorSpace = THREE.SRGBColorSpace;
  var plate = new THREE.Mesh(
    new THREE.PlaneGeometry(950 / 1146 * 2, 2),
    new THREE.MeshBasicMaterial({
      map: plateTex,
      alphaTest: 0.5,
      transparent: false,
      colorWrite: false,
      depthWrite: true,
      side: THREE.DoubleSide
    })
  );
  scene.add(plate);

  var NAMES = ['laptop', 'keyboard', 'gear', 'robot', 'gamepad', 'projector'];
  var loader = new THREE.TextureLoader();
  var sprites = [];
  var R = 0.62;          /* orbit radius */
  var CY = 0.40;         /* orbit centre, head height */
  var TILT = 0.34;       /* orbit tilt, radians */
  var BACK = -0.72;      /* whole orbit sits behind the portrait plane */

  NAMES.forEach(function (name, i) {
    var tex = loader.load('assets/img/orbit/' + name + '.webp');
    if (THREE.SRGBColorSpace !== undefined) tex.colorSpace = THREE.SRGBColorSpace;
    var mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true, depthWrite: false, alphaTest: 0.02 });
    var s = new THREE.Sprite(mat);
    s.userData.phase = i * Math.PI * 2 / NAMES.length;
    sprites.push(s);
    scene.add(s);
  });

  function place(time) {
    for (var i = 0; i < sprites.length; i++) {
      var s = sprites[i];
      var a = s.userData.phase + time * 0.17;
      var z0 = Math.sin(a) * R;
      var x = Math.cos(a) * R;
      var y = CY - z0 * Math.sin(TILT) + Math.sin(a * 2.1 + i) * 0.012;
      var z = BACK + z0 * Math.cos(TILT);
      s.position.set(x, y, z);
      var d = z0 / R; /* -1 far, +1 near */
      var sc = 0.22 * (1 + 0.10 * d);
      s.scale.set(sc, sc, 1);
      s.material.opacity = 0.78 + 0.22 * (d * 0.5 + 0.5);
    }
  }

  var W = 1, H = 1;
  function size() {
    var pr = portrait.getBoundingClientRect();
    var ir = img.getBoundingClientRect();
    if (!ir.width || !ir.height) return;
    canvas.style.left = (ir.left - pr.left) + 'px';
    canvas.style.top = (ir.top - pr.top) + 'px';
    canvas.style.width = ir.width + 'px';
    canvas.style.height = ir.height + 'px';
    W = ir.width; H = ir.height;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    if (reduced) { place(1.4); renderer.render(scene, camera); }
  }

  var visible = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
    }, { threshold: 0 }).observe(portrait);
  }

  if (reduced) {
    size();
    renderer.render(scene, camera);
    window.addEventListener('resize', size);
  } else {
    var t0 = performance.now();
    size();
    (function loop(now) {
      requestAnimationFrame(loop);
      if (!visible || document.hidden) return;
      place((now - t0) / 1000);
      renderer.render(scene, camera);
    })(t0);
    window.addEventListener('resize', size);
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(portrait);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
  }
})();
