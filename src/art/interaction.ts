import { gsap } from 'gsap';
import { createEngraving } from './engraving';

type Lens = ReturnType<typeof import('./lens').createLens>;
const clamp = gsap.utils.clamp(0, 1);
const ease = gsap.parseEase('power1.inOut');

export function initTypography() {
  const stage = document.querySelector<HTMLElement>('.hero-stage')!;
  const layout = stage.querySelector<HTMLElement>('.masthead')!;
  const mark = stage.querySelector<HTMLElement>('.wordmark')!;
  const title = stage.querySelector('h1')!;
  const [first,last] = title.querySelectorAll('span');
  const canvas = stage.querySelector<HTMLCanvasElement>('.glass-lens')!;
  const pin = document.createElement('button');
  pin.type = 'button';
  pin.hidden = true;
  pin.className = 'lens-pin';
  pin.setAttribute('aria-label','Pin and magnify the lens');
  pin.setAttribute('aria-pressed','false');
  canvas.after(pin);
  const engraving = createEngraving(mark);
  const role = stage.querySelector<HTMLElement>('.discipline')!;
  const playback = document.querySelector<HTMLButtonElement>('#typePlayback')!;
  const destination = document.querySelector<HTMLElement>('.chapters button')!;
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  let paused = false, inView = false, stacked = false;
  const moving = () => !paused && !reduced.matches;

  // Keep a single accessible name while giving each glyph its own entrance.
  title.setAttribute('aria-label',title.textContent!.trim());
  for (const word of [first,last]) {
    word.setAttribute('aria-hidden','true');
    const text = word.firstChild!;
    const letters = Array.from(text.textContent!, char => {
      const letter = document.createElement('em');
      letter.textContent = char;
      return letter;
    });
    text.replaceWith(...letters);
  }

  const aperture = {size:0};
  const intro = gsap.timeline({paused:true})
    .from(title.querySelectorAll('em, i'),{
      duration:.74, yPercent:65, rotation:5, opacity:0, stagger:.028,
      ease:'power4.out', clearProps:'transform,opacity'
    })
    .from(stage.querySelector('.hero-details'),{
      y:14, opacity:0, duration:.65, ease:'power3.out', clearProps:'transform,opacity'
    },.26)
    .to(aperture,{size:1, duration:.65, ease:'power3.out'},.58);
  if (moving() && scrollY < 2 && !location.hash) intro.play();
  else intro.progress(1);

  let lens:Lens | undefined;
  let x = 0, y = 0, width = 0, height = 0, radius = 0;
  let vx = 0, vy = 0, time = 0, progress = 0, zoom = 0;
  let pinned = false;
  let pointer:{x:number;y:number;at:number} | undefined;
  const idleX = () => width * ((stacked ? .605 : .69) + .027*Math.sin(time*.61));
  const idleY = () => height * ((stacked ? .47 : .43) + .08*Math.sin(time*.71));
  function draw() {
    const shrink = moving() ? ease(clamp(progress/.32)) : 0;
    const swell = 1 + .042*Math.sin(time*.83) - .11*vy;
    engraving.canvas.style.transform = 'scaleY('+swell+')';
    lens?.draw(x,y,vx,vy,radius,aperture.size*(1-shrink),swell,zoom);
    pin.style.transform = canvas.style.transform;
  }

  // Let the supporting letters fall away before moving the S next to the N.
  const tail = title.querySelectorAll<HTMLElement>('em:not(:first-child), i');
  const initials = gsap.timeline({paused:true}).to(tail,{
    opacity:0, yPercent:32, stagger:{each:.012,from:'end'}, duration:.26, ease:'power2.inOut'
  });
  // The layout box remains in document flow while the lettering condenses
  // into the two initials of the fixed chapter button.
  function moveTitle(value:number) {
    if (value === 1 && progress === 1) return;
    progress = value;
    if (value > 0 && intro.progress() < 1) intro.progress(1);
    const t = moving() ? value : 0;
    engraving.canvas.style.opacity = String(clamp(1-t*3));
    initials.progress(clamp((t-.35)/.3));
    if (!t || t >= 1) {
      mark.style.transform = last.style.transform = '';
      mark.style.opacity = t === 1 ? '0' : '';
      role.style.opacity = '';
    } else {
      const box = layout.getBoundingClientRect();
      const end = destination.getBoundingClientRect();
      const font = parseFloat(getComputedStyle(title).fontSize);
      const ratio = 20/font;
      const mix = ease(clamp(t*1.08));
      const scale = 1 + (ratio-1)*mix;
      const destX = end.left + end.width/2 - 13;
      const destY = end.top + end.height/2 - 8;
      const dx = (destX-box.left)*mix;
      const dy = (destY-box.top)*mix;
      const fold = ease(clamp((t-.52)/.33));
      mark.style.transform = 'translate('+dx+'px,'+dy+'px) scale('+scale+') skewX('+(-10*fold)+'deg)';
      mark.style.opacity = String(clamp((1-t)*24));
      const sx = (font*.64-last.offsetLeft)*fold;
      const sy = -last.offsetTop * ease(clamp((t-.68)/.22));
      last.style.transform = 'translate('+sx+'px,'+sy+'px)';
      role.style.opacity = String(clamp(1-t*4));
    }
    if (canvas.hidden !== (!lens || t>.32)) sync();
  }

  function tick(_:number, delta:number) {
    // Stop immediately if the preference changes during a frame or resize.
    if (reduced.matches) {
      motionChange();
      return;
    }
    const dt = Math.min(65,delta)/1000;
    time += dt;
    const u = 1-Math.exp(-10*dt);
    zoom += (Number(pinned)-zoom)*u;
    const drift = pointer ? ease(clamp((time-pointer.at-1.2)/2))*radius*.06 : 0;
    const dx = pinned ? 0 : (pointer?.x ?? idleX()) + drift*Math.sin(time) - x;
    const dy = pinned ? 0 : (pointer?.y ?? idleY()) + drift*Math.cos(time*.8) - y;
    const limit = Math.max(radius,Math.hypot(dx,dy));
    vx += (dx/limit-vx)*u;
    vy += (dy/limit-vy)*u;
    x += dx*u;
    y += dy*u;
    draw();
  }

  function sync() {
    gsap.ticker.remove(tick);
    playback.hidden = reduced.matches;
    playback.textContent = paused ? 'Play motion' : 'Pause motion';
    if (!moving()) intro.progress(1);
    canvas.hidden = !lens || (moving() && progress > .32);
    pin.hidden = canvas.hidden || !moving();
    if (pin.hidden) unpin();
    if (canvas.hidden || !inView || document.hidden) return;
    if (moving()) gsap.ticker.add(tick);
    else draw();
  }

  function resize() {
    if (!layout.offsetWidth) return;
    width = layout.offsetWidth;
    height = layout.offsetHeight;
    stacked = last.offsetTop > first.offsetTop;
    radius = Math.min(211,width * (stacked ? .19 : .124));
    pointer = undefined;
    x = idleX();
    y = idleY();
    vx = vy = 0;
    engraving.resize(width,layout.offsetTop,stacked);
    lens?.resize(radius,engraving.canvas);
    pin.style.width = pin.style.height = canvas.style.width;
    draw();
    moveTitle(progress);
  }

  function point(event:PointerEvent) {
    if (!moving() || !event.isPrimary || progress > .32 || !lens) return;
    const box = layout.getBoundingClientRect();
    const px = event.clientX-box.left;
    const py = event.clientY-box.top;
    // Follow the engraving above the type, leaving the role and links clear.
    const room = Math.max(0,layout.offsetTop - radius);
    const lift = stacked ? room : room * ease(clamp((px/width-.19)*5));
    pointer = {
      x:gsap.utils.clamp(radius*.66,width-radius*.66,px),
      y:gsap.utils.clamp(-lift,height*.9,py),
      at:time
    };
  }
  function release() { pointer = undefined; }
  function unpin() {
    pinned = false;
    if (pin.hidden) zoom = 0;
    pin.setAttribute('aria-pressed','false');
  }
  pin.onclick = () => {
    if (pinned) return unpin();
    pinned = true;
    pin.setAttribute('aria-pressed','true');
  };
  window.addEventListener('keydown', event => {
    if (pinned && event.key === 'Escape') unpin();
  });
  stage.addEventListener('pointermove',point);
  stage.addEventListener('pointerdown',point);
  stage.addEventListener('pointerleave',release);
  stage.addEventListener('pointercancel',release);
  window.addEventListener('blur',release);
  function motionChange() {
    release();
    if (reduced.matches) { time = 0; x = idleX(); y = idleY(); vx = vy = 0; }
    moveTitle(progress);
    sync();
  }
  playback.onclick = () => {
    paused = !paused;
    document.body.classList.toggle('paused',paused);
    document.dispatchEvent(new Event('playback'));
    motionChange();
  };
  reduced.addEventListener('change',motionChange);
  document.addEventListener('visibilitychange',sync);
  new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; sync(); }).observe(layout);
  const observer = new ResizeObserver(resize);
  observer.observe(layout);
  observer.observe(stage);
  new MutationObserver(resize).observe(document.documentElement, {attributes:true,attributeFilter:['data-theme']});

  function fallback() {
    lens = undefined;
    sync();
  }
  sync();
  canvas.addEventListener('webglcontextlost',fallback);
  if (canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true})) {
    const style = getComputedStyle(title);
    const fontReady = document.fonts.load(style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily);
    Promise.all([import('./lens'), fontReady]).then(([{createLens}]) => {
      lens = createLens(canvas,title);
      resize();
      sync();
    }).catch(fallback);
  }
  return moveTitle;
}
