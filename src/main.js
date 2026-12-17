import { initContactForm } from './ui/contact-form.js';
import { initTypography } from './art/interaction.ts';
import { initIdentityPrint } from './art/identity-print.ts';
import { initProjectStudies } from './ui/project-studies.js';
import { initReading } from './ui/reading.js';
import { revealTheme, initStrand } from './ui/strand.js';

initReading(initTypography());
initIdentityPrint();
initStrand();
initContactForm();
initProjectStudies(document.getElementById('experience'));

const themeToggle = document.getElementById('themeToggle');
function setTheme(theme) {
  const dark = theme === 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  themeToggle.setAttribute('aria-pressed', String(dark));
  themeToggle.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} theme`);
  themeToggle.querySelector('span').textContent = dark ? 'Light mode' : 'Dark mode';
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue('--background').trim();
}
let savedTheme;
try { savedTheme = localStorage.getItem('portfolio-theme'); } catch { /* Optional preference. */ }
setTheme(savedTheme);
themeToggle.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  revealTheme(themeToggle, () => setTheme(next));
  try { localStorage.setItem('portfolio-theme', next); } catch { /* Keep session state. */ }
});

const menu = document.getElementById('mobileMenu');
const menuToggle = document.getElementById('menuToggle');
const menuClose = document.getElementById('menuClose');
const menuLinks = menu.querySelectorAll('a');
const lastMenuLink = menuLinks[menuLinks.length - 1];

function closeNavigation() {
  menu.close();
  document.body.classList.remove('menu-open');
  menuToggle.setAttribute('aria-expanded', 'false');
}

menuToggle.addEventListener('click', () => {
  menu.showModal();
  document.body.classList.add('menu-open');
  menuToggle.setAttribute('aria-expanded', 'true');
});
menuClose.addEventListener('click', closeNavigation);
menu.addEventListener('cancel', event => {
  event.preventDefault();
  closeNavigation();
});
menu.addEventListener('keydown', event => {
  if (event.key !== 'Tab') return;
  const boundary = event.shiftKey ? menuClose : lastMenuLink;
  const next = event.shiftKey ? lastMenuLink : menuClose;
  if (document.activeElement === boundary) {
    event.preventDefault();
    next.focus();
  }
});
menu.addEventListener('click', event => {
  if (event.target !== menu) return;
  const bounds = menu.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeNavigation();
});
menuLinks.forEach(link => link.addEventListener('click', () => {
  closeNavigation();
  const target = document.querySelector(link.hash);
  if (target) {
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }
}));

function routeLegacyHash() {
  if (location.hash === '#motionStudies') {
    history.replaceState(null, '', location.pathname + location.search + '#top');
    document.getElementById('top').scrollIntoView({behavior:'instant'});
    return;
  }
  if (!['#lab', '#terminal', '#signature', '#access'].includes(location.hash)) return;
  history.replaceState(null, '', `${location.pathname}${location.search}#about`);
  document.getElementById('about').scrollIntoView({ behavior: 'instant' });
}
window.addEventListener('hashchange', routeLegacyHash);
routeLegacyHash();

const clock = document.getElementById('localTime');
const local = new Intl.DateTimeFormat('en-GB', { timeZone:'Asia/Kolkata', hour:'2-digit', minute:'2-digit', hour12:false });
function updateTime() {
  clock.textContent = local.format(new Date()) + ' IST';
}
updateTime();
setInterval(updateTime, 15000);

const reveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('arrived');
    reveal.unobserve(entry.target);
  }
});
document.querySelectorAll('.section-heading, .work-row, .contact__intro').forEach(item => reveal.observe(item));
