// App-wide signal: "checks or reviews changed", so e.g. the review-queue badge in the navbar can reload.
const NAME = 'fc:checks-changed'
export const emitChecksChanged = () => window.dispatchEvent(new Event(NAME))
export function onChecksChanged(cb: () => void): () => void {
  window.addEventListener(NAME, cb)
  return () => window.removeEventListener(NAME, cb)
}
