declare global {
  interface Window {
    __btthInitLightbox?: () => void;
  }
}

const dialog = document.querySelector<HTMLDialogElement>('#image-lightbox');
const lbImg = document.querySelector<HTMLImageElement>('#lightbox-img');
const lbCaption = document.getElementById('lightbox-caption');
const lbClose = document.getElementById('lightbox-close');

function initLightbox() {
  document.querySelectorAll<HTMLElement>('.js-lightbox-trigger').forEach((trigger) => {
    if (trigger.dataset.lbBound === 'true') return;
    trigger.dataset.lbBound = 'true';
    trigger.addEventListener('click', () => {
      if (!dialog || !lbImg || !lbCaption) return;
      lbImg.src = trigger.getAttribute('data-src') || '';
      lbImg.alt = trigger.getAttribute('data-alt') || '';
      lbCaption.textContent = trigger.getAttribute('data-caption') || '';
      dialog.showModal();
    });
  });
}

if (lbClose && dialog) {
  lbClose.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
}

window.__btthInitLightbox = initLightbox;
initLightbox();
export {};
