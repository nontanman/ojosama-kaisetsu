/**
 * お嬢様が解説しますわ — 広告モーダル制御スクリプト
 *
 * 役割:
 *   ページ表示から約5秒後に、画面上部からスライドインする
 *   広告モーダル（画面の約半分を覆う上部シート）を表示します。
 *   中身は現時点では広告プレースホルダです。実広告のコードは
 *   モーダル内の [data-ad-modal-body] の位置に後から差し込みます。
 *
 * 仕様:
 *   - 表示は1ページ表示につき1回だけ。閉じたら同じページ表示中は再表示しません。
 *   - 閉じ方: 閉じるボタン / 背景（オーバーレイ）クリック / Escapeキー。
 *   - 外部ライブラリ不使用。全体をIIFEに閉じ込めているため、
 *     将来の Google AdSense 公式スクリプトとも競合しません。
 *
 * ★ モーダルの有効/無効は AD_CONFIG.modalEnabled で切り替えます。
 *   現在は AdSense 審査への影響を避けるため false（無効）です。
 *   審査通過後に true へ変えて再コンパイルするだけで有効化できます。
 *
 * ビルド: bun build src/ad-modal.ts --outfile ad.js --target browser
 *         （tsc でもコンパイル可能な素の TypeScript です）
 */

interface AdConfig {
  /** 広告モーダルを表示するか（審査通過までは false） */
  modalEnabled: boolean;
  /** モーダルを表示するまでの遅延（ミリ秒） */
  modalDelayMs: number;
  /** 広告予約枠（プレースホルダ）の見た目を表示するか（当面は false）。
   *  プレースホルダは ad.css 側でデフォルト非表示になっており、
   *  true のときだけ ad.js が <html> に表示用クラスを付けて表示します。
   *  スロット要素はDOMに残るため、true に戻せばそのまま表示されます） */
  showPlaceholders: boolean;
}

/** ===== 広告まわりの設定（切り替えはここ1か所だけ） ===== */
const AD_CONFIG: AdConfig = {
  modalEnabled: false,
  modalDelayMs: 5000,
  showPlaceholders: false,
};

interface AdModalElements {
  root: HTMLDivElement;
  closeButton: HTMLButtonElement;
}

((): void => {
  const AD_MODAL_CLOSE_TRANSITION_MS: number = 480;

  /** このページ表示でモーダルを表示済みかどうか（再表示防止フラグ） */
  let adModalHasShown: boolean = false;
  /** 最後にフォーカスされていた要素（閉じたときにフォーカスを戻すため） */
  let lastFocusedElement: HTMLElement | null = null;

  function createAdModal(): AdModalElements {
    const root: HTMLDivElement = document.createElement("div");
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
      "</div>",
    ].join("\n");

    const closeButton = root.querySelector<HTMLButtonElement>(".ad-modal__close");
    if (closeButton === null) {
      throw new Error("ad-modal: close button not found");
    }
    return { root, closeButton };
  }

  function openAdModal(elements: AdModalElements): void {
    lastFocusedElement =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    elements.root.removeAttribute("hidden");
    // 次フレームでクラスを付けてスライドインのトランジションを効かせる
    requestAnimationFrame((): void => {
      requestAnimationFrame((): void => {
        elements.root.classList.add("is-open");
        elements.closeButton.focus();
      });
    });
  }

  function closeAdModal(elements: AdModalElements): void {
    elements.root.classList.remove("is-open");
    elements.root.classList.add("is-closing");
    window.setTimeout((): void => {
      elements.root.remove();
      if (lastFocusedElement !== null) {
        lastFocusedElement.focus();
      }
    }, AD_MODAL_CLOSE_TRANSITION_MS);
  }

  function initAdModal(): void {
    // 設定で無効化されている間は、モーダルのDOM自体を作りません
    if (!AD_CONFIG.modalEnabled) {
      return;
    }
    if (adModalHasShown) {
      return;
    }
    const elements: AdModalElements = createAdModal();
    document.body.appendChild(elements.root);

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    const onClose = (): void => {
      document.removeEventListener("keydown", onKeyDown);
      closeAdModal(elements);
    };

    elements.closeButton.addEventListener("click", onClose);
    const backdrop = elements.root.querySelector<HTMLElement>("[data-ad-modal-backdrop]");
    if (backdrop !== null) {
      backdrop.addEventListener("click", onClose);
    }

    window.setTimeout((): void => {
      if (adModalHasShown) {
        return;
      }
      adModalHasShown = true;
      document.addEventListener("keydown", onKeyDown);
      openAdModal(elements);
    }, AD_CONFIG.modalDelayMs);
  }

  function initAdPlaceholders(): void {
    // プレースホルダは ad.css 側でデフォルト非表示です。
    // 表示する場合のみ、<html> に表示用クラスを付けます
    // （false の間は何もしなくても隠れたままになります）
    if (AD_CONFIG.showPlaceholders) {
      document.documentElement.classList.add("ad-placeholders-shown");
    }
  }

  initAdPlaceholders();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAdModal);
  } else {
    initAdModal();
  }
})();
