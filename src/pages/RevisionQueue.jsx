import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  Code2,
  ExternalLink,
  RotateCcw,
  Star,
  Target,
} from 'lucide-react'
import { useApp } from '../store/AppContext.jsx'
import { formatLong, formatShort } from '../lib/dates.js'
import {
  computeRevisionQueue,
  computeTopicMastery,
  isValidLeetCodeUrl,
} from '../lib/stats.js'
import { cn } from '../lib/utils.js'
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  EmptyState,
  PageHeading,
} from '../components/ui.jsx'

const FILTERS = [
  { id: 'all', label: 'All to revise' },
  { id: 'starred', label: 'Starred' },
  { id: 'notes', label: 'Mistake notes' },
  { id: 'unrevised', label: 'Not revised yet' },
]

function difficultyTone(difficulty) {
  if (difficulty === 'Easy') return 'green'
  if (difficulty === 'Medium') return 'amber'
  return 'red'
}

function RevisionItem({ item, dateKey, problem, onToggle, today }) {
  const revisedToday = problem.revisedOn === today
  return (
    <li
      className={cn(
        'flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-start',
        item.starred
          ? 'border-amber-500/35 bg-amber-500/[0.04]'
          : 'border-zinc-200 dark:border-ink-700',
      )}
    >
      <div className="min-w-0 flex-1">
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
          <Badge tone={difficultyTone(problem.difficulty)}>{problem.difficulty}</Badge>
          <Badge tone={problem.status === 'solved' ? 'green' : 'zinc'}>
            {problem.status === 'solved' ? 'Solved' : 'Attempted'}
          </Badge>
          {item.starred ? (
            <Badge tone="amber">
              <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
              Do again
            </Badge>
          ) : null}
          {revisedToday ? (
            <Badge tone="green" dot>
              Revised today
            </Badge>
          ) : null}
        </div>
        <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
          {problem.topic || 'No topic recorded'} · logged {formatShort(dateKey)}
          {problem.revisedOn && !revisedToday
            ? ` · last revised ${formatLong(problem.revisedOn)}`
            : !problem.revisedOn
              ? ' · not revised yet'
              : ''}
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
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Button
          variant={revisedToday ? 'secondary' : 'primary'}
          size="sm"
          onClick={() => onToggle(dateKey, problem)}
        >
          {revisedToday ? (
            <>
              <RotateCcw className="h-3.5 w-3.5" />
              Undo revision
            </>
          ) : (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" />
              Mark revised today
            </>
          )}
        </Button>
      </div>
    </li>
  )
}

export function RevisionQueue() {
  const { state, dispatch, today, notify } = useApp()
  const [filter, setFilter] = useState('all')
  const queue = useMemo(() => computeRevisionQueue(state, today), [state, today])
  const mastery = useMemo(() => computeTopicMastery(state, today), [state, today])

  const visible = queue.items.filter((item) => {
    if (filter === 'starred') return item.starred
    if (filter === 'notes') return item.hasNote
    if (filter === 'unrevised') return !item.problem.revisedOn
    return true
  })

  const toggleRevised = (dateKey, problem) => {
    const revisedOn = problem.revisedOn === today ? null : today
    dispatch({ type: 'SET_PROBLEM_REVISED', dateKey, id: problem.id, revisedOn, today })
    notify(
      revisedOn ? 'Marked as revised' : 'Revision undone',
      problem.name,
      revisedOn ? 'success' : 'warning',
    )
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeading
        eyebrow="Study tool"
        title="Revision queue"
        description="Starred problems and mistake notes, oldest revision first. Marking a problem revised tracks your review without changing any completed day or study total."
        action={
          <>
            <Badge tone={queue.total ? 'amber' : 'zinc'}>{queue.total} to revise</Badge>
            <Badge tone={queue.revisedToday ? 'green' : 'zinc'}>
              {queue.revisedToday} revised today
            </Badge>
          </>
        }
      />

      <div className="grid grid-cols-3 gap-3">
        {[
          ['Starred', queue.starred, 'text-amber-500'],
          ['With notes', queue.withNotes, 'text-sky-500'],
          ['Not revised', queue.items.filter((item) => !item.problem.revisedOn).length, 'text-emerald-500'],
        ].map(([label, value, color]) => (
          <div
            key={label}
            className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-soft dark:border-ink-700/80 dark:bg-ink-850"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
              {label}
            </p>
            <p className={cn('tabular mt-1 text-xl font-semibold tracking-tight', color)}>
              {value}
            </p>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader
          title="Problems to revisit"
          subtitle="Mark the ones you redid today. Oldest unrevised items rise to the top."
          icon={RotateCcw}
          action={<Badge tone="zinc">{visible.length} shown</Badge>}
        />
        <div className="space-y-4 p-5 pt-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter revision queue">
            {FILTERS.map((option) => (
              <Button
                key={option.id}
                variant={filter === option.id ? 'primary' : 'secondary'}
                size="sm"
                aria-pressed={filter === option.id}
                onClick={() => setFilter(option.id)}
              >
                {option.label}
              </Button>
            ))}
          </div>

          {queue.total === 0 ? (
            <EmptyState
              icon={RotateCcw}
              title="Nothing to revise yet"
              description="Star a tricky problem or write a mistake note in the LeetCode tracker. It will show up here, oldest first."
            >
              <ButtonLink href="#/leetcode" variant="secondary" size="sm">
                <Code2 className="h-3.5 w-3.5" />
                Open LeetCode tracker
              </ButtonLink>
            </EmptyState>
          ) : visible.length ? (
            <ul className="space-y-2.5">
              {visible.map((item) => (
                <RevisionItem
                  key={`${item.dateKey}-${item.problem.id}`}
                  item={item}
                  dateKey={item.dateKey}
                  problem={item.problem}
                  today={today}
                  onToggle={toggleRevised}
                />
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={CheckCircle2}
              title="Nothing matches this filter"
              description="Try another filter, or clear it to see the full revision queue."
            />
          )}
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Topic strength"
          subtitle="Sorted weakest first, using real solved, attempted, and mistake-note records."
          icon={Target}
          action={<Badge tone="zinc">{mastery.length} topics</Badge>}
        />
        <div className="p-5 pt-4">
          {mastery.length ? (
            <ul className="divide-y divide-zinc-100 dark:divide-ink-800">
              {mastery.map((entry, index) => {
                const weak = entry.mistakes > entry.solved || entry.attempted > entry.solved
                return (
                  <li
                    key={entry.topic}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="tabular text-[11px] text-zinc-400 dark:text-zinc-500">
                          #{index + 1}
                        </span>
                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          {entry.topic}
                        </p>
                        {weak ? <Badge tone="amber">Needs work</Badge> : null}
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                        {entry.solved} solved · {entry.attempted} attempted · {entry.mistakes}{' '}
                        mistake note{entry.mistakes === 1 ? '' : 's'} · last practiced{' '}
                        {entry.lastPracticed ? formatShort(entry.lastPracticed) : '—'}
                      </p>
                    </div>
                    <Badge tone={entry.score < 0 ? 'amber' : entry.score > 0 ? 'green' : 'zinc'}>
                      Score {entry.score}
                    </Badge>
                  </li>
                )
              })}
            </ul>
          ) : (
            <EmptyState
              icon={Target}
              title="No topic data yet"
              description="Add a LeetCode problem with a topic. This table will show which topics need the most attention."
            />
          )}
        </div>
      </Card>
    </div>
  )
}
