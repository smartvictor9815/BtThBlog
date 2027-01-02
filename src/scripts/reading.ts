declare global {
  interface Window {
    __btthInitReading?: () => void;
  }
}

const progress = document.querySelector<HTMLElement>('#reading-progress')!;
const tools = document.querySelector<HTMLElement>('#mobile-tools')!;
const sections = document.querySelector<HTMLDialogElement>('#sections')!;
const toc = document.querySelector<HTMLDetailsElement>('#mobile-toc');
const controls = document.querySelectorAll<HTMLAnchorElement>('[data-direction]');
const desktop = document.getElementById('desktop-toc');
const isProtected = document.getElementById('encrypted-article') !== null;
const key = 'btth-reading:' + location.pathname;
const topOfPage = () => {
  if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
  window.scrollTo({ top: 0 });
};

let links: HTMLAnchorElement[] = [];
let headings: HTMLElement[] = [];

document.querySelector('#mobile-top')?.addEventListener('click', topOfPage);
document.querySelector('#back-to-top')?.addEventListener('click', topOfPage);
document.querySelector('#open-sections')?.addEventListener('click', () => {
  sections.showModal();
  sections.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
});

function highlight(index: number) {
  const current = headings[index];
  for (const link of links) {
    if (link.dataset.tocLink === current?.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  const item = desktop?.querySelector<HTMLElement>('[aria-current]');
  if (desktop && item && desktop.clientHeight) {
    const offset = item.getBoundingClientRect().top - desktop.getBoundingClientRect().top;
    if (offset < 0 || offset + item.offsetHeight > desktop.clientHeight) {
      desktop.scrollTop += offset - desktop.clientHeight / 2;
    }
  }
  for (const link of controls) {
    const target = headings[index + Number(link.dataset.direction)];
    if (target) {
      link.href = '#' + target.id;
      link.title = target.textContent?.trim() ?? '';
      link.removeAttribute('aria-disabled');
    } else {
      link.removeAttribute('href');
      link.removeAttribute('title');
      link.setAttribute('aria-disabled', 'true');
    }
  }
}

function savePosition(index: number, atEnd: boolean) {
  if (isProtected) return;
  try {
    if (atEnd) {
      localStorage.removeItem(key);
      if (localStorage.getItem('btth-last-guide') === location.pathname) {
        localStorage.removeItem('btth-last-guide');
      }
    } else if (headings[index]) {
      localStorage.setItem(key, headings[index].id);
      localStorage.setItem('btth-last-guide', location.pathname);
    }
  } catch { /* Reading navigation also works without storage. */ }
}

let active: number | undefined;
let atEnd = false;
let pending = false;
function update() {
  pending = false;
  const height = document.documentElement.scrollHeight - innerHeight;
  const pct = height > 0 ? Math.max(0, Math.min(1, scrollY / height)) : 0;
  const bottom = height > 0 && scrollY >= height - 40;
  // Include the step badge when following a link from the troubleshooting page.
  let index = headings.length - 1;
  while (index >= 0 && headings[index].getBoundingClientRect().top > 150) index--;
  progress.style.width = pct * 100 + '%';
  tools.hidden = scrollY < 450 && index < 0;
  if (active !== index) highlight(index);
  if (active !== index || bottom !== atEnd) savePosition(index, bottom);
  active = index;
  atEnd = bottom;
}

function schedule() {
  if (!pending) requestAnimationFrame(update);
  pending = true;
}

function initReading() {
  links = [...document.querySelectorAll<HTMLAnchorElement>('[data-toc-link]')];
  headings = [...document.querySelectorAll<HTMLElement>('.article-prose h2[id]')];
  sections.querySelectorAll('a').forEach(a => {
    if (a.dataset.bound === 'true') return;
    a.dataset.bound = 'true';
    a.addEventListener('click', () => sections.close());
  });
  toc?.querySelectorAll('a').forEach(a => {
    if (a.dataset.bound === 'true') return;
    a.dataset.bound = 'true';
    a.addEventListener('click', () => { toc.open = false; });
  });
  if (headings.length > 1) {
    document.querySelectorAll<HTMLElement>('[data-adjacent]').forEach(nav => { nav.hidden = false; });
  }
  active = undefined;
  update();
}

// Let explicit anchors and the browser's history restoration take precedence.
if (!isProtected) {
  try {
    const id = localStorage.getItem(key);
    initReading();
    const resume = headings.find(h => h.id === id);
    if (resume && !location.hash && !scrollY && toc) {
      const link = document.createElement('a');
      link.id = 'resume-section';
      link.href = '#' + resume.id;
      link.className = 'mb-5 block text-sm text-[var(--accent)] hover:underline';
      link.textContent = '继续阅读 · ' + resume.textContent;
      toc.before(link);
    }
  } catch {
    initReading();
  }
} else {
  initReading();
}

window.__btthInitReading = initReading;
window.addEventListener('scroll', schedule, { passive: true });
window.addEventListener('resize', schedule);
window.addEventListener('pageshow', schedule);
window.addEventListener('pagehide', () => { if (pending) update(); });
export {};
