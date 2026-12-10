/* Small birds that fly around the portrait's shoulders and perch on them.
   Flight/perch behaviour inspired by the flock on Jhey Tompkins' site (jhey.dev). */
(function () {
  var layer = document.getElementById('shoulderBirds');
  var portrait = document.getElementById('portrait');
  var img = portrait && portrait.querySelector('.portrait-frame img');
  if (!layer || !portrait || !img) return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var SVG = '<svg viewBox="0 0 44 38" aria-hidden="true">' +
    '<g class="b-body">' +
    '<path class="b-tail" d="M29 20 L42 16 L38 25 Z"/>' +
    '<ellipse class="b-torso" cx="21" cy="20" rx="12" ry="8"/>' +
    '<circle class="b-head" cx="10" cy="13" r="6.6"/>' +
    '<path class="b-beak" d="M3.6 12.4 L0 14.6 L3.6 16.6 Z"/>' +
    '<circle class="b-eye" cx="8" cy="11" r="1.1"/>' +
    '<g class="b-wing"><path d="M17 15 C24 6.5 34 10.5 32 20 C27 24.5 19 22.5 17 15 Z"/></g>' +
    '<path class="b-legs" d="M18 27.5 V33 M24 27.5 V33"/>' +
    '<path class="b-feet" d="M15.4 33.2 H21 M21.4 33.2 H27"/>' +
    '</g></svg>';

  /* perches on the shoulders, as fractions of the portrait image */
  var PERCHES = [
    { x: 0.175, y: 0.640, side: -1 },
    { x: 0.245, y: 0.614, side: -1 },
    { x: 0.755, y: 0.614, side: 1 },
    { x: 0.825, y: 0.640, side: 1 }
  ];

  var W = 1, H = 1, S = 30, BH = 26;
  var birds = [];
  var visible = true;
  var started = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  var layerLeft = 0, layerTop = 0;
  function size() {
    var pr = portrait.getBoundingClientRect();
    var ir = img.getBoundingClientRect();
    if (!ir.width || !ir.height) return;
    layerLeft = ir.left - pr.left;
    layerTop = ir.top - pr.top;
    layer.style.left = layerLeft + 'px';
    layer.style.top = layerTop + 'px';
    layer.style.width = ir.width + 'px';
    layer.style.height = ir.height + 'px';
    var oldW = W, oldH = H;
    W = ir.width; H = ir.height;
    S = clamp(W * 0.065, 20, 38);
    BH = S * 38 / 44;
    birds.forEach(function (b) {
      b.el.style.width = S + 'px';
      b.el.style.height = BH + 'px';
      b.h = BH;
      b.w = S;
      if (!reduced && oldW > 1 && oldH > 1 && (W !== oldW || H !== oldH)) {
        b.x *= W / oldW; b.y *= H / oldH;
        if (b.target) { b.target.x *= W / oldW; b.target.y *= H / oldH; }
        draw(b);
      }
    });
    if (reduced) {
      birds.forEach(function (b, i) {
        var p = PERCHES[i % PERCHES.length];
        b.x = p.x * W; b.y = p.y * H; b.dir = p.side; b.mode = 'perch';
        b.el.classList.remove('flying'); b.el.classList.add('perched');
        draw(b);
      });
    }
  }

  function draw(b) {
    var x = b.x - b.w / 2;
    var y = b.y - b.h * 0.87;
    b.el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) scaleX(' + b.dir + ')';
  }

  function perchSpot(b) {
    var free = PERCHES.filter(function (p) {
      return !birds.some(function (o) {
        return o !== b && o.mode === 'perch' && Math.abs(o.x - p.x * W) < 2 && Math.abs(o.y - p.y * H) < 2;
      });
    });
    var p = free.length ? free[Math.floor(Math.random() * free.length)] : PERCHES[Math.floor(Math.random() * PERCHES.length)];
    return { x: p.x * W, y: p.y * H, side: p.side, perch: true };
  }

  function waypoint() {
    return { x: rand(0.10, 0.90) * W, y: rand(0.52, 0.82) * H };
  }

  function makeBird(i) {
    var el = document.createElement('div');
    el.className = 'bird perched';
    el.innerHTML = SVG;
    el.style.width = S + 'px';
    el.style.height = BH + 'px';
    layer.appendChild(el);
    var b = {
      el: el, w: S, h: BH,
      x: 0, y: 0, vx: 0, vy: 0, dir: 1,
      mode: 'perch', target: null, timer: rand(2.5, 7) + i * 1.7,
      flap: 0.2, scaredFor: 0
    };
    birds.push(b);
    return b;
  }

  for (var i = 0; i < 3; i++) makeBird(i);

  function settle(b, spot) {
    b.x = spot.x; b.y = spot.y; b.vx = 0; b.vy = 0;
    b.dir = spot.side || (b.x < W / 2 ? -1 : 1);
    b.mode = 'perch'; b.target = null;
    b.timer = rand(3.5, 9);
    b.el.classList.remove('flying');
    b.el.classList.add('perched');
    draw(b);
  }

  function takeOff(b, target) {
    b.mode = 'fly';
    b.target = target || waypoint();
    b.el.classList.remove('perched');
    b.el.classList.add('flying');
  }

  size();
  if (reduced) {
    settle(birds[0], { x: PERCHES[0].x * W, y: PERCHES[0].y * H, side: -1 });
    settle(birds[1], { x: PERCHES[2].x * W, y: PERCHES[2].y * H, side: 1 });
    settle(birds[2], { x: PERCHES[1].x * W, y: PERCHES[1].y * H, side: -1 });
  } else {
    settle(birds[0], { x: PERCHES[0].x * W, y: PERCHES[0].y * H, side: -1 });
    settle(birds[1], { x: PERCHES[2].x * W, y: PERCHES[2].y * H, side: 1 });
    takeOff(birds[2], perchSpot(birds[2]));
  }

  function step(b, dt, now) {
    if (b.mode === 'perch') {
      b.timer -= dt;
      if (b.timer <= 0) {
        if (Math.random() < 0.65) takeOff(b, perchSpot(b));
        else takeOff(b, waypoint());
      }
      return;
    }

    var t = b.target;
    if (!t) { takeOff(b, perchSpot(b)); return; }
    var dx = t.x - b.x, dy = t.y - b.y;
    var d = Math.hypot(dx, dy) || 1;
    if (d < 7) {
      if (t.perch) settle(b, t);
      else if (Math.random() < 0.45) takeOff(b, perchSpot(b));
      else b.target = waypoint();
      return;
    }

    b.scaredFor = Math.max(0, b.scaredFor - dt);
    var speed = (b.scaredFor > 0 ? 150 : 68) + Math.sin(now * 0.003 + b.x * 0.01) * 16;
    var ax = (dx / d * speed - b.vx) * 3.4;
    var ay = (dy / d * speed - b.vy) * 3.4;
    b.vx += ax * dt;
    b.vy += ay * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    if (b.x < W * 0.04) b.vx += 60 * dt;
    if (b.x > W * 0.96) b.vx -= 60 * dt;
    if (b.y < H * 0.42) b.vy += 60 * dt;
    if (b.y > H * 0.86) b.vy -= 60 * dt;

    if (Math.abs(b.vx) > 4) b.dir = b.vx < 0 ? -1 : 1;

    var flap = clamp(0.26 - Math.hypot(b.vx, b.vy) / 1400, 0.13, 0.24);
    if (Math.abs(flap - b.flap) > 0.02) {
      b.flap = flap;
      b.el.style.setProperty('--flap', flap.toFixed(2) + 's');
    }
    draw(b);
  }

  var last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || document.hidden) return;
    if (!last) { last = now; started = now; return; }
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    var t = (now - started) / 1000;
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
  } else {
    window.addEventListener('resize', size);
  }

  /* a tap on the portrait scatters them, then they settle again */
  portrait.addEventListener('pointerdown', function (e) {
    if (reduced) return;
    var r = layer.getBoundingClientRect();
    var px = e.clientX - r.left, py = e.clientY - r.top;
    if (px < 0 || py < 0 || px > r.width || py > r.height) return;
    birds.forEach(function (b) {
      var d = Math.hypot(b.x - px, b.y - py);
      if (d > 110 && b.mode === 'perch') return;
      b.scaredFor = 1.6;
      var away = Math.atan2(b.y - py, b.x - px);
      takeOff(b, {
        x: clamp(b.x + Math.cos(away) * rand(80, 160), 0.06 * W, 0.94 * W),
        y: clamp(b.y + Math.sin(away) * rand(50, 110) - 40, 0.42 * H, 0.86 * H)
      });
    });
  });
})();
