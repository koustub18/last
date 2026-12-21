import { CATEGORY_IDS } from './constants.js'

const LAST_ENTRY_KEY = 'dsa-mission-tracker:last-entry'

/** Remembers the last category and duration so logging stays one or two taps. */
export function loadLastEntry() {
  try {
    const raw = localStorage.getItem(LAST_ENTRY_KEY)
    if (!raw) return { category: 'DSA', durationSec: null }
    const parsed = JSON.parse(raw)
    const category = CATEGORY_IDS.includes(parsed?.category) ? parsed.category : 'DSA'
    const durationSec = Number(parsed?.durationSec)
    return {
      category,
      durationSec:
        Number.isFinite(durationSec) && durationSec >= 60 && durationSec <= 86400
          ? Math.floor(durationSec)
          : null,
    }
  } catch {
    return { category: 'DSA', durationSec: null }
  }
}

export function saveLastEntry({ category, durationSec }) {
  try {
    if (!CATEGORY_IDS.includes(category)) return
    const safeDuration = Math.floor(Number(durationSec) || 0)
    if (safeDuration < 60 || safeDuration > 86400) return
    localStorage.setItem(LAST_ENTRY_KEY, JSON.stringify({ category, durationSec: safeDuration }))
  } catch {
    /* memory-only fallback is fine */
  }
}
