// jsdom has no modal dialogs, so AmberDialog's showModal() and close() only toggle `open` here.
// Mirrors the Hub's own frontend test setup.
//
// This file also loads for the node-environment backend tests, where there is no DOM at all —
// hence the guard.
if (typeof window !== 'undefined') {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
}
