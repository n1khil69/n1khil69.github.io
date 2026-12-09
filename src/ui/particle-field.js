const tau = Math.PI * 2;

// Sweep a tube along a trefoil. Each sample also has a place in the
// three-layer ring that the knot unfolds into as the introduction scrolls.
function makeSurface() {
  const points = [];
  const slices = 212, strands = 36;
  for (let i = 0; i < slices; i++) {
    const t = tau * i / slices;
    const ring = 1.55 + .63 * Math.cos(3 * t);
    const c = Math.cos(2 * t), s = Math.sin(2 * t);
    const tx = -1.89 * Math.sin(3 * t) * c - 2 * ring * s;
    const ty = -1.89 * Math.sin(3 * t) * s + 2 * ring * c;
    const tz = 2.4 * Math.cos(3 * t);
    const flat = Math.hypot(tx, ty), length = Math.hypot(flat, tz);
    for (let j = 0; j < strands; j++) {
      const a = tau * j / strands + t * .5;
      const ca = Math.cos(a), sa = Math.sin(a);
      const nx = -ty / flat * ca - tx * tz / (flat * length) * sa;
      const ny = tx / flat * ca - ty * tz / (flat * length) * sa;
      const nz = flat / length * sa;
      const radius = 1.15 + (j % 12) * .085;
      points.push({
        x: ring * c + .34 * nx, y: ring * s + .34 * ny, z: .8 * Math.sin(3 * t) + .34 * nz,
        nx, ny, nz, ringX: radius * Math.cos(t), ringY: radius * Math.sin(t),
        layer: (Math.floor(j / 12) - 1) * .88, phase: 3 * t + a
      });
    }
  }
  return points;
}

export function initParticleField(field, reduced) {
  const canvas = field.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const points = makeSurface();
  const hero = field.closest('.intro');
  const control = document.getElementById('typePlayback');
  let width, height, time = 0, last = null, frame = 0;
  let visible = false, paused = false, progress = 0, tilt = 0, targetTilt = 0;

  function draw() {
    ctx.clearRect(0, 0, width, height);
    const angle = .13 + time * .19 + tilt * .35;
    const ca = Math.cos(angle), sa = Math.sin(angle);
    const scale = Math.min(width, height) * .18;
    const mix = progress * progress * (3 - 2 * progress);
    const scatter = Math.sin(mix * Math.PI);
    const step = width < 480 ? 2 : 1;
    ctx.fillStyle = '#e9efed';
    for (let i = 0; i < points.length; i += step) {
      const p = points[i];
      const x = p.x + (p.ringX - p.x) * mix;
      const y = p.y + (p.layer - p.y) * mix + scatter * .52 * Math.sin(p.phase + time);
      const z = p.z + (p.ringY - p.z) * mix;
      const rx = ca * x + sa * z, rz = ca * z - sa * x;
      const depth = rz * .90 + y * .43;
      const perspective = 7 / (7 - depth * .43);
      const sx = width * .5 + (rx * .97 + y * .14) * scale * perspective;
      const sy = height * .5 + (y * .90 - rz * .43 - rx * .14) * scale * perspective;
      const light = Math.max(0, (ca * p.nz - sa * p.nx) * .77 - p.ny * .45);
      ctx.globalAlpha = Math.min(1, .13 + .56 * light + .15 * (depth + 1.5));
      const size = Math.max(.72, scale * .011) * perspective * (.70 + light * .75);
      ctx.fillRect(sx, sy, size, size);
    }
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    if (last === null || now - last >= 32) {
      const dt = last === null ? 0 : Math.min(now - last, 100) / 1000;
      time += dt;
      last = now;
      const blend = 1 - Math.exp(-9 * dt);
      tilt += (targetTilt - tilt) * blend;
      const bounds = hero.getBoundingClientRect();
      const target = Math.max(0, Math.min(1, -bounds.top / (bounds.height * .63)));
      progress += (target - progress) * blend;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    last = null;
    if (reduced.matches) { time = 0; tilt = 0; progress = 0; }
    control.hidden = reduced.matches;
    control.textContent = paused ? 'Play motion' : 'Pause motion';
    draw();
    if (visible && !paused && !reduced.matches && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function resize() {
    width = field.clientWidth;
    height = field.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sync();
    field.classList.add('ready');
  }
  hero.addEventListener('pointermove', event => {
    const bounds = hero.getBoundingClientRect();
    targetTilt = 2 * (event.clientX - bounds.left) / bounds.width - 1;
  });
  hero.addEventListener('pointerleave', () => { targetTilt = 0; });
  control.addEventListener('click', () => { paused = !paused; sync(); });
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(field);
  new ResizeObserver(resize).observe(field);
  resize();
}
