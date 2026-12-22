import { useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Plus,
  Search,
  Trash2,
  Pencil,
} from 'lucide-react'
import { useApp } from '../store/AppContext.jsx'
import { CATEGORIES, MISSION } from '../lib/constants.js'
import {
  addDays,
  formatDuration,
  formatLong,
  formatMonth,
  formatShort,
  formatTimeFromMs,
  formatWeekdayShort,
  formatWeekLabel,
  rangeKeys,
} from '../lib/dates.js'
import {
  currentMonthKeys,
  currentWeekKeys,
  dailyTargetHours,
  isMissionDay,
  missionWeekStart,
} from '../lib/mission.js'
import { computeDayStats } from '../lib/stats.js'
import { loadLastEntry, saveLastEntry } from '../lib/lastEntry.js'
import { cn } from '../lib/utils.js'
import { ProgressRing } from '../components/ProgressRing.jsx'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Field,
  InlineAlert,
  Input,
  Modal,
  PageHeading,
  ProgressBar,
  Select,
  Textarea,
} from '../components/ui.jsx'

const MAX_LOG_DATE = MISSION.end

function categoryColor(id) {
  return CATEGORIES.find((c) => c.id === id)?.color ?? '#71717a'
}

function periodTotals(state, keys, today) {
  let seconds = 0
  let planned = 0
  let sessions = 0
  let fullDays = 0
  keys.forEach((key) => {
    const stats = computeDayStats(state, key, today)
    seconds += stats.studySec
    planned += stats.targetSec
    sessions += stats.sessionCount
    if (stats.complete) fullDays += 1
  })
  return { seconds, planned, sessions, fullDays, days: keys.length }
}

function TodaySummary() {
  const { summary } = useApp()
  const isFinal = summary.phase === 'ended'
  const stats = summary.todayStats ?? (isFinal ? summary.statsMap.get(MISSION.end) : null)
  if (!stats) return null
  const progress = Math.min(100, (stats.studySec / stats.targetSec) * 100)
  return (
    <Card>
      <CardHeader
        title={isFinal ? 'Final day total' : "Today's total"}
        subtitle={isFinal ? `${formatLong(MISSION.end)} · saved sessions only.` : 'Saved sessions only.'}
        icon={Clock3}
      />
      <div className="flex flex-col items-center gap-5 p-5 sm:flex-row">
        <ProgressRing
          value={progress}
          size={100}
          stroke={9}
          label={`${Math.round(progress)}%`}
          sublabel={`of ${stats.targetHours}h`}
          tone={stats.studyMet ? 'emerald' : 'amber'}
        />
        <div className="w-full min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="tabular text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              {formatDuration(stats.studySec)}
            </span>
            <Badge tone={stats.studyMet ? 'green' : 'amber'}>
              {stats.studyMet ? 'Minimum met' : `${formatDuration(stats.remainingSec)} left`}
            </Badge>
          </div>
          <div className="mt-3">
            <ProgressBar
              value={progress}
              tone={stats.studyMet ? 'emerald' : 'amber'}
              label="Today's study minimum"
            />
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-3 text-xs">
            <div>
              <dt className="text-zinc-500 dark:text-zinc-400">Minimum</dt>
              <dd className="mt-0.5 font-medium text-zinc-700 dark:text-zinc-300">
                {stats.targetHours}h {stats.isToday ? 'today' : ''}
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500 dark:text-zinc-400">Sessions</dt>
              <dd className="mt-0.5 font-medium text-zinc-700 dark:text-zinc-300">
                {stats.sessionCount}
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500 dark:text-zinc-400">Remaining</dt>
              <dd className="mt-0.5 font-medium text-zinc-700 dark:text-zinc-300">
                {formatDuration(stats.remainingSec)}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </Card>
  )
}

function ManualEntryForm({ initialDate, onClose, onAdded }) {
  const { dispatch, today, phase, notify } = useApp()
  const [form, setForm] = useState(() => {
    const maxDate = today > MAX_LOG_DATE ? MAX_LOG_DATE : today
    const requested = isMissionDay(initialDate) && initialDate <= maxDate ? initialDate : maxDate
    return {
      date: requested || today,
      category: loadLastEntry().category,
      hours: '',
      minutes: '',
      note: '',
    }
  })
  const [error, setError] = useState('')
  const canLog = phase === 'active'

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
    if (!isMissionDay(form.date)) {
      setError('Choose a date inside the mission window.')
      return
    }
    if (form.date > today) {
      setError('Future dates cannot be logged.')
      return
    }
    dispatch({
      type: 'ADD_SESSION',
      dateKey: form.date,
      category: form.category,
      durationSec,
      note: form.note,
      now: Date.now(),
      today,
    })
    saveLastEntry({ category: form.category, durationSec })
    notify('Manual time added', `${formatDuration(durationSec)} on ${formatShort(form.date)}.`)
    setForm((current) => ({ ...current, hours: '', minutes: '', note: '' }))
    onAdded?.(form.date)
    onClose?.()
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      {!canLog ? (
        <InlineAlert tone="amber" title="Manual logging is closed">
          New records can only be added during the 161-day mission window.
        </InlineAlert>
      ) : null}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Date" htmlFor="manual-date">
          <Input
            id="manual-date"
            type="date"
            min={MISSION.start}
            max={today > MAX_LOG_DATE ? MAX_LOG_DATE : today}
            value={form.date}
            onChange={(event) => setForm((f) => ({ ...f, date: event.target.value }))}
            disabled={!canLog}
            required
          />
        </Field>
        <Field label="Category" htmlFor="manual-category">
          <Select
            id="manual-category"
            value={form.category}
            onChange={(event) => setForm((f) => ({ ...f, category: event.target.value }))}
            disabled={!canLog}
          >
            {CATEGORIES.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Hours" htmlFor="manual-hours">
          <Input
            id="manual-hours"
            type="number"
            min="0"
            max="24"
            inputMode="numeric"
            placeholder="0"
            value={form.hours}
            onChange={(event) => setForm((f) => ({ ...f, hours: event.target.value }))}
            disabled={!canLog}
          />
        </Field>
        <Field label="Minutes" htmlFor="manual-minutes">
          <Input
            id="manual-minutes"
            type="number"
            min="0"
            max="59"
            inputMode="numeric"
            placeholder="0"
            value={form.minutes}
            onChange={(event) => setForm((f) => ({ ...f, minutes: event.target.value }))}
            disabled={!canLog}
          />
        </Field>
      </div>
      <Field label="What did you study?" htmlFor="manual-note">
        <Textarea
          id="manual-note"
          rows={2}
          maxLength={280}
          placeholder="e.g. Sliding window problems, notes on two pointers"
          value={form.note}
          onChange={(event) => setForm((f) => ({ ...f, note: event.target.value }))}
          disabled={!canLog}
        />
      </Field>
      {error ? (
        <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
          Time is recorded exactly as you enter it.
        </p>
        <div className="flex shrink-0 gap-2">
          {onClose ? (
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
          ) : null}
          <Button type="submit" disabled={!canLog}>
            <Plus className="h-4 w-4" />
            Add time
          </Button>
        </div>
      </div>
    </form>
  )
}

function EditSessionModal({ open, onClose, session, dateKey }) {
  const { dispatch, today, notify } = useApp()
  const [form, setForm] = useState({ hours: '0', minutes: '0', category: 'DSA', note: '' })
  const [error, setError] = useState('')

  useEffect(() => {
    if (!session) return
    setForm({
      hours: String(Math.floor(session.durationSec / 3600)),
      minutes: String(Math.floor((session.durationSec % 3600) / 60)),
      category: session.category,
      note: session.note || '',
    })
    setError('')
  }, [session])

  const submit = (event) => {
    event.preventDefault()
    const hours = Number(form.hours || 0)
    const minutes = Number(form.minutes || 0)
    if (
      !Number.isFinite(hours) ||
      !Number.isFinite(minutes) ||
      hours < 0 ||
      minutes < 0 ||
      minutes > 59
    ) {
      setError('Enter a valid duration.')
      return
    }
    const durationSec = Math.floor(hours * 3600 + minutes * 60)
    if (durationSec < 60) {
      setError('A session must be at least one minute.')
      return
    }
    if (durationSec > 86400) {
      setError('A single entry cannot exceed 24 hours.')
      return
    }
    dispatch({
      type: 'UPDATE_SESSION',
      dateKey,
      id: session.id,
      durationSec,
      category: form.category,
      note: form.note,
      today,
    })
    notify('Study time updated', `${formatDuration(durationSec)} on ${formatShort(dateKey)}.`)
    onClose()
  }

  if (!session) return null
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit study entry"
      description="Update the hours, category, or what you studied."
    >
      <form onSubmit={submit} noValidate className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Hours" htmlFor="edit-hours">
            <Input
              id="edit-hours"
              type="number"
              min="0"
              max="24"
              value={form.hours}
              onChange={(event) => setForm((f) => ({ ...f, hours: event.target.value }))}
            />
          </Field>
          <Field label="Minutes" htmlFor="edit-minutes">
            <Input
              id="edit-minutes"
              type="number"
              min="0"
              max="59"
              value={form.minutes}
              onChange={(event) => setForm((f) => ({ ...f, minutes: event.target.value }))}
            />
          </Field>
        </div>
        <Field label="Category" htmlFor="edit-category">
          <Select
            id="edit-category"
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
        <Field label="What did you study?" htmlFor="edit-note">
          <Textarea
            id="edit-note"
            rows={2}
            maxLength={280}
            value={form.note}
            onChange={(event) => setForm((f) => ({ ...f, note: event.target.value }))}
          />
        </Field>
        {error ? (
          <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save changes</Button>
        </div>
      </form>
    </Modal>
  )
}

function DeleteSessionModal({ open, onClose, session, dateKey }) {
  const { dispatch, notify, dismissToast } = useApp()
  if (!session) return null
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Delete this study entry?"
      description="This removes the time from the daily record. You can undo right after."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              const removed = session
              dispatch({ type: 'DELETE_SESSION', dateKey, id: removed.id })
              const toastId = notify(
                'Study entry deleted',
                `${formatShort(dateKey)} record updated.`,
                'warning',
                {
                  duration: 7000,
                  action: {
                    label: 'Undo',
                    onClick: () => {
                      dispatch({ type: 'RESTORE_SESSION', dateKey, session: removed })
                      dismissToast(toastId)
                      notify(
                        'Study entry restored',
                        `${formatDuration(removed.durationSec)} on ${formatShort(dateKey)}.`,
                      )
                    },
                  },
                },
              )
              onClose()
            }}
          >
            Delete entry
          </Button>
        </>
      }
    >
      <div className="rounded-xl border border-zinc-200 p-3 text-sm dark:border-ink-700">
        <p className="font-medium text-zinc-800 dark:text-zinc-200">{session.category}</p>
        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
          {formatDuration(session.durationSec)}
        </p>
      </div>
    </Modal>
  )
}

function HistorySection({ selectedDate, setSelectedDate }) {
  const { state, today, phase } = useApp()
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const stats = useMemo(
    () => computeDayStats(state, selectedDate, today),
    [state, selectedDate, today],
  )
  const sessions = useMemo(
    () =>
      (state.days[selectedDate]?.sessions ?? [])
        .slice()
        .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)),
    [state.days, selectedDate],
  )
  const normalizedQuery = query.trim().toLowerCase()
  const filtering = normalizedQuery.length > 0 || category !== 'all'

  const searchResults = useMemo(() => {
    if (!filtering) return []
    const maxKey = today > MISSION.end ? MISSION.end : today
    const results = []
    Object.keys(state.days)
      .filter((key) => key >= MISSION.start && key <= maxKey)
      .forEach((key) => {
        const day = state.days[key]
        ;(day.sessions || []).forEach((session) => {
          if (category !== 'all' && session.category !== category) return
          if (normalizedQuery) {
            const categoryLabel =
              CATEGORIES.find((item) => item.id === session.category)?.label || ''
            const haystack = [
              session.category,
              categoryLabel,
              session.note || '',
              key,
              formatShort(key),
              formatLong(key),
              formatWeekdayShort(key),
            ]
              .join(' ')
              .toLowerCase()
            if (!haystack.includes(normalizedQuery)) return
          }
          results.push({ session, dateKey: key })
        })
      })
    results.sort((a, b) => {
      if (a.dateKey === b.dateKey) {
        return (b.session.createdAt || 0) - (a.session.createdAt || 0)
      }
      return a.dateKey < b.dateKey ? 1 : -1
    })
    return results
  }, [filtering, category, normalizedQuery, state.days, today])

  const displayed = filtering
    ? searchResults
    : sessions.map((session) => ({ session, dateKey: selectedDate }))
  const clearFilters = () => {
    setQuery('')
    setCategory('all')
  }
  const maxDate = today > MISSION.end ? MISSION.end : today
  const minDate = MISSION.start
  const canNext = selectedDate < maxDate
  const canPrev = selectedDate > minDate

  const statusBadge = () => {
    if (selectedDate > today) return <Badge tone="zinc">Future</Badge>
    if (stats.complete) return <Badge tone="green" dot>Complete</Badge>
    if (selectedDate === today) return <Badge tone="amber" dot>In progress</Badge>
    return <Badge tone="red" dot>Incomplete</Badge>
  }

  const recentKeys = useMemo(() => {
    const anchor = phase === 'ended' ? MISSION.end : today
    const start = addDays(anchor, -6) < MISSION.start ? MISSION.start : addDays(anchor, -6)
    return rangeKeys(start, anchor)
  }, [phase, today])

  return (
    <Card>
      <CardHeader
        title="Daily records"
        subtitle="Every date keeps its own sessions. Past misses stay visible."
        icon={CalendarDays}
        action={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedDate(today > MISSION.end ? MISSION.end : today)}
          >
            Today
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2 px-5 pt-4">
        <Button
          variant="secondary"
          size="icon"
          onClick={() => setSelectedDate(addDays(selectedDate, -1))}
          disabled={!canPrev}
          aria-label="Previous day"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="min-w-44 flex-1 sm:max-w-44">
          <Input
            type="date"
            min={minDate}
            max={maxDate}
            value={selectedDate}
            onChange={(event) => {
              if (event.target.value) setSelectedDate(event.target.value)
            }}
            aria-label="Select a date"
          />
        </div>
        <Button
          variant="secondary"
          size="icon"
          onClick={() => setSelectedDate(addDays(selectedDate, 1))}
          disabled={!canNext}
          aria-label="Next day"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
        <div className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto">
          {statusBadge()}
          <Badge tone="zinc">{dailyTargetHours(selectedDate)}h min</Badge>
        </div>
      </div>

      {recentKeys.length ? (
        <div className="flex gap-1.5 overflow-x-auto px-4 pb-1 pt-4 sm:flex-wrap sm:px-5">
          {recentKeys.map((key) => {
            const dayStats = computeDayStats(state, key, today)
            const active = key === selectedDate
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedDate(key)}
                className={cn(
                  'flex min-h-11 min-w-11 shrink-0 basis-11 flex-col items-center justify-center rounded-lg border px-1 py-1 text-[11px] sm:flex-none sm:px-2',
                  active
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                    : 'border-zinc-200 text-zinc-500 hover:border-zinc-300 dark:border-ink-700 dark:text-zinc-400',
                )}
                title={`${formatShort(key)} · ${formatDuration(dayStats.studySec)}`}
              >
                <span>{formatWeekdayShort(key)}</span>
                <span className="mt-0.5 text-[11px] font-semibold tabular">{key.slice(8)}</span>
                <span
                  className={cn(
                    'mt-1 h-1 w-4 rounded-full',
                    dayStats.complete
                      ? 'bg-emerald-500'
                      : dayStats.studyMet
                        ? 'bg-amber-500'
                        : 'bg-red-500/70',
                  )}
                />
              </button>
            )
          })}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2 px-5 pt-4">
        <div className="relative min-w-44 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500 dark:text-zinc-400" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search notes, date, or category"
            className="pl-8"
            aria-label="Search study entries"
          />
        </div>
        <div className="w-full sm:w-44">
          <Select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="Filter by category"
          >
            <option value="all">All categories</option>
            {CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="p-5 pt-4">
        {filtering ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {searchResults.length} matching {searchResults.length === 1 ? 'entry' : 'entries'}
              {normalizedQuery ? ` for “${query.trim()}”` : ''}
            </p>
            <Button variant="secondary" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        ) : (
          <div className="mb-4 grid grid-cols-3 gap-2 rounded-xl border border-zinc-200 p-3 dark:border-ink-700">
            <div>
              <p className="text-[11px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                Studied
              </p>
              <p className="tabular mt-0.5 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                {formatDuration(stats.studySec)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                Minimum
              </p>
              <p className="tabular mt-0.5 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                {stats.targetHours}h
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                Remaining
              </p>
              <p className="tabular mt-0.5 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                {formatDuration(stats.remainingSec)}
              </p>
            </div>
          </div>
        )}

        {displayed.length ? (
          <ul className="divide-y divide-zinc-100 dark:divide-ink-800">
            {displayed.map(({ session, dateKey }) => (
              <li key={`${dateKey}-${session.id}`} className="flex items-start gap-3 py-3">
                <span
                  className="mt-1 h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: categoryColor(session.category) }}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                      {session.category}
                    </p>
                    <Badge tone="zinc">Manual</Badge>
                    {filtering ? (
                      <Badge tone="zinc">{formatShort(dateKey)}</Badge>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                    {filtering ? `${formatLong(dateKey)} · ` : ''}
                    {formatDuration(session.durationSec)} · logged at{' '}
                    {formatTimeFromMs(session.createdAt)}
                  </p>
                  {session.note ? (
                    <p className="mt-1 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                      {session.note}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setEditing({ session, dateKey })}
                    aria-label={`Edit ${session.category} entry`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setDeleting({ session, dateKey })}
                    aria-label={`Delete ${session.category} entry`}
                    className="text-zinc-500 hover:text-red-500 dark:text-zinc-400 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : filtering ? (
          <EmptyState
            icon={Search}
            title="No matching study entries"
            description="Try another date, category, or clear the filters."
          >
            <Button variant="secondary" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          </EmptyState>
        ) : (
          <EmptyState
            icon={Clock3}
            title="No study logged on this date"
            description="Add your study time manually. A date with no study stays incomplete."
          />
        )}
      </div>

      <EditSessionModal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        session={editing?.session ?? null}
        dateKey={editing?.dateKey ?? selectedDate}
      />
      <DeleteSessionModal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        session={deleting?.session ?? null}
        dateKey={deleting?.dateKey ?? selectedDate}
      />
    </Card>
  )
}

function PeriodCards() {
  const { state, today, phase } = useApp()
  const anchor = phase === 'ended' ? MISSION.end : today
  // Weeks are mission weeks: Day 1–7 (1–7 Jan), Day 8–14 (8–14 Jan), …
  const weekKeys = useMemo(() => currentWeekKeys(anchor), [anchor])
  // Months include every mission day in that calendar month, so targets are full.
  const monthKeys = useMemo(() => currentMonthKeys(anchor), [anchor])
  const week = periodTotals(state, weekKeys, today)
  const month = periodTotals(state, monthKeys, today)

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {[
        {
          label: 'This week',
          data: week,
          sub: formatWeekLabel(missionWeekStart(anchor)),
        },
        { label: 'This month', data: month, sub: formatMonth(anchor.slice(0, 7)) },
      ].map((period) => {
        const progress = period.data.planned
          ? Math.min(100, (period.data.seconds / period.data.planned) * 100)
          : 0
        return (
          <div
            key={period.label}
            className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-soft dark:border-ink-700/80 dark:bg-ink-850"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                {period.label}
              </span>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">{period.sub}</span>
            </div>
            <p className="tabular mt-2 text-xl font-semibold text-zinc-900 dark:text-zinc-50">
              {formatDuration(period.data.seconds)}
              <span className="ml-1 text-xs font-normal text-zinc-500 dark:text-zinc-400">
                / {Math.round(period.data.planned / 3600)}h
              </span>
            </p>
            <ProgressBar
              value={progress}
              className="mt-2 h-1.5"
              tone={progress >= 100 ? 'emerald' : 'amber'}
              label={`${period.label} study progress`}
            />
            <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              {period.data.sessions} sessions · {period.data.fullDays} complete days
            </p>
          </div>
        )
      })}
    </div>
  )
}

function requestedStudyDate() {
  const rawQuery = window.location.hash.split('?')[1] || ''
  const requested = new URLSearchParams(rawQuery).get('date')
  return requested && isMissionDay(requested) ? requested : null
}

function fallbackStudyDate(phase, today) {
  if (phase === 'ended') return MISSION.end
  return today > MISSION.end ? MISSION.end : today
}

export function StudyTracker() {
  const { today, phase } = useApp()
  const [addOpen, setAddOpen] = useState(false)
  const [selectedDate, setSelectedDate] = useState(() => {
    const fallback = fallbackStudyDate(phase, today)
    const requested = requestedStudyDate()
    if (!requested) return fallback
    return requested > fallback ? fallback : requested
  })

  useEffect(() => {
    const maxDate = today > MISSION.end ? MISSION.end : today
    if (selectedDate > maxDate) setSelectedDate(maxDate)
  }, [today, selectedDate])

  useEffect(() => {
    const onHashChange = () => {
      if (!window.location.hash.startsWith('#/study')) return
      const maxDate = fallbackStudyDate(phase, today)
      const requested = requestedStudyDate()
      setSelectedDate(requested && requested <= maxDate ? requested : maxDate)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [phase, today])

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeading
        title="Study tracker"
        description="Log how many hours you studied and what you covered. Minimum 8h on weekdays and 10h on weekends — extra time always counts."
        action={
          <>
            <Badge tone="green">Min 8h weekday</Badge>
            <Badge tone="violet">Min 10h weekend</Badge>
            <Button onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" />
              Add study time
            </Button>
          </>
        }
      />

      <TodaySummary />

      <HistorySection selectedDate={selectedDate} setSelectedDate={setSelectedDate} />

      <PeriodCards />

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add study time"
        description="Enter how many hours you studied and what you covered. The date starts on the record you are viewing."
      >
        <ManualEntryForm
          initialDate={selectedDate}
          onClose={() => setAddOpen(false)}
          onAdded={(dateKey) => {
            if (dateKey && dateKey <= today) setSelectedDate(dateKey)
          }}
        />
      </Modal>

      <p className="mx-auto max-w-3xl text-center text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
        Minimums are derived from the weekday in Asia/Kolkata: 8h weekdays, 10h weekends. Extra
        time always counts. A day is only complete when the study minimum and at least one solved
        LeetCode problem are both recorded. Records are never reset automatically.
      </p>
    </div>
  )
}
