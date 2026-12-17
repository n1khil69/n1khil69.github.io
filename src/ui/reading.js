const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const email = $('#contactForm').action.split('/').pop();

const projects = [
  {
    summary: 'Lead Saviynt EIC implementations and build Terraform utilities to migrate applications in batches, from requirements through production cutover.',
    note: 'The unit of work here is a batch of applications. Terraform lets the team reuse the same onboarding process across that batch.'
  },
  {
    summary: 'Led Saviynt SSM 5.5x migrations to EIC, automated employee access changes with Java and configured access reviews and segregation-of-duties policies.',
    note: 'A role change can leave old permissions in place. A segregation-of-duties rule flags combinations that would let the same person perform conflicting tasks.',
    step: 2
  },
  {
    summary: 'Built REST and ADSI connectors, upgraded schemas and automated environment refreshes with shell scripts. Led regression testing across three environments.',
    note: 'Connectors translate account and permission data between systems. A schema change can affect those mappings, so the migration included regression tests.'
  }
];

const related = [
  [['EIC architecture', 0], ['SSM migration', 1]],
  [['REST & ADSI', 2], ['Connector hardening', 1]],
  [['Joiner, mover, leaver', 1]],
  [['Access reviews', 1], ['Policy reporting', 2]],
  [['Terraform', 0], ['Java & shell scripts', 2]]
];

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function projectHash(row) {
  return '#' + row.querySelector('.role-detail').id;
}

function prepareReadingViews(rows) {
  rows.forEach((row, i) => {
    const project = projects[i];
    const aside = element('aside', project.note);
    aside.className = 'annotation';
    aside.setAttribute('aria-label', 'Engineering note');
    row.querySelectorAll('.case-steps li')[project.step ?? 1].append(aside);

    const job = document.createElement('section');
    const link = element('a', row.querySelector('.role-heading > span').textContent);
    link.href = projectHash(row);
    const heading = element('h3', '');
    heading.append(link);
    job.append(heading, element('small', row.querySelector('.role-date').textContent), element('p', project.summary));
    $('.resume-roles').append(job);
  });
  all('.expertise-body').forEach((body, i) => {
    const links = element('div', '');
    links.className = 'skill-links';
    for (const [skill, index] of related[i]) {
      const row = rows[index];
      const link = element('a', skill + ' → ' + row.dataset.company);
      link.href = projectHash(row);
      links.append(link);
    }
    body.append(links);
  });
  for (const book of all('.credential-book')) {
    $('.resume-credentials').append(element('p', book.querySelector('small').textContent + ' · ' + book.querySelector('strong').textContent));
  }
  $('.resume-credentials').append(element('p', $('.degree h3').textContent + ' · ' + $('.degree p').textContent));

  const notes = $('.notes-switch');
  notes.onclick = () => {
    const on = $('#experience').classList.toggle('with-notes');
    notes.setAttribute('aria-pressed', String(on));
    notes.textContent = on ? 'Hide annotations' : 'Show annotations';
  };
}

function initResume() {
  const resume = $('.resume');
  const button = $('.resume-switch');
  let position = 0;
  function switchView(show, restore = true) {
    if (show === !resume.hidden) return;
    if (show) position = scrollY;
    resume.hidden = !show;
    $('main').hidden = show;
    document.body.classList.toggle('reading-resume', show);
    button.setAttribute('aria-pressed', String(show));
    button.querySelector('span').textContent = show ? 'Portfolio' : 'Résumé';
    if (restore) window.scrollTo({top: show ? 0 : position, behavior:'instant'});
    document.dispatchEvent(new Event('readingchange'));
  }
  button.onclick = () => switchView(resume.hidden);
  document.addEventListener('click', event => {
    if (event.target.closest('a[href^="#"]')) switchView(false, false);
  }, true);
  window.addEventListener('hashchange', () => switchView(false, false));
  $('.copy-email').onclick = async event => {
    const button = event.currentTarget;
    button.textContent = await copyEmail();
  };
}

async function copyEmail() {
  try {
    await navigator.clipboard.writeText(email);
    return 'Email copied';
  } catch {
    return email;
  }
}

function initCommands(rows, chapters) {
  const dialog = $('.commands');
  const input = dialog.querySelector('input');
  const list = $('.results');
  const status = dialog.querySelector('[role=status]');
  const items = [];
  const add = (title, label, action, keywords = '') => items.push({title, label, action, keywords});
  chapters.forEach(link => add(link.textContent, 'Chapter', link.hash));
  rows.forEach(row => add(row.querySelector('strong').textContent, row.dataset.company,
    projectHash(row), row.querySelector('.technical-details').textContent));
  all('.expertise-item').forEach(item => add(item.querySelector('h3').textContent, 'Expertise', () => {
    if (!$('.resume').hidden) $('.resume-switch').click();
    item.open = true;
    item.querySelector('summary').focus({preventScroll:true});
    item.scrollIntoView({block:'center'});
  }, item.querySelector('p').textContent));
  add('Download résumé', 'PDF', '/Nikhil-Sharma.pdf', 'resume cv');
  add('Copy email', 'Contact', copyEmail);
  add('Switch theme', 'Appearance', () => $('#themeToggle').click(), 'light dark');
  add('Switch résumé view', 'Layout', () => $('.resume-switch').click(), 'resume recruiter portfolio');

  function filter() {
    list.replaceChildren();
    const terms = input.value.trim().toLowerCase().split(/\s+/);
    const matches = items.filter(item => {
      const words = [item.title, item.label, item.keywords].join(' ').toLowerCase();
      return terms.every(term => words.includes(term));
    });
    status.textContent = matches.length ? '' : 'No matches. Try Terraform, Java or PwC.';
    matches.forEach(({ title, label, action }) => {
      const link = element(typeof action === 'string' ? 'a' : 'button', title);
      link.append(element('small', label));
      if (typeof action === 'string') {
        link.href = action;
        if (action.endsWith('.pdf')) link.download = '';
      }
      link.onclick = async () => {
        if (action === copyEmail) {
          status.textContent = await copyEmail();
          return;
        }
        dialog.close();
        if (typeof action === 'function') action();
      };
      list.append(link);
    });
  }
  function open() {
    if (dialog.open) return;
    if ($('#mobileMenu').open) $('#menuClose').click();
    input.value = '';
    filter();
    dialog.showModal();
    list.scrollTop = 0;
    input.focus();
  }
  $('.find').onclick = open;
  $('.chapters button').onclick = open;
  $('.command-bar button').onclick = () => dialog.close();
  dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
  input.oninput = filter;
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.target === input) {
      event.preventDefault();
      list.firstElementChild?.click();
    }
    if (!['ArrowDown','ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    const choices = [input, ...list.children];
    const current = choices.indexOf(document.activeElement);
    const offset = event.key === 'ArrowDown' ? 1 : -1;
    choices[(current + offset + choices.length) % choices.length].focus();
  });
  window.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (dialog.open) dialog.close();
      else open();
    }
  });
}

function initChapters(links, moveTitle) {
  const nav = $('.chapters');
  const sections = all('main > section');
  const container = $('.chapter-links');
  const entries = links.map((link, i) => {
    const entry = element('a', '');
    entry.href = link.hash;
    entry.setAttribute('aria-label', link.textContent);
    entry.append(element('small', '0' + i), element('span', link.textContent));
    container.append(entry);
    return entry;
  });
  let frame, timer, lastTime = 0, lastY = scrollY, streak = 0, gesture = 0;
  // Only sustained manual scrolling should open the overview. Anchor jumps
  // and the browser's own scroll restoration should remain instantaneous.
  function markGesture() { gesture = performance.now(); }
  window.addEventListener('wheel', markGesture, {passive:true});
  window.addEventListener('touchmove', markGesture, {passive:true});
  document.addEventListener('click', () => { gesture = 0; reset(); });
  function reset() {
    nav.classList.remove('skim');
    streak = 0;
  }
  function update(now) {
    frame = 0;
    const progress = Math.min(1, Math.max(0, scrollY / (sections[0].offsetHeight * .55 || 1)));
    nav.hidden = $('main').hidden;
    nav.setAttribute('aria-hidden',String(progress < 1));
    if (!nav.hidden) moveTitle(progress);
    if (nav.hidden || progress < 1) { reset(); return; }
    let active = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= innerHeight * .36) active = i;
    });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) active = entries.length - 1;
    entries.forEach((entry, i) => {
      if (i === active) entry.setAttribute('aria-current','location');
      else entry.removeAttribute('aria-current');
    });
    const dt = now - lastTime;
    const distance = Math.abs(scrollY - lastY);
    const fast = dt > 0 && dt < 160 && distance / dt > 1.3;
    streak = fast && gesture && now - gesture < 450 ? streak + distance : 0;
    if (streak > innerHeight * .38 && !reduced.matches && !document.body.classList.contains('paused')) {
      nav.classList.add('skim');
      clearTimeout(timer);
      timer = setTimeout(reset, 520);
    }
    lastTime = now;
    lastY = scrollY;
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(update); }
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  document.addEventListener('readingchange', schedule);
  new ResizeObserver(schedule).observe($('main'));
  schedule();
}

export function initReading(moveTitle) {
  const rows = all('.work-row');
  const links = all('#mobileMenu nav a');
  prepareReadingViews(rows);
  initResume();
  initCommands(rows, links);
  initChapters(links, moveTitle);
}
