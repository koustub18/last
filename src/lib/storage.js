import { ACHIEVEMENT_MAP } from './achievements.js'
import { CATEGORY_IDS, DIFFICULTY_IDS, STORAGE_KEY } from './constants.js'
import { isDateKey, isTimeKey } from './dates.js'
import { isMissionDay } from './mission.js'
import { emptyDay } from './stats.js'
import { uid } from './utils.js'

export const APP_ID = 'dsa-mission-tracker'
export const DATA_VERSION = 1

const isObj = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
const asString = (value, max = 500) =>
  typeof value === 'string' ? value.slice(0, max) : ''
const asNumber = (value, fallback = 0) => {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

export function defaultState() {
  const now = new Date().toISOString()
  return {
    version: DATA_VERSION,
    settings: {
      theme: 'dark',
      remindersEnabled: false,
      reminderTimes: ['09:00', '13:30', '20:00'],
      notificationsAsked: false,
      lastExportAt: null,
      reminderFired: { date: '', times: [] },
    },
    days: {},
    achievements: {},
    meta: {
      createdAt: now,
      lastSavedAt: now,
      weeklyNotes: {},
    },
  }
}

function normalizeSession(raw) {
  if (!isObj(raw)) return null
  const durationSec = Math.floor(asNumber(raw.durationSec, 0))
  if (durationSec < 1 || durationSec > 60 * 60 * 72) return null
  if (!CATEGORY_IDS.includes(raw.category)) return null
  return {
    id: asString(raw.id, 80) || uid(),
    category: raw.category,
    durationSec,
    manual: true,
    startedAt: Number.isFinite(Number(raw.startedAt)) ? Number(raw.startedAt) : null,
    endedAt: Number.isFinite(Number(raw.endedAt)) ? Number(raw.endedAt) : null,
    createdAt: Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : Date.now(),
    note: asString(raw.note, 280),
  }
}

function normalizeProblem(raw, key) {
  if (!isObj(raw)) return null
  const name = asString(raw.name, 200).trim()
  if (!name) return null
  if (!DIFFICULTY_IDS.includes(raw.difficulty)) return null
  const status = raw.status === 'solved' ? 'solved' : 'attempted'
  return {
    id: asString(raw.id, 80) || uid(),
    name,
    url: asString(raw.url, 500).trim(),
    difficulty: raw.difficulty,
    topic: asString(raw.topic, 100).trim(),
    status,
    starred: raw.starred === true,
    mistake: asString(raw.mistake, 500),
    dateSolved: isDateKey(raw.dateSolved) ? raw.dateSolved : key,
    createdAt: Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : Date.now(),
  }
}

function normalizeDay(raw, key) {
  const base = emptyDay()
  base.date = key
  if (!isObj(raw)) return base
  base.sessions = Array.isArray(raw.sessions)
    ? raw.sessions.map(normalizeSession).filter(Boolean)
    : []
  base.leetcode = Array.isArray(raw.leetcode)
    ? raw.leetcode.map((p) => normalizeProblem(p, key)).filter(Boolean)
    : []
  base.note = asString(raw.note, 500)
  base.frozen = raw.frozen === true
  return base
}

function normalizeSettings(raw) {
  const defaults = defaultState().settings
  const source = isObj(raw) ? raw : {}
  const times = Array.isArray(source.reminderTimes)
    ? [...new Set(source.reminderTimes.filter(isTimeKey))].sort().slice(0, 8)
    : defaults.reminderTimes
  const firedSource = isObj(source.reminderFired) ? source.reminderFired : {}
  const lastExportRaw = asString(source.lastExportAt, 40)
  const lastExportMs = Date.parse(lastExportRaw)

  return {
    theme: source.theme === 'light' ? 'light' : 'dark',
    remindersEnabled: source.remindersEnabled === true,
    reminderTimes: times.length ? times : defaults.reminderTimes,
    notificationsAsked: source.notificationsAsked === true,
    lastExportAt: Number.isFinite(lastExportMs) ? new Date(lastExportMs).toISOString() : null,
    reminderFired: {
      date: isDateKey(firedSource.date) ? firedSource.date : '',
      times: Array.isArray(firedSource.times)
        ? [...new Set(firedSource.times.filter(isTimeKey))]
        : [],
    },
  }
}

export function normalizeState(raw) {
  const defaults = defaultState()
  if (!isObj(raw)) return defaults
  const state = {
    version: DATA_VERSION,
    settings: normalizeSettings(raw.settings),
    days: {},
    achievements: {},
    meta: {
      createdAt: asString(raw.meta?.createdAt, 40) || defaults.meta.createdAt,
      lastSavedAt: asString(raw.meta?.lastSavedAt, 40) || defaults.meta.lastSavedAt,
      weeklyNotes: {},
    },
  }

  if (isObj(raw.meta?.weeklyNotes)) {
    for (const [key, note] of Object.entries(raw.meta.weeklyNotes)) {
      if (!isDateKey(key) || typeof note !== 'string' || !note.trim()) continue
      state.meta.weeklyNotes[key] = note.slice(0, 500)
    }
  }

  if (isObj(raw.days)) {
    for (const [key, day] of Object.entries(raw.days)) {
      if (!isMissionDay(key)) continue
      state.days[key] = normalizeDay(day, key)
    }
  }

  if (isObj(raw.achievements)) {
    for (const [id, date] of Object.entries(raw.achievements)) {
      if (ACHIEVEMENT_MAP[id] && isDateKey(date)) state.achievements[asString(id, 80)] = date
    }
  }

  return state
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw)
    return normalizeState(parsed)
  } catch (error) {
    console.error('Could not load saved data:', error)
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) localStorage.setItem(`${STORAGE_KEY}:corrupt:${Date.now()}`, raw)
    } catch {
      /* storage may be unavailable */
    }
    return defaultState()
  }
}

export function saveState(state) {
  try {
    const payload = {
      ...state,
      meta: { ...state.meta, lastSavedAt: new Date().toISOString() },
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    return { ok: true }
  } catch (error) {
    console.error('Could not save data:', error)
    return { ok: false, error }
  }
}

export function buildExport(state) {
  return {
    app: APP_ID,
    version: DATA_VERSION,
    exportedAt: new Date().toISOString(),
    data: state,
  }
}

export function exportFilename(now = new Date()) {
  const stamp = now.toISOString().slice(0, 10)
  return `dsa-mission-backup-${stamp}.json`
}

export function parseImport(text, today = null) {
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' }
  }
  if (!isObj(parsed)) return { ok: false, error: 'Backup must be a JSON object.' }
  const payload = isObj(parsed.data) ? parsed.data : parsed
  if (!isObj(payload.days)) {
    return { ok: false, error: 'Backup is missing daily records.' }
  }
  if (parsed.app && parsed.app !== APP_ID) {
    return { ok: false, error: 'This backup belongs to a different app.' }
  }
  if (Number(parsed.version) > DATA_VERSION) {
    return { ok: false, error: 'This backup was made by a newer app version.' }
  }
  const state = normalizeState(payload)

  // Never import records from the future: only dates up to the app's current day are accepted.
  if (isDateKey(today)) {
    for (const key of Object.keys(state.days)) {
      if (key > today) delete state.days[key]
    }
  }

  const dayCount = Object.keys(state.days).length
  const rawDayCount = Object.keys(payload.days || {}).length
  if (rawDayCount > 0 && dayCount === 0) {
    return { ok: false, error: 'No valid mission records were found in that file.' }
  }
  return { ok: true, state, dayCount }
}

