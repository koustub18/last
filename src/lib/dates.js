import { TIMEZONE } from './constants.js'

const MS_PER_DAY = 86400000

const datePartsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

const longFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'UTC',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const mediumFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const shortFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
})

const monthFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'UTC',
  month: 'long',
  year: 'numeric',
})

const monthShortFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'UTC',
  month: 'short',
})

const timeFromMsFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

const weekdayShortFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'UTC',
  weekday: 'short',
})

const pad2 = (n) => String(n).padStart(2, '0')

/** Today's calendar date in Asia/Kolkata as YYYY-MM-DD. */
export function todayKey(now = new Date()) {
  const parts = datePartsFormatter.formatToParts(now)
  const get = (type) => parts.find((p) => p.type === type)?.value
  return `${get('year')}-${get('month')}-${get('day')}`
}

/** Current wall-clock time in Asia/Kolkata as HH:mm. */
export function nowTimeKey(now = new Date()) {
  return timeFormatter.format(now)
}

export function isDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  if (m < 1 || m > 12 || d < 1 || d > 31) return false
  const date = new Date(Date.UTC(y, m - 1, d))
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  )
}

export function keyToUTC(key) {
  const [y, m, d] = key.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

export function keyToDate(key) {
  return new Date(keyToUTC(key))
}

export function addDays(key, amount) {
  return dateFromUTC(keyToUTC(key) + amount * MS_PER_DAY)
}

function dateFromUTC(ms) {
  const date = new Date(ms)
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`
}

/** Shift a YYYY-MM month key by whole months. */
export function addMonths(month, amount) {
  const [year, monthNumber] = month.split('-').map(Number)
  const index = year * 12 + (monthNumber - 1) + amount
  return `${Math.floor(index / 12)}-${pad2((index % 12) + 1)}`
}

/**
 * Month cells in Monday-first weeks. Returns YYYY-MM-DD keys and null padding,
 * always a multiple of seven cells.
 */
export function monthGrid(month) {
  if (typeof month !== 'string' || !/^\d{4}-\d{2}$/.test(month)) return []
  const [year, monthNumber] = month.split('-').map(Number)
  if (monthNumber < 1 || monthNumber > 12) return []
  const first = `${month}-01`
  if (!isDateKey(first)) return []
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
  const offset = (dayOfWeek(first) + 6) % 7
  const cells = Array.from({ length: offset }, () => null)
  for (let day = 1; day <= daysInMonth; day += 1) cells.push(`${month}-${pad2(day)}`)
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

/** Number of days from `from` to `to` (positive if `to` is later). */
export function diffDays(from, to) {
  return Math.round((keyToUTC(to) - keyToUTC(from)) / MS_PER_DAY)
}

/** 0 = Sunday ... 6 = Saturday, computed without local-timezone drift. */
export function dayOfWeek(key) {
  return new Date(keyToUTC(key)).getUTCDay()
}

export function isWeekendKey(key) {
  const dow = dayOfWeek(key)
  return dow === 0 || dow === 6
}

export function weekStartKey(key) {
  const dow = dayOfWeek(key)
  const offset = (dow + 6) % 7 // Monday = 0
  return addDays(key, -offset)
}

export function weekEndKey(key) {
  return addDays(weekStartKey(key), 6)
}

export function monthKey(key) {
  return key.slice(0, 7)
}

export function monthStartKey(month) {
  return `${month}-01`
}

export function formatLong(key) {
  return longFormatter.format(keyToDate(key))
}

export function formatMedium(key) {
  return mediumFormatter.format(keyToDate(key))
}

export function formatShort(key) {
  return shortFormatter.format(keyToDate(key))
}

export function formatWeekdayShort(key) {
  return weekdayShortFormatter.format(keyToDate(key))
}

export function formatMonth(month) {
  return monthFormatter.format(keyToDate(`${month}-01`))
}

export function formatMonthShort(month) {
  return monthShortFormatter.format(keyToDate(`${month}-01`))
}

export function formatTimeFromMs(ms) {
  if (!Number.isFinite(Number(ms))) return ''
  return timeFromMsFormatter.format(new Date(Number(ms)))
}

export function formatWeekLabel(start) {
  return `${formatShort(start)} – ${formatShort(addDays(start, 6))}`
}

/** Human duration, e.g. "2h 05m" or "45m". Negative values clamp to zero. */
export function formatDuration(totalSeconds, { seconds = false } = {}) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0))
  if (safe === 0) return '0m'
  if (safe < 60) return `${safe}s`
  const h = Math.floor(safe / 3600)
  const m = Math.floor((safe % 3600) / 60)
  if (h === 0) return `${m}m`
  return `${h}h ${pad2(m)}m`
}

export function formatHoursDecimal(hours) {
  return `${(Number(hours) || 0).toFixed(1)}h`
}

export function isTimeKey(value) {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

export function timeKeyToMinutes(value) {
  if (!isTimeKey(value)) return 0
  const [h, m] = value.split(':').map(Number)
  return h * 60 + m
}

export function rangeKeys(start, end) {
  if (!isDateKey(start) || !isDateKey(end) || diffDays(start, end) < 0) return []
  const out = []
  const count = diffDays(start, end)
  for (let i = 0; i <= count; i += 1) out.push(addDays(start, i))
  return out
}
