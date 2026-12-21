import { CATEGORIES, MISSION } from './constants.js'
import {
  addDays,
  dayOfWeek,
  diffDays,
  formatShort,
  formatWeekLabel,
  formatMonth,
  isDateKey,
  isWeekendKey,
  monthKey,
  rangeKeys,
} from './dates.js'
import {
  MISSION_END,
  MISSION_START,
  dailyTargetHours,
  dailyTargetSeconds,
  elapsedMissionDays,
  isMissionDay,
  missionDayNumber,
  missionDays,
  missionPhase,
  missionWeekStart,
  daysRemaining,
} from './mission.js'

export function emptyDay() {
  return {
    date: null,
    sessions: [],
    leetcode: [],
    note: '',
    frozen: false,
  }
}

export function getDayRecord(state, key) {
  return state.days?.[key] ?? null
}

export function sessionSecondsForDay(day) {
  if (!day || !Array.isArray(day.sessions)) return 0
  return day.sessions.reduce((sum, s) => sum + (Number(s.durationSec) || 0), 0)
}

export function computeDayStats(state, key, today) {
  const day = getDayRecord(state, key)
  const sessions = Array.isArray(day?.sessions) ? day.sessions : []
  const problems = Array.isArray(day?.leetcode) ? day.leetcode : []
  const studySec = sessionSecondsForDay(day)
  const targetHours = dailyTargetHours(key)
  const targetSec = dailyTargetSeconds(key)
  const solvedProblems = problems.filter((p) => p.status === 'solved')
  const attemptedProblems = problems.filter((p) => p.status === 'attempted')
  // Future dates can never be treated as completed, even if a malformed file contains them.
  const isFuture = key > today
  const isPast = key < today
  const studyMet = !isFuture && studySec >= targetSec
  const leetcodeMet = !isFuture && solvedProblems.length >= MISSION.leetcodeDailyMin
  const complete = studyMet && leetcodeMet
  const studyRatio = targetSec > 0 ? Math.min(1, studySec / targetSec) : 0
  const lcRatio = Math.min(1, solvedProblems.length / MISSION.leetcodeDailyMin)
  const score = Math.round((studyRatio * 0.7 + lcRatio * 0.3) * 100)
  const difficulty = { Easy: 0, Medium: 0, Hard: 0 }
  solvedProblems.forEach((p) => {
    if (difficulty[p.difficulty] !== undefined) difficulty[p.difficulty] += 1
  })

  let status = 'future'
  if (!isFuture) {
    if (complete) status = 'complete'
    else if (isPast) status = 'missed'
    else status = 'active'
  }

  return {
    key,
    date: key,
    dayNumber: missionDayNumber(key),
    sessions,
    sessionCount: sessions.length,
    studySec,
    studyHours: studySec / 3600,
    targetHours,
    targetSec,
    remainingSec: Math.max(0, targetSec - studySec),
    extraSec: Math.max(0, studySec - targetSec),
    studyMet,
    problems,
    solvedProblems,
    attemptedProblems,
    solvedCount: solvedProblems.length,
    attemptedCount: attemptedProblems.length,
    difficulty,
    leetcodeMet,
    complete,
    score: isFuture ? 0 : score,
    tasksMet: (studyMet ? 1 : 0) + (leetcodeMet ? 1 : 0),
    isFuture,
    isPast,
    isToday: key === today,
    frozen: day?.frozen === true,
    status,
  }
}

export function buildDayStatsMap(state, today) {
  const map = new Map()
  elapsedMissionDays(today).forEach((key) => {
    map.set(key, computeDayStats(state, key, today))
  })
  return map
}

function streakInfo(keys, predicate, anchor) {
  if (!keys.length) return { current: 0, longest: 0, anchorMet: false }
  const keySet = new Set(keys)
  const anchorMet = keySet.has(anchor) ? Boolean(predicate(anchor)) : false

  let cursor = anchorMet ? anchor : addDays(anchor, -1)
  let current = 0
  while (keySet.has(cursor) && predicate(cursor)) {
    current += 1
    cursor = addDays(cursor, -1)
  }

  let longest = 0
  let run = 0
  keys.forEach((key) => {
    if (predicate(key)) {
      run += 1
      if (run > longest) longest = run
    } else {
      run = 0
    }
  })

  return { current, longest, anchorMet }
}

export function computeStreaks(state, today) {
  const phase = missionPhase(today)
  if (phase === 'upcoming') {
    return {
      study: { current: 0, longest: 0, anchorMet: false },
      leetcode: { current: 0, longest: 0, anchorMet: false },
    }
  }
  const anchor = phase === 'ended' ? MISSION_END : today
  const keys = elapsedMissionDays(anchor)
  const map = new Map(keys.map((key) => [key, computeDayStats(state, key, anchor)]))
  // A grace day protects the streak without pretending the work was done.
  const predicateFor = (field) => (key) => {
    const day = map.get(key)
    return Boolean(day?.frozen) || Boolean(day?.[field])
  }

  return {
    study: streakInfo(keys, predicateFor('studyMet'), anchor),
    leetcode: streakInfo(keys, predicateFor('leetcodeMet'), anchor),
  }
}

export function computeWeekReview(state, today) {
  const phase = missionPhase(today)
  const anchor = phase === 'ended' ? MISSION_END : today
  const start = missionWeekStart(anchor)
  const end = addDays(start, 6)
  const keys =
    phase === 'upcoming'
      ? []
      : rangeKeys(start, end).filter((key) => isMissionDay(key) && key <= anchor)
  const stats = keys.map((key) => computeDayStats(state, key, today))
  const solved = stats.flatMap((s) => s.solvedProblems)
  const problems = stats.flatMap((s) => s.problems)

  const topicMap = new Map()
  problems.forEach((p) => {
    const topic = (p.topic || '').trim() || 'Untagged'
    const entry = topicMap.get(topic) || { topic, solved: 0, attempted: 0, mistakes: 0 }
    if (p.status === 'solved') entry.solved += 1
    else entry.attempted += 1
    if (p.mistake && p.mistake.trim()) entry.mistakes += 1
    topicMap.set(topic, entry)
  })
  const topics = [...topicMap.values()].sort(
    (a, b) => b.solved - a.solved || b.attempted - a.attempted || a.topic.localeCompare(b.topic),
  )
  const topTopic = topics.find((t) => t.solved > 0) ?? null
  const attention =
    topics
      .filter((t) => t.mistakes > 0 || t.attempted > 0)
      .sort(
        (a, b) =>
          b.mistakes * 2 + b.attempted - (a.mistakes * 2 + a.attempted) || a.solved - b.solved,
      )[0] ?? null

  const difficulty = { Easy: 0, Medium: 0, Hard: 0 }
  solved.forEach((p) => {
    if (difficulty[p.difficulty] !== undefined) difficulty[p.difficulty] += 1
  })

  return {
    start,
    end,
    keys,
    elapsed: keys.length,
    hours: Number((stats.reduce((sum, s) => sum + s.studySec, 0) / 3600).toFixed(1)),
    plannedHours: Number(stats.reduce((sum, s) => sum + s.targetHours, 0).toFixed(1)),
    completeDays: stats.filter((s) => s.complete).length,
    solvedCount: solved.length,
    attemptedCount: problems.length - solved.length,
    mistakeCount: problems.filter((p) => p.mistake && p.mistake.trim()).length,
    difficulty,
    topTopic,
    attention,
    isSunday: phase !== 'upcoming' && dayOfWeek(anchor) === 0,
    note: state.meta?.weeklyNotes?.[start] || '',
  }
}

export function computeWeeklyConsistency(state, today) {
  const phase = missionPhase(today)
  if (phase === 'upcoming') {
    return { complete: 0, elapsed: 0, percent: 0 }
  }
  const anchor = phase === 'ended' ? MISSION_END : today
  const start = missionWeekStart(anchor)
  const keys = rangeKeys(start, addDays(start, 6)).filter(
    (key) => isMissionDay(key) && key <= anchor,
  )
  if (!keys.length) return { complete: 0, elapsed: 0, percent: 0 }
  const complete = keys.filter((key) => computeDayStats(state, key, anchor).complete).length
  return { complete, elapsed: keys.length, percent: Math.round((complete / keys.length) * 100) }
}

export function computeRevisionQueue(state, today) {
  const items = []
  elapsedMissionDays(today).forEach((key) => {
    const day = state.days?.[key]
    if (!day || !Array.isArray(day.leetcode)) return
    day.leetcode.forEach((problem) => {
      const hasNote =
        typeof problem.mistake === 'string' && problem.mistake.trim().length > 0
      if (problem.starred !== true && !hasNote) return
      items.push({
        dateKey: key,
        problem,
        hasNote,
        starred: problem.starred === true,
      })
    })
  })

  items.sort((a, b) => {
    const ar = a.problem.revisedOn || ''
    const br = b.problem.revisedOn || ''
    if (!ar !== !br) return ar ? 1 : -1
    if (ar !== br) return ar < br ? -1 : 1
    if (a.starred !== b.starred) return a.starred ? -1 : 1
    if (a.dateKey !== b.dateKey) return a.dateKey < b.dateKey ? -1 : 1
    return (a.problem.createdAt ?? 0) - (b.problem.createdAt ?? 0)
  })

  return {
    items,
    total: items.length,
    revisedToday: items.filter((item) => item.problem.revisedOn === today).length,
    starred: items.filter((item) => item.starred).length,
    withNotes: items.filter((item) => item.hasNote).length,
  }
}

export function computeTopicMastery(state, today) {
  const byTopic = new Map()
  elapsedMissionDays(today).forEach((key) => {
    const day = state.days?.[key]
    if (!day || !Array.isArray(day.leetcode)) return
    day.leetcode.forEach((problem) => {
      const topic = (problem.topic || '').trim() || 'Untagged'
      const entry = byTopic.get(topic) || {
        topic,
        solved: 0,
        attempted: 0,
        mistakes: 0,
        total: 0,
        lastPracticed: null,
      }
      if (problem.status === 'solved') entry.solved += 1
      else entry.attempted += 1
      if (problem.mistake && problem.mistake.trim()) entry.mistakes += 1
      entry.total += 1
      const practicedOn = isDateKey(problem.dateSolved) ? problem.dateSolved : key
      if (!entry.lastPracticed || practicedOn > entry.lastPracticed) {
        entry.lastPracticed = practicedOn
      }
      byTopic.set(topic, entry)
    })
  })

  return [...byTopic.values()]
    .map((entry) => ({ ...entry, score: entry.solved - entry.attempted - entry.mistakes }))
    .sort(
      (a, b) =>
        a.score - b.score ||
        a.solved - b.solved ||
        b.mistakes - a.mistakes ||
        a.topic.localeCompare(b.topic),
    )
}

export function computeMissionSummary(state, today) {
  const phase = missionPhase(today)
  const anchor = phase === 'ended' ? MISSION_END : today
  const keys = elapsedMissionDays(today)
  const stats = keys.map((key) => computeDayStats(state, key, today))
  const statsMap = new Map(stats.map((s) => [s.key, s]))
  const streaks = computeStreaks(state, today)
  const weekly = computeWeeklyConsistency(state, today)

  const actualSeconds = stats.reduce((sum, s) => sum + s.studySec, 0)
  const plannedToDate = stats.reduce((sum, s) => sum + s.targetSec, 0)
  const yesterdayKeys = stats.filter((s) => s.key < anchor)
  const plannedThroughYesterday = yesterdayKeys.reduce((sum, s) => sum + s.targetSec, 0)
  const actualThroughYesterday = yesterdayKeys.reduce((sum, s) => sum + s.studySec, 0)
  const deficitSeconds = plannedThroughYesterday - actualThroughYesterday
  let pace = 'on-pace'
  if (deficitSeconds > 300) pace = 'behind'
  else if (deficitSeconds < -300) pace = 'ahead'

  const solvedProblems = stats.flatMap((s) => s.solvedProblems)
  const difficulty = { Easy: 0, Medium: 0, Hard: 0 }
  solvedProblems.forEach((p) => {
    if (difficulty[p.difficulty] !== undefined) difficulty[p.difficulty] += 1
  })

  const pastStats = stats.filter((s) => s.isPast)
  const todayStats = phase === 'active' ? statsMap.get(today) ?? computeDayStats(state, today, today) : null
  const fullDays = stats.filter((s) => s.complete).length
  const studyDaysMet = stats.filter((s) => s.studyMet).length
  const sessionCount = stats.reduce((sum, s) => sum + s.sessionCount, 0)
  const actualHours = actualSeconds / 3600
  const dayNumber = missionDayNumber(today)
  const remaining = daysRemaining(today)
  const elapsedDays = keys.length

  const bestStat = stats.reduce(
    (best, s) => (s.studySec > (best?.studySec ?? 0) ? s : best),
    null,
  )
  const bestPriorStat = stats
    .filter((s) => s.key < anchor)
    .reduce((best, s) => (s.studySec > (best?.studySec ?? 0) ? s : best), null)
  const weekGroups = new Map()
  stats.forEach((s) => {
    const start = missionWeekStart(s.key)
    const group = weekGroups.get(start) || []
    group.push(s)
    weekGroups.set(start, group)
  })
  const perfectWeeks = [...weekGroups.values()].filter(
    (group) => group.length === 7 && group.every((s) => s.complete),
  ).length
  const weekendFullDays = stats.filter((s) => isWeekendKey(s.key) && s.complete).length

  return {
    phase,
    anchor,
    dayNumber,
    elapsedDays,
    daysRemaining: remaining,
    daysCompleted: fullDays,
    fullDays,
    studyDaysMet,
    sessionCount,
    plannedHoursTotal: MISSION.plannedHours,
    actualSeconds,
    actualHours,
    plannedToDateHours: plannedToDate / 3600,
    plannedThroughYesterdayHours: plannedThroughYesterday / 3600,
    actualThroughYesterdayHours: actualThroughYesterday / 3600,
    deficitHours: Math.max(0, deficitSeconds) / 3600,
    surplusHours: Math.max(0, -deficitSeconds) / 3600,
    pace,
    overallPercent: Math.min(100, (actualHours / MISSION.plannedHours) * 100),
    rawOverallPercent: (actualHours / MISSION.plannedHours) * 100,
    missedStudyDays: pastStats.filter((s) => !s.studyMet).length,
    missedLeetcodeDays: pastStats.filter((s) => !s.leetcodeMet).length,
    missedFullDays: pastStats.filter((s) => !s.complete).length,
    solvedTotal: solvedProblems.length,
    attemptedTotal: stats.reduce((sum, s) => sum + s.attemptedCount, 0),
    difficulty,
    bestDaySeconds: bestStat?.studySec ?? 0,
    bestDayKey: bestStat?.key ?? null,
    bestPriorDaySeconds: bestPriorStat?.studySec ?? 0,
    perfectWeeks,
    weekendFullDays,
    stats,
    statsMap,
    streaks,
    weekly,
    todayStats,
  }
}

export function getDailySeries(state, today, count = 14) {
  const phase = missionPhase(today)
  if (phase === 'upcoming') return []
  const anchor = phase === 'ended' ? MISSION_END : today
  const startCandidate = addDays(anchor, -(count - 1))
  const start = startCandidate < MISSION_START ? MISSION_START : startCandidate
  return rangeKeys(start, anchor).map((key) => {
    const s = computeDayStats(state, key, today)
    return {
      key,
      label: formatShort(key),
      hours: Number((s.studySec / 3600).toFixed(2)),
      target: s.targetHours,
      solved: s.solvedCount,
      complete: s.complete,
    }
  })
}

export function getWeekBuckets(state, today, count = 8) {
  const phase = missionPhase(today)
  if (phase === 'upcoming') return []
  const anchor = phase === 'ended' ? MISSION_END : today
  const currentStart = missionWeekStart(anchor)
  const buckets = []
  for (let i = count - 1; i >= 0; i -= 1) {
    const start = addDays(currentStart, -7 * i)
    if (start < MISSION_START) continue
    const keys = rangeKeys(start, addDays(start, 6)).filter(isMissionDay)
    if (!keys.length) continue
    const stats = keys.map((key) => computeDayStats(state, key, today))
    const solved = stats.flatMap((s) => s.solvedProblems)
    buckets.push({
      start,
      label: formatWeekLabel(start),
      shortLabel: formatShort(start),
      hours: Number((stats.reduce((sum, s) => sum + s.studySec, 0) / 3600).toFixed(2)),
      planned: Number(stats.reduce((sum, s) => sum + s.targetHours, 0).toFixed(1)),
      solved: solved.length,
      easy: solved.filter((p) => p.difficulty === 'Easy').length,
      medium: solved.filter((p) => p.difficulty === 'Medium').length,
      hard: solved.filter((p) => p.difficulty === 'Hard').length,
      fullDays: stats.filter((s) => s.complete).length,
      days: keys.length,
    })
  }
  return buckets
}

export function getMonthBuckets(state, today) {
  const phase = missionPhase(today)
  if (phase === 'upcoming') return []
  const anchor = phase === 'ended' ? MISSION_END : today
  const months = []
  let cursor = MISSION_START.slice(0, 7)
  const last = anchor.slice(0, 7)
  while (cursor <= last) {
    months.push(cursor)
    const [y, m] = cursor.split('-').map(Number)
    const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`
    cursor = next
  }
  return months.map((month) => {
    // Planned target is the full mission month, not just elapsed days.
    const keys = missionDays().filter((key) => key.startsWith(month))
    const stats = keys.map((key) => computeDayStats(state, key, today))
    const solved = stats.flatMap((s) => s.solvedProblems)
    return {
      month,
      label: formatMonth(month),
      hours: Number((stats.reduce((sum, s) => sum + s.studySec, 0) / 3600).toFixed(2)),
      planned: stats.reduce((sum, s) => sum + s.targetHours, 0),
      solved: solved.length,
      fullDays: stats.filter((s) => s.complete).length,
      days: keys.length,
    }
  })
}

export function getCategoryTotals(state, today) {
  const keys = elapsedMissionDays(today)
  const totals = new Map(CATEGORIES.map((c) => [c.id, 0]))
  keys.forEach((key) => {
    const day = getDayRecord(state, key)
    day?.sessions?.forEach((session) => {
      if (totals.has(session.category)) {
        totals.set(session.category, totals.get(session.category) + (Number(session.durationSec) || 0))
      }
    })
  })
  const grandTotal = [...totals.values()].reduce((a, b) => a + b, 0)
  return CATEGORIES.map((c) => {
    const seconds = totals.get(c.id) ?? 0
    return {
      id: c.id,
      label: c.label,
      color: c.color,
      seconds,
      hours: Number((seconds / 3600).toFixed(2)),
      percent: grandTotal > 0 ? Math.round((seconds / grandTotal) * 100) : 0,
    }
  })
}

export function getCumulativeSeries(state, today) {
  const keys = elapsedMissionDays(today)
  if (!keys.length) return []
  let planned = 0
  let actual = 0
  return keys.map((key) => {
    const s = computeDayStats(state, key, today)
    planned += s.targetHours
    actual += s.studySec / 3600
    return {
      key,
      label: formatShort(key),
      planned: Number(planned.toFixed(1)),
      actual: Number(actual.toFixed(1)),
    }
  })
}

export function getCalendarRangeForStats(today) {
  return {
    start: MISSION_START,
    end: missionPhase(today) === 'upcoming' ? MISSION_END : today < MISSION_END ? today : MISSION_END,
  }
}

export function getRecentActivity(state, today, limit = 6) {
  const items = []
  const keys = elapsedMissionDays(today).slice().reverse()
  for (const key of keys) {
    const day = getDayRecord(state, key)
    if (!day) continue
    day.sessions?.forEach((s) => {
      items.push({
        id: `s-${s.id}`,
        type: 'study',
        key,
        at: s.endedAt ?? s.createdAt ?? 0,
        title: `${s.category} session`,
        detail: `${Math.round((s.durationSec / 3600) * 10) / 10}h`,
      })
    })
    day.leetcode?.forEach((p) => {
      if (p.status === 'solved') {
        items.push({
          id: `lc-${p.id}`,
          type: 'leetcode',
          key,
          at: p.createdAt ?? 0,
          title: p.name,
          detail: `${p.difficulty} · ${p.topic || 'LeetCode'}`,
        })
      }
    })
    if (items.length >= limit * 2) break
  }
  return items.sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, limit)
}

export function isMissionDate(key) {
  return isMissionDay(key)
}

export function isValidLeetCodeUrl(value) {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false
    if (!['leetcode.com', 'www.leetcode.com'].includes(url.hostname)) return false
    return /^\/problems\/[^/]+/.test(url.pathname)
  } catch {
    return false
  }
}

export function problemSlugFromUrl(value) {
  try {
    const url = new URL(value)
    const match = url.pathname.match(/^\/problems\/([^/]+)/)
    return match ? match[1].toLowerCase() : ''
  } catch {
    return ''
  }
}

export function normalizeProblemName(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function problemIdentity(problem) {
  return problemSlugFromUrl(problem.url) || normalizeProblemName(problem.name)
}

export function findDuplicateProblem(day, candidate) {
  if (!day?.leetcode?.length) return null
  const slug = problemSlugFromUrl(candidate.url)
  const name = normalizeProblemName(candidate.name)
  return (
    day.leetcode.find((existing) => {
      const existingSlug = problemSlugFromUrl(existing.url)
      if (slug && existingSlug && slug === existingSlug) return true
      if (name && normalizeProblemName(existing.name) === name) return true
      return false
    }) ?? null
  )
}

export function nameFromLeetCodeUrl(value) {
  const slug = problemSlugFromUrl(value)
  if (!slug) return ''
  return slug
    .split('-')
    .map((word) => (word.length <= 2 ? word : word[0].toUpperCase() + word.slice(1)))
    .join(' ')
}

export function monthKeysFor(key) {
  return missionDays().filter((day) => monthKey(day) === monthKey(key))
}

export function daysBetweenLabel(fromKey, toKey) {
  const days = diffDays(fromKey, toKey)
  return `${days} day${Math.abs(days) === 1 ? '' : 's'}`
}

export { isDateKey }
