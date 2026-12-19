export const MISSION = Object.freeze({
  start: '2027-01-01',
  end: '2027-06-10',
  totalDays: 161,
  weekdayTargetHours: 8,
  weekendTargetHours: 10,
  plannedHours: 1380,
  leetcodeDailyMin: 1,
})

export const TIMEZONE = 'Asia/Kolkata'

export const CATEGORIES = [
  { id: 'DSA', label: 'DSA', color: '#22c55e', hint: 'Problems, patterns, Python' },
  { id: 'Technical Skill', label: 'Technical Skill', color: '#38bdf8', hint: 'Dev, tools, systems' },
  { id: 'Core CS / Revision', label: 'Core CS / Revision', color: '#a78bfa', hint: 'OS, DBMS, networks' },
  { id: 'Communication', label: 'Communication', color: '#fbbf24', hint: 'Explain, write, speak' },
  { id: 'Extra Practice', label: 'Extra Practice', color: '#fb7185', hint: 'Contests, mock rounds' },
]

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id)

export const DIFFICULTIES = [
  { id: 'Easy', color: '#22c55e' },
  { id: 'Medium', color: '#f59e0b' },
  { id: 'Hard', color: '#ef4444' },
]

export const DIFFICULTY_IDS = DIFFICULTIES.map((d) => d.id)

export const STORAGE_KEY = 'dsa-mission-tracker:v1'
