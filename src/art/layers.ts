const half = 300;
const size = 2 * half;
const units = 32;

// Bake the engraved grid and its reflections once. Each animation frame
// then only projects copies of these three plates into the stack.
function engrave(kind: 'silver' | 'shadow' | 'signal') {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 768;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(canvas.width / size, canvas.height / size);
  const signal = kind === 'signal';
  const gradient = (colors: string[]) => {
    const ramp = ctx.createLinearGradient(0, size * .7, size, size * .3);
    colors.forEach((color, index) => ramp.addColorStop(index / (colors.length - 1), color));
    return ramp;
  };
  ctx.fillStyle = signal
    ? gradient(['#ff6039','#ec4215','#d13209','#f84e20','#ff6039'])
    : gradient(['#383a38','#171817','#323432','#1a1b1a','#272927']);
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = signal
    ? '#ffac8e'
    : gradient(['#f3f4ef','#8c8d8a','#494b48','#a5a7a3','#f9faf7','#636562','#c9cac7']);
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  const step = size / units;
  for (let i = 1; i < units; i++) {
    const t = i * step;
    ctx.moveTo(t, 0);
    ctx.lineTo(t, size);
    ctx.moveTo(0, t);
    ctx.lineTo(size, t);
  }
  ctx.stroke();
  ctx.fillStyle = signal ? '#ffd1bc' : '#f9faf6';
  for (let i = 1; i < units; i++) {
    for (let j = 1; j < units; j++) {
      ctx.fillRect(i * step - 1.5, j * step - 1.5, 3, 3);
    }
  }
  const dot = document.createElement('canvas');
  dot.width = dot.height = canvas.width / (units * 4);
  const ink = dot.getContext('2d')!;
  ink.fillStyle = '#f9faf667';
  ink.fillRect(0, 0, 1.75, 1.75);
  ctx.save();
  ctx.resetTransform();
  ctx.fillStyle = ctx.createPattern(dot, 'repeat')!;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
  // The sheets below the first are shaded apart from the exposed lips.
  if (kind === 'shadow') {
    const shade = ctx.createLinearGradient(size - 80, 0, size, 0);
    shade.addColorStop(0, '#080908bf');
    shade.addColorStop(.8, '#08090855');
    shade.addColorStop(1, '#08090800');
    ctx.fillStyle = shade;
    const facet = new Path2D();
    facet.moveTo(0, 0);
    facet.lineTo(size, 0);
    facet.lineTo(size, size);
    ctx.fill(facet);
    ctx.transform(0, 1, 1, 0, 0, 0);
    ctx.fill(facet);
  }
  return canvas;
}

let plates: HTMLCanvasElement[] | undefined;

export function drawLayers(ctx: CanvasRenderingContext2D, x: number, y: number) {
  plates ??= [engrave('silver'), engrave('shadow'), engrave('signal')];
  const hover = Math.min(1, Math.hypot(x, y));
  const tilt = .455 + .046 * y;
  const pitch = 30 + 3 * hover;
  const split = 29 + 12 * hover;
  ctx.save();
  ctx.lineJoin = 'round';
  for (let i = 6; i >= -6; i--) {
    const signal = i === 0;
    const angle = Math.PI / 4 - .058 * i + .12 * x;
    const c = Math.cos(angle), s = Math.sin(angle);
    const z = i * pitch + Math.sign(i) * split;
    ctx.save();
    ctx.translate(500 + x * i * 3, 500 + z);
    ctx.transform(c, s * tilt, -s, c * tilt, 0, 0);
    if (i === -6) {
      ctx.drawImage(plates[0], -half, -half, size, size);
    } else {
      // All but the front margins will be covered by the next sheet.
      const plate = plates[signal ? 2 : 1];
      const lip = i === 0 || i === 1 ? 225 : 125;
      const px = lip * plate.width / size;
      const cut = plate.width - px;
      ctx.drawImage(plate, 0, cut, plate.width, px, -half, half - lip, size, lip);
      ctx.drawImage(plate, cut, 0, px, cut, half - lip, -half, lip, size - lip);
    }
    ctx.strokeStyle = signal ? '#ff6039' : '#e7e8e4';
    ctx.lineWidth = signal ? 5 : 2.4;
    ctx.strokeRect(-half, -half, size, size);
    ctx.restore();
  }
  ctx.restore();
}
