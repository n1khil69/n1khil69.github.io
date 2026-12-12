const tau = Math.PI * 2;

// Sweep a tube along a trefoil. The same points also form the three
// strands that run along the bottom rule of the introduction.
function makeSurface() {
  const points = [];
  const slices = 254, strands = 48;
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
      const radius = 1.15 + (j % 16) * .085;
      points.push({
        x: ring * c + .42 * nx, y: ring * s + .42 * ny, z: .8 * Math.sin(3 * t) + .42 * nz,
        nx, ny, nz, ringX: radius * Math.cos(t), ringY: radius * Math.sin(t),
        layer: (Math.floor(j / 16) - 1) * .88, phase: 3 * t + a
      });
    }
  }
  return points;
}

const smooth = value => {
  const v = Math.max(0, Math.min(1,value));
  return v * v * (3 - 2 * v);
};

// Each set of 48 samples becomes a bundle between successive identity,
// role and application nodes. The outer strands form the nodes themselves.
function assignNetwork(points) {
  const nodes = [
    [-2,-1.15],[-2,0],[-2,1.15],
    [0,-.7],[0,.7],
    [2,-1.15],[2,0],[2,1.15]
  ];
  const edges = [[0,3],[1,3],[1,4],[2,4],[3,5],[3,6],[4,6],[4,7]];
  points.forEach((p,i) => {
    const n = i % 8;
    const [ax,ay] = nodes[edges[n][0]], [bx,by] = nodes[edges[n][1]];
    const t = Math.floor(i / 48) / 253;
    const arc = (i % 48) / 48;
    if (arc < .5) {
      const ease = t*t*(3 - 2*t);
      p.netX = ax + (bx-ax)*t;
      p.netY = ay + (by-ay)*ease + (arc-.25)*.35*Math.sin(t*Math.PI);
    } else {
      const [x,y] = nodes[n];
      const r = .07 + (arc - .5) * .30;
      p.netX = x + r*Math.cos(t*tau);
      p.netY = y + r*Math.sin(t*tau);
    }
  });
}

export function initParticleField(field, reduced) {
  const canvas = field.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const points = makeSurface();
  assignNetwork(points);
  const hero = field.closest('.intro');
  const rule = hero.querySelector('.hero-foot');
  const page = hero.querySelector('#about');
  const control = document.getElementById('typePlayback');
  const unfold = field.querySelector('.unfold');
  const label = unfold.querySelector('span');
  let width, height, time = 0, last = null, frame = 0;
  let visible = false, paused = false, tilt = 0, targetTilt = 0;
  let held = false, network = 0;

  function draw() {
    ctx.clearRect(0, 0, width, height);
    const rect = field.getBoundingClientRect();
    if (!rect.width) return;
    const bounds = hero.getBoundingClientRect();
    const progress = paused || reduced.matches ? 0 : Math.max(0, scrollY / bounds.height);
    const mix = smooth(progress * 2.3);
    const fold = smooth((progress - .08) / .5);
    unfold.style.visibility = progress > .17 ? 'hidden' : '';
    if (bounds.bottom <= 0) return;
    const graph = smooth(network) * (1 - mix);
    const angle = .13 + time * .19 + tilt * .35;
    const ca = Math.cos(angle), sa = Math.sin(angle);
    const scale = Math.min(rect.width,rect.height) * .174;
    const cx = rect.left + rect.width * .5;
    const cy = rect.top + rect.height * .46;
    const rail = page.getBoundingClientRect().left / 2;
    const buttonX = width > 850 ? rail : 32;
    const targetY = width > 850 ? 48 : 24;
    const baseline = rule.getBoundingClientRect().top;
    const gather = smooth(fold / .48);
    const lift = smooth((fold - .83) / .17);
    if (fold > .42) {
      ctx.strokeStyle = '#f2f5f2';
      ctx.globalAlpha = .46 * smooth((fold - .42) / .2);
      ctx.beginPath();
      ctx.moveTo(rail,baseline);
      ctx.lineTo(rail,bounds.bottom);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (fold === 1) return;
    const scatter = Math.sin(mix * Math.PI);
    const step = rect.width < 480 ? 2 : 1;
    ctx.fillStyle = '#f2f5f2';
    for (let i = 0; i < points.length; i += step) {
      // Offset alternate mobile slices to retain all eight network edges.
      const p = points[i + (step === 2 ? Math.floor(i / 48) % 2 : 0)];
      const x = p.x + (p.ringX - p.x) * mix;
      const y = p.y + (p.layer - p.y) * mix + scatter * .24 * Math.sin(p.phase + time);
      const z = p.z + (p.ringY - p.z) * mix;
      const rx = ca * x + sa * z, rz = ca * z - sa * x;
      const depth = rz * .90 + y * .43;
      const perspective = 7 / (7 - depth * .43);
      const sx = cx + ((rx * .97 + y * .14) * perspective * (1-graph) + p.netX*graph) * scale;
      const sy = cy + ((y * .90 - rz * .43 - rx * .14) * perspective * (1-graph) + p.netY*graph) * scale;
      const light = Math.max(0, (ca * p.nz - sa * p.nx) * .77 - p.ny * .45);
      const weight = Math.min(1, .095 + .62 * light + .14 * (depth + 1.5));
      const size = Math.max(.86, scale * .012) * perspective * (.67 + light * .8);
      // Gather at the base of the artwork before crossing the text column.
      // Stagger the samples so the stream turns the corner at the margin.
      const t = i / points.length;
      const travel = smooth((fold - .24 - .33*t) / .32);
      const thread = i % 6 === 0;
      const destY = thread ? bounds.bottom * t : targetY;
      const ribbonX = cx + (rail - cx) * travel + (thread ? 0 : (buttonX - rail) * lift);
      const amplitude = Math.sin(travel * Math.PI) * Math.min(16, rect.height * .04);
      const ribbonY = baseline + amplitude * Math.sin(travel * 14 + p.layer) + (destY - baseline) * lift;
      const px = sx + (ribbonX - sx) * gather;
      const py = sy + (ribbonY - sy) * gather;
      ctx.globalAlpha = weight * (1 - lift) * (1 - graph*.38) * (1 - .74*gather);
      ctx.fillRect(px, py, size, size);
    }
    if (graph > .1) {
      ctx.globalAlpha = graph;
      ctx.textAlign = 'center';
      ctx.font = '11px Consolas, monospace';
      ['Identities','Roles','Applications'].forEach((text,i) => {
        ctx.fillText(text,cx + (i-1)*scale*3.85/2,cy+scale*1.9);
      });
    }
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    if (last === null || now - last >= 30) {
      const dt = last === null ? 0 : Math.min(now - last, 100) / 1000;
      time += dt;
      last = now;
      tilt += (targetTilt - tilt) * (1 - Math.exp(-9 * dt));
      network += (Number(held) - network) * (1 - Math.exp(-7 * dt));
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function toggle(value) {
    held = value;
    unfold.setAttribute('aria-pressed', String(value));
    label.textContent = value ? 'Release to return' : 'Hold to unfold';
    if (paused || reduced.matches) {
      network = Number(value);
      draw();
    }
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = null;
    if (reduced.matches) { time = 0; tilt = 0; network = Number(held); }
    control.hidden = reduced.matches;
    control.textContent = paused ? 'Play motion' : 'Pause motion';
    draw();
    if (visible && !paused && !reduced.matches && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(2, devicePixelRatio || 1, 3200 / width);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sync();
    field.classList.add('ready');
    unfold.hidden = false;
  }
  hero.addEventListener('pointermove', event => {
    const bounds = hero.getBoundingClientRect();
    targetTilt = 2 * (event.clientX - bounds.left) / bounds.width - 1;
  });
  hero.addEventListener('pointerleave', () => { targetTilt = 0; });
  unfold.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    unfold.setPointerCapture(event.pointerId);
    toggle(true);
  });
  unfold.addEventListener('lostpointercapture', () => toggle(false));
  unfold.addEventListener('contextmenu', event => event.preventDefault());
  unfold.addEventListener('keydown', event => {
    if (['Enter',' '].includes(event.key)) { event.preventDefault(); toggle(true); }
  });
  unfold.addEventListener('keyup', event => {
    if (['Enter',' '].includes(event.key)) { event.preventDefault(); toggle(false); }
  });
  unfold.addEventListener('blur', () => toggle(false));
  control.addEventListener('click', () => {
    paused = !paused;
    document.body.classList.toggle('paused', paused);
    document.dispatchEvent(new Event('playback'));
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(hero);
  new ResizeObserver(resize).observe(field);
  window.addEventListener('resize',resize);
  // Fixed projection needs to follow the document even when motion is off.
  window.addEventListener('scroll', () => {
    if ((paused || reduced.matches) && visible) draw();
  }, {passive:true});
  resize();
}
