import { initParticleField } from './particle-field.js';

// The resting state is ordinary, selectable HTML, including without scripting.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function kineticType(element) {
  const sources = element.querySelectorAll('.title-line');
  const letters = [];
  element.setAttribute('aria-label', element.innerText.replace(/\s+/g, ' ').trim());
  for (const line of sources.length ? sources : [element]) {
    const words = line.textContent.trim().split(/\s+/);
    line.replaceChildren();
    for (const word of words) {
      const run = document.createElement('span');
      run.className = 'motion-word';
      run.setAttribute('aria-hidden','true');
      for (const character of word) {
        const glyph = document.createElement('span');
        glyph.className = 'motion-letter';
        glyph.textContent = character;
        glyph.style.setProperty('--arrival-delay', Math.min(letters.length, 18) * 24 + 'ms');
        run.append(glyph);
        letters.push(glyph);
      }
      line.append(run, ' ');
    }
  }
  let bounds = [], frame = 0, pointer;
  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    bounds = [];
    for (const glyph of letters) {
      for (const property of ['--letter-x', '--letter-y', '--letter-turn']) glyph.style.removeProperty(property);
    }
  }
  function bend() {
    frame = 0;
    letters.forEach((glyph, index) => {
      const dx = bounds[index].x - pointer.x, dy = bounds[index].y - pointer.y;
      const weight = Math.max(0, 1 - Math.hypot(dx, dy) / 90);
      glyph.style.setProperty('--letter-x', dx * weight * .18 + 'px');
      glyph.style.setProperty('--letter-y', (dy * .20 - 5) * weight + 'px');
      glyph.style.setProperty('--letter-turn', dx * weight * .11 + 'deg');
    });
  }
  function track(event) {
    if (reduced.matches || document.body.classList.contains('paused')) return;
    if (!bounds.length) bounds = letters.map(glyph => {
      const rect = glyph.getBoundingClientRect();
      return {x:rect.left + rect.width / 2, y:rect.top + rect.height / 2};
    });
    pointer = {x:event.clientX, y:event.clientY};
    if (!frame) frame = requestAnimationFrame(bend);
  }
  element.addEventListener('pointerdown', track);
  element.addEventListener('pointermove', track);
  for (const type of ['pointerleave','pointerup','pointercancel']) element.addEventListener(type, reset);
  window.addEventListener('scroll', () => { if (bounds.length) reset(); }, {passive:true});
  window.addEventListener('resize', reset);
  reduced.addEventListener('change', reset);
}

function revealExpertise() {
  for (const item of document.querySelectorAll('.expertise-item')) {
    const paragraph = item.querySelector('.expertise-body p');
    const words = paragraph.textContent.trim().split(/\s+/);
    paragraph.replaceChildren();
    words.forEach((word, i) => {
      if (i) paragraph.append(' ');
      const span = document.createElement('span');
      span.className = 'disclosure-word';
      span.textContent = word;
      paragraph.append(span);
    });
    item.addEventListener('toggle', () => {
      if (!item.open || reduced.matches) return;
      [...paragraph.children].forEach((word,i) => {
        word.animate([
          {opacity:.2,transform:'translateY(4px) rotateX(-28deg)'},
          {opacity:1,transform:'none'}
        ], {duration:220,delay:Math.min(i * 8,150),easing:'ease-out',fill:'backwards'});
      });
    });
    reduced.addEventListener('change', () => {
      if (reduced.matches) paragraph.getAnimations({subtree:true}).forEach(animation => animation.cancel());
    });
  }
}

export function initPortfolioMotion() {
  initParticleField(document.querySelector('.particle-field'), reduced);
  const name = document.getElementById('heroTitle');
  name.addEventListener('pointermove', event => {
    if (reduced.matches || event.pointerType === 'touch' || document.body.classList.contains('paused')) return;
    const rect = name.getBoundingClientRect();
    name.style.setProperty('--light-x', (rect.left + rect.width / 2 - event.clientX) * .05 + 'px');
    name.style.setProperty('--light-y', (rect.top + rect.height / 2 - event.clientY) * .06 + 7 + 'px');
    name.classList.add('lit');
  });
  name.addEventListener('pointerleave', () => name.classList.remove('lit'));
  revealExpertise();

  const arrivals = new IntersectionObserver(entries => {
    for (const entry of entries) {
      entry.target.classList.toggle('enter-heading', entry.isIntersecting && !reduced.matches);
    }
  });
  document.querySelectorAll('.editorial-section h2').forEach(heading => {
    kineticType(heading);
    arrivals.observe(heading);
  });
}
