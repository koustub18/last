import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react'
import { ACHIEVEMENT_MAP, getUnlockedAchievements } from '../lib/achievements.js'
import { STORAGE_KEY } from '../lib/constants.js'
import { nowTimeKey, todayKey as realTodayKey } from '../lib/dates.js'
import { effectiveToday } from '../lib/mission.js'
import { computeMissionSummary } from '../lib/stats.js'
import { loadState, saveState } from '../lib/storage.js'
import { uid } from '../lib/utils.js'
import { reducer } from './reducer.js'

const AppContext = createContext(null)

function pendingTaskLabels(todayStats) {
  if (!todayStats || todayStats.isFuture) return []
  const pending = []
  if (!todayStats.studyMet) pending.push('study minimum')
  if (!todayStats.leetcodeMet) pending.push('LeetCode problem')
  return pending
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)
  const [realToday, setRealToday] = useState(() => realTodayKey())
  const [timeOfDay, setTimeOfDay] = useState(() => nowTimeKey())
  const [toasts, setToasts] = useState([])
  const [storageError, setStorageError] = useState(false)
  const toastTimers = useRef([])
  const reminderBusy = useRef(false)
  const achievementsInitialized = useRef(false)

  // Opens straight into mission day 1 before 1 Jan 2027; after that it uses the real date.
  const today = effectiveToday(realToday)
  const summary = useMemo(() => computeMissionSummary(state, today), [state, today])
  const phase = summary.phase

  const notify = useCallback((title, description = '', tone = 'info', options = {}) => {
    const id = uid()
    const toast = { id, title, description, tone }
    if (options.action) toast.action = options.action
    setToasts((current) => [...current.slice(-1), toast])
    const timer = setTimeout(() => {
      setToasts((current) => current.filter((t) => t.id !== id))
    }, options.duration ?? 4000)
    toastTimers.current.push(timer)
    return id
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((current) => current.filter((t) => t.id !== id))
  }, [])

  useEffect(
    () => () => {
      toastTimers.current.forEach(clearTimeout)
      toastTimers.current = []
    },
    [],
  )

  // Keep "today" current across midnight (Asia/Kolkata) without ticking the whole UI every second.
  useEffect(() => {
    const id = setInterval(() => {
      const next = realTodayKey()
      setRealToday((prev) => (prev === next ? prev : next))
      setTimeOfDay(nowTimeKey())
    }, 30000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', state.settings.theme !== 'light')
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', state.settings.theme === 'light' ? '#fafafa' : '#09090b')
  }, [state.settings.theme])

  // Persist every change. Nothing is stored only in memory.
  useEffect(() => {
    const result = saveState(state)
    setStorageError(!result.ok)
  }, [state])

  // Sync changes made in another tab.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return
      try {
        dispatch({ type: 'REPLACE_STATE', state: JSON.parse(event.newValue) })
      } catch {
        /* ignore malformed writes */
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Unlock achievements from real activity only.
  const unlocked = useMemo(() => getUnlockedAchievements(summary), [summary])
  const unlockedKey = unlocked.map((a) => a.id).join('|')
  useEffect(() => {
    const missing = unlocked.filter((a) => !state.achievements[a.id]).map((a) => a.id)
    if (!missing.length) {
      achievementsInitialized.current = true
      return
    }
    dispatch({ type: 'ADD_ACHIEVEMENTS', ids: missing, date: today })
    if (achievementsInitialized.current) {
      const latest = ACHIEVEMENT_MAP[missing[missing.length - 1]]
      if (latest) {
        notify(
          `Milestone: ${latest.title}`,
          missing.length > 1
            ? `${latest.description} (+${missing.length - 1} more)`
            : latest.description,
          'success',
        )
      }
    } else {
      achievementsInitialized.current = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlockedKey, state.achievements, today])

  // Reminder times (Asia/Kolkata). Only runs while this tab is open.
  const remindersEnabled = state.settings.remindersEnabled
  const reminderTimesKey = state.settings.reminderTimes.join(',')
  const firedKey = `${state.settings.reminderFired.date}:${state.settings.reminderFired.times.join(',')}`
  useEffect(() => {
    if (!remindersEnabled || summary.phase !== 'active') return undefined
    const check = () => {
      if (reminderBusy.current) return
      const time = nowTimeKey()
      if (!state.settings.reminderTimes.includes(time)) return
      const fired =
        state.settings.reminderFired.date === today ? state.settings.reminderFired.times : []
      if (fired.includes(time)) return
      reminderBusy.current = true
      dispatch({ type: 'MARK_REMINDER_FIRED', date: today, time })
      const pending = pendingTaskLabels(summary.todayStats)
      if (pending.length) {
        const streak = summary.streaks?.study?.current ?? 0
        const title =
          streak > 0
            ? `DSA Mission — ${streak}-day streak at risk`
            : 'DSA Mission — daily check-in'
        const body =
          streak > 0
            ? `Protect the streak. Still pending: ${pending.join(', ')}.`
            : `Still pending today: ${pending.join(', ')}.`
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          try {
            new Notification(title, { body, tag: `dsa-mission-${today}-${time}` })
          } catch {
            notify(title, body, 'warning')
          }
        } else {
          notify(title, body, 'warning')
        }
      }
      setTimeout(() => {
        reminderBusy.current = false
      }, 1500)
    }
    check()
    const id = setInterval(check, 20000)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remindersEnabled, reminderTimesKey, firedKey, today, summary, notify])

  const value = useMemo(
    () => ({
      state,
      dispatch,
      today,
      realToday,
      timeOfDay,
      phase,
      summary,
      toasts,
      notify,
      dismissToast,
      storageError,
    }),
    [state, today, realToday, timeOfDay, phase, summary, toasts, notify, dismissToast, storageError],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used inside AppProvider')
  return context
}
