import { drawLayers } from './layers';

type Context = CanvasRenderingContext2D;
const tau = Math.PI*2;
const ink = '#1a1b1b';
const signal = '#fa4914';

// The two sides of the aperture are drawn separately so the cables pass through it.
function drawStreams(ctx:Context, x:number, y:number) {
  ctx.translate(500+x*35,500+y*32);
  ctx.rotate(-.315 + x*.05);
  const aperture = 146 + y*24;
  const rim = (front:boolean) => {
    for (let j=0; j<3; j++) {
      const cx = (j-1)*88;
      const start = front ? -.5*Math.PI : .5*Math.PI;
      ctx.beginPath();
      ctx.ellipse(cx,0,aperture,305,0,start,start+Math.PI);
      ctx.lineWidth = 32;
      ctx.strokeStyle = ink;
      ctx.stroke();
      for (let i=-6; i<7; i++) {
        ctx.beginPath();
        ctx.ellipse(cx+i*2.15,0,aperture,305,0,start,start+Math.PI);
        ctx.strokeStyle = i===0 ? '#fff' : 'rgba(243,243,239,.58)';
        ctx.lineWidth = i===0 ? 2.7 : 1;
        ctx.stroke();
      }
    }
  };
  rim(false);
  for (const group of [-1,1,0]) {
    for (let j=0; j<33; j++) {
      const t = j/32-.5;
      const spread = (195+x*21)*group;
      const a = spread+t*186;
      const b = -spread+t*186;
      const m = (group*105+t*108);
      ctx.beginPath();
      ctx.moveTo(-975,a);
      ctx.bezierCurveTo(-400,a+52,-470,m-178+y*85,-118,m-8);
      ctx.bezierCurveTo(255,m+174-y*90,340,b-43,570,b+22);
      ctx.bezierCurveTo(726,b+28,836,b,970,b);
      ctx.lineWidth = group ? 2.55 : 3.65;
      ctx.strokeStyle = group ? ink : signal;
      ctx.stroke();
    }
  }
  rim(true);
}

// A connector loom. Its fine leads terminate in two concentric rows of ports.
function drawNetwork(ctx:Context, x:number, y:number) {
  ctx.translate(500,500);
  ctx.rotate(x*.2-.27);
  const count = 144;
  const sweep = .84 + .25*y;
  for (let i=0; i<count; i++) {
    const angle = tau * i/count;
    const phase = angle*3 + .72 + x*.55;
    const r = 385 + 58*Math.cos(phase);
    const inner = 112 + 21*Math.sin(phase + sweep*3);
    const end = angle + sweep;
    const orange = i>=26 && i<45;
    ctx.beginPath();
    ctx.moveTo(r*Math.cos(angle),r*Math.sin(angle));
    const bend = angle + .73 + y*.18;
    const joint = end - .62;
    ctx.bezierCurveTo(
      (r-26)*Math.cos(bend),(r-26)*Math.sin(bend),
      223*Math.cos(joint),223*Math.sin(joint),
      inner*Math.cos(end),inner*Math.sin(end)
    );
    ctx.strokeStyle = ctx.fillStyle = orange ? signal : ink;
    ctx.lineWidth = orange ? 4.8 : 3.15;
    ctx.stroke();
    for (const [a,dist,radius] of [[angle,r,4],[end,inner,2.2]]) {
      ctx.beginPath();
      ctx.arc(dist*Math.cos(a),dist*Math.sin(a),radius,0,tau);
      ctx.fill();
    }
    if (i%4===0) {
      ctx.beginPath();
      ctx.moveTo((r+18)*Math.cos(angle),(r+18)*Math.sin(angle));
      const outer = r+(i%12===0 ? 58 : 32);
      ctx.lineTo(outer*Math.cos(angle),outer*Math.sin(angle));
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

const illustrations = {streams:drawStreams,layers:drawLayers,network:drawNetwork};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

export function mountCover(link:HTMLAnchorElement, shape:keyof typeof illustrations) {
  const canvas = link.querySelector('canvas')!;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const draw = illustrations[shape];
  let active = false, frame = 0;
  let x = 0, y = 0, targetX = 0, targetY = 0;
  function render() {
    frame = 0;
    if (!active || !ctx) return;
    x += .14*(targetX-x);
    y += .14*(targetY-y);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.save();
    ctx.scale(canvas.width/1000, canvas.height/1000);
    draw(ctx,x,y);
    ctx.restore();
    if (Math.abs(targetX-x)+Math.abs(targetY-y)>.003) schedule();
  }
  function schedule() {
    if (active && !frame) frame=requestAnimationFrame(render);
  }
  function reset() {
    targetX = targetY = 0;
    if (!active || reduced.matches || document.body.classList.contains('paused')) x = y = 0;
    schedule();
  }
  new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    reset();
  },{rootMargin:'240px'}).observe(canvas);
  new ResizeObserver(([entry]) => {
    if (!entry.contentRect.width) return;
    const size = Math.min(1240,Math.ceil(entry.contentRect.width*Math.max(2,devicePixelRatio)));
    if (canvas.width !== size) canvas.width = canvas.height = size;
    schedule();
  }).observe(canvas);
  link.addEventListener('pointermove', e => {
    if (e.pointerType==='touch' || reduced.matches || document.body.classList.contains('paused')) return;
    const rect = link.getBoundingClientRect();
    targetX = 2*(e.clientX-rect.left)/rect.width - 1;
    targetY = 2*(e.clientY-rect.top)/rect.height - 1;
    schedule();
  });
  link.addEventListener('pointerleave',reset);
  link.addEventListener('pointercancel',reset);
  document.addEventListener('playback',reset);
  reduced.addEventListener('change',reset);
}
