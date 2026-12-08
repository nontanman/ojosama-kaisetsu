// src/ad-modal.ts
var AD_CONFIG = {
  modalEnabled: false,
  modalDelayMs: 5000,
  showPlaceholders: false
};
(() => {
  const AD_MODAL_CLOSE_TRANSITION_MS = 480;
  let adModalHasShown = false;
  let lastFocusedElement = null;
  function createAdModal() {
    const root = document.createElement("div");
    root.className = "ad-modal";
    root.setAttribute("hidden", "");
    root.innerHTML = [
      '<div class="ad-modal__backdrop" data-ad-modal-backdrop></div>',
      '<div class="ad-modal__panel" role="dialog" aria-modal="true" aria-label="広告">',
      '  <div class="ad-modal__head">',
      '    <span class="ad-modal__label">広告</span>',
      '    <button type="button" class="ad-modal__close" aria-label="広告を閉じる">×</button>',
      "  </div>",
      '  <div class="ad-modal__body" data-ad-modal-body>',
      "    <!-- 実広告のコード（AdSense等）はここに配置します -->",
      '    <p class="ad-modal__placeholder">こちらに広告が表示されますわ</p>',
      "  </div>",
      "</div>"
    ].join(`
`);
    const closeButton = root.querySelector(".ad-modal__close");
    if (closeButton === null) {
      throw new Error("ad-modal: close button not found");
    }
    return { root, closeButton };
  }
  function openAdModal(elements) {
    lastFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    elements.root.removeAttribute("hidden");
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        elements.root.classList.add("is-open");
        elements.closeButton.focus();
      });
    });
  }
  function closeAdModal(elements) {
    elements.root.classList.remove("is-open");
    elements.root.classList.add("is-closing");
    window.setTimeout(() => {
      elements.root.remove();
      if (lastFocusedElement !== null) {
        lastFocusedElement.focus();
      }
    }, AD_MODAL_CLOSE_TRANSITION_MS);
  }
  function initAdModal() {
    if (!AD_CONFIG.modalEnabled) {
      return;
    }
    if (adModalHasShown) {
      return;
    }
    const elements = createAdModal();
    document.body.appendChild(elements.root);
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    const onClose = () => {
      document.removeEventListener("keydown", onKeyDown);
      closeAdModal(elements);
    };
    elements.closeButton.addEventListener("click", onClose);
    const backdrop = elements.root.querySelector("[data-ad-modal-backdrop]");
    if (backdrop !== null) {
      backdrop.addEventListener("click", onClose);
    }
    window.setTimeout(() => {
      if (adModalHasShown) {
        return;
      }
      adModalHasShown = true;
      document.addEventListener("keydown", onKeyDown);
      openAdModal(elements);
    }, AD_CONFIG.modalDelayMs);
  }
  function initAdPlaceholders() {
    if (!AD_CONFIG.showPlaceholders) {
      document.documentElement.classList.add("ad-placeholders-hidden");
    }
  }
  initAdPlaceholders();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAdModal);
  } else {
    initAdModal();
  }
})();
