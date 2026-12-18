import { mountCover } from '../art/covers';

const results = [
  'Reusable Terraform tools for onboarding applications in batches.',
  'Automated employee access changes and configured access reviews.',
  'REST and ADSI connectors tested across three environments.'
];

export function initGallery(section, rows, still) {
  const nav = document.createElement('nav');
  nav.className = 'work-covers';
  nav.setAttribute('aria-label','Project directory');
  section.querySelector('.work-heading').after(nav);
  const links = rows.map((row, index) => {
    const link = document.createElement('a');
    link.className = 'work-cover';
    link.href = '#' + row.querySelector('.role-detail').id;
    link.dataset.art = row.dataset.shape;
    link.innerHTML = `
      <span class="print"><canvas aria-hidden="true"></canvas></span>
      <span class="cover-company"></span>
      <span class="cover-period"></span>
      <strong></strong>
      <span class="cover-result"></span>
      <svg class="cover-arrow" viewBox="0 0 28 28" aria-hidden="true"><path d="M4 24 24 4 M5 4h19v19" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
    link.querySelector('.cover-company').textContent = row.dataset.company;
    link.querySelector('.cover-period').textContent = row.querySelector('.role-date').textContent;
    link.querySelector('strong').textContent = row.querySelector('strong').textContent;
    link.querySelector('.cover-result').textContent = results[index];
    nav.append(link);
    mountCover(link,row.dataset.shape);
    return link;
  });
  const views = [...section.querySelectorAll('[data-layout]')];
  let layout = 'gallery';
  let selected;
  function changeLayout(next) {
    if (layout === next) return;
    const positions = links.map(link => link.querySelector('.cover-company').getBoundingClientRect());
    layout = next;
    section.dataset.view = layout;
    views.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.layout === layout)));
    if (still()) return;
    links.forEach((link, i) => {
      const label = link.querySelector('.cover-company');
      const from = positions[i], to = label.getBoundingClientRect();
      const options = {duration:480, easing:'cubic-bezier(.2,.75,.18,1)', delay:i*35, fill:'backwards'};
      label.animate([
        {translate:(from.left-to.left)+'px '+(from.top-to.top)+'px', scale:String(from.height/to.height), transformOrigin:'left top'},
        {translate:'0px 0px', scale:1, transformOrigin:'left top'}
      ],options);
      link.querySelector('.print').animate([{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0)'}],options);
    });
  }
  views.forEach(button => button.onclick = () => changeLayout(button.dataset.layout));
  function show(row) {
    selected = row;
    section.dataset.view = 'study';
  }
  function overview(restoreFocus = false) {
    const backTo = links[rows.indexOf(selected)];
    section.dataset.view = layout;
    selected = null;
    if (restoreFocus && backTo) backTo.focus({preventScroll:true});
  }
  function close() {
    if (location.hash !== '#experience') history.pushState(null,'','#experience');
    overview(true);
    section.scrollIntoView({behavior:'instant',block:'start'});
  }
  section.querySelector('.all-projects').addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    e.preventDefault();
    close();
  });
  section.addEventListener('keydown', e => {
    if (e.key === 'Escape' && selected) close();
  });
  overview();
  return {show,overview,close};
}
