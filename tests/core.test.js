import test from 'node:test'
import assert from 'node:assert/strict'
import {
  addDays,
  addMonths,
  dayOfWeek,
  diffDays,
  formatDuration,
  isDateKey,
  isWeekendKey,
  keyToUTC,
  monthGrid,
  nowTimeKey,
  todayKey,
  weekStartKey,
} from '../src/lib/dates.js'
import {
  currentWeekKeys,
  dailyTargetHours,
  daysRemaining,
  effectiveToday,
  elapsedMissionDays,
  isMissionDay,
  missionDayNumber,
  missionDays,
  missionPhase,
  missionWeekStart,
  plannedHoursForDays,
} from '../src/lib/mission.js'
import {
  buildDayStatsMap,
  computeDayStats,
  computeMissionSummary,
  computeRevisionQueue,
  computeStreaks,
  computeTopicMastery,
  computeWeekReview,
  findDuplicateProblem,
  getCategoryTotals,
  getMonthBuckets,
  getWeekBuckets,
  isValidLeetCodeUrl,
  nameFromLeetCodeUrl,
} from '../src/lib/stats.js'
import {
  defaultState,
  normalizeState,
  parseImport,
  buildExport,
  mergeStates,
} from '../src/lib/storage.js'
import { reducer } from '../src/store/reducer.js'
import { getUnlockedAchievements } from '../src/lib/achievements.js'
import { MISSION } from '../src/lib/constants.js'

const at = (iso) => new Date(iso)
const session = (hours, category = 'DSA', manual = true) => ({
  id: `s-${Math.random()}`,
  category,
  durationSec: Math.round(hours * 3600),
  manual,
  startedAt: null,
  endedAt: null,
  createdAt: Date.now(),
  note: '',
})
const problem = (name, difficulty = 'Easy', status = 'solved') => ({
  id: `p-${name}-${Math.random()}`,
  name,
  url: `https://leetcode.com/problems/${name.toLowerCase().replace(/\s+/g, '-')}/`,
  difficulty,
  topic: 'Arrays',
  status,
  dateSolved: '2027-01-01',
  createdAt: Date.now(),
  starred: false,
  mistake: '',
  revisedOn: null,
})
const makeDay = (key, { sessions = [], leetcode = [] } = {}) => ({
  date: key,
  sessions,
  leetcode,
  note: '',
})
const makeState = (days = {}, extras = {}) => {
  const state = defaultState()
  state.days = days
  return { ...state, ...extras }
}

test('Asia/Kolkata date boundaries are respected', () => {
  // 18:30 UTC = 00:00 IST next day
  assert.equal(todayKey(at('2026-12-31T18:29:59Z')), '2026-12-31')
  assert.equal(todayKey(at('2026-12-31T18:30:00Z')), '2027-01-01')
  assert.equal(todayKey(at('2027-06-10T18:29:00Z')), '2027-06-10')
  assert.equal(todayKey(at('2027-06-10T18:30:00Z')), '2027-06-11')
  assert.equal(nowTimeKey(at('2027-01-01T03:45:00Z')), '09:15')
  assert.equal(nowTimeKey(at('2027-01-01T18:30:00Z')), '00:00')
})

test('date helpers use timezone-free UTC date keys', () => {
  assert.equal(isDateKey('2027-02-29'), false)
  assert.equal(isDateKey('2028-02-29'), true)
  assert.equal(isDateKey('2027-13-01'), false)
  assert.equal(addDays('2027-01-01', 160), '2027-06-10')
  assert.equal(addDays('2027-01-01', -1), '2026-12-31')
  assert.equal(diffDays('2027-01-01', '2027-06-10'), 160)
  assert.equal(dayOfWeek('2027-01-01'), 5)
  assert.equal(dayOfWeek('2027-01-02'), 6)
  assert.equal(isWeekendKey('2027-01-01'), false)
  assert.equal(isWeekendKey('2027-01-02'), true)
  assert.equal(isWeekendKey('2027-01-03'), true)
  assert.equal(weekStartKey('2027-01-01'), '2026-12-28')
  assert.equal(weekStartKey('2027-01-03'), '2026-12-28')
  assert.equal(weekStartKey('2027-01-04'), '2027-01-04')
  assert.equal(formatDuration(0), '0m')
  assert.equal(formatDuration(59), '59s')
  assert.equal(formatDuration(3600), '1h 00m')
  assert.equal(formatDuration(5430), '1h 30m')
  assert.equal(formatDuration(600, { seconds: true }), '10m')
  assert.equal(keyToUTC('2027-01-01'), Date.UTC(2027, 0, 1))
})

test('mission totals and daily targets are exact', () => {
  const days = missionDays()
  assert.equal(days.length, 161)
  assert.equal(MISSION.plannedHours, 1380)
  assert.equal(plannedHoursForDays(days), 1380)
  assert.equal(days[0], '2027-01-01')
  assert.equal(days.at(-1), '2027-06-10')
  assert.equal(missionDayNumber('2026-12-31'), 0)
  assert.equal(missionDayNumber('2027-01-01'), 1)
  assert.equal(missionDayNumber('2027-06-10'), 161)
  assert.equal(missionDayNumber('2027-06-11'), 161)
  assert.equal(daysRemaining('2026-12-20'), 161)
  assert.equal(daysRemaining('2027-01-01'), 160)
  assert.equal(daysRemaining('2027-06-10'), 0)
  assert.equal(missionPhase('2026-12-20'), 'upcoming')
  assert.equal(missionPhase('2027-01-01'), 'active')
  assert.equal(missionPhase('2027-06-10'), 'active')
  assert.equal(missionPhase('2027-06-11'), 'ended')
  assert.equal(isMissionDay('2026-12-31'), false)
  assert.equal(isMissionDay('2027-01-01'), true)
  assert.equal(isMissionDay('2027-06-11'), false)
  assert.equal(elapsedMissionDays('2026-12-31').length, 0)
  assert.equal(elapsedMissionDays('2027-01-01').length, 1)
  assert.equal(elapsedMissionDays('2027-06-11').length, 161)
  // Weekday = 8h, weekend = 10h
  assert.equal(dailyTargetHours('2027-01-01'), 8)
  assert.equal(dailyTargetHours('2027-01-02'), 10)
  assert.equal(dailyTargetHours('2027-01-03'), 10)
  assert.equal(dailyTargetHours('2027-01-04'), 8)
  assert.equal(dailyTargetHours('2027-06-05'), 10)
  assert.equal(dailyTargetHours('2027-06-07'), 8)
})

test('study minimums are enforced, but extra time always counts', () => {
  const weekday = '2027-01-04'
  const weekend = '2027-01-09'
  const under = makeState({
    [weekday]: makeDay(weekday, { sessions: [session(7.99)] }),
    [weekend]: makeDay(weekend, { sessions: [session(9.99)] }),
  })
  assert.equal(computeDayStats(under, weekday, weekday).studyMet, false)
  assert.equal(computeDayStats(under, weekend, weekend).studyMet, false)

  const exact = makeState({
    [weekday]: makeDay(weekday, { sessions: [session(8)] }),
    [weekend]: makeDay(weekend, { sessions: [session(10)] }),
  })
  assert.equal(computeDayStats(exact, weekday, weekday).studyMet, true)
  assert.equal(computeDayStats(exact, weekend, weekend).studyMet, true)
  assert.equal(computeDayStats(exact, weekday, weekday).targetHours, 8)
  assert.equal(computeDayStats(exact, weekend, weekend).targetHours, 10)

  // 9h on a weekday or 12h on a weekend is fine and counts as met.
  const over = makeState({
    [weekday]: makeDay(weekday, { sessions: [session(4), session(5)] }),
    [weekend]: makeDay(weekend, { sessions: [session(12)] }),
  })
  const weekdayStats = computeDayStats(over, weekday, weekday)
  const weekendStats = computeDayStats(over, weekend, weekend)
  assert.equal(weekdayStats.studyMet, true)
  assert.equal(weekendStats.studyMet, true)
  assert.equal(weekdayStats.remainingSec, 0)
  assert.equal(weekendStats.remainingSec, 0)
  assert.equal(weekdayStats.extraSec, 3600)
  assert.equal(weekendStats.extraSec, 2 * 3600)
})

test('a day is complete only with full study and a solved LeetCode problem', () => {
  const key = '2027-01-04'
  const studyOnly = makeState({ [key]: makeDay(key, { sessions: [session(8)] }) })
  assert.equal(computeDayStats(studyOnly, key, key).complete, false)

  const attempted = makeState({
    [key]: makeDay(key, {
      sessions: [session(8)],
      leetcode: [problem('Two Sum', 'Easy', 'attempted')],
    }),
  })
  assert.equal(computeDayStats(attempted, key, key).leetcodeMet, false)
  assert.equal(computeDayStats(attempted, key, key).complete, false)

  const solvedOnly = makeState({ [key]: makeDay(key, { leetcode: [problem('Two Sum')] }) })
  assert.equal(computeDayStats(solvedOnly, key, key).studyMet, false)
  assert.equal(computeDayStats(solvedOnly, key, key).complete, false)

  const full = makeState({
    [key]: makeDay(key, {
      sessions: [session(8)],
      leetcode: [problem('Two Sum')],
    }),
  })
  const stats = computeDayStats(full, key, key)
  assert.equal(stats.complete, true)
  assert.equal(stats.score, 100)
  assert.equal(stats.tasksMet, 2)
})

test('future days can never be complete', () => {
  const today = '2027-01-04'
  const future = '2027-01-05'
  const state = makeState({
    [future]: makeDay(future, {
      sessions: [session(9)],
      leetcode: [problem('Future Problem')],
    }),
  })
  const stats = computeDayStats(state, future, today)
  assert.equal(stats.isFuture, true)
  assert.equal(stats.studyMet, false)
  assert.equal(stats.leetcodeMet, false)
  assert.equal(stats.complete, false)
  assert.equal(stats.score, 0)
})

test('streaks count consecutive days and keep an honest longest streak', () => {
  const days = {}
  const keys = ['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-05']
  keys.slice(0, 4).forEach((key) => {
    days[key] = makeDay(key, { sessions: [session(12)] })
  })
  const state = makeState(days)
  // Today is incomplete: current streak counts through yesterday.
  const streaks = computeStreaks(state, '2027-01-05')
  assert.equal(streaks.study.current, 4)
  assert.equal(streaks.study.longest, 4)
  assert.equal(streaks.study.anchorMet, false)

  // Complete today too.
  days['2027-01-05'] = makeDay('2027-01-05', { sessions: [session(8)] })
  const streaks2 = computeStreaks(makeState(days), '2027-01-05')
  assert.equal(streaks2.study.current, 5)
  assert.equal(streaks2.study.longest, 5)

  // A missed day in the middle does not erase the longest streak.
  delete days['2027-01-03']
  const streaks3 = computeStreaks(makeState(days), '2027-01-05')
  assert.equal(streaks3.study.current, 2)
  assert.equal(streaks3.study.longest, 2)
})

test('LeetCode streak ignores attempted problems', () => {
  const days = {
    '2027-01-01': makeDay('2027-01-01', { leetcode: [problem('A')] }),
    '2027-01-02': makeDay('2027-01-02', { leetcode: [problem('B', 'Medium', 'attempted')] }),
    '2027-01-03': makeDay('2027-01-03', { leetcode: [problem('C')] }),
  }
  const streaks = computeStreaks(makeState(days), '2027-01-03')
  assert.equal(streaks.leetcode.current, 1)
  assert.equal(streaks.leetcode.longest, 1)
  assert.equal(computeDayStats(makeState(days), '2027-01-02', '2027-01-03').solvedCount, 0)
})

test('the app opens on mission day 1 before the official start', () => {
  assert.equal(effectiveToday('2026-12-19'), '2027-01-01')
  assert.equal(effectiveToday('2026-12-31'), '2027-01-01')
  assert.equal(effectiveToday('2027-01-01'), '2027-01-01')
  assert.equal(effectiveToday('2027-03-15'), '2027-03-15')
  assert.equal(effectiveToday('2027-06-11'), '2027-06-11')
})

test('legacy GitHub data cannot complete a day or affect progress', () => {
  const key = '2027-01-04'
  const legacyDay = {
    ...makeDay(key, { sessions: [session(4)] }),
    github: { confirmed: true, confirmedAt: Date.now(), note: '', checklist: {} },
  }
  const stats = computeDayStats(makeState({ [key]: legacyDay }), key, key)
  assert.equal(stats.studyMet, false)
  assert.equal(stats.leetcodeMet, false)
  assert.equal(stats.complete, false)
  assert.equal('github' in stats, false)
  assert.equal('githubMet' in stats, false)
})

test('mission summary reports missed days honestly and tracks pace', () => {
  const today = '2027-01-05'
  const state = makeState({
    '2027-01-01': makeDay('2027-01-01', {
      sessions: [session(8)],
      leetcode: [problem('A')],
    }),
    '2027-01-02': makeDay('2027-01-02', {
      sessions: [session(10)],
      leetcode: [problem('B')],
    }),
    '2027-01-03': makeDay('2027-01-03', { sessions: [session(2)] }),
  })
  const summary = computeMissionSummary(state, today)
  assert.equal(summary.phase, 'active')
  assert.equal(summary.dayNumber, 5)
  assert.equal(summary.daysRemaining, 156)
  assert.equal(summary.elapsedDays, 5)
  assert.equal(summary.daysCompleted, 2)
  assert.equal(summary.missedStudyDays, 2) // Jan 4 and Jan 5 are past/today? Today is not past.
  assert.equal(summary.missedFullDays, 2) // Jan 3 and Jan 4
  assert.equal(summary.actualHours, 20)
  assert.equal(summary.streaks.study.longest, 2)
  assert.equal(summary.todayStats.key, today)
  assert.equal(summary.pace, 'behind')
  // Mission week 1 (Jan 1–7) has 5 elapsed days; Jan 1 and Jan 2 are complete.
  assert.equal(summary.weekly.elapsed, 5)
  assert.equal(summary.weekly.complete, 2)
  assert.equal(summary.weekly.percent, 40)
})

test('weekly and monthly buckets aggregate only real data', () => {
  const state = makeState({
    '2027-01-01': makeDay('2027-01-01', {
      sessions: [session(4, 'DSA'), session(4, 'Technical Skill')],
      leetcode: [problem('A', 'Easy'), problem('B', 'Hard')],
    }),
    '2027-01-04': makeDay('2027-01-04', { sessions: [session(3, 'DSA')] }),
  })
  // Mission weeks start on Day 1: Jan 1–7 is one 60h week.
  assert.equal(missionWeekStart('2027-01-01'), '2027-01-01')
  assert.equal(missionWeekStart('2027-01-07'), '2027-01-01')
  assert.equal(missionWeekStart('2027-01-08'), '2027-01-08')
  assert.equal(missionWeekStart('2027-06-10'), '2027-06-04')
  assert.equal(plannedHoursForDays(currentWeekKeys('2027-01-05')), 60)
  assert.equal(plannedHoursForDays(currentWeekKeys('2027-01-08')), 60)

  const weeks = getWeekBuckets(state, '2027-01-05', 8)
  assert.equal(weeks.length, 1)
  assert.equal(weeks[0].hours, 11)
  assert.equal(weeks[0].planned, 60)
  assert.equal(weeks[0].solved, 2)
  assert.equal(weeks[0].easy, 1)
  assert.equal(weeks[0].hard, 1)

  const nextWeek = getWeekBuckets(state, '2027-01-08', 8)
  assert.equal(nextWeek.length, 2)
  assert.equal(nextWeek[0].hours, 11)
  assert.equal(nextWeek[1].hours, 0)
  assert.equal(nextWeek[1].planned, 60)

  const months = getMonthBuckets(state, '2027-01-05')
  assert.equal(months.length, 1)
  assert.equal(months[0].hours, 11)
  // Full January 2027: 21 weekdays × 8h + 10 weekend days × 10h = 268h.
  assert.equal(months[0].planned, 268)
  assert.equal(months[0].days, 31)

  const categories = getCategoryTotals(state, '2027-01-05')
  assert.equal(categories.find((c) => c.id === 'DSA').hours, 7)
  assert.equal(categories.find((c) => c.id === 'Technical Skill').hours, 4)
  assert.equal(categories.reduce((sum, c) => sum + c.percent, 0), 100)
})

test('duplicate LeetCode entries are prevented per day', () => {
  const key = '2027-01-04'
  const day = makeDay(key, { leetcode: [problem('Two Sum')] })
  assert.ok(findDuplicateProblem(day, { name: 'two sum', url: '' }))
  assert.ok(
    findDuplicateProblem(day, {
      name: 'Different label',
      url: 'https://leetcode.com/problems/two-sum/description/',
    }),
  )
  assert.equal(
    findDuplicateProblem(day, {
      name: 'Add Two Numbers',
      url: 'https://leetcode.com/problems/add-two-numbers/',
    }),
    null,
  )
  assert.equal(isValidLeetCodeUrl('https://leetcode.com/problems/two-sum/'), true)
  assert.equal(isValidLeetCodeUrl('https://example.com/problems/two-sum/'), false)
  assert.equal(isValidLeetCodeUrl('not a url'), false)
  assert.equal(nameFromLeetCodeUrl('https://leetcode.com/problems/add-two-numbers/'), 'Add Two Numbers')
})

test('legacy timer state is dropped and study is logged manually', () => {
  const state = defaultState()
  assert.equal('timer' in state, false)
  const t0 = Date.UTC(2027, 0, 4, 3, 0, 0) // 08:30 IST
  // Old timer actions are ignored.
  assert.equal(
    reducer(state, { type: 'START_TIMER', now: t0, dateKey: '2027-01-04', category: 'DSA' }),
    state,
  )
  // Legacy saved timer data is dropped on load.
  const legacy = normalizeState(
    makeState(
      {},
      {
        timer: {
          status: 'running',
          category: 'DSA',
          accumulatedSec: 120,
          startedAt: t0,
          sessionDate: '2027-01-04',
        },
      },
    ),
  )
  assert.equal('timer' in legacy, false)

  // Manual study entry records hours and what was studied.
  const logged = reducer(state, {
    type: 'ADD_SESSION',
    dateKey: '2027-01-04',
    category: 'DSA',
    durationSec: 3600,
    note: 'Sliding window',
    now: t0,
    today: '2027-01-04',
  })
  const entry = logged.days['2027-01-04'].sessions[0]
  assert.equal(entry.manual, true)
  assert.equal(entry.durationSec, 3600)
  assert.equal(entry.note, 'Sliding window')
})

test('manual entries, edits and deletes are recorded against the right date', () => {
  let state = defaultState()
  const now = Date.UTC(2027, 0, 4, 12, 0, 0)
  state = reducer(state, {
    type: 'ADD_SESSION',
    dateKey: '2027-01-04',
    category: 'Communication',
    durationSec: 1800,
    note: 'Mock interview',
    now,
    today: '2027-01-05',
  })
  assert.equal(state.days['2027-01-04'].sessions[0].manual, true)
  const id = state.days['2027-01-04'].sessions[0].id
  state = reducer(state, {
    type: 'UPDATE_SESSION',
    dateKey: '2027-01-04',
    id,
    category: 'Core CS / Revision',
    durationSec: 3600,
    note: 'Fixed',
    today: '2027-01-05',
  })
  assert.equal(state.days['2027-01-04'].sessions[0].durationSec, 3600)
  assert.equal(state.days['2027-01-04'].sessions[0].category, 'Core CS / Revision')

  // Future dates are rejected.
  const before = state
  state = reducer(state, {
    type: 'ADD_SESSION',
    dateKey: '2027-01-06',
    category: 'DSA',
    durationSec: 3600,
    now,
    today: '2027-01-05',
  })
  assert.equal(state, before)

  const removedSession = state.days['2027-01-04'].sessions[0]
  state = reducer(state, { type: 'DELETE_SESSION', dateKey: '2027-01-04', id })
  assert.equal(state.days['2027-01-04'].sessions.length, 0)
  state = reducer(state, { type: 'RESTORE_SESSION', dateKey: '2027-01-04', session: removedSession })
  assert.equal(state.days['2027-01-04'].sessions.length, 1)
  assert.equal(state.days['2027-01-04'].sessions[0].id, id)
  assert.equal(state.days['2027-01-04'].sessions[0].durationSec, 3600)
  // Restoring an already-present record is a no-op.
  assert.equal(
    reducer(state, { type: 'RESTORE_SESSION', dateKey: '2027-01-04', session: removedSession }),
    state,
  )
})

test('problems can be added, edited, toggled and de-duplicated through the reducer', () => {
  let state = defaultState()
  const now = Date.UTC(2027, 0, 4, 12, 0, 0)
  const entry = {
    name: 'Two Sum',
    url: 'https://leetcode.com/problems/two-sum/',
    difficulty: 'Easy',
    topic: 'Hash Map',
    status: 'solved',
    starred: true,
    mistake: 'Used brute force first; needed hint for hash map complement.',
  }
  state = reducer(state, { type: 'ADD_PROBLEM', dateKey: '2027-01-04', problem: entry, now, today: '2027-01-04' })
  assert.equal(state.days['2027-01-04'].leetcode.length, 1)
  assert.equal(state.days['2027-01-04'].leetcode[0].starred, true)
  assert.equal(
    state.days['2027-01-04'].leetcode[0].mistake,
    'Used brute force first; needed hint for hash map complement.',
  )
  const dupState = reducer(state, { type: 'ADD_PROBLEM', dateKey: '2027-01-04', problem: entry, now, today: '2027-01-04' })
  assert.equal(dupState, state)
  const id = state.days['2027-01-04'].leetcode[0].id
  state = reducer(state, { type: 'TOGGLE_PROBLEM_STATUS', dateKey: '2027-01-04', id, today: '2027-01-04' })
  assert.equal(state.days['2027-01-04'].leetcode[0].status, 'attempted')
  state = reducer(state, {
    type: 'UPDATE_PROBLEM',
    dateKey: '2027-01-04',
    id,
    patch: { topic: 'Array', status: 'solved', mistake: 'Forgot duplicate edge case.' },
    today: '2027-01-04',
  })
  assert.equal(state.days['2027-01-04'].leetcode[0].topic, 'Array')
  assert.equal(state.days['2027-01-04'].leetcode[0].status, 'solved')
  assert.equal(state.days['2027-01-04'].leetcode[0].mistake, 'Forgot duplicate edge case.')
  assert.equal(state.days['2027-01-04'].leetcode[0].starred, true)
  state = reducer(state, {
    type: 'TOGGLE_PROBLEM_STAR',
    dateKey: '2027-01-04',
    id,
    today: '2027-01-04',
  })
  assert.equal(state.days['2027-01-04'].leetcode[0].starred, false)
  const removedProblem = state.days['2027-01-04'].leetcode[0]
  state = reducer(state, { type: 'DELETE_PROBLEM', dateKey: '2027-01-04', id })
  assert.equal(state.days['2027-01-04'].leetcode.length, 0)
  state = reducer(state, {
    type: 'RESTORE_PROBLEM',
    dateKey: '2027-01-04',
    problem: removedProblem,
  })
  assert.equal(state.days['2027-01-04'].leetcode.length, 1)
  assert.equal(state.days['2027-01-04'].leetcode[0].id, id)
  assert.equal(state.days['2027-01-04'].leetcode[0].mistake, 'Forgot duplicate edge case.')
})

test('removed GitHub actions are ignored by the reducer', () => {
  const state = makeState({
    '2027-01-04': makeDay('2027-01-04', { sessions: [session(8)] }),
  })
  const now = Date.UTC(2027, 0, 4, 12, 0, 0)
  assert.equal(
    reducer(state, {
      type: 'SET_GITHUB_CHECKLIST',
      dateKey: '2027-01-04',
      field: 'pushed',
      value: true,
      today: '2027-01-04',
    }),
    state,
  )
  assert.equal(
    reducer(state, {
      type: 'CONFIRM_GITHUB',
      dateKey: '2027-01-04',
      note: 'Meaningful commit',
      now,
      today: '2027-01-04',
    }),
    state,
  )
  assert.equal(
    reducer(state, { type: 'UNCONFIRM_GITHUB', dateKey: '2027-01-04' }),
    state,
  )
  assert.equal('github' in state.days['2027-01-04'], false)
})

test('achievements unlock from real thresholds only', () => {
  const state = makeState({
    '2027-01-01': makeDay('2027-01-01', {
      sessions: [session(8)],
      leetcode: [problem('A')],
    }),
  })
  const summary = computeMissionSummary(state, '2027-01-01')
  const ids = getUnlockedAchievements(summary).map((a) => a.id)
  assert.ok(ids.includes('first-session'))
  assert.ok(ids.includes('first-full-day'))
  assert.ok(!ids.includes('problems-25'))
  assert.ok(!ids.includes('mission-complete'))
})

test('storage normalization drops invalid data but preserves valid records', () => {
  const legacyDay = {
    ...makeDay('2027-01-04', {
      sessions: [session(2), { category: 'Hacking', durationSec: 9999 }],
      leetcode: [
        { ...problem('Valid'), starred: true, mistake: 'Watch the boundary case.' },
        { name: '', difficulty: 'Easy' },
      ],
    }),
    github: { confirmed: true, confirmedAt: Date.now(), note: 'old', checklist: { pushed: true } },
  }
  const state = makeState(
    {
      '2027-01-04': legacyDay,
      '2027-01-05': makeDay('2027-01-05'),
      '2027-06-11': makeDay('2027-06-11'),
    },
    {
      verifiedContributions: { '2027-01-04': 2, '2026-12-01': 5 },
      achievements: {
        'first-session': '2027-01-04',
        'github-streak-7': '2027-01-04',
      },
    },
  )
  const normalized = normalizeState(state)
  assert.ok(normalized.days['2027-01-04'])
  assert.equal(normalized.days['2027-01-04'].sessions.length, 1)
  assert.equal(normalized.days['2027-01-04'].leetcode.length, 1)
  assert.equal(normalized.days['2027-01-04'].leetcode[0].starred, true)
  assert.equal(normalized.days['2027-01-04'].leetcode[0].mistake, 'Watch the boundary case.')
  assert.equal(normalized.days['2027-06-11'], undefined)
  // Removed legacy GitHub data is dropped while real study and LeetCode records stay.
  assert.equal('github' in normalized.days['2027-01-04'], false)
  assert.equal('githubUsername' in normalized.settings, false)
  assert.equal(normalized.verifiedContributions, undefined)
  assert.equal(normalized.timer, undefined)
  assert.equal(normalized.achievements['github-streak-7'], undefined)
  assert.equal(normalized.achievements['first-session'], '2027-01-04')
})

test('export and import round-trip records and settings', () => {
  const state = makeState(
    {
      '2027-01-04': {
        ...makeDay('2027-01-04', {
          sessions: [session(8)],
          leetcode: [problem('Two Sum')],
        }),
        github: { confirmed: true, confirmedAt: Date.now(), note: '', checklist: {} },
      },
    },
    { settings: { ...defaultState().settings, githubUsername: 'octocat', githubVerify: true, dateOverride: '2027-01-04' } },
  )
  const exported = JSON.stringify(buildExport(state))
  const result = parseImport(exported, '2027-01-05')
  assert.equal(result.ok, true)
  assert.equal(result.dayCount, 1)
  assert.equal(result.state.days['2027-01-04'].sessions[0].durationSec, 28800)
  assert.equal('github' in result.state.days['2027-01-04'], false)
  assert.equal(result.state.settings.githubUsername, undefined)
  assert.equal(result.state.settings.githubVerify, undefined)
  assert.equal(result.state.settings.dateOverride, undefined)

  assert.equal(parseImport('{bad json', '2027-01-05').ok, false)
  assert.equal(parseImport(JSON.stringify({ app: 'other', data: { days: {} } }), '2027-01-05').ok, false)
})

test('importing future-only records is rejected rather than faked', () => {
  const state = makeState({ '2027-01-10': makeDay('2027-01-10', { sessions: [session(8)] }) })
  const result = parseImport(JSON.stringify(buildExport(state)), '2027-01-05')
  assert.equal(result.ok, false)
})

test('day stats map only includes elapsed mission days', () => {
  const state = makeState({
    '2027-01-01': makeDay('2027-01-01', { sessions: [session(8)] }),
    '2027-01-04': makeDay('2027-01-04', { sessions: [session(8)] }),
  })
  const map = buildDayStatsMap(state, '2027-01-04')
  assert.equal(map.size, 4)
  assert.equal(map.has('2027-01-05'), false)
  assert.equal(map.has('2027-01-01'), true)
})

test('grace day protects the streak without faking a complete day', () => {
  const state = makeState({
    '2027-01-01': makeDay('2027-01-01', {
      sessions: [session(8)],
      leetcode: [problem('A')],
    }),
    '2027-01-02': makeDay('2027-01-02', {
      sessions: [session(10)],
      leetcode: [problem('B')],
    }),
  })
  assert.equal(computeStreaks(state, '2027-01-03').study.current, 2)

  const frozen = reducer(state, {
    type: 'SET_GRACE_DAY',
    dateKey: '2027-01-03',
    frozen: true,
    today: '2027-01-03',
  })
  const stats = computeDayStats(frozen, '2027-01-03', '2027-01-03')
  assert.equal(stats.frozen, true)
  assert.equal(stats.complete, false)
  assert.equal(stats.studyMet, false)
  const streaks = computeStreaks(frozen, '2027-01-03')
  assert.equal(streaks.study.current, 3)
  assert.equal(streaks.leetcode.current, 3)

  // One grace day per calendar month.
  assert.equal(
    reducer(frozen, {
      type: 'SET_GRACE_DAY',
      dateKey: '2027-01-04',
      frozen: true,
      today: '2027-01-04',
    }),
    frozen,
  )
  const nextMonth = reducer(frozen, {
    type: 'SET_GRACE_DAY',
    dateKey: '2027-02-01',
    frozen: true,
    today: '2027-02-01',
  })
  assert.equal(nextMonth.days['2027-02-01'].frozen, true)

  // Removing it restores the honest streak.
  const removed = reducer(frozen, {
    type: 'SET_GRACE_DAY',
    dateKey: '2027-01-03',
    frozen: false,
    today: '2027-01-03',
  })
  assert.equal(computeStreaks(removed, '2027-01-03').study.current, 2)
})

test('weekly review aggregates the week and stores a reflection', () => {
  const hardMistake = { ...problem('A', 'Hard'), topic: 'Graphs', mistake: 'Missed BFS edge' }
  const attempted = { ...problem('B', 'Medium', 'attempted'), topic: 'DP' }
  const state = makeState({
    '2027-01-01': makeDay('2027-01-01', {
      sessions: [session(8)],
      leetcode: [hardMistake, attempted],
    }),
    '2027-01-03': makeDay('2027-01-03', {
      sessions: [session(10)],
      leetcode: [problem('C', 'Easy')],
    }),
  })
  const review = computeWeekReview(state, '2027-01-03')
  assert.equal(review.start, '2027-01-01')
  assert.equal(review.elapsed, 3)
  assert.equal(review.hours, 18)
  assert.equal(review.plannedHours, 28)
  assert.equal(review.completeDays, 2)
  assert.equal(review.solvedCount, 2)
  assert.equal(review.attemptedCount, 1)
  assert.equal(review.mistakeCount, 1)
  assert.equal(review.difficulty.Hard, 1)
  assert.equal(review.topTopic.topic, 'Arrays')
  assert.equal(review.attention.topic, 'Graphs')
  assert.equal(review.isSunday, true)

  const saved = reducer(state, {
    type: 'SET_WEEK_NOTE',
    weekStart: '2027-01-01',
    note: 'Slow mornings.',
  })
  assert.equal(saved.meta.weeklyNotes['2027-01-01'], 'Slow mornings.')
  assert.equal(computeWeekReview(saved, '2027-01-03').note, 'Slow mornings.')

  const summary = computeMissionSummary(state, '2027-01-03')
  assert.equal(summary.bestDaySeconds, 10 * 3600)
  assert.equal(summary.bestDayKey, '2027-01-03')
  assert.equal(summary.bestPriorDaySeconds, 8 * 3600)
})

test('weekly milestones unlock for a full week, weekends, and Hard problems', () => {
  const days = {}
  for (const key of missionDays().slice(0, 7)) {
    const hours = isWeekendKey(key) ? 10 : 8
    days[key] = makeDay(key, {
      sessions: [session(hours)],
      leetcode: [problem(`P-${key}`, key === '2027-01-04' ? 'Hard' : 'Easy')],
    })
  }
  const summary = computeMissionSummary(makeState(days), '2027-01-07')
  assert.equal(summary.perfectWeeks, 1)
  assert.equal(summary.weekendFullDays, 2)
  const ids = getUnlockedAchievements(summary).map((a) => a.id)
  assert.ok(ids.includes('first-hard'))
  assert.ok(ids.includes('weekend-complete'))
  assert.ok(ids.includes('perfect-week'))
})

test('grace days and weekly notes survive normalization and export', () => {
  const state = makeState({
    '2027-01-04': { ...makeDay('2027-01-04'), frozen: true },
  })
  state.meta.weeklyNotes = { '2027-01-01': 'Slow mornings.', bad: 'ignored' }
  const normalized = normalizeState(state)
  assert.equal(normalized.days['2027-01-04'].frozen, true)
  assert.equal(normalized.meta.weeklyNotes['2027-01-01'], 'Slow mornings.')
  assert.equal(normalized.meta.weeklyNotes.bad, undefined)

  const imported = parseImport(JSON.stringify(buildExport(normalized)), '2027-01-05')
  assert.equal(imported.ok, true)
  assert.equal(imported.state.days['2027-01-04'].frozen, true)
  assert.equal(imported.state.meta.weeklyNotes['2027-01-01'], 'Slow mornings.')
})

test('calendar helpers build Monday-first month grids across mission months', () => {
  assert.equal(addMonths('2027-01', -1), '2026-12')
  assert.equal(addMonths('2027-12', 1), '2028-01')
  const january = monthGrid('2027-01')
  assert.equal(january.length, 35)
  assert.equal(january.slice(0, 4).every((cell) => cell === null), true)
  assert.equal(january[4], '2027-01-01')
  assert.equal(january.at(-1), '2027-01-31')
  const february = monthGrid('2027-02')
  assert.equal(february.length, 28)
  assert.equal(february[0], '2027-02-01')
  assert.deepEqual(monthGrid('2027-13'), [])
  assert.deepEqual(monthGrid('not-a-month'), [])
})

test('revision queue surfaces starred and mistake-note problems oldest first', () => {
  const oldStar = { ...problem('Old star'), starred: true, createdAt: 300 }
  const oldNote = { ...problem('Old note'), mistake: 'Forgot base case', topic: 'DP', createdAt: 100 }
  const newNote = { ...problem('New note'), mistake: 'Off by one', topic: 'Graphs', createdAt: 200 }
  const plain = { ...problem('Plain'), createdAt: 1 }
  const state = makeState({
    '2027-01-01': makeDay('2027-01-01', { leetcode: [oldStar, plain] }),
    '2027-01-02': makeDay('2027-01-02', { leetcode: [oldNote, newNote] }),
  })
  const queue = computeRevisionQueue(state, '2027-01-05')
  assert.equal(queue.total, 3)
  assert.equal(queue.starred, 1)
  assert.equal(queue.withNotes, 2)
  assert.deepEqual(
    queue.items.map((item) => item.problem.name),
    ['Old star', 'Old note', 'New note'],
  )

  const revised = reducer(state, {
    type: 'SET_PROBLEM_REVISED',
    dateKey: '2027-01-01',
    id: oldStar.id,
    revisedOn: '2027-01-05',
    today: '2027-01-05',
  })
  const after = computeRevisionQueue(revised, '2027-01-05')
  assert.equal(after.revisedToday, 1)
  assert.equal(after.items.at(-1).problem.name, 'Old star')
  // Future revision dates are rejected.
  assert.equal(
    reducer(state, {
      type: 'SET_PROBLEM_REVISED',
      dateKey: '2027-01-01',
      id: oldStar.id,
      revisedOn: '2027-01-06',
      today: '2027-01-05',
    }),
    state,
  )
  const normalized = normalizeState(revised)
  assert.equal(normalized.days['2027-01-01'].leetcode[0].revisedOn, '2027-01-05')
})

test('topic mastery sorts weakest topics first from real attempts and mistakes', () => {
  const state = makeState({
    '2027-01-01': makeDay('2027-01-01', {
      leetcode: [
        { ...problem('Arrays solved'), topic: 'Arrays', status: 'solved' },
        { ...problem('Arrays attempted'), topic: 'Arrays', status: 'attempted', mistake: 'Edge case' },
        { ...problem('DP solved'), topic: 'DP', status: 'solved' },
      ],
    }),
    '2027-01-03': makeDay('2027-01-03', {
      leetcode: [
        { ...problem('Graphs solved'), topic: 'Graphs', status: 'solved', dateSolved: '2027-01-03' },
        { ...problem('Graphs attempt 1'), topic: 'Graphs', status: 'attempted', dateSolved: '2027-01-03' },
        { ...problem('Graphs attempt 2'), topic: 'Graphs', status: 'attempted', mistake: 'BFS order' },
        { ...problem('Untagged solved'), topic: '' },
      ],
    }),
  })
  const mastery = computeTopicMastery(state, '2027-01-05')
  assert.deepEqual(
    mastery.map((entry) => entry.topic),
    ['Graphs', 'Arrays', 'DP', 'Untagged'],
  )
  const graphs = mastery[0]
  assert.equal(graphs.solved, 1)
  assert.equal(graphs.attempted, 2)
  assert.equal(graphs.mistakes, 1)
  assert.equal(graphs.score, -2)
  assert.equal(graphs.lastPracticed, '2027-01-03')
  const arrays = mastery[1]
  assert.equal(arrays.solved, 1)
  assert.equal(arrays.mistakes, 1)
  assert.equal(arrays.score, -1)
})

test('day plans store one plan per date and validate mission dates', () => {
  const empty = defaultState()
  const planned = reducer(empty, {
    type: 'SET_DAY_PLAN',
    dateKey: '2027-01-01',
    plan: 'Graphs BFS/DFS + 2 medium problems',
  })
  assert.equal(planned.meta.plans['2027-01-01'], 'Graphs BFS/DFS + 2 medium problems')
  assert.equal(
    reducer(planned, { type: 'SET_DAY_PLAN', dateKey: '2027-12-01', plan: 'Outside mission' }),
    planned,
  )
  const cleared = reducer(planned, { type: 'SET_DAY_PLAN', dateKey: '2027-01-01', plan: '   ' })
  assert.equal(cleared.meta.plans['2027-01-01'], undefined)

  const raw = {
    ...planned,
    meta: { ...planned.meta, plans: { '2027-01-01': 'Valid plan', 'bad-key': 'Ignored' } },
  }
  const normalized = normalizeState(raw)
  assert.equal(normalized.meta.plans['2027-01-01'], 'Valid plan')
  assert.equal(normalized.meta.plans['bad-key'], undefined)
  const imported = parseImport(JSON.stringify(buildExport(normalized)), '2027-01-05')
  assert.equal(imported.ok, true)
  assert.equal(imported.state.meta.plans['2027-01-01'], 'Valid plan')
})

test('backup merge unions records, skips duplicates, and keeps local settings', () => {
  const baseProblem = {
    ...problem('Two Sum'),
    id: 'p-base',
    mistake: 'Local note',
    revisedOn: '2027-01-04',
  }
  const base = makeState(
    {
      '2027-01-01': makeDay('2027-01-01', {
        sessions: [{ ...session(4), id: 's-base' }, ...[]],
        leetcode: [baseProblem],
      }),
      '2027-01-02': { ...makeDay('2027-01-02'), frozen: true },
    },
  )
  base.settings.theme = 'light'
  base.meta.weeklyNotes = { '2027-01-01': 'Local reflection' }
  base.meta.plans = { '2027-01-05': 'Local plan' }

  const incoming = makeState({
    '2027-01-01': makeDay('2027-01-01', {
      sessions: [
        { ...session(4), id: 's-base' },
        { ...session(2), id: 's-backup', category: 'Core CS / Revision' },
      ],
      leetcode: [
        { ...problem('Two Sum'), id: 'p-other-id', mistake: 'Backup note' },
        { ...baseProblem, mistake: 'Backup note', starred: true, revisedOn: '2027-01-05' },
        { ...problem('Valid Parentheses'), id: 'p-backup', topic: 'Stack' },
      ],
    }),
    '2027-01-03': { ...makeDay('2027-01-03'), frozen: true },
    '2027-02-01': { ...makeDay('2027-02-01'), frozen: true },
  })
  incoming.settings.theme = 'dark'
  incoming.meta.weeklyNotes = { '2027-01-01': 'Backup reflection', '2027-01-08': 'Week 2 note' }
  incoming.meta.plans = { '2027-01-05': 'Backup plan', '2027-01-06': 'Week 2 plan' }
  incoming.achievements = { 'first-session': '2027-01-01' }

  const merged = reducer(base, { type: 'IMPORT_MERGE', state: incoming, now: 123456 })
  assert.equal(merged.settings.theme, 'light')
  assert.deepEqual(
    merged.days['2027-01-01'].sessions.map((item) => item.id).sort(),
    ['s-backup', 's-base'],
  )
  assert.equal(merged.days['2027-01-01'].leetcode.length, 2)
  const kept = merged.days['2027-01-01'].leetcode.find((item) => item.id === 'p-base')
  assert.equal(kept.mistake, 'Local note')
  assert.equal(kept.revisedOn, '2027-01-05')
  assert.equal(merged.days['2027-01-01'].leetcode.some((item) => item.id === 'p-backup'), true)
  assert.equal(merged.days['2027-01-02'].frozen, true)
  // Base already used January's grace day, so the imported one is dropped.
  assert.equal(merged.days['2027-01-03'].frozen, false)
  assert.equal(merged.days['2027-02-01'].frozen, true)
  assert.equal(merged.meta.weeklyNotes['2027-01-01'], 'Local reflection')
  assert.equal(merged.meta.weeklyNotes['2027-01-08'], 'Week 2 note')
  assert.equal(merged.meta.plans['2027-01-05'], 'Local plan')
  assert.equal(merged.meta.plans['2027-01-06'], 'Week 2 plan')
  assert.equal(merged.achievements['first-session'], '2027-01-01')

  const direct = mergeStates(base, incoming)
  assert.equal(direct.days['2027-01-01'].sessions.length, 2)
})
