const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = value => Math.min(1, Math.max(0, value));

// Keep the dots in a fixed distribution as the visitor retraces the scroll.
export function initStrand() {
  const canvas = document.querySelector('.strand');
  const footer = document.querySelector('.signature canvas');
  const ctx = canvas.getContext('2d');
  const ink = footer.getContext('2d');
  if (!ctx || !ink) return;
  const intro = document.querySelector('.intro');
  const contact = document.querySelector('.contact__form-link');
  const dots = sampleInitials();
  let frame, w, h, fw, fh, margin;

  function size(target, context) {
    const ratio = Math.min(devicePixelRatio, 2);
    const {clientWidth: width, clientHeight: height} = target;
    target.width = width * ratio;
    target.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    return [width, height];
  }

  function resize() {
    [w,h] = size(canvas,ctx);
    [fw,fh] = size(footer,ink);
    margin = document.querySelector('#experience').getBoundingClientRect().left / 2;
    document.documentElement.style.setProperty('--rail-x', margin + 'px');
    schedule();
  }

  function drawMark(amount, color) {
    ink.clearRect(0,0,fw,fh);
    ink.fillStyle = color;
    const scale = Math.min(fw / 370, fh / 212);
    const radius = Math.max(1, scale * 1.15);
    dots.forEach(([x,y,a,b]) => {
      const px = fw / 2 + x * scale + (1 - amount) * (a * fw - fw * .5);
      const py = fh / 2 + y * scale + (1 - amount) * (b - .5) * fh;
      ink.globalAlpha = (.32 + .68 * b) * (.2 + .8 * amount);
      ink.fillRect(px,py,radius,radius);
    });
    ink.globalAlpha = 1;
  }

  function draw() {
    frame = 0;
    ctx.clearRect(0,0,w,h);
    if (document.body.classList.contains('reading-resume')) return;
    const color = getComputedStyle(document.body).color;
    const still = reduced.matches || document.body.classList.contains('paused');
    const foot = footer.getBoundingClientRect();
    const limit = document.documentElement.scrollHeight - innerHeight;
    if (foot.top < h) {
      const arrival = clamp(1 - (limit - scrollY) / (fh + 36));
      drawMark(still ? 1 : 1 - (1 - arrival) ** 2.4, color);
    }
    const top = intro.getBoundingClientRect().bottom;
    if (top >= h || still) return;
    const link = contact.getBoundingClientRect();
    const end = link.bottom - 8;
    if (end < 0) return;
    // The hairline doubles back at the contact link. The tip advances
    // down the document until the entire underline is in view.
    const front = Math.min(end, h * .78);
    const sweep = clamp((h * .78 - end) / Math.min(130,h * .18));
    const bend = Math.min(18, link.left - margin);
    ctx.strokeStyle = ctx.fillStyle = color;
    ctx.lineWidth = .85;
    ctx.globalAlpha = .43;
    ctx.beginPath();
    ctx.moveTo(margin, Math.max(0,top));
    ctx.lineTo(margin, Math.max(top,front - bend));
    if (front === end) {
      ctx.quadraticCurveTo(margin,end,margin + bend,end);
      ctx.lineTo(link.left + link.width * sweep,end);
    }
    ctx.stroke();
    for (let i = 0; i < 80; i++) {
      const y = front - i * 2.6;
      if (y < top || y < 0) break;
      const x = margin + Math.sin(i * 1.38 + scrollY * .014) * (i / 22);
      ctx.globalAlpha = .8 * (1 - i / 80) * (1 - sweep);
      ctx.fillRect(x,y,1.25,1.25);
    }
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(front === end ? link.left + link.width * sweep : margin, Math.max(top, front), 2.6,0,Math.PI*2);
    ctx.fill();
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(draw); }
  new ResizeObserver(resize).observe(document.body);
  new MutationObserver(schedule).observe(document.documentElement, {attributes:true,attributeFilter:['data-theme']});
  window.addEventListener('resize', resize);
  window.addEventListener('scroll', schedule, {passive:true});
  reduced.addEventListener('change', schedule);
  document.addEventListener('readingchange', resize);
  document.addEventListener('playback', schedule);
  resize();
}

// Rasterize only once. Offset the S to echo the mixed type in the wordmark.
function sampleInitials() {
  const mask = document.createElement('canvas');
  mask.width = 320;
  mask.height = 200;
  const ctx = mask.getContext('2d', {willReadFrequently:true});
  ctx.font = 'bold 186px Arial';
  ctx.fillText('N',40,165);
  ctx.font = 'italic 210px Georgia,serif';
  ctx.fillText('S',153,167);
  const data = ctx.getImageData(0,0,320,200).data;
  const dots = [];
  for (let y=0; y<200; y+=1.35) {
    for (let x=0; x<320; x+=1.35) {
      if (data[(Math.floor(y)*320 + Math.floor(x))*4+3] > 100) {
        dots.push([x-160,y-100,Math.random(),Math.random()]);
      }
    }
  }
  return dots;
}

let wave;
export function revealTheme(button, apply) {
  if (!document.startViewTransition || reduced.matches || document.body.classList.contains('paused')) {
    apply();
    return;
  }
  wave?.skipTransition();
  const rect = button.getBoundingClientRect();
  const x = rect.width ? rect.left + rect.width / 2 : innerWidth / 2;
  const y = rect.bottom > 0 ? rect.top + rect.height / 2 : innerHeight / 2;
  const radius = Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  // A single mask expands with the front, keeping the live canvas and
  // text aligned between the two snapshots.
  const mask = document.createElement('canvas');
  mask.width = mask.height = 960;
  const ctx = mask.getContext('2d');
  ctx.beginPath();
  ctx.arc(480,480,401,0,Math.PI*2);
  ctx.fill();
  for (let i=0; i<6400; i++) {
    const t = Math.random() * Math.PI * 2;
    const r = Math.random() ** 2;
    const d = 398 + 80 * r;
    ctx.beginPath();
    ctx.arc(480 + Math.cos(t)*d,480 + Math.sin(t)*d,2.8 - 2.4*r,0,Math.PI*2);
    ctx.fill();
  }
  const transition = wave = document.startViewTransition(apply);
  transition.ready.then(() => {
    const maskImage = 'url(' + mask.toDataURL() + ')';
    document.documentElement.animate([1, radius * 2.45].map(size => ({
      maskImage, maskRepeat:'no-repeat', maskSize:size+'px '+size+'px',
      maskPosition:(x-size/2)+'px '+(y-size/2)+'px'
    })), {duration:630, easing:'cubic-bezier(.36,0,.2,1)', pseudoElement:'::view-transition-new(root)'});
  }).catch(() => { /* Superseded theme change. */ });
}
