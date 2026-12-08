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

export function initTypeField(heading, motion) {
  const canvas = heading.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const word = heading.querySelector('span').textContent;
  let width, height, pitch, cells, color;
  let pointer = null, strength = 0, frame = 0;

  function draw() {
    frame = 0;
    const target = pointer?.active && !motion.matches ? 1 : 0;
    strength += (target - strength) * .23;
    if (Math.abs(target - strength) < .006) strength = target;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = color;
    const glyphSize = pitch * (width < 500 ? 1.85 : 1.4);
    ctx.font = 'bold ' + glyphSize + 'px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const radius = Math.min(width * .27, 125);
    for (const cell of cells) {
      let x = cell.x, y = cell.y, char = cell.char;
      if (pointer && strength) {
        const dx = x - pointer.x, dy = y - pointer.y;
        const distance = Math.hypot(dx, dy);
        if (distance < radius) {
          const push = strength * (1 - distance / radius) ** 2;
          const angle = Math.atan2(dy, dx) + push * .8;
          x += Math.cos(angle) * push * radius * .5;
          y += Math.sin(angle) * push * radius * .5;
          if (push > .48) char = ':';
        }
      }
      ctx.fillText(char, x, y);
    }
    if (strength !== target) schedule();
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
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
    cells = typeset(word, width, height, pitch);
    color = getComputedStyle(heading).color;
    cancelAnimationFrame(frame);
    draw();
    heading.classList.add('is-set');
  }
  function track(event) {
    if (motion.matches) return;
    const rect = heading.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top, active: true };
    schedule();
  }
  function release() {
    if (pointer) pointer.active = false;
    if (motion.matches) strength = 0;
    schedule();
  }
  heading.addEventListener('pointermove', track);
  heading.addEventListener('pointerdown', track);
  heading.addEventListener('pointerleave', release);
  heading.addEventListener('pointercancel', release);
  heading.addEventListener('pointerup', event => {
    if (event.pointerType === 'touch') release();
  });
  motion.addEventListener('change', release);
  new ResizeObserver(resize).observe(heading);
  new MutationObserver(() => {
    color = getComputedStyle(heading).color;
    schedule();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  resize();
}
