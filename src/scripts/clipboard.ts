declare global {
  interface Window {
    __btthCopyText: (text: string) => Promise<boolean>;
    __btthInitClipboard?: () => void;
  }
}

window.__btthCopyText = async text => {
  if (window.isSecureContext && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch { /* Some embedded browsers only support legacy selection copying. */ }
  }
  const previous = document.activeElement;
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.style.cssText = 'position:fixed;opacity:0;top:0';
  document.body.append(field);
  try {
    field.select();
    if (!document.execCommand('copy')) throw new Error('Copy failed');
    return true;
  } finally {
    field.remove();
    if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
  }
};

const canonical = document.querySelector<HTMLLinkElement>('link[rel=canonical]')?.href
  ?? new URL(location.pathname, location.origin).href;

const native = document.querySelector<HTMLButtonElement>('#native-share');
const status = document.getElementById('share-status');
let hideMessage: number;
function feedback(text: string) {
  if (!status) return;
  clearTimeout(hideMessage);
  status.textContent = text;
  status.hidden = false;
  hideMessage = window.setTimeout(() => { status.hidden = true; }, 2000);
}

if (native && typeof navigator.share === 'function') {
  native.hidden = false;
  native.addEventListener('click', async () => {
    try { await navigator.share({ title: document.title, url: canonical }); }
    catch (error) {
      if (!(error instanceof Error && error.name === 'AbortError')) feedback('分享失败，请使用复制整篇链接');
    }
  });
}

function initClipboard() {
  document.querySelectorAll<HTMLButtonElement>('[data-copy-value], .js-share-btn').forEach(button => {
    if (button.dataset.copyBound === 'true') return;
    button.dataset.copyBound = 'true';
    const label = button.querySelector<HTMLElement>('[data-copy-label]') ?? button;
    const original = label.textContent;
    let timer: number;
    let version = 0;
    label.setAttribute('aria-live', 'polite');
    button.addEventListener('click', async () => {
      const attempt = ++version;
      clearTimeout(timer);
      const share = button.classList.contains('js-share-btn');
      try {
        await window.__btthCopyText(share ? canonical : button.dataset.copyValue!);
        if (attempt !== version) return;
        label.textContent = share ? '链接已复制' : '已复制';
      } catch {
        if (attempt !== version) return;
        if (share) window.prompt('请手动复制文章链接', canonical);
        label.textContent = '请手动复制';
      }
      timer = window.setTimeout(() => { label.textContent = original; }, 2000);
    });
  });

  const template = document.querySelector<HTMLTemplateElement>('#section-copy');
  if (template) {
    document.querySelectorAll<HTMLElement>('.article-prose h2[id]').forEach(heading => {
      if (heading.querySelector('.section-copy')) return;
      const button = template.content.firstElementChild!.cloneNode(true) as HTMLButtonElement;
      button.setAttribute('aria-label', '复制章节链接：' + heading.textContent);
      button.title = '复制章节链接';
      button.addEventListener('click', async () => {
        const url = new URL(canonical);
        url.hash = heading.id;
        try {
          await window.__btthCopyText(url.href);
          feedback('章节链接已复制');
        } catch { window.prompt('请手动复制章节链接', url.href); }
      });
      heading.append(button);
    });
  }
}

window.__btthInitClipboard = initClipboard;
initClipboard();
export {};
