import { decryptPayload } from '../utils/crypto';

interface SeriesPostItem {
  id: string;
  seriesOrder: number;
  title: string;
  description: string;
  difficulty: string;
  estimatedDuration?: string;
  href: string;
}

interface DecryptedSeries {
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  status: string;
  tags: string[];
  updatedAt: string;
  posts: SeriesPostItem[];
}

const payloadEl = document.getElementById('encrypted-series');
const gateEl = document.getElementById('unlock-gate');
const formEl = document.querySelector<HTMLFormElement>('#unlock-form');
const inputEl = document.querySelector<HTMLInputElement>('#unlock-passcode');
const rememberEl = document.querySelector<HTMLInputElement>('#unlock-remember');
const errorEl = document.getElementById('unlock-error');
const btnEl = document.querySelector<HTMLButtonElement>('#unlock-submit');
const lockAgainBtn = document.querySelector<HTMLButtonElement>('#relock-btn');
const contentEl = document.getElementById('protected-series-content');

if (payloadEl && formEl && inputEl) {
  const seriesSlug = payloadEl.dataset.series ?? '';
  const SESSION_KEY = seriesSlug ? 'btth-unlock:series:' + seriesSlug : 'btth-unlock:' + location.pathname;
  const cipherBundle = payloadEl.dataset.payload?.trim() ?? '';

  const applyDecrypted = (data: DecryptedSeries) => {
    const breadcrumbTitle = document.getElementById('breadcrumb-series-title');
    const badgeEl = document.getElementById('series-badge');
    const statusEl = document.getElementById('series-status');
    const titleEl = document.getElementById('series-title');
    const subtitleEl = document.getElementById('series-subtitle');
    const descEl = document.getElementById('series-description');
    const tagsEl = document.getElementById('series-tags');
    const startLink = document.querySelector<HTMLAnchorElement>('#series-start-link');
    const updatedEl = document.getElementById('series-updated-at');
    const listEl = document.getElementById('series-post-list');

    if (breadcrumbTitle) breadcrumbTitle.textContent = data.title;
    if (badgeEl) badgeEl.textContent = data.badge;
    if (statusEl) {
      statusEl.textContent = data.posts.length > 0 ? `${data.status} · 共 ${data.posts.length} 篇` : data.status;
    }
    if (titleEl) titleEl.textContent = data.title;
    if (subtitleEl) {
      subtitleEl.textContent = data.subtitle;
      subtitleEl.hidden = !data.subtitle;
    }
    if (descEl) {
      descEl.textContent = data.description;
      descEl.hidden = !data.description;
    }
    document.title = `${data.title} | 坂田探花 · 专辑志`;

    if (tagsEl && data.tags.length > 0) {
      tagsEl.innerHTML = '';
      for (const tag of data.tags) {
        const span = document.createElement('span');
        span.className = 'rounded-md bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]';
        span.textContent = `#${tag}`;
        tagsEl.append(span);
      }
      tagsEl.hidden = false;
    }

    if (startLink && data.posts[0]) {
      startLink.href = data.posts[0].href;
      startLink.hidden = false;
    }

    if (updatedEl) {
      updatedEl.textContent = `最近更新：${data.updatedAt}`;
    }

    if (listEl) {
      listEl.innerHTML = '';
      for (const post of data.posts) {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = post.href;
        a.className = 'surface-card surface-card-interactive group flex flex-col gap-3 p-6 sm:flex-row sm:items-start sm:gap-5';

        const num = document.createElement('span');
        num.className = 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] font-mono text-sm font-bold tabular-nums text-[var(--accent)]';
        num.textContent = String(post.seriesOrder).padStart(2, '0');

        const body = document.createElement('div');
        body.className = 'min-w-0 flex-1';

        const meta = document.createElement('div');
        meta.className = 'flex flex-wrap items-center gap-2 text-xs tabular-nums text-[var(--text-muted)]';
        const diff = document.createElement('span');
        diff.textContent = post.difficulty;
        meta.append(diff);
        if (post.estimatedDuration) {
          const dur = document.createElement('span');
          dur.textContent = `· 操作耗时 ${post.estimatedDuration}`;
          meta.append(dur);
        }

        const heading = document.createElement('h3');
        heading.className = 'mt-1 text-lg font-bold tracking-[-0.015em] text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors';
        heading.textContent = post.title;

        const desc = document.createElement('p');
        desc.className = 'mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]';
        desc.textContent = post.description;

        body.append(meta, heading, desc);

        const action = document.createElement('span');
        action.className = 'self-end text-xs font-semibold text-[var(--accent)] sm:self-center';
        action.textContent = '阅读 →';

        a.append(num, body, action);
        li.append(a);
        listEl.append(li);
      }
    }

    if (gateEl) gateEl.hidden = true;
    if (contentEl) contentEl.hidden = false;
    if (lockAgainBtn) lockAgainBtn.hidden = false;
  };

  try {
    const savedKey = sessionStorage.getItem(SESSION_KEY);
    if (savedKey) {
      const data = decryptPayload<DecryptedSeries>(cipherBundle, savedKey);
      applyDecrypted(data);
    }
  } catch {
    try { sessionStorage.removeItem(SESSION_KEY); } catch {}
  }

  formEl.addEventListener('submit', (event) => {
    event.preventDefault();
    const code = inputEl.value.trim();
    if (!code) {
      if (errorEl) {
        errorEl.textContent = '请输入访问口令';
        errorEl.hidden = false;
      }
      inputEl.focus();
      return;
    }

    if (btnEl) btnEl.disabled = true;
    if (errorEl) errorEl.hidden = true;

    requestAnimationFrame(() => {
      try {
        const data = decryptPayload<DecryptedSeries>(cipherBundle, code);
        if (rememberEl?.checked) {
          try { sessionStorage.setItem(SESSION_KEY, code); } catch {}
        }
        inputEl.value = '';
        applyDecrypted(data);
      } catch {
        if (errorEl) {
          errorEl.textContent = '访问口令不正确，请核对后重试。';
          errorEl.hidden = false;
        }
        inputEl.select();
      } finally {
        if (btnEl) btnEl.disabled = false;
      }
    });
  });

  lockAgainBtn?.addEventListener('click', () => {
    try { sessionStorage.removeItem(SESSION_KEY); } catch {}
    location.reload();
  });
}
