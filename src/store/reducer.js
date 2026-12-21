import { ACHIEVEMENT_MAP } from '../lib/achievements.js'
import { CATEGORY_IDS } from '../lib/constants.js'
import { isDateKey } from '../lib/dates.js'
import { isMissionDay } from '../lib/mission.js'
import {
  emptyDay,
  findDuplicateProblem,
  isValidLeetCodeUrl,
} from '../lib/stats.js'
import { defaultState, mergeStates, normalizeState } from '../lib/storage.js'
import { uid } from '../lib/utils.js'

function withDay(state, key, updater) {
  const existing = state.days[key] ?? { ...emptyDay(), date: key }
  return {
    ...state,
    days: {
      ...state.days,
      [key]: updater(existing),
    },
  }
}

function normalizeDuration(value) {
  const n = Math.floor(Number(value))
  if (!Number.isFinite(n) || n < 1 || n > 86400) return null
  return n
}

export function reducer(state, action) {
  switch (action.type) {
    case 'ADD_SESSION': {
      const { dateKey, category, note, now, today } = action
      const durationSec = normalizeDuration(action.durationSec)
      if (!durationSec || !CATEGORY_IDS.includes(category)) return state
      if (!isMissionDay(dateKey) || dateKey > today) return state
      const session = {
        id: uid(),
        category,
        durationSec,
        manual: true,
        startedAt: null,
        endedAt: null,
        createdAt: now,
        note: String(note || '').slice(0, 280),
      }
      return withDay(state, dateKey, (day) => ({
        ...day,
        sessions: [...day.sessions, session],
      }))
    }
    case 'UPDATE_SESSION': {
      const { dateKey, id, category, note, today } = action
      const durationSec = normalizeDuration(action.durationSec)
      if (!durationSec || !CATEGORY_IDS.includes(category)) return state
      if (!isMissionDay(dateKey) || dateKey > today) return state
      return withDay(state, dateKey, (day) => ({
        ...day,
        sessions: day.sessions.map((s) =>
          s.id === id
            ? { ...s, category, durationSec, manual: true, note: String(note || '').slice(0, 280) }
            : s,
        ),
      }))
    }
    case 'DELETE_SESSION': {
      const { dateKey, id } = action
      return withDay(state, dateKey, (day) => ({
        ...day,
        sessions: day.sessions.filter((s) => s.id !== id),
      }))
    }
    case 'RESTORE_SESSION': {
      const { dateKey, session } = action
      if (!isMissionDay(dateKey) || !session) return state
      if (!CATEGORY_IDS.includes(session.category)) return state
      const durationSec = normalizeDuration(session.durationSec)
      if (!durationSec) return state
      const day = state.days[dateKey] ?? { ...emptyDay(), date: dateKey }
      if (day.sessions.some((s) => s.id === session.id)) return state
      const entry = {
        ...session,
        durationSec,
        manual: true,
        note: String(session.note || '').slice(0, 280),
      }
      return withDay(state, dateKey, (d) => ({
        ...d,
        sessions: [...d.sessions, entry].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0)),
      }))
    }

    case 'ADD_PROBLEM': {
      const { dateKey, problem, now, today } = action
      if (!isMissionDay(dateKey) || dateKey > today) return state
      const name = String(problem?.name || '').trim().slice(0, 200)
      const url = String(problem?.url || '').trim()
      const topic = String(problem?.topic || '').trim().slice(0, 100)
      if (!name || !isValidLeetCodeUrl(url)) return state
      if (!['Easy', 'Medium', 'Hard'].includes(problem?.difficulty)) return state
      const status = problem?.status === 'solved' ? 'solved' : 'attempted'
      const existing = state.days[dateKey] ?? { ...emptyDay(), date: dateKey }
      if (findDuplicateProblem(existing, { name, url })) return state
      const entry = {
        id: uid(),
        name,
        url,
        difficulty: problem.difficulty,
        topic,
        status,
        starred: problem?.starred === true,
        mistake: String(problem?.mistake || '').slice(0, 500),
        dateSolved: dateKey,
        revisedOn: null,
        createdAt: now,
      }
      return withDay(state, dateKey, (day) => ({
        ...day,
        leetcode: [...day.leetcode, entry],
      }))
    }
    case 'UPDATE_PROBLEM': {
      const { dateKey, id, patch, today } = action
      if (!isMissionDay(dateKey) || dateKey > today) return state
      const day = state.days[dateKey]
      if (!day) return state
      const current = day.leetcode.find((p) => p.id === id)
      if (!current) return state
      const name = String(patch.name ?? current.name).trim().slice(0, 200)
      const url = String(patch.url ?? current.url).trim()
      const topic = String(patch.topic ?? current.topic).trim().slice(0, 100)
      const difficulty = patch.difficulty ?? current.difficulty
      const status =
        patch.status === 'solved'
          ? 'solved'
          : patch.status === 'attempted'
            ? 'attempted'
            : current.status
      const starred = patch.starred === undefined ? current.starred === true : patch.starred === true
      const mistake = String(patch.mistake ?? current.mistake ?? '').slice(0, 500)
      if (!name || !isValidLeetCodeUrl(url)) return state
      if (!['Easy', 'Medium', 'Hard'].includes(difficulty)) return state
      const duplicate = findDuplicateProblem(day, { name, url })
      if (duplicate && duplicate.id !== id) return state
      return withDay(state, dateKey, (d) => ({
        ...d,
        leetcode: d.leetcode.map((p) =>
          p.id === id ? { ...p, name, url, topic, difficulty, status, starred, mistake } : p,
        ),
      }))
    }
    case 'TOGGLE_PROBLEM_STAR': {
      const { dateKey, id, today } = action
      if (!isMissionDay(dateKey) || dateKey > today) return state
      return withDay(state, dateKey, (day) => ({
        ...day,
        leetcode: day.leetcode.map((p) =>
          p.id === id ? { ...p, starred: !(p.starred === true) } : p,
        ),
      }))
    }
    case 'TOGGLE_PROBLEM_STATUS': {
      const { dateKey, id, today } = action
      if (!isMissionDay(dateKey) || dateKey > today) return state
      return withDay(state, dateKey, (day) => ({
        ...day,
        leetcode: day.leetcode.map((p) =>
          p.id === id
            ? { ...p, status: p.status === 'solved' ? 'attempted' : 'solved' }
            : p,
        ),
      }))
    }
    case 'DELETE_PROBLEM': {
      const { dateKey, id } = action
      return withDay(state, dateKey, (day) => ({
        ...day,
        leetcode: day.leetcode.filter((p) => p.id !== id),
      }))
    }
    case 'SET_PROBLEM_REVISED': {
      const { dateKey, id, today } = action
      if (!isMissionDay(dateKey) || dateKey > today) return state
      const day = state.days[dateKey]
      if (!day || !day.leetcode.some((p) => p.id === id)) return state
      const revisedOn = action.revisedOn ?? null
      if (revisedOn !== null) {
        if (!isDateKey(revisedOn) || revisedOn > today) return state
      }
      const current = day.leetcode.find((p) => p.id === id)
      if ((current.revisedOn ?? null) === revisedOn) return state
      return withDay(state, dateKey, (d) => ({
        ...d,
        leetcode: d.leetcode.map((p) =>
          p.id === id ? { ...p, revisedOn } : p,
        ),
      }))
    }
    case 'RESTORE_PROBLEM': {
      const { dateKey, problem } = action
      if (!isMissionDay(dateKey) || !problem) return state
      const day = state.days[dateKey] ?? { ...emptyDay(), date: dateKey }
      if (day.leetcode.some((p) => p.id === problem.id)) return state
      if (findDuplicateProblem(day, problem)) return state
      return withDay(state, dateKey, (d) => ({
        ...d,
        leetcode: [...d.leetcode, problem],
      }))
    }

    case 'SET_GRACE_DAY': {
      const { dateKey, today } = action
      const frozen = action.frozen === true
      if (!isMissionDay(dateKey) || dateKey > today) return state
      const day = state.days[dateKey]
      if (!day && !frozen) return state
      if ((day?.frozen === true) === frozen) return state
      if (frozen) {
        const usedThisMonth = Object.entries(state.days).some(
          ([key, record]) =>
            key !== dateKey && key.slice(0, 7) === dateKey.slice(0, 7) && record.frozen === true,
        )
        if (usedThisMonth) return state
      }
      return withDay(state, dateKey, (d) => ({ ...d, frozen }))
    }
    case 'SET_WEEK_NOTE': {
      const { weekStart } = action
      if (!isMissionDay(weekStart)) return state
      const note = String(action.note || '').slice(0, 500)
      const weeklyNotes = { ...(state.meta?.weeklyNotes || {}) }
      if (note.trim()) weeklyNotes[weekStart] = note
      else delete weeklyNotes[weekStart]
      return { ...state, meta: { ...state.meta, weeklyNotes } }
    }
    case 'SET_DAY_PLAN': {
      const { dateKey } = action
      if (!isMissionDay(dateKey)) return state
      const plan = String(action.plan || '').slice(0, 300)
      const plans = { ...(state.meta?.plans || {}) }
      if (plan.trim()) plans[dateKey] = plan
      else delete plans[dateKey]
      return { ...state, meta: { ...state.meta, plans } }
    }
    case 'SET_SETTINGS':
      return {
        ...state,
        settings: { ...state.settings, ...(action.patch || {}) },
      }
    case 'MARK_REMINDER_FIRED': {
      const { date, time } = action
      const prev = state.settings.reminderFired
      const times = prev.date === date ? [...new Set([...prev.times, time])] : [time]
      return {
        ...state,
        settings: { ...state.settings, reminderFired: { date, times } },
      }
    }
    case 'ADD_ACHIEVEMENTS': {
      const achievements = { ...state.achievements }
      let changed = false
      action.ids.forEach((id) => {
        if (!achievements[id] && ACHIEVEMENT_MAP[id]) {
          achievements[id] = action.date
          changed = true
        }
      })
      return changed ? { ...state, achievements } : state
    }
    case 'IMPORT_DATA': {
      const imported = normalizeState(action.state)
      return {
        ...imported,
        meta: { ...imported.meta, lastSavedAt: new Date(action.now).toISOString() },
      }
    }
    case 'IMPORT_MERGE': {
      const merged = mergeStates(state, action.state)
      return {
        ...merged,
        meta: { ...merged.meta, lastSavedAt: new Date(action.now).toISOString() },
      }
    }
    case 'REPLACE_STATE':
      return normalizeState(action.state)
    case 'RESET_DATA':
      return defaultState()
    default:
      return state
  }
}
