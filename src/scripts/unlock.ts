import { decryptPayload } from '../utils/crypto';

interface HeadingItem {
  depth: number;
  slug: string;
  text: string;
}

interface AlbumPostItem {
  id: string;
  seriesOrder: number;
  title: string;
  href: string;
  isCurrent: boolean;
}

interface DecryptedArticle {
  title: string;
  subtitle: string;
  difficulty?: string;
  appliesTo: string;
  estimatedDuration: string;
  seriesTitle?: string;
  seriesBadge?: string;
  seriesOrder?: number;
  seriesHref?: string;
  seriesPosts?: AlbumPostItem[];
  headings: HeadingItem[];
  html: string;
}

const payloadEl = document.getElementById('encrypted-article');
const gateEl = document.getElementById('unlock-gate');
const formEl = document.querySelector<HTMLFormElement>('#unlock-form');
const inputEl = document.querySelector<HTMLInputElement>('#unlock-passcode');
const rememberEl = document.querySelector<HTMLInputElement>('#unlock-remember');
const errorEl = document.getElementById('unlock-error');
const btnEl = document.querySelector<HTMLButtonElement>('#unlock-submit');
const lockAgainBtn = document.querySelector<HTMLButtonElement>('#relock-btn');
const proseCard = document.getElementById('protected-prose');
const proseInner = proseCard?.querySelector<HTMLElement>('.article-prose');

const seriesSlug = payloadEl?.dataset.series ?? '';
const SESSION_KEY = seriesSlug ? 'btth-unlock:series:' + seriesSlug : 'btth-unlock:' + location.pathname;

function applyDecrypted(data: DecryptedArticle) {
  if (!proseCard || !proseInner || !gateEl) return;

  const titleEl = document.getElementById('article-title');
  const subtitleEl = document.getElementById('article-subtitle');
  if (titleEl) titleEl.textContent = data.title;
  if (subtitleEl) {
    subtitleEl.textContent = data.subtitle;
    subtitleEl.hidden = !data.subtitle;
  }
  document.title = `${data.title} | 坂田探花 · 专辑志`;

  const breadcrumbSeriesLink = document.getElementById('breadcrumb-series-link');
  const breadcrumbOrder = document.getElementById('breadcrumb-order');
  const seriesBadgeEl = document.getElementById('article-series-badge');
  const difficultyEl = document.getElementById('article-difficulty');
  if (breadcrumbSeriesLink && data.seriesTitle) breadcrumbSeriesLink.textContent = data.seriesTitle;
  if (breadcrumbOrder && data.seriesOrder) breadcrumbOrder.textContent = `第 ${data.seriesOrder} 篇`;
  if (seriesBadgeEl && data.seriesBadge && data.seriesTitle) {
    seriesBadgeEl.textContent = `${data.seriesBadge} · ${data.seriesTitle}`;
  }
  if (difficultyEl && data.difficulty) difficultyEl.textContent = data.difficulty;

  const appliesEl = document.getElementById('protected-applies');
  const appliesText = document.getElementById('protected-applies-text');
  if (appliesEl && appliesText && data.appliesTo) {
    appliesText.textContent = `适用：${data.appliesTo}`;
    appliesEl.hidden = false;
  }

  const durationEl = document.getElementById('protected-duration');
  const durationText = document.getElementById('protected-duration-text');
  if (durationEl && durationText && data.estimatedDuration) {
    durationText.textContent = `操作耗时：${data.estimatedDuration}`;
    durationEl.hidden = false;
  }

  // Update footer album card & prev/next links
  const albumFooterTitle = document.getElementById('album-footer-title');
  const albumFooterMeta = document.getElementById('album-footer-meta');
  const albumToc = document.getElementById('protected-album-toc');
  const albumNav = document.getElementById('protected-album-nav');
  if (albumFooterTitle && data.seriesTitle) albumFooterTitle.textContent = data.seriesTitle;
  if (albumFooterMeta && data.seriesBadge && data.seriesPosts?.length) {
    albumFooterMeta.textContent = `${data.seriesBadge} · 共 ${data.seriesPosts.length} 篇实战指南`;
  }
  if (albumToc && data.seriesPosts && data.seriesPosts.length > 0) {
    albumToc.innerHTML = '';
    for (const item of data.seriesPosts) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = item.href;
      a.className = item.isCurrent
        ? 'flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors bg-[var(--accent-soft)] font-semibold text-[var(--accent)]'
        : 'flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]';

      const left = document.createElement('span');
      left.className = 'flex min-w-0 items-center gap-2.5';
      const num = document.createElement('span');
      num.className = 'font-mono text-xs tabular-nums';
      num.textContent = String(item.seriesOrder).padStart(2, '0');
      const text = document.createElement('span');
      text.className = 'truncate';
      text.textContent = item.title;
      left.append(num, text);
      a.append(left);

      if (item.isCurrent) {
        const badge = document.createElement('span');
        badge.className = 'shrink-0 rounded-full bg-[#0369a1] dark:bg-sky-700 px-2.5 py-0.5 text-[11px] font-medium text-white';
        badge.textContent = '当前阅读';
        a.append(badge);
      }

      li.append(a);
      albumToc.append(li);
    }
    albumToc.hidden = false;
  }

  if (albumNav && data.seriesPosts && data.seriesPosts.length > 1) {
    const idx = data.seriesPosts.findIndex((item) => item.isCurrent);
    const prev = idx > 0 ? data.seriesPosts[idx - 1] : null;
    const next = idx >= 0 && idx < data.seriesPosts.length - 1 ? data.seriesPosts[idx + 1] : null;
    albumNav.innerHTML = '';
    if (prev || next) {
      if (prev) {
        const a = document.createElement('a');
        a.href = prev.href;
        a.className = 'rounded-xl border border-[var(--border-subtle)] p-3.5 hover:border-[var(--accent)] transition-colors';
        const label = document.createElement('span');
        label.className = 'text-xs text-[var(--text-muted)]';
        label.textContent = '← 上一篇';
        const p = document.createElement('p');
        p.className = 'mt-1 text-sm font-semibold text-[var(--text-primary)]';
        p.textContent = prev.title;
        a.append(label, p);
        albumNav.append(a);
      } else {
        albumNav.append(document.createElement('div'));
      }
      if (next) {
        const a = document.createElement('a');
        a.href = next.href;
        a.className = 'rounded-xl border border-[var(--border-subtle)] p-3.5 text-right hover:border-[var(--accent)] transition-colors';
        const label = document.createElement('span');
        label.className = 'text-xs text-[var(--text-muted)]';
        label.textContent = '下一篇 →';
        const p = document.createElement('p');
        p.className = 'mt-1 text-sm font-semibold text-[var(--text-primary)]';
        p.textContent = next.title;
        a.append(label, p);
        albumNav.append(a);
      }
      albumNav.hidden = false;
    }
  }

  proseInner.innerHTML = data.html;
  gateEl.hidden = true;
  proseCard.hidden = false;
  if (lockAgainBtn) lockAgainBtn.hidden = false;

  // Populate mobile TOC, desktop TOC, and modal sections
  if (data.headings.length > 0) {
    const mobileToc = document.getElementById('mobile-toc');
    const mobileCount = document.getElementById('mobile-toc-count');
    const mobileList = document.getElementById('mobile-toc-list');
    if (mobileToc && mobileList) {
      if (mobileCount) mobileCount.textContent = `快速目录（共 ${data.headings.length} 节）`;
      mobileList.innerHTML = '';
      for (const h of data.headings) {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = `#${h.slug}`;
        a.dataset.tocLink = h.slug;
        a.className = 'block rounded-lg px-2.5 py-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent)]';
        a.textContent = h.text;
        li.append(a);
        mobileList.append(li);
      }
      mobileToc.hidden = false;
    }

    const desktopCard = document.getElementById('desktop-toc-card');
    const desktopList = document.getElementById('desktop-toc');
    if (desktopCard && desktopList) {
      desktopList.innerHTML = '';
      for (const h of data.headings) {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = `#${h.slug}`;
        a.dataset.tocLink = h.slug;
        a.className = 'block rounded-lg px-3 py-1.5 leading-snug text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]';
        a.textContent = h.text;
        li.append(a);
        desktopList.append(li);
      }
      desktopCard.hidden = false;
    }

    const sectionsModal = document.getElementById('sections');
    const openSectionsBtn = document.getElementById('open-sections');
    if (sectionsModal) {
      sectionsModal.querySelectorAll('a[data-toc-link]').forEach(n => n.remove());
      for (const h of data.headings) {
        const a = document.createElement('a');
        a.href = `#${h.slug}`;
        a.dataset.tocLink = h.slug;
        a.className = 'block rounded-lg px-2 py-3 text-sm';
        a.textContent = h.text;
        sectionsModal.append(a);
      }
      if (openSectionsBtn) openSectionsBtn.hidden = false;
    }
  }

  window.__btthInitClipboard?.();
  window.__btthInitLightbox?.();
  window.__btthInitReading?.();
}

if (payloadEl && formEl && inputEl) {
  const cipherBundle = payloadEl.dataset.payload?.trim() ?? payloadEl.textContent?.trim() ?? '';

  // Auto-unlock if passcode was remembered in current tab sessionStorage
  try {
    const savedKey = sessionStorage.getItem(SESSION_KEY);
    if (savedKey) {
      const data = decryptPayload<DecryptedArticle>(cipherBundle, savedKey);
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
        const data = decryptPayload<DecryptedArticle>(cipherBundle, code);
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
