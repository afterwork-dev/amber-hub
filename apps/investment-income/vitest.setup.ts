// jsdom implements no ResizeObserver, no modal dialogs and no popover API, which the app's height
// measuring, AmberDialog and AmberMenu use. Mirrors the Hub's own frontend test setup.
//
// This file also loads for the node-environment backend tests, where there is no DOM at all —
// hence the guard.
if (typeof window !== 'undefined') {
  class ResizeObserverStub {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }

  globalThis.ResizeObserver ??= ResizeObserverStub

  // AmberDialog's showModal() and close() only toggle `open` here.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }

  // AmberMenu's showPopover() and hidePopover() only toggle a `data-popover-open` attribute here.
  HTMLElement.prototype.showPopover ??= function (this: HTMLElement) {
    this.setAttribute('data-popover-open', '')
  }
  HTMLElement.prototype.hidePopover ??= function (this: HTMLElement) {
    this.removeAttribute('data-popover-open')
  }
}
