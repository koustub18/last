let pending = false

/** Ask the Dashboard to open the quick-log dialog on its next mount. */
export function requestQuickLog() {
  pending = true
}

export function consumeQuickLog() {
  const value = pending
  pending = false
  return value
}
