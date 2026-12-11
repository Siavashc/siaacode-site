/* The birds are Jhey Tompkins' flock (jhey.dev) — exact SVG, colours and
   part transforms. The flight and perch logic is adapted so they live on
   this portrait's shoulders. */
(function () {
  var layer = document.getElementById('shoulderBirds');
  var portrait = document.getElementById('portrait');
  var img = portrait && portrait.querySelector('.portrait-frame img');
  if (!layer || !portrait || !img) return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var SVG = '<svg viewBox="-12 -18 24 24"><g class="pose"><g transform="translate(-11 -17)">' +
    '<g class="legs"><path d="M10.4 13.6 9.9 16.6M12.4 13.6 12.7 16.6"></path></g>' +
    '<path class="toes" d="M9.9 16.6h1.7M12.7 16.6h1.7"></path>' +
    '<g class="upper">' +
    '<path class="tail" d="M8.8 9.6 2.4 6.8 3.2 10.2 8.6 12.6Z"></path>' +
    '<path class="body" d="M13.4 5.8C10.3 6.1 7.5 7.8 6.2 10.2 5.8 11 6.2 12 7.1 12.7 8.5 13.8 10.3 14.3 12.2 14.2 16 14 19 11.6 19 8.4 19 7.5 18.7 6.8 18.2 6.2Z"></path>' +
    '<g class="head"><circle cx="16" cy="5.9" r="2.75"></circle><path d="M18.4 5 21.3 5.9 18.4 6.9Z"></path><circle class="eye" cx="17.1" cy="5.3" r="0.62"></circle></g>' +
    '<path class="wing" d="M14.4 7.6C12.2 6.7 8.4 7.4 5.6 9.7c3.2 1.6 7.1 1.3 8.8-2.1Z"></path>' +
    '</g></g></g></svg>';

  var PERCHES = [
    { x: 0.175, y: 0.640, side: -1 },
    { x: 0.245, y: 0.614, side: -1 },
    { x: 0.755, y: 0.614, side: 1 },
    { x: 0.825, y: 0.640, side: 1 }
  ];

  var W = 1, H = 1, FS = 18;
  var birds = [];
  var visible = true;
  var last = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(v, t, dt, k) { return v + (t - v) * Math.min(1, dt * k); }

  function size() {
    var pr = portrait.getBoundingClientRect();
    var ir = img.getBoundingClientRect();
    if (!ir.width || !ir.height) return;
    layer.style.left = (ir.left - pr.left) + 'px';
    layer.style.top = (ir.top - pr.top) + 'px';
    layer.style.width = ir.width + 'px';
    layer.style.height = ir.height + 'px';

    var oldW = W, oldH = H;
    FS = parseFloat(getComputedStyle(layer).fontSize) || 18;
    W = ir.width / FS;
    H = ir.height / FS;

    if (oldW > 1 && (W !== oldW || H !== oldH)) {
      birds.forEach(function (b) {
        b.x *= W / oldW; b.y *= H / oldH;
        if (b.target) { b.target.x *= W / oldW; b.target.y *= H / oldH; }
        draw(b);
      });
    }
    if (reduced) {
      birds.forEach(function (b, i) {
        var p = PERCHES[i % PERCHES.length];
        b.x = p.x * W; b.y = p.y * H - 0.28;
        b.mode = 'perch'; b.dir = p.side;
        Object.assign(b.vals, { sit: .45, squash: .97, sink: .15, pitch: b.trait.restPitch, wing: 0, open: 0, tail: b.trait.restTail, legs: 1, face: b.dir, head: b.trait.restHead });
        draw(b);
      });
    }
  }

  function draw(b) {
    var v = b.vals;
    var face = v.face >= 0 ? 1 : -1;
    var sq = v.squash;
    var a = (1 + (1 - sq) * 0.7) * b.trait.plump;
    b.parts.pose.setAttribute('transform', 'scale(' + face + ' 1) rotate(' + v.pitch.toFixed(2) + ') scale(' + a.toFixed(3) + ' ' + sq.toFixed(3) + ')');

    var o = clamp(v.sit, -0.2, 1);
    b.parts.upper.setAttribute('transform', 'translate(0 ' + (o * 3).toFixed(3) + ')');

    var c = v.sink;
    b.parts.head.setAttribute('transform', 'translate(' + (-0.5 * c).toFixed(3) + ' ' + (1.1 * c).toFixed(3) + ') rotate(' + v.head.toFixed(2) + ' 15 7.6)');

    var x = clamp(v.open, 0, 1.2);
    b.parts.wing.setAttribute('transform',
      'translate(14.4 7.6) rotate(' + v.wing.toFixed(2) + ') scale(' + (1 + 0.35 * x).toFixed(3) + ' ' + (1 + 0.25 * x).toFixed(3) + ') translate(-14.4 -7.6)');

    b.parts.tail.setAttribute('transform',
      'translate(7 10) rotate(' + v.tail.toFixed(2) + ') scale(' + b.trait.tailScale.toFixed(3) + ' 1) translate(-7 -10)');

    var f = clamp(v.legs, 0, 1.2);
    var y = (1 - o) * f;
    b.parts.legs.setAttribute('transform',
      'translate(0 16.6) scale(1 ' + (1 - o).toFixed(3) + ') translate(0 -16.6) translate(0 13.6) scale(1 ' + f.toFixed(3) + ') translate(0 -13.6)');
    b.parts.legs.style.visibility = y < 0.03 ? 'hidden' : 'visible';

    b.parts.toes.setAttribute('transform', 'translate(0 ' + (-3 * (1 - f) * (1 - o)).toFixed(3) + ')');
    b.parts.toes.style.visibility = f < 0.3 ? 'hidden' : 'visible';

    b.el.style.visibility = 'visible';
    b.el.style.opacity = '1';
    b.el.style.transform = 'translate(' + b.x.toFixed(3) + 'em, ' + (b.y + b.lift).toFixed(3) + 'em)';
  }

  function perchPoint(b) {
    var free = PERCHES.filter(function (p) {
      return !birds.some(function (o) {
        return o !== b && o.mode === 'perch' && Math.abs(o.x - p.x * W) < 0.2 && Math.abs(o.y - (p.y * H - 0.28)) < 0.2;
      });
    });
    var p = free.length ? free[Math.floor(Math.random() * free.length)] : PERCHES[Math.floor(Math.random() * PERCHES.length)];
    return { x: p.x * W, y: p.y * H - 0.28, side: p.side, perch: true };
  }

  function waypoint() {
    return { x: rand(0.08, 0.92) * W, y: rand(0.50, 0.82) * H };
  }

  function settle(b, spot) {
    b.x = spot.x; b.y = spot.y; b.vx = 0; b.vy = 0;
    b.mode = 'perch';
    b.dir = spot.side || (b.x < W / 2 ? -1 : 1);
    b.target = null;
    b.timer = rand(3.5, 9);
    b.headTarget = rand(-6, 6);
    b.headTimer = rand(1.6, 4.5);
  }

  function takeOff(b, target) {
    b.mode = 'fly';
    b.target = target || waypoint();
    b.scared = 0;
  }

  function makeBird(i) {
    var el = document.createElement('span');
    el.className = 'bird';
    el.innerHTML = SVG;
    var trait = {
      scale: rand(0.94, 1.06),
      plump: rand(0.97, 1.05),
      tailScale: rand(0.85, 1.15),
      flap: rand(7, 9),
      restHead: rand(-6, 6),
      restTail: rand(-6, 6),
      restPitch: rand(-2, 2)
    };
    el.style.setProperty('--scale', trait.scale.toFixed(3));
    layer.appendChild(el);
    var b = {
      el: el, trait: trait, parts: {},
      x: 0, y: 0, vx: 0, vy: 0, dir: 1, mode: 'perch',
      timer: rand(2.5, 7) + i * 1.7, headTimer: rand(1.5, 3),
      target: null, phase: Math.random(), lift: 0, scared: 0,
      vals: {
        sit: 0.45, squash: 0.97, sink: 0.15, pitch: trait.restPitch,
        wing: 0, open: 0, tail: trait.restTail, legs: 1,
        face: 1, head: trait.restHead
      }
    };
    ['pose', 'upper', 'head', 'wing', 'tail', 'legs', 'toes'].forEach(function (k) {
      b.parts[k] = el.querySelector('.' + k);
    });
    birds.push(b);
    return b;
  }

  for (var i = 0; i < 3; i++) makeBird(i);

  if (reduced) {
    size();
    birds.forEach(function (b, i) {
      var p = PERCHES[Math.min(i, PERCHES.length - 1)];
      settle(b, { x: p.x * W, y: p.y * H - 0.28, side: p.side });
      draw(b);
    });
    window.addEventListener('resize', size);
  } else {
    size();
    settle(birds[0], { x: PERCHES[0].x * W, y: PERCHES[0].y * H - 0.28, side: -1 });
    settle(birds[1], { x: PERCHES[2].x * W, y: PERCHES[2].y * H - 0.28, side: 1 });
    takeOff(birds[2], perchPoint(birds[2]));
    draw(birds[2]);
  }

  function step(b, dt, t) {
    var v = b.vals;
    var target;

    if (b.mode === 'perch') {
      b.timer -= dt;
      b.headTimer -= dt;
      if (b.headTimer <= 0) {
        b.headTimer = rand(1.4, 4);
        b.headTarget = rand(-10, 10);
      }
      if (b.timer <= 0) {
        if (Math.random() < 0.65) takeOff(b, perchPoint(b));
        else takeOff(b, waypoint());
      }
      target = {
        sit: 0.45, squash: 0.97, sink: 0.15, pitch: b.trait.restPitch,
        open: 0, tail: b.trait.restTail, legs: 1, face: b.dir, head: b.headTarget
      };
      v.wing = smooth(v.wing, 0, dt, 16);
      b.lift = 0;
    } else {
      var q = b.target;
      if (!q) { takeOff(b, perchPoint(b)); return; }
      var dx = q.x - b.x, dy = q.y - b.y;
      var d = Math.hypot(dx, dy) || 1;
      if (d < 0.35) {
        if (q.perch) { settle(b, q); return; }
        if (Math.random() < 0.45) takeOff(b, perchPoint(b));
        else b.target = waypoint();
        return;
      }

      b.scared = Math.max(0, b.scared - dt);
      var speed = (b.scared > 0 ? 8 : 4.4) + Math.sin(t * 2.2 + b.phase * 6) * 0.7;
      var ax = (dx / d * speed - b.vx) * 3.2;
      var ay = (dy / d * speed - b.vy) * 3.2;
      b.vx += ax * dt;
      b.vy += ay * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.x < 0.4) b.vx += 3 * dt;
      if (b.x > W - 0.4) b.vx -= 3 * dt;
      if (b.y < 0.44 * H) b.vy += 3 * dt;
      if (b.y > 0.84 * H) b.vy -= 3 * dt;
      if (Math.abs(b.vx) > 0.3) b.dir = b.vx < 0 ? -1 : 1;

      b.phase += dt * b.trait.flap;
      var sway = Math.sin(b.phase * Math.PI * 2);
      v.wing = 20 + 60 * sway;
      b.lift = -0.035 * Math.cos(b.phase * Math.PI * 2);

      var pitch = Math.atan2(b.vy, Math.abs(b.vx)) * 180 / Math.PI * 0.8 + 8;
      target = {
        sit: 0, squash: 1, sink: 0, pitch: clamp(pitch, -40, 50),
        open: 1, tail: 0, legs: 0, face: b.dir, head: 0
      };
    }

    v.sit = smooth(v.sit, target.sit, dt, 10);
    v.squash = smooth(v.squash, target.squash, dt, 10);
    v.sink = smooth(v.sink, target.sink, dt, 10);
    v.pitch = smooth(v.pitch, target.pitch, dt, 12);
    v.open = smooth(v.open, target.open, dt, 12);
    v.tail = smooth(v.tail, target.tail, dt, 8);
    v.legs = smooth(v.legs, target.legs, dt, 14);
    v.head = smooth(v.head, target.head, dt, 6);
    v.face = smooth(v.face, target.face, dt, 8);

    if (b.mode === 'perch') b.lift = 0;

    draw(b);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || document.hidden) return;
    if (!last) { last = now; return; }
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    var t = now / 1000;
    for (var i = 0; i < birds.length; i++) step(birds[i], dt, t);
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0 }).observe(portrait);
  }

  if (!reduced) {
    requestAnimationFrame(frame);
    window.addEventListener('resize', size);
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(portrait);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
  }

  portrait.addEventListener('pointerdown', function (e) {
    if (reduced) return;
    var r = layer.getBoundingClientRect();
    var px = (e.clientX - r.left) / FS, py = (e.clientY - r.top) / FS;
    if (px < 0 || py < 0 || px > W || py > H) return;
    birds.forEach(function (b) {
      var d = Math.hypot(b.x - px, b.y - py);
      if (d > 6 && b.mode === 'perch') return;
      b.scared = 1.6;
      var away = Math.atan2(b.y - py, b.x - px);
      takeOff(b, {
        x: clamp(b.x + Math.cos(away) * rand(4, 8), 0.5, W - 0.5),
        y: clamp(b.y + Math.sin(away) * rand(3, 6) - 2, 0.44 * H, 0.84 * H)
      });
    });
  });
})();
