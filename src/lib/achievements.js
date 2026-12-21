import { MISSION } from './constants.js'

/**
 * Achievements are derived from real recorded activity only.
 * They unlock once and keep their original unlock date.
 */
export const ACHIEVEMENTS = [
  {
    id: 'first-session',
    title: 'First study session',
    description: 'You logged your first real study session.',
    icon: 'Play',
  },
  {
    id: 'first-full-day',
    title: 'First complete day',
    description: 'Study minimum and a solved LeetCode problem — both done in one day.',
    icon: 'CheckCircle2',
  },
  {
    id: 'first-hard',
    title: 'First Hard solved',
    description: 'You solved a Hard problem. No shortcuts.',
    icon: 'Trophy',
  },
  {
    id: 'weekend-complete',
    title: 'Weekend warrior',
    description: 'A weekend day with both daily goals complete.',
    icon: 'CalendarCheck',
  },
  {
    id: 'perfect-week',
    title: 'Perfect week',
    description: 'Seven straight complete days inside one mission week.',
    icon: 'Medal',
  },
  {
    id: 'study-streak-3',
    title: '3-day study streak',
    description: 'Three consecutive days of hitting the study minimum.',
    icon: 'Flame',
  },
  {
    id: 'study-streak-7',
    title: '7-day study streak',
    description: 'A full week without missing a study minimum.',
    icon: 'Flame',
  },
  {
    id: 'study-streak-14',
    title: '14-day study streak',
    description: 'Two disciplined weeks of study minimums met.',
    icon: 'Flame',
  },
  {
    id: 'study-streak-30',
    title: '30-day study streak',
    description: 'A month of showing up. This is the habit now.',
    icon: 'Flame',
  },
  {
    id: 'lc-streak-7',
    title: '7-day LeetCode streak',
    description: 'One solved problem a day for a week.',
    icon: 'Code2',
  },
  {
    id: 'lc-streak-14',
    title: '14-day LeetCode streak',
    description: 'Two weeks of daily problem solving.',
    icon: 'Code2',
  },
  {
    id: 'lc-streak-30',
    title: '30-day LeetCode streak',
    description: 'Thirty days of solved problems. No gaps.',
    icon: 'Code2',
  },
  {
    id: 'problems-25',
    title: '25 problems solved',
    description: 'A solid foundation built problem by problem.',
    icon: 'Target',
  },
  {
    id: 'problems-50',
    title: '50 problems solved',
    description: 'Fifty real problems down.',
    icon: 'Target',
  },
  {
    id: 'problems-100',
    title: '100 problems solved',
    description: 'Triple digits. Genuine work only.',
    icon: 'Trophy',
  },
  {
    id: 'problems-200',
    title: '200 problems solved',
    description: 'Two hundred problems. This is serious preparation.',
    icon: 'Trophy',
  },
  {
    id: 'hours-100',
    title: '100 hours studied',
    description: 'One hundred tracked hours of focused study.',
    icon: 'Clock',
  },
  {
    id: 'hours-500',
    title: '500 hours studied',
    description: 'Half a thousand hours. The mission is real.',
    icon: 'Clock',
  },
  {
    id: 'hours-1000',
    title: '1,000 hours studied',
    description: 'A thousand honest hours invested in yourself.',
    icon: 'Clock',
  },
  {
    id: 'seven-full-days',
    title: 'Seven complete days',
    description: 'Seven days with both daily goals completed.',
    icon: 'CalendarCheck',
  },
  {
    id: 'mission-complete',
    title: 'Mission complete',
    description: 'All 161 days finished with every daily goal met.',
    icon: 'Medal',
  },
]

export const ACHIEVEMENT_MAP = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]))

export function getUnlockedAchievements(summary) {
  const { streaks } = summary
  const checks = {
    'first-session': summary.sessionCount >= 1,
    'first-full-day': summary.fullDays >= 1,
    'first-hard': summary.difficulty.Hard >= 1,
    'weekend-complete': summary.weekendFullDays >= 1,
    'perfect-week': summary.perfectWeeks >= 1,
    'study-streak-3': streaks.study.longest >= 3,
    'study-streak-7': streaks.study.longest >= 7,
    'study-streak-14': streaks.study.longest >= 14,
    'study-streak-30': streaks.study.longest >= 30,
    'lc-streak-7': streaks.leetcode.longest >= 7,
    'lc-streak-14': streaks.leetcode.longest >= 14,
    'lc-streak-30': streaks.leetcode.longest >= 30,
    'problems-25': summary.solvedTotal >= 25,
    'problems-50': summary.solvedTotal >= 50,
    'problems-100': summary.solvedTotal >= 100,
    'problems-200': summary.solvedTotal >= 200,
    'hours-100': summary.actualHours >= 100,
    'hours-500': summary.actualHours >= 500,
    'hours-1000': summary.actualHours >= 1000,
    'seven-full-days': summary.fullDays >= 7,
    'mission-complete':
      summary.phase === 'ended' &&
      summary.elapsedDays === MISSION.totalDays &&
      summary.fullDays === MISSION.totalDays,
  }
  return ACHIEVEMENTS.filter((a) => checks[a.id])
}
