import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Code2,
  Flame,
  Minus,
  Plus,
  Share2,
  Snowflake,
  Sparkles,
  Target,
  Timer,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react'
import { useApp } from '../store/AppContext.jsx'
import { ACHIEVEMENTS, ACHIEVEMENT_MAP } from '../lib/achievements.js'
import { CATEGORIES, MISSION } from '../lib/constants.js'
import {
  addDays,
  addMonths,
  diffDays,
  formatDuration,
  formatLong,
  formatMonth,
  formatShort,
  formatWeekLabel,
  isWeekendKey,
  monthGrid,
  todayKey,
} from '../lib/dates.js'
import { loadLastEntry, saveLastEntry } from '../lib/lastEntry.js'
import { consumeQuickLog } from '../lib/quickLog.js'
import { dailyTargetHours, isMissionDay, missionDays } from '../lib/mission.js'
import { computeDayStats, computeWeekReview } from '../lib/stats.js'
import { cn } from '../lib/utils.js'
import { AchievementIcon } from '../components/AchievementIcon.jsx'
import { ProgressRing } from '../components/ProgressRing.jsx'
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  CollapsibleCard,
  Field,
  Input,
  MetricStrip,
  Modal,
  PageHeading,
  ProgressBar,
  Select,
  Textarea,
} from '../components/ui.jsx'

function TaskRow({ met, icon: Icon, title, detail, href, action, badge }) {
  return (
    <div className="flex items-start gap-3 px-5 py-4">
      <span
        className={cn(
          'mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border',
          met
            ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-500'
            : 'border-zinc-300 bg-zinc-50 text-zinc-300 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-600',
        )}
      >
        {met ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Icon className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{title}</p>
          {badge}
        </div>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">{detail}</p>
      </div>
      <ButtonLink
        href={href}
        variant="secondary"
        size="sm"
        className="mt-0.5 shrink-0"
        aria-label={`${action}: ${title}`}
      >
        {action}
        <ArrowRight className="h-3 w-3" />
      </ButtonLink>
    </div>
  )
}

function AchievementsPanel({ state, limit = 4 }) {
  const unlocked = Object.entries(state.achievements)
    .sort((a, b) => (a[1] === b[1] ? 0 : a[1] < b[1] ? 1 : -1))
    .slice(0, limit)
    .map(([id, date]) => ({ ...ACHIEVEMENT_MAP[id], date }))
    .filter((a) => a.id)

  return (
    <CollapsibleCard
      title="Milestones"
      subtitle="Unlocked by real recorded work only."
      icon={Trophy}
      action={
        <Badge tone={unlocked.length ? 'green' : 'zinc'}>
          {Object.keys(state.achievements).length} / {ACHIEVEMENTS.length}
        </Badge>
      }
    >
      <div className="p-5 pt-4">
        {unlocked.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {unlocked.map((achievement) => (
              <div
                key={achievement.id}
                className="flex items-start gap-2.5 rounded-xl border border-zinc-200 p-3 dark:border-ink-700"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-500">
                  <AchievementIcon name={achievement.icon} className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium leading-snug text-zinc-800 dark:text-zinc-200">
                    {achievement.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                    {formatShort(achievement.date)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-xl border border-dashed border-zinc-300 p-4 dark:border-ink-700">
            <Target className="h-5 w-5 shrink-0 text-zinc-500 dark:text-zinc-400" />
            <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              No milestones yet. Your first full day — study minimum and one solved problem —
              unlocks the first one.
            </p>
          </div>
        )}
      </div>
    </CollapsibleCard>
  )
}

const MILESTONES = [7, 14, 30, 60, 100]

function chainTone(day) {
  if (day.isFuture) return 'border border-dashed border-zinc-300/80 bg-transparent dark:border-ink-700'
  if (day.frozen) return 'bg-violet-500/80'
  if (day.complete) return 'bg-emerald-500'
  if (day.studyMet) return 'bg-amber-400'
  if (day.studySec > 0 || day.solvedCount > 0 || day.attemptedCount > 0) return 'bg-sky-500/55'
  return 'bg-zinc-200 dark:bg-ink-800'
}

function chainTitle(day) {
  const bits = [`Day ${day.dayNumber}`, formatShort(day.key)]
  if (MILESTONES.includes(day.dayNumber)) bits.push(`milestone day ${day.dayNumber}`)
  if (day.isFuture) bits.push('upcoming')
  else if (day.frozen) bits.push('grace day')
  else if (day.complete) bits.push('complete')
  else if (day.studyMet) bits.push('study minimum met')
  else if (day.studySec > 0 || day.solvedCount > 0) bits.push('activity logged')
  else bits.push('no study logged')
  if (!day.isFuture) bits.push(`${formatDuration(day.studySec)}`, `${day.solvedCount} solved`)
  return bits.join(' · ')
}

function ChainPanel({ state, summary, today }) {
  const days = useMemo(
    () =>
      missionDays().map(
        (key) => summary.statsMap.get(key) ?? computeDayStats(state, key, today),
      ),
    [state, summary.statsMap, today],
  )
  const complete = days.filter((day) => day.complete).length
  const studyOnly = days.filter((day) => !day.complete && day.studyMet).length
  const grace = days.filter((day) => day.frozen).length

  return (
    <div className="flex flex-col gap-4 p-4 pt-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div>
        <div
          className="grid grid-flow-col grid-rows-7 gap-1"
          role="img"
          aria-label={`Mission chain: ${complete} complete days, ${studyOnly} study-only days, ${grace} grace days.`}
        >
          {days.map((day) => {
            const milestone = MILESTONES.includes(day.dayNumber)
            return (
              <span
                key={day.key}
                title={chainTitle(day)}
                className={cn(
                  'relative block h-2.5 w-2.5 rounded-[3px] sm:h-3 sm:w-3',
                  day.isToday &&
                    'ring-2 ring-emerald-400 ring-offset-1 ring-offset-white dark:ring-offset-ink-850',
                )}
              >
                <span className={cn('block h-full w-full rounded-[3px]', chainTone(day))} />
                {milestone ? (
                  <span
                    className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-amber-400 ring-1 ring-white dark:ring-ink-850"
                    aria-hidden="true"
                  />
                ) : null}
              </span>
            )
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-500 dark:text-zinc-400">
          <span className="font-medium">Milestones:</span>
          {MILESTONES.map((milestone) => {
            const day = days.find((item) => item.dayNumber === milestone)
            const reached = day && !day.isFuture
            const done = day?.complete
            return (
              <span
                key={milestone}
                className={cn(
                  'inline-flex items-center gap-1',
                  done
                    ? 'font-medium text-emerald-600 dark:text-emerald-400'
                    : reached && 'text-amber-600 dark:text-amber-400',
                )}
              >
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    done
                      ? 'bg-emerald-500'
                      : reached
                        ? 'bg-amber-400'
                        : 'bg-zinc-300 dark:bg-ink-700',
                  )}
                  aria-hidden="true"
                />
                Day {milestone}
              </span>
            )
          })}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 sm:max-w-56">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-emerald-500" /> Complete
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-amber-400" /> Study only
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-sky-500/55" /> Activity
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-violet-500/80" /> Grace day
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] border border-dashed border-zinc-300 dark:border-ink-700" />{' '}
          Upcoming
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-zinc-200 dark:bg-ink-800" /> Missed
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Milestone
        </span>
      </div>
    </div>
  )
}

function shareText(summary, review) {
  return [
    `DSA Mission — Day ${summary.dayNumber} of ${MISSION.totalDays}`,
    `${summary.daysRemaining} days left · ${summary.daysCompleted} complete days · ${summary.streaks.study.current}-day study streak`,
    `${formatDuration(summary.actualSeconds)} studied (${summary.overallPercent.toFixed(1)}% of the ${MISSION.plannedHours}h plan)`,
    review
      ? `This week: ${review.hours}h / ${review.plannedHours}h · ${review.solvedCount} problems solved`
      : `${summary.solvedTotal} problems solved so far`,
  ].join('\n')
}

function ShareButton({ summary, review, label = 'Share summary', size = 'sm' }) {
  const { notify } = useApp()
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareText(summary, review))
      notify('Summary copied', 'Paste it wherever you want.', 'success')
    } catch {
      notify('Could not copy', 'Clipboard access is blocked in this browser.', 'warning')
    }
  }
  return (
    <Button variant="secondary" size={size} onClick={copy}>
      <Share2 className="h-3.5 w-3.5" />
      {label}
    </Button>
  )
}

function WeeklyReviewCard({ today, review }) {
  const { dispatch, notify } = useApp()
  const [note, setNote] = useState(review.note)
  useEffect(() => {
    setNote(review.note)
  }, [review.start, review.note])
  const dirty = note.trim() !== (review.note || '').trim()
  const weekNumber = Math.floor(diffDays(MISSION.start, review.start) / 7) + 1

  const save = () => {
    dispatch({ type: 'SET_WEEK_NOTE', weekStart: review.start, note })
    notify(
      note.trim() ? 'Weekly reflection saved' : 'Weekly reflection cleared',
      formatWeekLabel(review.start),
      'success',
    )
  }

  return (
    <CollapsibleCard
      className={cn(review.isSunday && 'border-emerald-500/30')}
      title="Weekly review"
      subtitle={`${formatWeekLabel(review.start)} · Week ${weekNumber} of 23`}
      icon={CalendarCheck}
      defaultOpen={review.isSunday}
      action={
        <Badge tone={review.isSunday ? 'green' : 'zinc'}>
          {review.isSunday ? 'Sunday review' : `${review.elapsed} / 7 days`}
        </Badge>
      }
    >
      <div className="space-y-4 p-5 pt-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-zinc-200 p-3 dark:border-ink-700">
            <p className="text-[11px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Hours
            </p>
            <p className="tabular mt-0.5 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              {review.hours}h
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              of {review.plannedHours}h planned
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 p-3 dark:border-ink-700">
            <p className="text-[11px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Problems
            </p>
            <p className="tabular mt-0.5 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              {review.solvedCount}
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {review.difficulty.Easy}E · {review.difficulty.Medium}M · {review.difficulty.Hard}H
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 p-3 dark:border-ink-700">
            <p className="text-[11px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Full days
            </p>
            <p className="tabular mt-0.5 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              {review.completeDays}
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              of {review.elapsed} elapsed
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 p-3 dark:border-ink-700">
            <p className="text-[11px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Strongest topic
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              {review.topTopic?.topic ?? '—'}
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {review.topTopic ? `${review.topTopic.solved} solved` : 'No problems yet'}
            </p>
          </div>
        </div>

        {review.attention ? (
          <p className="rounded-xl border border-amber-500/20 bg-amber-500/[0.06] px-3 py-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
            <span className="font-medium text-zinc-800 dark:text-zinc-100">
              Worth revisiting: {review.attention.topic}.
            </span>{' '}
            {review.attention.mistakes > 0
              ? `${review.attention.mistakes} mistake note${review.attention.mistakes === 1 ? '' : 's'} recorded.`
              : `${review.attention.attempted} attempted problem${review.attention.attempted === 1 ? '' : 's'} still open.`}
          </p>
        ) : null}

        <div>
          <label
            htmlFor="weekly-reflection"
            className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400"
          >
            What slowed you down?
          </label>
          <Textarea
            id="weekly-reflection"
            rows={2}
            maxLength={500}
            className="mt-2"
            placeholder="One sentence is enough. Future you will thank present you."
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Saved with this week's record.
            </p>
            <Button variant="secondary" size="sm" onClick={save} disabled={!dirty}>
              Save reflection
            </Button>
          </div>
        </div>
      </div>
    </CollapsibleCard>
  )
}

function QuickLogModal({ open, onClose }) {
  const { dispatch, today, notify, summary } = useApp()
  const [form, setForm] = useState({ category: 'DSA', hours: '', minutes: '', note: '' })
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    const last = loadLastEntry()
    const remaining = summary.todayStats?.remainingSec ?? 0
    const prefill = remaining >= 60 ? remaining : last.durationSec
    setForm({
      category: last.category,
      hours: prefill ? String(Math.floor(prefill / 3600)) : '',
      minutes: prefill ? String(Math.floor((prefill % 3600) / 60)) : '',
      note: '',
    })
    setError('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const submit = (event) => {
    event.preventDefault()
    setError('')
    const hours = Number(form.hours || 0)
    const minutes = Number(form.minutes || 0)
    if (!Number.isFinite(hours) || !Number.isFinite(minutes) || hours < 0 || minutes < 0) {
      setError('Enter a valid duration.')
      return
    }
    if (minutes > 59) {
      setError('Minutes must be between 0 and 59.')
      return
    }
    const durationSec = Math.floor(hours * 3600 + minutes * 60)
    if (durationSec < 60) {
      setError('Add at least one minute.')
      return
    }
    if (durationSec > 86400) {
      setError('A single entry cannot exceed 24 hours.')
      return
    }
    dispatch({
      type: 'ADD_SESSION',
      dateKey: today,
      category: form.category,
      durationSec,
      note: form.note,
      now: Date.now(),
      today,
    })
    saveLastEntry({ category: form.category, durationSec })
    notify('Study time added', `${formatDuration(durationSec)} on ${formatShort(today)}.`)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Log study time"
      description="Record a session for today. Nothing is timed automatically."
    >
      <form onSubmit={submit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Hours" htmlFor="quick-hours">
            <Input
              id="quick-hours"
              type="number"
              min="0"
              max="24"
              inputMode="numeric"
              placeholder="0"
              value={form.hours}
              onChange={(event) => setForm((f) => ({ ...f, hours: event.target.value }))}
              autoFocus
            />
          </Field>
          <Field label="Minutes" htmlFor="quick-minutes">
            <Input
              id="quick-minutes"
              type="number"
              min="0"
              max="59"
              inputMode="numeric"
              placeholder="0"
              value={form.minutes}
              onChange={(event) => setForm((f) => ({ ...f, minutes: event.target.value }))}
            />
          </Field>
        </div>
        <Field label="Category" htmlFor="quick-category">
          <Select
            id="quick-category"
            value={form.category}
            onChange={(event) => setForm((f) => ({ ...f, category: event.target.value }))}
          >
            {CATEGORIES.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="What did you study?" htmlFor="quick-note">
          <Textarea
            id="quick-note"
            rows={2}
            maxLength={280}
            placeholder="e.g. Sliding window problems, notes on two pointers"
            value={form.note}
            onChange={(event) => setForm((f) => ({ ...f, note: event.target.value }))}
          />
        </Field>
        {error ? (
          <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">
            {error}
          </p>
        ) : null}
        <div className="flex items-center justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">
            <Plus className="h-4 w-4" />
            Add time
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function pendingRiskText(stats) {
  const pending = []
  if (!stats.studyMet) pending.push(`${formatDuration(stats.remainingSec)} of study`)
  if (!stats.leetcodeMet) pending.push('one solved LeetCode problem')
  return `Still needed: ${pending.join(' and ')}`
}

function StreakRiskBanner({ summary, today, onLog }) {
  const { dispatch, notify, dismissToast, timeOfDay, realToday } = useApp()
  const stats = summary.todayStats
  if (summary.phase !== 'active' || realToday < MISSION.start || !stats) return null
  const streak = summary.streaks.study.current
  const graceUsedThisMonth = summary.stats.some(
    (s) => s.key.slice(0, 7) === today.slice(0, 7) && s.frozen,
  )
  const canFreeze = !stats.complete && !stats.frozen && !graceUsedThisMonth

  const useGrace = () => {
    dispatch({ type: 'SET_GRACE_DAY', dateKey: today, frozen: true, today })
    const toastId = notify('Grace day used', 'Today will not break your streak.', 'success', {
      duration: 7000,
      action: {
        label: 'Undo',
        onClick: () => {
          dispatch({ type: 'SET_GRACE_DAY', dateKey: today, frozen: false, today })
          dismissToast(toastId)
          notify('Grace day removed', 'Today counts toward your streak again.')
        },
      },
    })
  }

  if (stats.frozen) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-violet-500/25 bg-violet-500/[0.08] px-4 py-3">
        <div className="flex items-start gap-2.5">
          <Snowflake className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
            <span className="font-medium text-zinc-800 dark:text-zinc-100">Grace day active.</span>{' '}
            Your streak is protected today. Any work you log still counts.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => dispatch({ type: 'SET_GRACE_DAY', dateKey: today, frozen: false, today })}
        >
          Remove grace day
        </Button>
      </div>
    )
  }

  if (stats.complete || timeOfDay < '20:00' || streak < 1) return null

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.08] px-4 py-3">
      <div className="flex items-start gap-2.5">
        <Flame className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
        <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
          <span className="font-medium text-zinc-800 dark:text-zinc-100">
            Your {streak}-day streak is at risk.
          </span>{' '}
          {pendingRiskText(stats)} before midnight.
          {graceUsedThisMonth ? ' Grace day already used this month.' : ''}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {canFreeze ? (
          <Button variant="secondary" size="sm" onClick={useGrace}>
            <Snowflake className="h-3.5 w-3.5" />
            Use grace day
          </Button>
        ) : null}
        <Button size="sm" onClick={onLog}>
          <Timer className="h-3.5 w-3.5" />
          Log time
        </Button>
      </div>
    </div>
  )
}

function calendarMonthFor(today) {
  const first = MISSION.start.slice(0, 7)
  const last = MISSION.end.slice(0, 7)
  if (today < MISSION.start) return first
  if (today > MISSION.end) return last
  return today.slice(0, 7)
}

function calendarStatus(day) {
  if (day.isFuture) return 'upcoming'
  if (day.frozen) return 'grace day'
  if (day.complete) return 'complete'
  if (day.studySec > 0 || day.solvedCount > 0 || day.attemptedCount > 0) return 'partial'
  if (day.isPast) return 'missed'
  return 'in progress'
}

function calendarTone(day) {
  if (day.isFuture) {
    return 'border border-dashed border-zinc-300 bg-transparent text-zinc-400 dark:border-ink-700 dark:text-zinc-500'
  }
  if (day.frozen) {
    return 'border border-violet-500/40 bg-violet-500/15 text-violet-700 dark:text-violet-300'
  }
  if (day.complete) {
    return 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
  }
  if (day.studySec > 0 || day.solvedCount > 0 || day.attemptedCount > 0) {
    return 'border border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300'
  }
  if (day.isPast) {
    return 'border border-zinc-200 bg-zinc-100 text-zinc-500 dark:border-ink-700 dark:bg-ink-800 dark:text-zinc-400'
  }
  return 'border border-zinc-300 bg-white text-zinc-600 dark:border-ink-700 dark:bg-ink-850 dark:text-zinc-300'
}

const CALENDAR_WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function CalendarPanel({ month, setMonth }) {
  const { state, summary, today } = useApp()

  const firstMonth = MISSION.start.slice(0, 7)
  const lastMonth = MISSION.end.slice(0, 7)
  const cells = useMemo(() => monthGrid(month), [month])

  return (
    <div className="p-4 pt-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <Button
            variant="secondary"
            size="icon"
            onClick={() => setMonth((current) => addMonths(current, -1))}
            disabled={month <= firstMonth}
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            {formatMonth(month)}
          </span>
          <Button
            variant="secondary"
            size="icon"
            onClick={() => setMonth((current) => addMonths(current, 1))}
            disabled={month >= lastMonth}
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          {CALENDAR_WEEKDAYS.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((key, index) => {
            if (!key) return <span key={`pad-${index}`} className="h-11" aria-hidden="true" />
            if (!isMissionDay(key)) {
              return (
                <span
                  key={key}
                  className="flex h-11 items-center justify-center text-[11px] text-zinc-300 dark:text-ink-700"
                  aria-hidden="true"
                >
                  {Number(key.slice(8))}
                </span>
              )
            }
            const day = summary.statsMap.get(key) ?? computeDayStats(state, key, today)
            const label = `${formatLong(key)} · ${calendarStatus(day)}${
              day.studySec ? ` · ${formatDuration(day.studySec)}` : ''
            }`
            const classes = cn(
              'flex h-11 flex-col items-center justify-center rounded-lg text-[11px] transition-colors',
              calendarTone(day),
              day.isToday &&
                'ring-2 ring-emerald-400 ring-offset-1 ring-offset-white dark:ring-offset-ink-850',
            )
            const content = (
              <>
                <span className="tabular leading-none">{Number(key.slice(8))}</span>
                {day.frozen ? (
                  <Snowflake className="mt-0.5 h-2.5 w-2.5" aria-hidden="true" />
                ) : null}
              </>
            )
            if (key <= today) {
              return (
                <a
                  key={key}
                  href={`#/study?date=${key}`}
                  aria-label={label}
                  title={label}
                  className={cn(classes, 'hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-emerald-500/50')}
                >
                  {content}
                </a>
              )
            }
            return (
              <span key={key} role="img" aria-label={label} title={label} className={classes}>
                {content}
              </span>
            )
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] border border-emerald-500/40 bg-emerald-500/30" />
            Complete
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] border border-amber-500/40 bg-amber-500/30" />
            Partial
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] border border-zinc-200 bg-zinc-200 dark:border-ink-700 dark:bg-ink-800" />
            Missed
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] border border-violet-500/40 bg-violet-500/30" />
            Grace day
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] border border-dashed border-zinc-300 dark:border-ink-700" />
            Upcoming
          </span>
        </div>
      </div>
  )
}

function ProgressPanel() {
  const { state, summary, today } = useApp()
  const [tab, setTab] = useState('calendar')
  const [month, setMonth] = useState(() => calendarMonthFor(today))

  useEffect(() => {
    setMonth(calendarMonthFor(today))
  }, [today])

  const completeInMonth = useMemo(() => {
    if (tab !== 'calendar') return 0
    return monthGrid(month)
      .filter((key) => key && isMissionDay(key))
      .map((key) => summary.statsMap.get(key) ?? computeDayStats(state, key, today))
      .filter((day) => day.complete).length
  }, [state, summary.statsMap, today, month, tab])

  const badge =
    tab === 'calendar'
      ? `${completeInMonth} complete this month`
      : `${summary.daysCompleted} / ${MISSION.totalDays} complete`

  const tabs = [
    { id: 'calendar', label: 'Calendar', icon: CalendarDays },
    { id: 'chain', label: '161-day chain', icon: CalendarCheck },
  ]
  const ActiveIcon = tab === 'calendar' ? CalendarDays : CalendarCheck

  return (
    <Card>
      <div className="flex flex-col gap-3 px-5 pt-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-2">
          <ActiveIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              {tab === 'calendar' ? 'Calendar' : 'The 161-day chain'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              {tab === 'calendar'
                ? "Tap a past or current date to open that day's study record."
                : 'One square per day. Hover a square to see the record.'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="zinc">{badge}</Badge>
          <div
            role="tablist"
            aria-label="Mission progress"
            className="inline-flex rounded-xl border border-zinc-200 bg-zinc-50 p-1 dark:border-ink-700 dark:bg-ink-900"
          >
            {tabs.map((item) => {
              const selected = tab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setTab(item.id)}
                  className={cn(
                    'min-h-11 rounded-lg px-3 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500/40',
                    selected
                      ? 'bg-white text-zinc-900 shadow-sm dark:bg-ink-750 dark:text-zinc-50'
                      : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200',
                  )}
                >
                  {item.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>
      <div role="tabpanel">
        {tab === 'calendar' ? (
          <CalendarPanel month={month} setMonth={setMonth} />
        ) : (
          <ChainPanel state={state} summary={summary} today={today} />
        )}
      </div>
    </Card>
  )
}

function PlanCard() {
  const { state, dispatch, notify, today, realToday } = useApp()
  const beforeStart = realToday < MISSION.start
  const afterEnd = realToday > MISSION.end
  const targetKey = beforeStart ? MISSION.start : addDays(today, 1)
  const canPlan = !afterEnd && targetKey <= MISSION.end
  const saved = state.meta?.plans?.[targetKey] || ''
  const [plan, setPlan] = useState(saved)

  useEffect(() => {
    setPlan(saved)
  }, [saved, targetKey])

  if (!canPlan) return null

  const dirty = plan.trim() !== saved.trim()
  const title = beforeStart
    ? `Plan for Day 1 · ${formatShort(MISSION.start)}`
    : `Tomorrow's plan · ${formatLong(targetKey)}`

  const save = () => {
    dispatch({ type: 'SET_DAY_PLAN', dateKey: targetKey, plan })
    notify(
      plan.trim() ? 'Plan saved' : 'Plan cleared',
      plan.trim()
        ? `It will show at the top on ${formatShort(targetKey)}.`
        : formatShort(targetKey),
      'success',
    )
  }

  return (
    <Card>
      <CardHeader
        title={title}
        subtitle="One or two lines: topics or problems to start with. It appears at the top of the dashboard that morning."
        icon={Target}
        action={<Badge tone="zinc">Optional</Badge>}
      />
      <div className="p-5 pt-4">
        <label htmlFor="tomorrow-plan" className="sr-only">
          Plan for {beforeStart ? 'Day 1' : 'tomorrow'}
        </label>
        <Textarea
          id="tomorrow-plan"
          rows={2}
          maxLength={300}
          placeholder="e.g. Graphs BFS/DFS + 2 medium problems"
          value={plan}
          onChange={(event) => setPlan(event.target.value)}
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Stored locally. Nothing is scheduled or sent anywhere.
          </p>
          <Button variant="secondary" size="sm" onClick={save} disabled={!dirty}>
            {plan.trim() ? 'Save plan' : 'Clear plan'}
          </Button>
        </div>
      </div>
    </Card>
  )
}

function ActiveView({ summary }) {
  const { state, today, realToday, dispatch, notify } = useApp()
  const [quickLogOpen, setQuickLogOpen] = useState(() => consumeQuickLog())

  useEffect(() => {
    const openQuickLog = () => setQuickLogOpen(true)
    window.addEventListener('dsa:quick-log', openQuickLog)
    return () => window.removeEventListener('dsa:quick-log', openQuickLog)
  }, [])
  const todayStats = summary.todayStats
  const targetHours = dailyTargetHours(today)
  const daysToStart = realToday < MISSION.start ? diffDays(realToday, MISSION.start) : 0
  const progress = todayStats ? Math.min(100, (todayStats.studySec / todayStats.targetSec) * 100) : 0
  const pending = [
    !todayStats?.studyMet && 'study minimum',
    !todayStats?.leetcodeMet && 'one solved LeetCode problem',
  ].filter(Boolean)
  const paceTone =
    summary.pace === 'behind' ? 'amber' : summary.pace === 'ahead' ? 'green' : 'zinc'
  const PaceIcon =
    summary.pace === 'behind' ? TrendingDown : summary.pace === 'ahead' ? TrendingUp : Minus
  const paceLabel =
    summary.pace === 'behind'
      ? `Behind by ${formatDuration(summary.deficitHours * 3600)}`
      : summary.pace === 'ahead'
        ? `Ahead by ${formatDuration(summary.surplusHours * 3600)}`
        : summary.dayNumber <= 1
          ? 'Baseline day'
          : 'On pace'
  const hasActivity = summary.actualSeconds > 0 || summary.solvedTotal > 0
  const exportAge = state.settings.lastExportAt
    ? diffDays(todayKey(new Date(state.settings.lastExportAt)), realToday)
    : null
  const needsBackup = hasActivity && (exportAge === null || exportAge > 7)
  const review = useMemo(() => computeWeekReview(state, today), [state, today])
  const graceUsedThisMonth = summary.stats.some(
    (s) => s.key.slice(0, 7) === today.slice(0, 7) && s.frozen,
  )
  const graceUsedToday = todayStats?.frozen === true
  const isNewBest =
    Boolean(todayStats) &&
    todayStats.studySec > 0 &&
    summary.bestPriorDaySeconds > 0 &&
    todayStats.studySec > summary.bestPriorDaySeconds
  const todayPlan =
    realToday >= MISSION.start && realToday <= MISSION.end
      ? (state.meta?.plans?.[today] || '').trim()
      : ''

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeading
        eyebrow={`Day ${summary.dayNumber} of ${MISSION.totalDays}`}
        title={formatLong(today)}
        description={`${
          daysToStart > 0
            ? `Mission starts in ${daysToStart} ${daysToStart === 1 ? 'day' : 'days'}. `
            : `You're on Day ${summary.dayNumber} of ${MISSION.totalDays}. `
        }${isWeekendKey(today) ? 'Weekend' : 'Weekday'} minimum: ${targetHours} hours. ${
          todayStats.complete
            ? 'Both daily tasks are complete.'
            : daysToStart > 0
              ? 'This is a preview of Day 1.'
              : 'The day is not complete yet.'
        }`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="zinc">{summary.daysRemaining} days left</Badge>
            <ShareButton summary={summary} review={review} />
          </div>
        }
      />

      <StreakRiskBanner summary={summary} today={today} onLog={() => setQuickLogOpen(true)} />

      {todayPlan ? (
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.07] px-4 py-3">
          <div className="flex min-w-0 items-start gap-2.5">
            <Target className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-700 dark:text-emerald-400">
                Today's plan
              </p>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-zinc-700 dark:text-zinc-200">
                {todayPlan}
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              dispatch({ type: 'SET_DAY_PLAN', dateKey: today, plan: '' })
              notify('Plan cleared', formatShort(today), 'success')
            }}
          >
            Clear
          </Button>
        </div>
      ) : null}

      {needsBackup ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] px-4 py-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              <span className="font-medium text-zinc-800 dark:text-zinc-100">
                Back up your records.
              </span>{' '}
              {exportAge === null
                ? 'No export yet.'
                : `Last export was ${exportAge} days ago.`}{' '}
              LocalStorage can be lost if browser data is cleared.
            </p>
          </div>
          <ButtonLink href="#/settings" variant="secondary" size="sm">
            Open settings
          </ButtonLink>
        </div>
      ) : null}

      <MetricStrip
        items={[
          {
            label: 'Study streak',
            value: `${summary.streaks.study.current} day${summary.streaks.study.current === 1 ? '' : 's'}`,
            sub: `Longest ${summary.streaks.study.longest} · ${
              summary.streaks.study.anchorMet ? 'today counted' : 'today pending'
            }`,
            icon: Flame,
          },
          {
            label: 'LeetCode streak',
            value: `${summary.streaks.leetcode.current} day${summary.streaks.leetcode.current === 1 ? '' : 's'}`,
            sub: `Longest ${summary.streaks.leetcode.longest} · ${
              summary.streaks.leetcode.anchorMet ? 'today counted' : 'today pending'
            }`,
            icon: Code2,
          },
          {
            label: 'Weekly consistency',
            value: `${summary.weekly.percent}%`,
            sub: `${summary.weekly.complete} of ${summary.weekly.elapsed} full days this week`,
            icon: CalendarCheck,
          },
          {
            label: 'Grace day',
            value: graceUsedToday ? 'Active' : graceUsedThisMonth ? 'Used' : 'Ready',
            sub: 'One per month · protects your streak',
            icon: Snowflake,
            tone: graceUsedToday || graceUsedThisMonth ? 'violet' : undefined,
          },
          ...(hasActivity
            ? [
                {
                  label: 'Days completed',
                  value: summary.daysCompleted,
                  sub: `of ${summary.elapsedDays} elapsed`,
                  icon: CalendarCheck,
                  accent: true,
                },
                {
                  label: 'Days remaining',
                  value: summary.daysRemaining,
                  sub: `until ${formatShort(MISSION.end)}`,
                  icon: Target,
                },
                {
                  label: 'Actual study',
                  value: formatDuration(summary.actualSeconds),
                  sub: `${summary.overallPercent.toFixed(1)}% of ${MISSION.plannedHours.toLocaleString('en-IN')}h plan`,
                  icon: Timer,
                },
                {
                  label: 'Overall completion',
                  value: `${summary.overallPercent.toFixed(1)}%`,
                  sub: 'actual ÷ 1,380 planned hours',
                  icon: TrendingUp,
                  accent: true,
                },
              ]
            : []),
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card className="relative overflow-hidden p-5 sm:p-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <ProgressRing
              value={progress}
              size={120}
              stroke={10}
              label={`${Math.round(progress)}%`}
              sublabel="of minimum"
              tone={todayStats.studyMet ? 'emerald' : progress > 0 ? 'amber' : 'red'}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={isWeekendKey(today) ? 'violet' : 'zinc'}>
                  {isWeekendKey(today) ? 'Weekend' : 'Weekday'} · min {targetHours}h
                </Badge>
                {todayStats.complete ? (
                  <Badge tone="green" dot>
                    Complete
                  </Badge>
                ) : (
                  <Badge tone="amber" dot>
                    Incomplete
                  </Badge>
                )}
                {isNewBest ? (
                  <Badge tone="violet">
                    <Sparkles className="h-3 w-3" />
                    Personal best
                  </Badge>
                ) : null}
                {todayStats.frozen ? (
                  <Badge tone="violet">
                    <Snowflake className="h-3 w-3" />
                    Grace day
                  </Badge>
                ) : null}
              </div>
              <div className="mt-3 flex flex-wrap items-end gap-x-3 gap-y-1">
                <span className="tabular text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                  {formatDuration(todayStats.studySec)}
                </span>
                <span className="pb-1 text-xs text-zinc-500 dark:text-zinc-400">
                  of {targetHours}h studied
                </span>
              </div>
              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                  <span>
                    {todayStats.studyMet
                      ? `Minimum met${todayStats.extraSec > 0 ? ` · +${formatDuration(todayStats.extraSec)}` : ''}`
                      : `${formatDuration(todayStats.remainingSec)} remaining`}
                  </span>
                  <span className="tabular">{Math.round(progress)}%</span>
                </div>
                <ProgressBar
                  value={progress}
                  tone={todayStats.studyMet ? 'emerald' : 'amber'}
                  label="Today's study progress"
                />
              </div>
              <div className="mt-4">
                <Button onClick={() => setQuickLogOpen(true)}>
                  <Timer className="h-4 w-4" />
                  Log study time
                </Button>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
            Mission pace
          </p>
          <p
            className={cn(
              'mt-2 flex items-center gap-1.5 text-lg font-semibold tracking-tight',
              paceTone === 'amber'
                ? 'text-amber-600 dark:text-amber-400'
                : paceTone === 'green'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-zinc-700 dark:text-zinc-300',
            )}
          >
            <PaceIcon className="h-4 w-4" aria-hidden="true" />
            {paceLabel}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
            {summary.dayNumber <= 1
              ? 'Pace is measured from completed days. Protect today and the baseline starts tomorrow.'
              : `${formatDuration(summary.actualThroughYesterdayHours * 3600)} logged vs ${formatDuration(summary.plannedThroughYesterdayHours * 3600)} planned through yesterday.`}
          </p>

          <div className="mt-5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-500 dark:text-zinc-400">Mission progress</span>
              <span className="tabular font-medium text-zinc-700 dark:text-zinc-300">
                {summary.overallPercent.toFixed(1)}%
              </span>
            </div>
            <ProgressBar value={summary.overallPercent} label="Mission progress" />
            <div className="flex items-center justify-between pt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              <span>
                {formatDuration(summary.actualSeconds)} / {MISSION.plannedHours.toLocaleString('en-IN')}h
              </span>
              <span>{summary.daysRemaining} days left</span>
            </div>
          </div>
        </Card>
      </div>

      <Card
        className={cn(
          'overflow-hidden',
          todayStats.complete && 'seal-pop border-emerald-500/30',
        )}
      >
        <CardHeader
          title={todayStats.complete ? `Day ${summary.dayNumber} sealed` : "Today's tasks"}
          subtitle={
            todayStats.complete
              ? 'Study minimum and a solved problem are both recorded. Come back tomorrow.'
              : `Still pending: ${pending.join(', ')}.`
          }
          action={
            todayStats.complete ? (
              <Badge tone="green" dot>
                Complete
              </Badge>
            ) : (
              <Badge tone="amber">{todayStats.tasksMet} / 2</Badge>
            )
          }
        />
        <div className="mt-4 divide-y divide-zinc-100 dark:divide-ink-800">
          <TaskRow
            met={todayStats.studyMet}
            icon={Timer}
            title="Study minimum"
            detail={`${formatDuration(todayStats.studySec)} / ${targetHours}h${
              todayStats.studyMet
                ? ` · minimum met${todayStats.extraSec > 0 ? ` (+${formatDuration(todayStats.extraSec)})` : ''}`
                : ` · ${formatDuration(todayStats.remainingSec)} remaining`
            }`}
            href="#/study"
            action={todayStats.studyMet ? 'Review' : 'Log time'}
            badge={<Badge tone={todayStats.studyMet ? 'green' : 'amber'}>{targetHours}h min</Badge>}
          />
          <TaskRow
            met={todayStats.leetcodeMet}
            icon={Code2}
            title="LeetCode"
            detail={
              todayStats.solvedCount > 0
                ? todayStats.solvedProblems.map((p) => p.name).join(', ')
                : todayStats.attemptedCount > 0
                  ? `${todayStats.attemptedCount} attempted — attempted does not count as solved.`
                  : 'At least one problem must be marked Solved today.'
            }
            href="#/leetcode"
            action={todayStats.leetcodeMet ? 'View' : 'Add problem'}
            badge={
              <Badge tone={todayStats.leetcodeMet ? 'green' : 'amber'}>
                {todayStats.solvedCount} solved
              </Badge>
            }
          />
        </div>
      </Card>

      <PlanCard />

      {daysToStart === 0 ? (
        <WeeklyReviewCard today={today} review={review} />
      ) : null}

      <ProgressPanel />

      <AchievementsPanel state={state} />

      <QuickLogModal open={quickLogOpen} onClose={() => setQuickLogOpen(false)} />
    </div>
  )
}

function EndedView({ summary, state }) {
  const paceTone = summary.pace === 'behind' ? 'amber' : summary.pace === 'ahead' ? 'green' : 'zinc'
  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Final record"
        title="Mission ended"
        description={`The 161-day window closed on ${formatLong(MISSION.end)}. Nothing below has been reset or adjusted.`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={summary.daysCompleted === MISSION.totalDays ? 'green' : 'zinc'}>
              Final
            </Badge>
            <ShareButton
              summary={summary}
              review={computeWeekReview(state, MISSION.end)}
              label="Share final summary"
            />
          </div>
        }
      />
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <ProgressRing
            value={summary.overallPercent}
            size={140}
            stroke={11}
            label={`${summary.overallPercent.toFixed(1)}%`}
            sublabel="of plan"
          />
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              {formatDuration(summary.actualSeconds)} studied of{' '}
              {MISSION.plannedHours.toLocaleString('en-IN')} planned hours
            </h2>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              {summary.daysCompleted} of {MISSION.totalDays} days fully completed ·{' '}
              {summary.missedFullDays} missed · {summary.solvedTotal} problems solved
            </p>
            <div className="mt-4 grid max-w-xs grid-cols-2 gap-3">
              <div>
                <p className="tabular text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                  {summary.streaks.study.longest}
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">longest study streak</p>
              </div>
              <div>
                <p className="tabular text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                  {summary.streaks.leetcode.longest}
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">longest LeetCode streak</p>
              </div>
            </div>
            <div className="mt-4">
              <ProgressBar value={summary.overallPercent} label="Final mission completion" />
            </div>
            <p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
              Final pace through the penultimate day: {paceTone === 'amber' ? 'behind' : paceTone === 'green' ? 'ahead' : 'on pace'}.
            </p>
          </div>
        </div>
      </Card>
      <MetricStrip
        items={[
          {
            label: 'Days completed',
            value: summary.daysCompleted,
            sub: `of ${summary.elapsedDays} elapsed`,
            icon: CalendarCheck,
            accent: true,
          },
          {
            label: 'Days remaining',
            value: summary.daysRemaining,
            sub: `until ${formatShort(MISSION.end)}`,
            icon: Target,
          },
          {
            label: 'Actual study',
            value: formatDuration(summary.actualSeconds),
            sub: `${summary.overallPercent.toFixed(1)}% of ${MISSION.plannedHours.toLocaleString('en-IN')}h plan`,
            icon: Timer,
          },
          {
            label: 'Overall completion',
            value: `${summary.overallPercent.toFixed(1)}%`,
            sub: 'actual ÷ 1,380 planned hours',
            icon: TrendingUp,
            accent: true,
          },
          {
            label: 'Study streak',
            value: `${summary.streaks.study.current} day${summary.streaks.study.current === 1 ? '' : 's'}`,
            sub: `Longest ${summary.streaks.study.longest}`,
            icon: Flame,
          },
          {
            label: 'LeetCode streak',
            value: `${summary.streaks.leetcode.current} day${summary.streaks.leetcode.current === 1 ? '' : 's'}`,
            sub: `Longest ${summary.streaks.leetcode.longest}`,
            icon: Code2,
          },
          {
            label: 'Problems solved',
            value: summary.solvedTotal,
            sub: `${summary.difficulty.Easy}E · ${summary.difficulty.Medium}M · ${summary.difficulty.Hard}H`,
            icon: Trophy,
            accent: true,
          },
          {
            label: 'Grace days used',
            value: summary.stats.filter((day) => day.frozen).length,
            sub: 'One per calendar month max',
            icon: Snowflake,
          },
        ]}
      />
      <ProgressPanel />
      <AchievementsPanel state={state} limit={8} />
    </div>
  )
}

export function Dashboard() {
  const { state, summary } = useApp()
  if (summary.phase === 'ended') return <EndedView summary={summary} state={state} />
  return <ActiveView summary={summary} />
}
