import { initGallery } from './gallery';

// The three drawings share a 420 × 220 drafting grid. Each group is bound
// to a step in the corresponding case study, in reading order.
const repeat = (count, draw) => Array.from({length: count}, (_, i) => draw(i)).join('');

// Normalize each route to the same travel distance. The wider stroke cuts
// a narrow gap in the wire bundle so the moving signal stays legible.
function packet(route, lane) {
  return `<g class="packet" style="--phase:${-lane * 1.1}s">
    <path pathLength="100" d="${route}"/>
    <path pathLength="100" d="${route}"/>
  </g>`;
}

function plate(x, y, half, depth, face = '') {
  const h = half / 2;
  return `<g transform="translate(${x} ${y})">
    <path class="shade" d="M${-half} 0v${depth}l${half} ${h} ${half} ${-h}v${-depth}Z"/>
    <path d="M0 ${h}v${depth}"/>
    <path class="face" d="M${-half} 0 0 ${-h} ${half} 0 0 ${h}Z"/>
    ${face}
  </g>`;
}

function grid(half, count) {
  return repeat(count - 1, i => {
    const x = (i + 1) * half / count;
    return `<path class="fine" d="M${x - half} ${x / 2}l${half} ${-half / 2}M${half - x} ${x / 2}l${-half} ${-half / 2}"/>`;
  });
}

const iris = radius => repeat(5, i => {
  const r = radius * (1 - i * .17);
  return `<ellipse cx="0" cy="0" rx="${r}" ry="${r / 2}"/>`;
});

// PwC — parallel batches pass through a common Terraform configuration.
function migration() {
  const batches = [40, 104, 168];
  const routes = batches.map((y, i) => {
    const wire = j => {
      const a = y + j * 2, b = 78 + i * 24 + j * 2;
      return `M85 ${a}C138 ${a} 121 ${b} 174 ${b}H328`;
    };
    // Keep the trace continuous behind the middle stack.
    return repeat(5, j => `<path d="${wire(j)}"/>`) + packet(wire(2), i);
  }).join('');
  const applications = batches.map(y => plate(56, y, 36, 8,
    `<path class="solid" d="M-22 0 0-11 22 0 0 11Z"/>${grid(36, 6)}`)).join('');
  const processor = [125, 101, 77].map(y => plate(217, y, 56, 10, grid(56, 8))).join('');
  const target = [133, 108, 83].map(y =>
    `<g transform="translate(354 ${y})">
      <path class="shade" d="M-41 0v17a41 20.5 0 0 0 82 0V0"/>
      <ellipse class="face" rx="41" ry="20.5"/>
      <path d="M27 21v5m5-8v5m4-8v5"/>
      ${iris(32)}
    </g>`).join('');
  return `<g class="guides"><path d="M56 9V211M217 9V211M354 9V211M12 108H408"/></g>
    <g class="routes">${routes}</g>
    <g data-part="0">${applications}</g>
    <g data-part="1">${processor}</g>
    <g data-part="2">${target}</g>`;
}

// Deloitte — the legacy schema, integration layer and review surface.
function governance() {
  const columns = ['M126 159V52', 'M210 211V93', 'M294 159V52'];
  const traces = repeat(5, i => {
    const x = 72 - i * 9;
    return `<path d="M${-x} 0L-20 ${(x-20)/2}h40L${x} 0"/>
      <circle class="solid" cx="${-x}" r="2"/><circle class="solid" cx="${x}" r="2"/>`;
  });
  return `<g class="guides"><path d="M210 0V220M94 35V155M326 35V155M16 144H404M16 52H404"/></g>
    <g data-part="0">${plate(210, 144, 116, 10, grid(116, 10))}</g>
    <g data-part="1">${plate(210, 98, 100, 10, traces)}</g>
    <g data-part="2">${plate(210, 52, 84, 8, iris(46))}</g>
    ${repeat(3, i => `<g data-part="${i}">
      <path d="M${326-i*16} ${148-i*46}l28 -14H372"/>
      <circle class="solid" cx="${326-i*16}" cy="${148-i*46}" r="2.3"/>
      <text class="solid" x="379" y="${138-i*46}">0${i+1}</text>
    </g>`)}
    <path class="guides" d="${columns.join('')}"/>
    ${columns.map(packet).join('')}`;
}

// Wipro — three groups of connector mappings between two interfaces.
function connectors() {
  const bank = repeat(3, i => `<g transform="translate(0 ${54*i})">
    <path class="shade" d="M25 35l26 13v41L25 76Z"/>
    <path class="face" d="M25 35l26 -13 26 13 -26 13Z"/>
    <path class="face" d="M51 48l26 -13v41L51 89Z"/>
    ${repeat(5, j => `<path d="M31 ${46+j*6}l14 7M59 ${51+j*6}l12 -6"/>`)}
  </g>`);
  const bundle = i => {
    const wire = j => {
      const y = 48 + 54*i + j*6;
      const dest = 48 + 54*[2,0,1][i] + j*6;
      return `M65 ${y}C213 ${y} 207 ${dest} 355 ${dest}`;
    };
    return repeat(5, j => `<path d="${wire(j)}"/>`) + packet(wire(2), i);
  };
  return `<path class="guides" d="M51 10V210M369 10V210M210 10V210M12 60H408M12 114H408M12 168H408"/>
    <g data-part="0">${bank}</g>
    <g data-part="2" transform="translate(420 0) scale(-1 1)">${bank}</g>
    <g data-part="1" class="routes">
      ${bundle(1)}${bundle(2)}
      <path class="overpass" d="M90 45C201 56 219 142 330 153V183C219 172 201 86 90 75Z"/>
      ${bundle(0)}
    </g>`;
}

const drawings = {streams:migration, layers:governance, network:connectors};

function makePreview(goToStep) {
  const figure = document.createElement('figure');
  figure.className = 'case-preview';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 420 220');
  svg.setAttribute('aria-hidden', 'true');
  const controls = document.createElement('div');
  controls.className = 'drawing-steps';
  controls.setAttribute('role', 'group');
  const caption = document.createElement('figcaption');
  figure.append(svg, controls, caption);
  let inView = false;
  function syncMotion() {
    figure.classList.toggle('in-view', inView && !document.hidden);
  }
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncMotion();
  }).observe(figure);
  document.addEventListener('visibilitychange', syncMotion);

  let previous, previousStage, previousOpen, pointed, focused;
  let captions;
  function highlight() {
    const stage = pointed ?? focused ?? previousStage;
    caption.textContent = captions[stage];
    for (const group of svg.querySelectorAll('[data-part]')) {
      group.classList.toggle('is-current', Number(group.dataset.part) === stage);
    }
    buttons.forEach((button, i) => button.classList.toggle('is-current', i === stage));
  }
  function bindStep(element, i) {
    // A diagram can scroll into place under a stationary pointer.
    element.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch' || pointed === i) return;
      pointed = i;
      highlight();
    });
    function leave() {
      pointed = undefined;
      highlight();
    }
    element.addEventListener('pointerleave', leave);
    element.addEventListener('pointercancel', leave);
    element.addEventListener('click', () => goToStep(previous, i));
  }
  const buttons = Array.from({length:3}, (_, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = '0' + (i + 1);
    bindStep(button, i);
    button.addEventListener('focus', () => {
      if (!button.matches(':focus-visible')) return;
      pointed = undefined;
      focused = i;
      highlight();
    });
    button.addEventListener('blur', () => {
      focused = undefined;
      highlight();
    });
    controls.append(button);
    return button;
  });

  function show(row, stage, steps) {
    if (row === previous && stage === previousStage && row.open === previousOpen) return;
    // Let the reading position take over once navigation has scrolled.
    pointed = focused = undefined;
    if (row !== previous) {
      captions = steps.map(step => row.dataset.company + ' / ' + step.dataset.stage);
      // Only local drawing functions supply SVG markup.
      svg.innerHTML = `<path class="guides" d="M8 14h12m-6-6v12M400 14h12m-6-6v12M8 206h12m-6-6v12M400 206h12m-6-6v12"/>
        ${drawings[row.dataset.shape]()}`;
      for (const group of svg.querySelectorAll('[data-part]')) {
        // Widen thin callouts and connector bundles without changing the drawing.
        const wires = group.querySelectorAll(':scope > path:not(.overpass)');
        if (wires.length) {
          const hit = document.createElementNS(svg.namespaceURI, 'path');
          hit.setAttribute('class', 'wire-hit');
          hit.setAttribute('d', [...wires].map(wire => wire.getAttribute('d')).join(' '));
          group.prepend(hit);
        }
        bindStep(group, Number(group.dataset.part));
      }
      controls.setAttribute('aria-label', row.dataset.company + ' project steps');
      buttons.forEach((button, i) => {
        button.setAttribute('aria-controls', steps[i].id);
        button.setAttribute('aria-label', button.textContent + ' ' + steps[i].dataset.stage);
        button.title = steps[i].querySelector('h3').textContent;
      });
    }
    buttons.forEach((button, i) => {
      if (i === stage && row.open) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    previous = row;
    previousStage = stage;
    previousOpen = row.open;
    highlight();
  }
  return {figure, show};
}

export function initProjectStudies(section) {
  const rows = [...section.querySelectorAll('.work-row')];
  const dock = section.querySelector('.preview-dock');
  const stops = [...section.querySelectorAll('.career-timeline a')];
  const mobile = matchMedia('(max-width:740px)');
  const hover = matchMedia('(hover:hover)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => reduced.matches || document.body.classList.contains('paused');
  const gallery = initGallery(section, rows, still);
  const preview = makePreview(goToStep);
  const stepsByRow = new Map();
  let hovered, focused, activeStep, frame = 0;

  function readingLine(host) {
    // A non-stuck mobile preview can still sit below the fold. Reserve its
    // eventual sticky height when computing the position of a jump target.
    const stickyTop = mobile.matches ? parseFloat(getComputedStyle(host).top) || 0 : 0;
    return Math.max(innerHeight * .28, mobile.matches ? stickyTop + host.offsetHeight + 20 : 0);
  }

  function goToStep(row, i) {
    if (!row.open) {
      history.pushState(null, '', '#' + row.querySelector('.role-detail').id);
      openLinkedStudy();
    }
    const target = stepsByRow.get(row)[i];
    const top = target.getBoundingClientRect().top - readingLine(preview.figure.parentElement) + 2;
    window.scrollBy({top, behavior:still() ? 'instant' : 'smooth'});
    schedule();
  }

  function render() {
    frame = 0;
    if (section.dataset.view !== 'study') return;
    const opened = rows.find(row => row.open);
    const row = mobile.matches ? opened : hovered || focused || opened || rows[0];
    if (!row) { preview.figure.remove(); return; }
    const host = mobile.matches ? row.querySelector('.preview-slot') : dock;
    if (preview.figure.parentNode !== host) host.append(preview.figure);
    const steps = stepsByRow.get(row);
    let stage = 0;
    if (row.open) {
      const readLine = readingLine(host);
      steps.forEach((step, i) => { if (step.getBoundingClientRect().top <= readLine) stage = i; });
    }
    if (activeStep !== steps[stage]) {
      activeStep?.removeAttribute('data-reading');
      activeStep = steps[stage];
      activeStep.setAttribute('data-reading', '');
    }
    preview.show(row, stage, steps);
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  function syncTimeline() {
    for (const stop of stops) {
      const selected = document.getElementById(stop.hash.slice(1)).parentElement.open;
      if (selected) stop.setAttribute('aria-current', 'step');
      else stop.removeAttribute('aria-current');
    }
  }
  function openLinkedStudy(moveFocus = false, from) {
    const target = document.getElementById(location.hash.slice(1));
    if (!target?.matches('.work-row > .role-detail')) {
      if (!location.hash || target === section) gallery.overview();
      return;
    }
    gallery.show(target.parentElement);
    target.parentElement.open = true;
    hovered = focused = null;
    if (moveFocus) target.parentElement.querySelector(':scope > summary').focus({preventScroll:true});
    section.querySelector('.work-heading').scrollIntoView({behavior:'instant', block:'start'});
    if (from) transitionTitle(target.parentElement, from);
    syncTimeline();
    schedule();
  }
  // The selected print becomes its technical drawing. History, keyboard
  // navigation and deep links open immediately without a visual transition.
  function enterFromCover(link) {
    link.classList.add('opening');
    const transition = document.startViewTransition(() => {
      openLinkedStudy(true);
      render();
      section.classList.add('opening');
    });
    transition.finished.finally(() => {
      section.classList.remove('opening');
      link.classList.remove('opening');
    });
  }
  function transitionTitle(row, from) {
    if (still()) return;
    const title = row.querySelector('strong');
    const to = title.getBoundingClientRect();
    const distance = Math.max(-90, Math.min(90, from.top - to.top));
    title.animate([
      {transform:'translateY(' + distance + 'px) scale(.91)', opacity:.25, transformOrigin:'left'},
      {transform:'none', opacity:1, transformOrigin:'left'}
    ], {duration:420, easing:'cubic-bezier(.22,.75,.18,1)'});
  }
  function previewOn(trigger, row) {
    trigger.addEventListener('pointerenter', () => { if (hover.matches) { hovered = row; schedule(); } });
    trigger.addEventListener('pointerleave', () => { hovered = null; schedule(); });
    trigger.addEventListener('focus', () => { focused = row; schedule(); });
    trigger.addEventListener('blur', () => { focused = null; schedule(); });
  }
  for (const stop of stops) {
    previewOn(stop, document.getElementById(stop.hash.slice(1)).parentElement);
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('.work-cover, .career-timeline a, .next-study, .skill-links a, .resume-roles a, .results a');
    if (!link || !document.getElementById(link.hash.slice(1))?.matches('.role-detail')) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    if (link.matches('.work-cover') && event.detail && document.startViewTransition && !still()) {
      enterFromCover(link);
      return;
    }
    openLinkedStudy(true, link.getBoundingClientRect());
  });
  for (const row of rows) {
    const summary = row.querySelector('summary');
    const id = row.querySelector('.role-detail').id;
    const steps = [...row.querySelectorAll('.case-steps li')];
    stepsByRow.set(row, steps);
    steps.forEach((step, i) => { step.id ||= id + '-step-' + (i + 1); });
    summary.addEventListener('click', event => {
      event.preventDefault();
      gallery.close();
    });
    row.addEventListener('toggle', () => { syncTimeline(); schedule(); });
  }
  window.addEventListener('hashchange', () => openLinkedStudy());
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  new ResizeObserver(schedule).observe(section);
  mobile.addEventListener('change', schedule);
  openLinkedStudy();
  syncTimeline();
  render();
}
