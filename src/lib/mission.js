import { MISSION } from './constants.js'
import {
  addDays,
  diffDays,
  isDateKey,
  isWeekendKey,
  rangeKeys,
} from './dates.js'

export const MISSION_START = MISSION.start
export const MISSION_END = MISSION.end

export function dailyTargetHours(key) {
  return isWeekendKey(key) ? MISSION.weekendTargetHours : MISSION.weekdayTargetHours
}

export function dailyTargetSeconds(key) {
  return dailyTargetHours(key) * 3600
}

export function missionPhase(today) {
  if (today < MISSION_START) return 'upcoming'
  if (today > MISSION_END) return 'ended'
  return 'active'
}

/** 1-based mission day. 0 before start, capped at total days after end. */
export function missionDayNumber(today) {
  const offset = diffDays(MISSION_START, today) + 1
  return Math.min(MISSION.totalDays, Math.max(0, offset))
}

export function daysRemaining(today) {
  if (today < MISSION_START) return MISSION.totalDays
  return Math.max(0, diffDays(today, MISSION_END))
}

export function isMissionDay(key) {
  return isDateKey(key) && diffDays(MISSION_START, key) >= 0 && diffDays(key, MISSION_END) >= 0
}

export function clampToMission(key) {
  if (!isDateKey(key)) return MISSION_START
  if (diffDays(key, MISSION_START) > 0) return MISSION_START
  if (diffDays(MISSION_END, key) > 0) return MISSION_END
  return key
}

export function missionDays() {
  return rangeKeys(MISSION_START, MISSION_END)
}

/** Mission days that have started, including today while the mission is active. */
export function elapsedMissionDays(today) {
  if (missionPhase(today) === 'upcoming') return []
  const end = today > MISSION_END ? MISSION_END : today
  return rangeKeys(MISSION_START, end)
}

/**
 * The date used as "today" by the app. Before the official start the app opens
 * directly on mission day 1 so it can be used and tested immediately.
 */
export function effectiveToday(realToday) {
  if (!isDateKey(realToday)) return MISSION_START
  return realToday < MISSION_START ? MISSION_START : realToday
}

export function plannedHoursForDays(keys) {
  return keys.reduce((sum, key) => sum + dailyTargetHours(key), 0)
}

/**
 * Weeks are 7-day blocks counted from mission Day 1:
 * Week 1 = 1–7 Jan, Week 2 = 8–14 Jan, … (23 full weeks = 161 days).
 */
export function missionWeekStart(key) {
  const anchor = clampToMission(key)
  return addDays(MISSION_START, Math.floor(diffDays(MISSION_START, anchor) / 7) * 7)
}

export function missionWeekEnd(key) {
  return addDays(missionWeekStart(key), 6)
}

export function currentWeekKeys(today) {
  const anchor = missionPhase(today) === 'ended' ? MISSION_END : clampToMission(today)
  return rangeKeys(missionWeekStart(anchor), missionWeekEnd(anchor)).filter(isMissionDay)
}

export function currentMonthKeys(today) {
  const anchor = missionPhase(today) === 'ended' ? MISSION_END : clampToMission(today)
  const month = anchor.slice(0, 7)
  return missionDays().filter((key) => key.startsWith(month))
}
