import { useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  Circle,
  CircleDashed,
  Code2,
  ExternalLink,
  Flame,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  Trophy,
} from 'lucide-react'
import { useApp } from '../store/AppContext.jsx'
import { DIFFICULTIES, MISSION } from '../lib/constants.js'
import { formatLong, formatShort } from '../lib/dates.js'
import { getMonthBuckets, getWeekBuckets } from '../lib/stats.js'
import {
  findDuplicateProblem,
  isValidLeetCodeUrl,
  nameFromLeetCodeUrl,
} from '../lib/stats.js'
import { cn } from '../lib/utils.js'
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  EmptyState,
  Field,
  InlineAlert,
  Input,
  Modal,
  PageHeading,
  Select,
  Textarea,
} from '../components/ui.jsx'

const TOPIC_SUGGESTIONS = [
  'Arrays',
  'Hash Map',
  'Two Pointers',
  'Sliding Window',
  'Binary Search',
  'Stack',
  'Queue',
  'Linked List',
  'Trees',
  'Graphs',
  'Heap',
  'Dynamic Programming',
  'Greedy',
  'Backtracking',
  'Tries',
  'Intervals',
  'Math',
  'Bit Manipulation',
]

function difficultyTone(difficulty) {
  if (difficulty === 'Easy') return 'green'
  if (difficulty === 'Medium') return 'amber'
  return 'red'
}

function StatCard({ label, value, sub, icon: Icon, accent }) {
  return (
    <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-soft dark:border-ink-700/80 dark:bg-ink-850">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
          {label}
        </span>
        {Icon ? (
          <Icon
            className={cn('h-3.5 w-3.5', accent ? 'text-emerald-500' : 'text-zinc-500 dark:text-zinc-400')}
            aria-hidden="true"
          />
        ) : null}
      </div>
      <p className="tabular mt-2 text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
        {value}
      </p>
      {sub ? <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">{sub}</p> : null}
    </div>
  )
}

function TodayCard() {
  const { summary } = useApp()
  const stats = summary.todayStats
  if (!stats) {
    return (
      <Card>
        <CardHeader title="Today's LeetCode" subtitle="The daily minimum is one solved problem." icon={Code2} />
        <div className="p-5">
          <EmptyState
            icon={Code2}
            title="No active mission day"
            description="Today's LeetCode status appears once the mission is active."
          />
        </div>
      </Card>
    )
  }
  const solved = stats.solvedProblems
  const attempted = stats.attemptedProblems
  const tone = solved.length > 0 ? 'green' : attempted.length > 0 ? 'amber' : 'zinc'
  return (
    <Card>
      <CardHeader
        title="Today's LeetCode"
        subtitle="At least one Solved problem is required. Attempted never counts."
        icon={Code2}
        action={<Badge tone={tone} dot>{solved.length > 0 ? 'Solved' : attempted.length > 0 ? 'Attempted only' : 'Not started'}</Badge>}
      />
      <div className="p-5">
        <div className="flex items-start gap-3">
          <span
            className={cn(
              'grid h-11 w-11 shrink-0 place-items-center rounded-xl border',
              solved.length > 0
                ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-500'
                : 'border-zinc-200 bg-zinc-50 text-zinc-300 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-600',
            )}
          >
            {solved.length > 0 ? (
              <CheckCircle2 className="h-5 w-5" />
            ) : attempted.length > 0 ? (
              <CircleDashed className="h-5 w-5 text-amber-500" />
            ) : (
              <Circle className="h-5 w-5" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {solved.length > 0
                ? `${solved.length} solved today`
                : attempted.length > 0
                  ? 'Attempted, but nothing solved yet'
                  : 'No problem solved today'}
            </p>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {attempted.length > 0
                ? `${attempted.length} attempted ${attempted.length === 1 ? 'entry' : 'entries'} — excluded from solved counts.`
                : 'Solve it, then log it below. The record is yours to keep honest.'}
            </p>
          </div>
          <ButtonLink
            href="https://leetcode.com/problemset/"
            target="_blank"
            rel="noopener noreferrer"
            size="sm"
            className="shrink-0"
          >
            Solve today's
            <ExternalLink className="h-3 w-3" />
          </ButtonLink>
        </div>

        {solved.length ? (
          <ul className="mt-4 space-y-2">
            {solved.map((problem) => (
              <li
                key={problem.id}
                className="flex flex-wrap items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 dark:border-ink-700"
              >
                <Badge tone={difficultyTone(problem.difficulty)}>{problem.difficulty}</Badge>
                {problem.starred ? (
                  <Star
                    className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500"
                    aria-label="Marked to do again"
                  />
                ) : null}
                <span className="min-w-0 flex-1 truncate text-xs font-medium text-zinc-800 dark:text-zinc-200">
                  {problem.name}
                </span>
                {problem.topic ? (
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">{problem.topic}</span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
        {attempted.length ? (
          <ul className="mt-2 space-y-1.5">
            {attempted.map((problem) => (
              <li key={problem.id} className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                <CircleDashed className="h-3 w-3 shrink-0 text-amber-500" />
                {problem.starred ? (
                  <Star
                    className="h-3 w-3 shrink-0 fill-amber-400 text-amber-500"
                    aria-label="Marked to do again"
                  />
                ) : null}
                <span className="truncate">{problem.name}</span>
                <span className="text-zinc-500 dark:text-zinc-400">attempted</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Card>
  )
}

function StreakCard() {
  const { summary } = useApp()
  const streak = summary.streaks.leetcode
  return (
    <Card className="flex flex-col justify-between p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">LeetCode streak</span>
        <span className="grid h-8 w-8 place-items-center rounded-lg border border-sky-500/20 bg-sky-500/10 text-sky-500">
          <Flame className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-4">
        <div className="flex items-baseline gap-2">
          <span className="tabular text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            {streak.current}
          </span>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            day{streak.current === 1 ? '' : 's'}
          </span>
        </div>
        <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
          Longest: {streak.longest} days
        </p>
        <p className="mt-3 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
          {streak.anchorMet
            ? 'Today is counted. Keep the chain unbroken.'
            : 'Solve one problem today to extend the streak.'}
        </p>
      </div>
    </Card>
  )
}

function AddProblemForm() {
  const { state, dispatch, today, phase, notify } = useApp()
  const [form, setForm] = useState({
    date: today,
    name: '',
    url: '',
    difficulty: 'Easy',
    topic: '',
    status: 'solved',
    starred: false,
    mistake: '',
  })
  const [error, setError] = useState('')
  const canLog = phase === 'active'

  const submit = (event) => {
    event.preventDefault()
    setError('')
    const name = form.name.trim()
    const url = form.url.trim()
    if (!name) {
      setError('Enter the problem name.')
      return
    }
    if (!isValidLeetCodeUrl(url)) {
      setError('Enter a valid LeetCode problem URL (https://leetcode.com/problems/...).')
      return
    }
    if (form.date > today) {
      setError('Future problems cannot be logged.')
      return
    }
    if (form.date < MISSION.start || form.date > MISSION.end) {
      setError('Choose a date inside the mission window.')
      return
    }
    const day = state.days[form.date]
    const duplicate = findDuplicateProblem(day, { name, url })
    if (duplicate) {
      setError(`"${duplicate.name}" is already logged on ${formatShort(form.date)}.`)
      return
    }
    dispatch({
      type: 'ADD_PROBLEM',
      dateKey: form.date,
      problem: {
        name,
        url,
        difficulty: form.difficulty,
        topic: form.topic,
        status: form.status,
        starred: form.starred,
        mistake: form.mistake,
      },
      now: Date.now(),
      today,
    })
    notify(
      form.status === 'solved' ? 'Problem solved' : 'Attempt recorded',
      form.status === 'solved'
        ? `${name} · ${form.difficulty}`
        : `${name} · attempted does not count as solved.`,
      form.status === 'solved' ? 'success' : 'warning',
    )
    setForm((current) => ({
      ...current,
      name: '',
      url: '',
      topic: '',
      starred: false,
      mistake: '',
    }))
  }

  return (
    <Card>
      <CardHeader
        title="Log a problem"
        subtitle="Duplicate entries for the same problem on the same day are blocked."
        icon={Plus}
        action={<Badge tone="green">Minimum 1 solved</Badge>}
      />
      <form onSubmit={submit} className="space-y-3 p-5">
        {!canLog ? (
          <InlineAlert tone="amber" title="Logging is closed">
            Problems can only be added during the mission window. The record stays read-only after
            the mission ends.
          </InlineAlert>
        ) : null}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date solved" htmlFor="lc-date">
            <Input
              id="lc-date"
              type="date"
              min={MISSION.start}
              max={today > MISSION.end ? MISSION.end : today}
              value={form.date}
              onChange={(event) => setForm((f) => ({ ...f, date: event.target.value }))}
              disabled={!canLog}
              required
            />
          </Field>
          <Field label="Difficulty" htmlFor="lc-difficulty">
            <Select
              id="lc-difficulty"
              value={form.difficulty}
              onChange={(event) => setForm((f) => ({ ...f, difficulty: event.target.value }))}
              disabled={!canLog}
            >
              {DIFFICULTIES.map((difficulty) => (
                <option key={difficulty.id} value={difficulty.id}>
                  {difficulty.id}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Problem name" htmlFor="lc-name">
          <Input
            id="lc-name"
            placeholder="e.g. Two Sum"
            value={form.name}
            onChange={(event) => setForm((f) => ({ ...f, name: event.target.value }))}
            disabled={!canLog}
            maxLength={200}
            required
          />
        </Field>
        <Field
          label="LeetCode URL"
          htmlFor="lc-url"
          hint="Only leetcode.com/problems/... links are accepted."
        >
          <Input
            id="lc-url"
            type="url"
            placeholder="https://leetcode.com/problems/two-sum/"
            value={form.url}
            onChange={(event) => setForm((f) => ({ ...f, url: event.target.value }))}
            onBlur={() => {
              if (!form.name && isValidLeetCodeUrl(form.url)) {
                setForm((f) => ({ ...f, name: nameFromLeetCodeUrl(f.url) }))
              }
            }}
            disabled={!canLog}
            required
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Topic / pattern" htmlFor="lc-topic">
            <Input
              id="lc-topic"
              list="topic-suggestions"
              placeholder="Hash Map"
              value={form.topic}
              onChange={(event) => setForm((f) => ({ ...f, topic: event.target.value }))}
              disabled={!canLog}
              maxLength={100}
            />
            <datalist id="topic-suggestions">
              {TOPIC_SUGGESTIONS.map((topic) => (
                <option key={topic} value={topic} />
              ))}
            </datalist>
          </Field>
          <Field label="Status" htmlFor="lc-status">
            <Select
              id="lc-status"
              value={form.status}
              onChange={(event) => setForm((f) => ({ ...f, status: event.target.value }))}
              disabled={!canLog}
            >
              <option value="solved">Solved</option>
              <option value="attempted">Attempted (not counted)</option>
            </Select>
          </Field>
        </div>
        <label
          className={cn(
            'flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors',
            form.starred
              ? 'border-amber-500/40 bg-amber-500/[0.06]'
              : 'border-zinc-200 hover:border-zinc-300 dark:border-ink-700 dark:hover:border-ink-600',
            !canLog && 'cursor-not-allowed opacity-70',
          )}
        >
          <input
            type="checkbox"
            checked={form.starred}
            onChange={(event) => setForm((f) => ({ ...f, starred: event.target.checked }))}
            disabled={!canLog}
            className="mt-0.5 h-4 w-4 shrink-0 accent-amber-500"
          />
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200">
              <Star
                className={cn(
                  'h-3.5 w-3.5',
                  form.starred ? 'fill-amber-400 text-amber-500' : 'text-zinc-400',
                )}
              />
              Mark to do again (tricky / took hints)
            </span>
            <span className="mt-0.5 block text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
              Starred problems stay highlighted in your history so you can revisit them.
            </span>
          </span>
        </label>
        <Field
          label="What was the problem / your mistake? (optional)"
          htmlFor="lc-mistake"
          hint="Shown with the problem when you revise so you do not repeat it."
        >
          <Textarea
            id="lc-mistake"
            rows={3}
            maxLength={500}
            placeholder="e.g. Missed the duplicate edge case; needed a hint for the window shrink condition."
            value={form.mistake}
            onChange={(event) => setForm((f) => ({ ...f, mistake: event.target.value }))}
            disabled={!canLog}
          />
        </Field>
        {error ? (
          <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end pt-1">
          <Button type="submit" disabled={!canLog}>
            <Plus className="h-4 w-4" />
            Add problem
          </Button>
        </div>
      </form>
    </Card>
  )
}

function WeeklyMonthlyCard() {
  const { state, today } = useApp()
  const weeks = useMemo(() => getWeekBuckets(state, today, 5), [state, today])
  const months = useMemo(() => getMonthBuckets(state, today), [state, today])
  const currentWeek = weeks.at(-1)
  const currentMonth = months.at(-1)

  return (
    <Card>
      <CardHeader
        title="Solved volume"
        subtitle="Only solved problems. Attempts are tracked separately."
        icon={Trophy}
      />
      <div className="p-5">
        <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-zinc-200 p-3 dark:border-ink-700">
                <p className="text-[11px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  This week
                </p>
                <p className="tabular mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                  {currentWeek?.solved ?? 0}
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                  {currentWeek?.label ?? '—'}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200 p-3 dark:border-ink-700">
                <p className="text-[11px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  This month
                </p>
                <p className="tabular mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                  {currentMonth?.solved ?? 0}
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                  {currentMonth?.label ?? '—'}
                </p>
              </div>
            </div>
            {weeks.length > 1 ? (
              <div className="mt-4">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
                  Recent weeks
                </p>
                <ul className="space-y-1.5">
                  {weeks
                    .slice(-4)
                    .reverse()
                    .map((week) => (
                      <li
                        key={week.start}
                        className="flex items-center justify-between gap-3 text-[11px]"
                      >
                        <span className="text-zinc-500 dark:text-zinc-400">{week.label}</span>
                        <span className="tabular font-medium text-zinc-700 dark:text-zinc-300">
                          {week.solved}
                        </span>
                      </li>
                    ))}
                </ul>
              </div>
            ) : null}
      </div>
    </Card>
  )
}

function EditProblemModal({ open, onClose, editing }) {
  const { state, dispatch, today, notify } = useApp()
  const [form, setForm] = useState({
    name: '',
    url: '',
    difficulty: 'Easy',
    topic: '',
    status: 'solved',
    starred: false,
    mistake: '',
  })
  const [error, setError] = useState('')

  useEffect(() => {
    if (!editing) return
    setForm({
      name: editing.problem.name,
      url: editing.problem.url,
      difficulty: editing.problem.difficulty,
      topic: editing.problem.topic || '',
      status: editing.problem.status,
      starred: editing.problem.starred === true,
      mistake: editing.problem.mistake || '',
    })
    setError('')
  }, [editing])

  const submit = (event) => {
    event.preventDefault()
    setError('')
    const name = form.name.trim()
    const url = form.url.trim()
    if (!name) {
      setError('Enter the problem name.')
      return
    }
    if (!isValidLeetCodeUrl(url)) {
      setError('Enter a valid LeetCode problem URL.')
      return
    }
    const day = state.days[editing.dateKey]
    const duplicate = findDuplicateProblem(day, { name, url })
    if (duplicate && duplicate.id !== editing.problem.id) {
      setError(`"${duplicate.name}" is already logged on this date.`)
      return
    }
    dispatch({
      type: 'UPDATE_PROBLEM',
      dateKey: editing.dateKey,
      id: editing.problem.id,
      patch: {
        name,
        url,
        difficulty: form.difficulty,
        topic: form.topic,
        status: form.status,
        starred: form.starred,
        mistake: form.mistake,
      },
      today,
    })
    notify('Problem updated', `${name} · ${formatShort(editing.dateKey)}`)
    onClose()
  }

  if (!editing) return null
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit problem"
      description={`Logged on ${formatLong(editing.dateKey)}. The date is fixed; delete and re-add to move it.`}
    >
      <form onSubmit={submit} className="space-y-3">
        <Field label="Problem name" htmlFor="edit-lc-name">
          <Input
            id="edit-lc-name"
            value={form.name}
            onChange={(event) => setForm((f) => ({ ...f, name: event.target.value }))}
            maxLength={200}
            required
          />
        </Field>
        <Field label="LeetCode URL" htmlFor="edit-lc-url">
          <Input
            id="edit-lc-url"
            type="url"
            value={form.url}
            onChange={(event) => setForm((f) => ({ ...f, url: event.target.value }))}
            required
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Difficulty" htmlFor="edit-lc-difficulty">
            <Select
              id="edit-lc-difficulty"
              value={form.difficulty}
              onChange={(event) => setForm((f) => ({ ...f, difficulty: event.target.value }))}
            >
              {DIFFICULTIES.map((difficulty) => (
                <option key={difficulty.id} value={difficulty.id}>
                  {difficulty.id}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Status" htmlFor="edit-lc-status">
            <Select
              id="edit-lc-status"
              value={form.status}
              onChange={(event) => setForm((f) => ({ ...f, status: event.target.value }))}
            >
              <option value="solved">Solved</option>
              <option value="attempted">Attempted (not counted)</option>
            </Select>
          </Field>
        </div>
        <Field label="Topic / pattern" htmlFor="edit-lc-topic">
          <Input
            id="edit-lc-topic"
            value={form.topic}
            onChange={(event) => setForm((f) => ({ ...f, topic: event.target.value }))}
            maxLength={100}
          />
        </Field>
        <label
          className={cn(
            'flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors',
            form.starred
              ? 'border-amber-500/40 bg-amber-500/[0.06]'
              : 'border-zinc-200 hover:border-zinc-300 dark:border-ink-700 dark:hover:border-ink-600',
          )}
        >
          <input
            type="checkbox"
            checked={form.starred}
            onChange={(event) => setForm((f) => ({ ...f, starred: event.target.checked }))}
            className="mt-0.5 h-4 w-4 shrink-0 accent-amber-500"
          />
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200">
              <Star
                className={cn(
                  'h-3.5 w-3.5',
                  form.starred ? 'fill-amber-400 text-amber-500' : 'text-zinc-400',
                )}
              />
              Mark to do again (tricky / took hints)
            </span>
            <span className="mt-0.5 block text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
              Starred problems stay highlighted in your history.
            </span>
          </span>
        </label>
        <Field
          label="What was the problem / your mistake? (optional)"
          htmlFor="edit-lc-mistake"
          hint="Shown with the problem when you revise."
        >
          <Textarea
            id="edit-lc-mistake"
            rows={3}
            maxLength={500}
            value={form.mistake}
            onChange={(event) => setForm((f) => ({ ...f, mistake: event.target.value }))}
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

function DeleteProblemModal({ open, onClose, deleting }) {
  const { dispatch, notify, dismissToast } = useApp()
  if (!deleting) return null
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Delete this problem?"
      description="It will be removed from the record and from all counts. You can undo right after."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              const removed = deleting
              dispatch({
                type: 'DELETE_PROBLEM',
                dateKey: removed.dateKey,
                id: removed.problem.id,
              })
              const toastId = notify('Problem deleted', removed.problem.name, 'warning', {
                duration: 7000,
                action: {
                  label: 'Undo',
                  onClick: () => {
                    dispatch({
                      type: 'RESTORE_PROBLEM',
                      dateKey: removed.dateKey,
                      problem: removed.problem,
                    })
                    dismissToast(toastId)
                    notify('Problem restored', `${removed.problem.name} is back in the record.`)
                  },
                },
              })
              onClose()
            }}
          >
            Delete problem
          </Button>
        </>
      }
    >
      <div className="rounded-xl border border-zinc-200 p-3 text-sm dark:border-ink-700">
        <p className="font-medium text-zinc-800 dark:text-zinc-200">{deleting.problem.name}</p>
        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
          {deleting.problem.difficulty} · {deleting.problem.status} ·{' '}
          {formatShort(deleting.dateKey)}
        </p>
      </div>
    </Modal>
  )
}

function History() {
  const { state, dispatch, today, notify } = useApp()
  const [query, setQuery] = useState('')
  const [difficulty, setDifficulty] = useState('all')
  const [status, setStatus] = useState('all')
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [visibleCount, setVisibleCount] = useState(7)

  useEffect(() => {
    setVisibleCount(7)
  }, [query, difficulty, status])

  // Build history from the real day records, newest first, with filters applied.
  const groupsFromSummary = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return summaryGroups(state, today, { normalized, difficulty, status })
  }, [state, today, query, difficulty, status])
  const visibleGroups = groupsFromSummary.slice(0, visibleCount)

  const toggleStatus = (dayKey, problem) => {
    dispatch({ type: 'TOGGLE_PROBLEM_STATUS', dateKey: dayKey, id: problem.id, today })
    notify(
      problem.status === 'solved' ? 'Marked as attempted' : 'Marked as solved',
      problem.status === 'solved'
        ? `${problem.name} no longer counts as solved.`
        : `${problem.name} now counts toward the daily minimum.`,
      problem.status === 'solved' ? 'warning' : 'success',
    )
  }

  const toggleStar = (dayKey, problem) => {
    dispatch({ type: 'TOGGLE_PROBLEM_STAR', dateKey: dayKey, id: problem.id, today })
    notify(
      problem.starred ? 'Star removed' : 'Marked to do again',
      problem.name,
      problem.starred ? 'warning' : 'success',
    )
  }

  return (
    <Card>
      <CardHeader
        title="Problem history"
        subtitle="Complete record. Attempted entries never count as solved. Starred items show what to revisit."
        icon={Code2}
        action={<Badge tone="zinc">{summaryGroups(state, today, { normalized: '', difficulty: 'all', status: 'all' }).reduce((sum, g) => sum + g.problems.length, 0)} entries</Badge>}
      />
      <div className="flex flex-wrap gap-2 px-5 pt-4">
        <div className="relative min-w-40 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500 dark:text-zinc-400" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search problem or topic"
            className="pl-8"
            aria-label="Search problem history"
          />
        </div>
        <Select
          value={difficulty}
          onChange={(event) => setDifficulty(event.target.value)}
          className="w-auto"
          aria-label="Filter by difficulty"
        >
          <option value="all">All difficulties</option>
          {DIFFICULTIES.map((d) => (
            <option key={d.id} value={d.id}>
              {d.id}
            </option>
          ))}
        </Select>
        <Select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="w-auto"
          aria-label="Filter by status"
        >
          <option value="all">All statuses</option>
          <option value="solved">Solved</option>
          <option value="attempted">Attempted</option>
        </Select>
      </div>

      <div className="p-5 pt-4">
        {groupsFromSummary.length ? (
          <>
          <div className="space-y-6">
            {visibleGroups.map((group) => (
              <section key={group.key}>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <h3 className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    {formatLong(group.key)}
                  </h3>
                  <Badge tone={group.leetcodeMet ? 'green' : 'zinc'}>
                    {group.solvedCount} solved
                  </Badge>
                  {group.attemptedCount ? (
                    <Badge tone="zinc">{group.attemptedCount} attempted</Badge>
                  ) : null}
                </div>
                <ul className="space-y-2">
                  {group.problems.map((problem) => (
                    <li
                      key={problem.id}
                      className={cn(
                        'flex flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-start',
                        problem.starred
                          ? 'border-amber-500/40 bg-amber-500/[0.04]'
                          : 'border-zinc-200 dark:border-ink-700',
                      )}
                    >
                      <div className="min-w-0 sm:flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {isValidLeetCodeUrl(problem.url) ? (
                            <a
                              href={problem.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-w-0 items-center gap-1 text-sm font-medium text-zinc-900 hover:text-emerald-600 hover:underline dark:text-zinc-100 dark:hover:text-emerald-400"
                            >
                              <span className="truncate">{problem.name}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                          ) : (
                            <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                              {problem.name}
                            </span>
                          )}
                          <Badge tone={difficultyTone(problem.difficulty)}>
                            {problem.difficulty}
                          </Badge>
                          <Badge tone={problem.status === 'solved' ? 'green' : 'zinc'}>
                            {problem.status === 'solved' ? 'Solved' : 'Attempted'}
                          </Badge>
                          {problem.starred ? (
                            <Badge tone="amber">
                              <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                              Do again
                            </Badge>
                          ) : null}
                        </div>
                        <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                          {problem.topic || 'No topic recorded'}
                        </p>
                        {problem.mistake ? (
                          <div className="mt-2 rounded-lg border border-amber-500/20 bg-amber-500/[0.05] px-2.5 py-2 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-300">
                            <span className="font-semibold text-amber-700 dark:text-amber-400">
                              Remember next time:{' '}
                            </span>
                            {problem.mistake}
                          </div>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleStar(group.key, problem)}
                          aria-label={
                            problem.starred
                              ? `Remove star from ${problem.name}`
                              : `Star ${problem.name} to do again`
                          }
                          aria-pressed={problem.starred}
                          title={problem.starred ? 'Remove star' : 'Star to do again'}
                        >
                          <Star
                            className={cn(
                              'h-3.5 w-3.5',
                              problem.starred
                                ? 'fill-amber-400 text-amber-500'
                                : 'text-zinc-500 dark:text-zinc-400',
                            )}
                          />
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => toggleStatus(group.key, problem)}
                        >
                          {problem.status === 'solved' ? 'Mark attempted' : 'Mark solved'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setEditing({ problem, dateKey: group.key })}
                          aria-label={`Edit ${problem.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleting({ problem, dateKey: group.key })}
                          aria-label={`Delete ${problem.name}`}
                          className="text-zinc-500 hover:text-red-500 dark:text-zinc-400 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          {groupsFromSummary.length > visibleCount ? (
            <div className="mt-5 flex justify-center">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setVisibleCount((count) => count + 7)}
              >
                Show {Math.min(7, groupsFromSummary.length - visibleCount)} older days
                <span className="text-zinc-500 dark:text-zinc-400">
                  ({groupsFromSummary.length - visibleCount} remaining)
                </span>
              </Button>
            </div>
          ) : null}
          </>
        ) : (
          <EmptyState
            icon={Code2}
            title="No problems match"
            description={
              query || difficulty !== 'all' || status !== 'all'
                ? 'Try clearing the search or filters.'
                : 'No problems logged yet. Add the first solved problem above.'
            }
          />
        )}
      </div>

      <EditProblemModal open={Boolean(editing)} onClose={() => setEditing(null)} editing={editing} />
      <DeleteProblemModal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        deleting={deleting}
      />
    </Card>
  )
}

// Groups elapsed mission days with problems matching the filters. Kept outside the component
// so the record is derived from the same stats used everywhere else.
function summaryGroups(state, today, { normalized, difficulty, status }) {
  if (!state) return []
  const groups = []
  const keys = Object.keys(state.days || {})
    .filter((key) => key <= today)
    .sort()
    .reverse()
  keys.forEach((key) => {
    const day = state.days[key]
    const problems = (day.leetcode || [])
      .filter((problem) => {
        if (difficulty !== 'all' && problem.difficulty !== difficulty) return false
        if (status !== 'all' && problem.status !== status) return false
        if (normalized) {
          const haystack = `${problem.name} ${problem.topic || ''} ${problem.mistake || ''}`.toLowerCase()
          if (!haystack.includes(normalized)) return false
        }
        return true
      })
      .slice()
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    if (!problems.length) return
    groups.push({
      key,
      problems,
      solvedCount: problems.filter((p) => p.status === 'solved').length,
      attemptedCount: problems.filter((p) => p.status === 'attempted').length,
      leetcodeMet: problems.some((p) => p.status === 'solved'),
    })
  })
  return groups
}

export function LeetCodeTracker() {
  const { state, summary, phase, today } = useApp()
  const totalEntries = summaryGroups(state, today, {
    normalized: '',
    difficulty: 'all',
    status: 'all',
  }).reduce((sum, g) => sum + g.problems.length, 0)

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeading
        title="LeetCode tracker"
        description="Attempted is not solved. Star tricky problems and note your mistakes so your next attempt is sharper."
        action={
          <ButtonLink
            href="https://leetcode.com/problemset/"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Code2 className="h-4 w-4" />
            Solve Today's LeetCode
            <ExternalLink className="h-3.5 w-3.5" />
          </ButtonLink>
        }
      />

      <div className="grid items-start gap-4 lg:grid-cols-[1.55fr_1fr]">
        <TodayCard />
        <StreakCard />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <AddProblemForm />
        <WeeklyMonthlyCard />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total solved"
          value={summary.solvedTotal}
          sub={`${summary.attemptedTotal} attempted (excluded)`}
          icon={Trophy}
          accent
        />
        <StatCard label="Easy" value={summary.difficulty.Easy} sub="solved" icon={CheckCircle2} />
        <StatCard label="Medium" value={summary.difficulty.Medium} sub="solved" icon={CheckCircle2} />
        <StatCard label="Hard" value={summary.difficulty.Hard} sub="solved" icon={CheckCircle2} />
      </div>

      <History />
    </div>
  )
}
