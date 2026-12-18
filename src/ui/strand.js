const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = value => Math.min(1, Math.max(0, value));
const smooth = t => clamp(t) ** 2 * (3 - 2 * clamp(t));
const mix = (a, b, t) => a + (b - a) * t;

// Samples run from right to left along the hero rule, down the chapter
// margin and then into the current label. Both corners are tangent arcs.
function threadPath(rule, rail, tip, deflect) {
  const points = [];
  const add = (x,y) => points.push({x,y});
  const height = Math.max(0, tip.y - rule.y);
  const r1 = Math.min(17, Math.max(0,rule.left - rail), height * .5);
  const r2 = Math.min(18, tip.x - rail, height * .5);
  const start = rule.y + r1;
  const end = tip.y - r2;

  if (rule.y >= -42) {
    for (let x=rule.right; x>rail+r1; x-=5) {
      const edge = Math.min(x-rail-r1,rule.right-x);
      add(x,rule.y + deflect('row',x)*smooth(edge/48));
    }
    for (let i=0; i<=10; i++) {
      const a = Math.PI/2*i/10;
      add(rail+r1*(1-Math.sin(a)),start-r1*Math.cos(a));
    }
  }
  for (let y=Math.max(-5,start); y<end; y+=4) {
    const edge = Math.min(y-start,end-y);
    add(rail+deflect('column',y)*smooth(edge/52),y);
  }
  for (let i=0; i<=10; i++) {
    const a = Math.PI/2*i/10;
    add(rail+r2*(1-Math.cos(a)),end+r2*Math.sin(a));
  }
  add(tip.x,tip.y);
  return points;
}

// Space the grains by distance along the same path as the ink. The pattern
// is deterministic, so pausing or scrolling backwards doesn't cause flicker.
function inkThread(ctx, points, stroke, accent, time, motion, scale) {
  const tip = points.at(-1);
  ctx.strokeStyle = ctx.fillStyle = stroke;
  ctx.globalAlpha = .46;
  ctx.lineWidth = .85;
  ctx.beginPath();
  ctx.moveTo(points[0].x,points[0].y);
  for (const point of points) ctx.lineTo(point.x,point.y);
  ctx.stroke();

  let distance = 4, index = 0;
  for (let i=points.length-1; i>0 && index<98; i--) {
    const a = points[i], b = points[i-1];
    const length = Math.hypot(b.x-a.x,b.y-a.y);
    // Leave the short underline at the end of the thread clean.
    if (a === tip && a.x > b.x) continue;
    while (distance < length && index < 98) {
      const t = distance/length;
      const tail = index/98;
      const phase = index*2.4 + Math.sin(index*17.3);
      const spread = (.7+tail*4+motion*2)*scale;
      const jitter = (Math.sin(phase)+motion*.4*Math.cos(time*9+phase))*spread;
      const x = mix(a.x,b.x,t) + (a.y-b.y)/length*jitter;
      const y = mix(a.y,b.y,t) + (b.x-a.x)/length*jitter;
      ctx.globalAlpha = (.65+.17*Math.cos(index*7.1))*(1-tail**1.45);
      ctx.fillRect(x-.65,y-.65,1.3,1.3);
      index++;
      distance += 2.7+.65*Math.sin(index*5);
    }
    distance -= length;
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = accent || stroke;
  ctx.beginPath();
  ctx.arc(tip.x,tip.y,2.8,0,2*Math.PI);
  ctx.fill();
}

export function initStrand() {
  const canvas = document.querySelector('.strand');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const footer = document.querySelector('.hero-foot');
  const labels = [...document.querySelectorAll('main .section-no')];
  const contact = document.querySelector('.contact__form-link');
  const expertise = document.getElementById('expertise');
  const chapters = document.querySelector('.chapters');
  const body = document.body;
  const enabled = () => !document.hidden && !reduced.matches &&
    !body.classList.contains('paused') && !body.classList.contains('reading-resume');
  let frame, w, h, margin, bounds, previous;
  let lastY = scrollY, lastPluck = -Infinity, lastScroll = -Infinity;
  let start = scrollY || location.hash || !enabled() ? -Infinity : performance.now();
  const pulses = [];

  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio,2);
    if (w && h && (canvas.width !== Math.round(w*ratio) || canvas.height !== Math.round(h*ratio))) {
      canvas.width = Math.round(w*ratio);
      canvas.height = Math.round(h*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
    }
    if (w) {
      margin = footer.getBoundingClientRect().left / 2;
      document.documentElement.style.setProperty('--rail-x',margin+'px');
    }
    schedule();
  }

  function pulse(axis,at,power,now) {
    if (pulses.length === 4) pulses.shift();
    pulses.push({axis,at,power,now});
    schedule();
  }

  function pluck(event) {
    if (!bounds || !enabled() || !event.isPrimary) return;
    const x = event.clientX, y = event.clientY;
    const now = performance.now();
    const last = previous;
    previous = {x,y,now};
    if (!last || now-last.now > 100 || now-lastPluck < 85) return;
    const {rule,bottom} = bounds;
    const crosses = (a,b,v) => (a-v)*(b-v) <= 0 && Math.abs(a-b) > .1;
    const strength = speed => Math.sign(speed)*Math.min(1,.5+Math.abs(speed)/40);
    if (x>rule.left && x<rule.right && crosses(last.y,y,rule.y)) {
      pulse('row',x,strength(y-last.y)*25,now);
    } else if (y>rule.y && y<bottom && crosses(last.x,x,margin)) {
      pulse('column',y,strength(x-last.x)*Math.min(22,margin*.6),now);
    } else return;
    lastPluck = now;
  }

  function draw(now) {
    frame = 0;
    ctx.clearRect(0,0,w,h);
    if (!enabled() || !w || !h) {
      pulses.length = 0;
      previous = bounds = null;
      start = -Infinity;
      lastY = scrollY;
      return;
    }
    const delta = scrollY - lastY;
    if (delta) {
      lastY = scrollY;
      lastScroll = now;
      start = -Infinity;
    }
    const color = getComputedStyle(body).color;
    const link = contact.getBoundingClientRect();
    const end = link.bottom-8;
    if (end < 0) return;
    const foot = footer.getBoundingClientRect();
    const rule = {left:foot.left, right:foot.right, y:foot.top+.5};
    const base = h*.79;
    const entry = smooth(scrollY / Math.min(h*.32,260));
    const reveal = 1 - Math.pow(1-clamp((now-start)/1250),3);
    let rail = mix(rule.right,rule.left,reveal);
    rail = mix(rail,margin,smooth(scrollY / Math.min(100,margin*2.5)));
    const tip = {x:rail, y:Math.max(rule.y,mix(Math.min(h-5,rule.y+scrollY),base,entry))};
    let accent;
    // Briefly pick up the orange section marks as they pass the reading point.
    // The contact underline is the final stop and stays connected.
    if (entry === 1) {
      for (const label of labels) {
        const rect = label.getBoundingClientRect();
        const y = rect.top+rect.height/2;
        const proximity = 1-smooth((Math.abs(base-y)-12)/Math.min(96,h*.13));
        if (!proximity) continue;
        const dot = parseFloat(getComputedStyle(label,'::before').width)/2;
        tip.x = mix(rail,rect.left+dot,proximity);
        tip.y = mix(base,y,proximity);
        if (proximity>.92) accent = getComputedStyle(label,'::before').backgroundColor;
        break;
      }
      if (end <= base) {
        const dock = smooth((base-end)/Math.min(145,h*.17));
        tip.x = mix(rail,link.right,dock);
        tip.y = end;
        accent = null;
      }
    }
    bounds = {rule,bottom:tip.y};
    if (Math.abs(delta)>2 && now-lastPluck>115) {
      const power = Math.sign(delta)*Math.min(1,Math.abs(delta)/70)*Math.min(8,margin*.32);
      pulse('column',tip.y-90,power,now);
      lastPluck = now;
    }
    while (pulses.length && now-pulses[0].now>1350) pulses.shift();
    function deflect(axis,position) {
      let offset = 0;
      // Two damped travelling waves leave the point where the string was struck.
      for (const p of pulses) {
        if (axis !== p.axis) continue;
        const distance = Math.abs(position-p.at);
        const age = (now-p.now)/1000;
        const phase = age-distance/950;
        if (phase>0) offset += p.power*Math.sin(phase*27)*Math.exp(-4.8*phase-distance/160);
      }
      return Math.max(-margin*.72,Math.min(margin*.72,offset));
    }
    const panel = expertise.getBoundingClientRect();
    const ink = getComputedStyle(expertise).color;
    const stroke = ctx.createLinearGradient(0,panel.top,0,panel.bottom);
    stroke.addColorStop(0,color);
    stroke.addColorStop(.001,ink);
    stroke.addColorStop(.999,ink);
    stroke.addColorStop(1,color);
    const motion = 1-smooth((now-Math.max(lastScroll,lastPluck))/910);
    inkThread(ctx,threadPath(rule,rail,tip,deflect),stroke,accent,now/1000,motion,Math.min(1,margin/23));
    if (pulses.length || motion || reveal<1 || chapters.classList.contains('skim')) schedule();
  }

  function schedule() { if (!frame) frame = requestAnimationFrame(draw); }
  function sync() {
    body.classList.toggle('has-thread',enabled());
    schedule();
  }
  new ResizeObserver(resize).observe(body);
  new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  window.addEventListener('pointermove',pluck,{passive:true});
  window.addEventListener('resize',resize);
  window.addEventListener('scroll',schedule,{passive:true});
  document.addEventListener('transitionend',event=>{ if(event.propertyName==='scale') schedule(); });
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  document.addEventListener('readingchange',()=>{resize();sync();});
  document.addEventListener('playback',sync);
  resize();
  sync();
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
