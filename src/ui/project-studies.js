const tau = Math.PI * 2;
const svgNamespace = 'http://www.w3.org/2000/svg';

// Give each point a permanent place in each drawing so a change of project
// moves the existing points and a change of reading step only changes their ink.
function projectPoint(shape, strand, sample) {
  const t = sample / 31;
  if (shape === 'streams') {
    const channel = Math.floor(strand / 6) - 1;
    const fiber = strand % 6 - 2.5;
    const spread = (1 + Math.cos(Math.PI * t)) / 2;
    const axis = 80 + channel * 48 * spread + 13 * Math.sin(t * tau);
    return [24 + 272 * t, axis + fiber * 1.6, Math.min(2, Math.floor(t * 3))];
  }
  if (shape === 'layers') {
    const side = strand < 9 ? -1 : 1;
    const fiber = (strand % 9 - 4) * 1.9;
    return [24 + 272 * t + fiber * .6, 80 + Math.cos(t * Math.PI) * 38 * side + fiber, Math.min(2, Math.floor(t * 3))];
  }
  const nodes = [[32,65],[92,37],[92,120],[162,77],[226,37],[230,121],[292,78]];
  const edges = [[0,1],[0,2],[1,3],[2,3],[1,2],[3,4],[3,5],[4,5],[4,6],[5,6]];
  const edge = edges[strand % edges.length];
  const [ax, ay] = nodes[edge[0]], [bx, by] = nodes[edge[1]];
  // Points gather at the junctions and trace the links between them.
  const angle = t * tau + strand;
  if (strand >= edges.length) {
    const [x,y] = nodes[(strand - edges.length) % nodes.length];
    return [x + 6 * Math.cos(angle), y + 6 * Math.sin(angle), x < 110 ? 0 : x < 210 ? 1 : 2];
  }
  return [ax + (bx - ax) * t, ay + (by - ay) * t, edge[0] < 1 ? 0 : edge[0] < 4 ? 1 : 2];
}

function makePreview() {
  const figure = document.createElement('figure');
  figure.className = 'case-preview';
  figure.setAttribute('aria-hidden', 'true');
  const svg = document.createElementNS(svgNamespace, 'svg');
  svg.setAttribute('viewBox', '0 0 320 160');
  const caption = document.createElement('figcaption');
  figure.append(svg, caption);
  const points = Array.from({length: 18 * 32}, () => {
    const dot = document.createElementNS(svgNamespace, 'circle');
    dot.setAttribute('r', '1.35');
    svg.append(dot);
    return dot;
  });
  let previous, previousStage;
  function show(row, stage) {
    if (row === previous && stage === previousStage) return;
    const shape = row.dataset.shape;
    for (let i = 0; i < points.length; i++) {
      const dot = points[i];
      if (row !== previous) {
        const [x, y, group] = projectPoint(shape, Math.floor(i / 32), i % 32);
        dot.style.transform = 'translate(' + x + 'px,' + y + 'px)';
        dot.dataset.group = group;
      }
      dot.style.opacity = Number(dot.dataset.group) === stage ? '1' : '.26';
    }
    const label = row.querySelectorAll('.case-steps li')[stage].dataset.stage;
    caption.textContent = row.dataset.company + ' / ' + label;
    previous = row;
    previousStage = stage;
  }
  return { figure, show };
}

export function initProjectStudies(section) {
  const rows = [...section.querySelectorAll('.work-row')];
  const dock = section.querySelector('.preview-dock');
  const stops = [...section.querySelectorAll('.career-timeline a')];
  const mobile = matchMedia('(max-width:740px)');
  const hover = matchMedia('(hover:hover)');
  const preview = makePreview();
  let hovered, focused, frame = 0;

  function render() {
    frame = 0;
    const opened = rows.find(row => row.open);
    const row = mobile.matches ? opened : hovered || focused || opened || rows[0];
    if (!row) { preview.figure.remove(); return; }
    const host = mobile.matches ? row.querySelector('.preview-slot') : dock;
    if (preview.figure.parentNode !== host) host.append(preview.figure);
    const steps = [...row.querySelectorAll('.case-steps li')];
    let stage = 0;
    if (row.open) {
      const readLine = Math.max(innerHeight * .28, mobile.matches ? host.getBoundingClientRect().bottom + 20 : 0);
      steps.forEach((step, i) => { if (step.getBoundingClientRect().top <= readLine) stage = i; });
    }
    preview.show(row, stage);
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
    if (!target?.matches('.work-row > .role-detail')) return;
    target.parentElement.open = true;
    hovered = focused = null;
    if (moveFocus) target.parentElement.querySelector(':scope > summary').focus({preventScroll:true});
    target.parentElement.scrollIntoView({behavior:'instant', block:'start'});
    if (from) transitionTitle(target.parentElement, from);
    syncTimeline();
    schedule();
  }
  function transitionTitle(row, from) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('paused')) return;
    const title = row.querySelector('strong');
    const to = title.getBoundingClientRect();
    const distance = Math.max(-90, Math.min(90, from.top - to.top));
    title.animate([
      {transform:'translateY(' + distance + 'px) scale(.91)', opacity:.25, transformOrigin:'left'},
      {transform:'none', opacity:1, transformOrigin:'left'}
    ], {duration:420, easing:'cubic-bezier(.22,.75,.18,1)'});
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('.career-timeline a, .next-study, .skill-links a, .resume-roles a, .results a');
    if (!link || !document.getElementById(link.hash.slice(1))?.matches('.role-detail')) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    openLinkedStudy(true, link.getBoundingClientRect());
  });
  for (const row of rows) {
    const summary = row.querySelector('summary');
    summary.addEventListener('click', event => {
      if (row.open) return;
      event.preventDefault();
      const from = summary.getBoundingClientRect();
      row.open = true;
      const to = summary.getBoundingClientRect();
      if (to.top < 0 || to.bottom > innerHeight * .65) row.scrollIntoView({behavior:'instant', block:'start'});
      transitionTitle(row, from);
    });
    summary.addEventListener('pointerenter', () => { if (hover.matches) { hovered = row; schedule(); } });
    summary.addEventListener('pointerleave', () => { hovered = null; schedule(); });
    summary.addEventListener('focus', () => { focused = row; schedule(); });
    summary.addEventListener('blur', () => { focused = null; schedule(); });
    row.addEventListener('toggle', () => { syncTimeline(); schedule(); });
    const link = row.querySelector('.project-link');
    if (navigator.clipboard?.writeText) {
      link.textContent = 'Copy project link';
      link.addEventListener('click', async event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const status = row.querySelector('.link-status');
        const url = new URL(location.pathname, location.origin);
        url.hash = link.hash;
        try {
          await navigator.clipboard.writeText(url.href);
          status.textContent = 'Link copied';
        } catch {
          location.hash = link.hash;
          status.textContent = 'Use the link in your address bar';
        }
      });
    }
  }
  window.addEventListener('hashchange', () => openLinkedStudy());
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  mobile.addEventListener('change', schedule);
  openLinkedStudy();
  syncTimeline();
  render();
}
