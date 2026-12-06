class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

globalThis.ResizeObserver ??= ResizeObserverStub

window.visualViewport ??= {
  addEventListener: () => {},
  removeEventListener: () => {},
} as unknown as VisualViewport

// jsdom has no modal dialogs, so AmberDialog's showModal() and close() only toggle `open` here.
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute('open', '')
}
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute('open')
  this.dispatchEvent(new Event('close'))
}
