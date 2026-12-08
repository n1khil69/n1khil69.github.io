// Sample the ink of a word at character-cell centers. The HTML heading
// underneath provides the accessible name and the script-free rendering.
function typeset(word, width, height, pitch) {
  const mask = document.createElement('canvas');
  mask.width = width;
  mask.height = height;
  const ink = mask.getContext('2d', { willReadFrequently: true });
  ink.font = 'italic bold 100px Georgia, serif';
  const metrics = ink.measureText(word);
  const wordWidth = metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight;
  const wordHeight = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
  const scale = Math.min(width * .93 / wordWidth, height * .84 / wordHeight);
  ink.translate((width - wordWidth * scale) / 2, (height - wordHeight * scale) / 2);
  ink.scale(scale, scale);
  ink.fillText(word, metrics.actualBoundingBoxLeft, metrics.actualBoundingBoxAscent);
  const pixels = ink.getImageData(0, 0, width, height).data;
  const cells = [];
  for (let row = 0, y = pitch / 2; y < height; row++, y += pitch) {
    for (let col = 0, x = pitch / 2; x < width; col++, x += pitch) {
      const coverage = pixels[(Math.floor(y) * width + Math.floor(x)) * 4 + 3];
      if (coverage < 42) continue;
      const texture = Math.sin(col * .13 + Math.sin(row * .24)) + .5 * Math.cos(row * .18 - col * .07);
      const char = coverage < 160 ? '.' : texture < -.42 ? '/' : texture < .5 ? '+' : '#';
      cells.push({ x, y, char });
    }
  }
  return cells;
}

const symbols = ['.', '/', '+', '#', ':'];

function sampleShape(cells, count) {
  // Reading order keeps strokes near their neighbors as the letters change.
  cells.sort((a, b) => a.x - b.x || a.y - b.y);
  return Array.from({ length: count }, (_, i) => cells[Math.floor(i * cells.length / count)]);
}

function ease(value) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

export function initTypeField(heading, motion) {
  const canvas = heading.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const control = document.getElementById('typePlayback');
  const atlas = document.createElement('canvas');
  let width, height, pitch, shapes, tile, spriteSize;
  let elapsed = 0, lastTime = null, frame = 0, visible = false, paused = false;
  let pointer = null;

  function prepareInk() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    spriteSize = Math.ceil(pitch * 2.5);
    tile = Math.ceil(spriteSize * ratio);
    atlas.width = tile * symbols.length;
    atlas.height = tile;
    const ink = atlas.getContext('2d');
    ink.fillStyle = getComputedStyle(heading).color;
    ink.font = 'bold ' + pitch * (width < 500 ? 1.85 : 1.4) * ratio + 'px monospace';
    ink.textAlign = 'center';
    ink.textBaseline = 'middle';
    symbols.forEach((symbol, i) => ink.fillText(symbol, (i + .5) * tile, tile / 2));
  }

  function paint() {
    if (!shapes) return;
    ctx.clearRect(0, 0, width, height);
    const t = motion.matches ? 1.6 : elapsed;
    const cycle = Math.max(0, t - 1.6) / 4.3;
    const index = Math.floor(cycle) % 2;
    const phase = cycle % 1;
    const radius = Math.min(width * .28, 125);
    const count = shapes[0].length;
    for (let i = 0; i < count; i++) {
      const u = i / count;
      const from = shapes[index][i], to = shapes[1 - index][i];
      const mix = ease((phase - .45 - u * .09) / .45);
      const launch = ease((t - u * .38) / 1.2);
      const arc = Math.sin(mix * Math.PI);
      const ribbon = Math.sin(u * Math.PI * 4 + t * 2);
      let x = from.x + (to.x - from.x) * mix;
      let y = from.y + (to.y - from.y) * mix + height * .19 * arc * ribbon;
      x = width * u + (x - width * u) * launch;
      const baseline = height * (.50 + .19 * ribbon);
      y = baseline + (y - baseline) * launch;
      let symbol = mix < .5 ? from.char : to.char;
      if (pointer && !motion.matches && !paused) {
        const dx = x - pointer.x, dy = y - pointer.y;
        const distance = Math.hypot(dx, dy);
        if (distance < radius) {
          const force = (1 - distance / radius) ** 2;
          const angle = Math.atan2(dy, dx) + force * .8;
          x += Math.cos(angle) * force * radius * .53;
          y += Math.sin(angle) * force * radius * .53;
          if (force > .4) symbol = ':';
        }
      }
      ctx.drawImage(atlas, symbols.indexOf(symbol) * tile, 0, tile, tile,
        x - spriteSize / 2, y - spriteSize / 2, spriteSize, spriteSize);
    }
  }

  function tick(now) {
    if (lastTime === null || now - lastTime >= 32) {
      elapsed += lastTime === null ? 0 : Math.min(now - lastTime, 100) / 1000;
      lastTime = now;
      paint();
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    lastTime = null;
    control.hidden = motion.matches;
    control.textContent = paused ? 'Play motion' : 'Pause motion';
    if (motion.matches) pointer = null;
    paint();
    if (visible && !document.hidden && !paused && !motion.matches) frame = requestAnimationFrame(tick);
  }

  function resize() {
    width = heading.clientWidth;
    height = heading.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    pitch = Math.max(3.5, Math.min(8, width / 143));
    const words = ['Identity', 'Access'].map(word => typeset(word, width, height, pitch));
    const count = Math.max(...words.map(word => word.length));
    shapes = words.map(word => sampleShape(word, count));
    prepareInk();
    sync();
    heading.classList.add('is-set');
  }
  function track(event) {
    if (paused || motion.matches) return;
    const rect = heading.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }
  function release() { pointer = null; }
  heading.addEventListener('pointermove', track);
  heading.addEventListener('pointerdown', track);
  heading.addEventListener('pointerleave', release);
  heading.addEventListener('pointercancel', release);
  heading.addEventListener('pointerup', event => {
    if (event.pointerType === 'touch') release();
  });
  control.addEventListener('click', () => {
    paused = !paused;
    pointer = null;
    sync();
  });
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(heading);
  new ResizeObserver(resize).observe(heading);
  new MutationObserver(() => {
    prepareInk();
    paint();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  resize();
}
