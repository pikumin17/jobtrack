import '@testing-library/jest-dom/vitest'

// jsdom にはモーダル表示 API がない。背面の inert 化とフォーカス移動はブラウザで確認する。
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
}
