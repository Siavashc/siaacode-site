/* The birds are Jhey Tompkins' flock (jhey.dev): exact SVG, colours, sizing
   and part transforms. The perch/flight loop is adapted so two birds live on
   the outer edges of this portrait's shoulders. */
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

  /* outer tips of the shoulders, from the portrait alpha */
  var PERCHES = [
    { x: 0.150, y: 0.652, side: -1 },
    { x: 0.850, y: 0.653, side: 1 }
  ];

  var W = 1, H = 1, FS = 18;
  var birds = [];
  var visible = true;
  var last = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function spring(x, k, c, eps) { return { x: x, v: 0, t: x, k: k, c: c, eps: eps }; }
  function stepSprings(list, dt) {
    var n = Math.ceil(dt / 0.00208333), h = dt / Math.max(1, n);
    for (var i = 0; i < n; i++) {
      for (var j = 0; j < list.length; j++) {
        var s = list[j];
        s.v += (-s.k * (s.x - s.t) - s.c * s.v) * h;
        s.x += s.v * h;
      }
    }
  }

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
        resetPose(b, p.side);
        draw(b);
      });
    }
  }

  function resetPose(b, side) {
    var r = b.rest;
    b.springs.sit.x = 0.45 + r.sit; b.springs.sit.v = 0;
    b.springs.squash.x = 0.97 + r.squash; b.springs.squash.v = 0;
    b.springs.sink.x = 0.15; b.springs.sink.v = 0;
    b.springs.pitch.x = r.pitch; b.springs.pitch.v = 0;
    b.springs.wing.x = 0; b.springs.wing.v = 0;
    b.springs.open.x = 0; b.springs.open.v = 0;
    b.springs.tail.x = r.tail; b.springs.tail.v = 0;
    b.springs.legs.x = 1; b.springs.legs.v = 0;
    b.springs.face.x = side; b.springs.face.v = 0;
    b.springs.head.x = r.head; b.springs.head.v = 0;
  }

  function draw(b) {
    var s = b.springs;
    var face = s.face.x >= 0 ? 1 : -1;
    var sq = s.squash.x;
    var a = (1 + (1 - sq) * 0.7) * b.trait.plump;
    b.parts.pose.setAttribute('transform', 'scale(' + face + ' 1) rotate(' + s.pitch.x.toFixed(2) + ') scale(' + a.toFixed(3) + ' ' + sq.toFixed(3) + ')');

    var o = clamp(s.sit.x, -0.2, 1);
    b.parts.upper.setAttribute('transform', 'translate(0 ' + (o * 3).toFixed(3) + ')');

    var c = s.sink.x;
    b.parts.head.setAttribute('transform', 'translate(' + (-0.5 * c).toFixed(3) + ' ' + (1.1 * c).toFixed(3) + ') rotate(' + s.head.x.toFixed(2) + ' 15 7.6)');

    var x = clamp(s.open.x, 0, 1.2);
    b.parts.wing.setAttribute('transform',
      'translate(14.4 7.6) rotate(' + s.wing.x.toFixed(2) + ') scale(' + (1 + 0.35 * x).toFixed(3) + ' ' + (1 + 0.25 * x).toFixed(3) + ') translate(-14.4 -7.6)');

    b.parts.tail.setAttribute('transform',
      'translate(7 10) rotate(' + s.tail.x.toFixed(2) + ') scale(' + b.trait.tailScale.toFixed(3) + ' 1) translate(-7 -10)');

    var f = clamp(s.legs.x, 0, 1.2);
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
        return o !== b && o.mode === 'perch' && Math.abs(o.x - p.x * W) < 0.5;
      });
    });
    var list = free.length ? free : PERCHES;
    var p = list[Math.floor(Math.random() * list.length)];
    return { x: p.x * W, y: p.y * H - 0.28, side: p.side, perch: true };
  }

  function waypoint(b) {
    var left = b.x < W / 2;
    return {
      x: (left ? rand(0.05, 0.34) : rand(0.66, 0.95)) * W,
      y: rand(0.52, 0.80) * H
    };
  }

  function settle(b, spot) {
    b.x = spot.x; b.y = spot.y; b.vx = 0; b.vy = 0;
    b.mode = 'perch';
    b.dir = spot.side || (b.x < W / 2 ? -1 : 1);
    b.target = null;
    b.timer = rand(4, 9);
    b.headTarget = rand(-6, 6);
    b.headTimer = rand(1.6, 4.5);
    ground(b);
    b.springs.legs.t = 1;
    b.springs.open.t = 0;
    b.springs.wing.t = 0;
  }

  function takeOff(b, target) {
    b.mode = 'fly';
    b.target = target;
    air(b);
  }

  function air(b) {
    b.springs.wing.k = 6000; b.springs.wing.c = 110;
    b.springs.pitch.k = 1400; b.springs.pitch.c = 60;
    b.springs.legs.t = 0;
    b.springs.open.t = 1;
    b.springs.sit.t = 0;
    b.springs.squash.t = 1;
    b.springs.sink.t = 0;
    b.springs.head.t = 0;
    b.springs.tail.t = 0;
  }

  function ground(b) {
    b.springs.wing.k = 1100; b.springs.wing.c = 46;
    b.springs.pitch.k = 600; b.springs.pitch.c = 38;
    b.springs.legs.t = 1;
    b.springs.open.t = 0;
    b.springs.wing.t = 0;
    b.springs.sit.t = 0.45 + b.rest.sit;
    b.springs.squash.t = 0.97 + b.rest.squash;
    b.springs.sink.t = 0.15;
    b.springs.pitch.t = b.rest.pitch;
    b.springs.tail.t = b.rest.tail;
    b.springs.head.t = b.rest.head;
  }

  function makeBird(i) {
    var el = document.createElement('span');
    el.className = 'bird';
    el.innerHTML = SVG;
    var trait = {
      scale: rand(0.94, 1.06),
      plump: rand(0.97, 1.05),
      tailScale: rand(0.85, 1.15),
      flap: rand(7, 9)
    };
    var rest = {
      sit: rand(-0.14, 0.14),
      squash: rand(-0.02, 0.01),
      pitch: rand(-2, 2),
      tail: rand(-6, 6),
      head: rand(-6, 6)
    };
    el.style.setProperty('--scale', trait.scale.toFixed(3));
    layer.appendChild(el);
    var b = {
      el: el, trait: trait, rest: rest, parts: {},
      x: 0, y: 0, vx: 0, vy: 0, dir: 1, mode: 'perch',
      timer: rand(5, 10) + i * 1.7, headTimer: rand(1.5, 3), idleTimer: rand(2, 5),
      target: null, phase: Math.random(), lift: 0, scared: 0
    };
    b.springs = {
      squash: spring(0.97 + rest.squash, 900, 27, 0.002),
      sit: spring(0.45 + rest.sit, 420, 32, 0.005),
      sink: spring(0.15, 380, 30, 0.01),
      pitch: spring(rest.pitch, 600, 38, 0.05),
      wing: spring(0, 1100, 46, 0.05),
      open: spring(0, 500, 40, 0.005),
      tail: spring(rest.tail, 700, 30, 0.05),
      legs: spring(1, 900, 60, 0.005),
      face: spring(1, 2500, 100, 0.005),
      head: spring(rest.head, 520, 34, 0.05)
    };
    b.list = Object.values(b.springs);
    ['pose', 'upper', 'head', 'wing', 'tail', 'legs', 'toes'].forEach(function (k) {
      b.parts[k] = el.querySelector('.' + k);
    });
    birds.push(b);
    return b;
  }

  for (var i = 0; i < 2; i++) makeBird(i);

  if (reduced) {
    size();
    birds.forEach(function (b, i) {
      var p = PERCHES[i % PERCHES.length];
      settle(b, { x: p.x * W, y: p.y * H - 0.28, side: p.side });
      draw(b);
    });
    window.addEventListener('resize', size);
  } else {
    size();
    settle(birds[0], { x: PERCHES[0].x * W, y: PERCHES[0].y * H - 0.28, side: -1 });
    settle(birds[1], { x: PERCHES[1].x * W, y: PERCHES[1].y * H - 0.28, side: 1 });
    draw(birds[0]); draw(birds[1]);
  }

  function step(b, dt, t) {
    var s = b.springs;

    if (b.mode === 'perch') {
      b.timer -= dt;
      b.headTimer -= dt;
      if (b.headTimer <= 0) {
        b.headTimer = rand(1.4, 4);
        b.headTarget = rand(-10, 10);
      }
      s.head.t = b.headTarget;
      b.idleTimer -= dt;
      if (b.idleTimer <= 0) {
        b.idleTimer = rand(2.2, 5.5);
        s.sit.t = 0.45 + b.rest.sit + rand(-0.05, 0.05);
        s.squash.t = 0.97 + b.rest.squash + rand(-0.008, 0.008);
        s.tail.t = b.rest.tail + rand(-3, 3);
      }
      if (b.timer <= 0) {
        var other = birds.filter(function (o) { return o !== b; })[0];
        if (other && other.mode === 'fly') {
          b.timer = rand(1.2, 2.2);
        } else {
          takeOff(b, waypoint(b));
        }
      }
      b.lift = 0;
    } else {
      var q = b.target;
      if (!q) { takeOff(b, perchPoint(b)); return; }
      var dx = q.x - b.x, dy = q.y - b.y;
      var dist = Math.hypot(dx, dy);
      if (dist < 0.16) {
        if (q.perch) { settle(b, q); return; }
        b.target = perchPoint(b);
        return;
      }
      var d = dist || 1;

      b.scared = Math.max(0, b.scared - dt);
      var speed = (b.scared > 0 ? 7.5 : 4.2) * Math.min(1, d / 1.1);
      var k = 1 - Math.exp(-dt * 2.6);
      b.vx += (dx / d * speed - b.vx) * k;
      b.vy += (dy / d * speed - b.vy) * k;
      var sp = Math.hypot(b.vx, b.vy);
      if (sp > 9) { b.vx = b.vx / sp * 9; b.vy = b.vy / sp * 9; }
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (Math.abs(b.vx) > 0.25) b.dir = b.vx < 0 ? -1 : 1;

      b.phase += dt * b.trait.flap;
      var sway = Math.sin(b.phase * Math.PI * 2);
      s.wing.t = 20 + 60 * sway;
      b.lift = -0.035 * Math.cos(b.phase * Math.PI * 2);

      var pitch = Math.atan2(b.vy, Math.abs(b.vx)) * 180 / Math.PI * 0.8 + 8;
      s.pitch.t = clamp(pitch, -40, 50);
      s.face.t = b.dir;
      s.tail.t = 0;
      s.head.t = 0;
      s.sit.t = 0;
      s.squash.t = 1;
      s.sink.t = 0;
      s.legs.t = 0;
      s.open.t = 1;
    }

    stepSprings(b.list, dt);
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
      b.scared = 1.4;
      var away = Math.atan2(b.y - py, b.x - px);
      takeOff(b, {
        x: clamp(b.x + Math.cos(away) * rand(4, 8), 0.5, W - 0.5),
        y: clamp(b.y + Math.sin(away) * rand(3, 6) - 2, 0.44 * H, 0.84 * H)
      });
    });
  });
})();
