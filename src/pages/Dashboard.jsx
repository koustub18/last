import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Circle,
  Code2,
  Flame,
  Minus,
  Play,
  Target,
  Timer,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react'
import { useApp } from '../store/AppContext.jsx'
import { ACHIEVEMENTS, ACHIEVEMENT_MAP } from '../lib/achievements.js'
import { MISSION } from '../lib/constants.js'
import { formatDuration, formatLong, formatShort, isWeekendKey } from '../lib/dates.js'
import { dailyTargetHours } from '../lib/mission.js'
import { cn } from '../lib/utils.js'
import { AchievementIcon } from '../components/AchievementIcon.jsx'
import { ProgressRing } from '../components/ProgressRing.jsx'
import {
  Badge,
  ButtonLink,
  Card,
  CardHeader,
  InlineAlert,
  PageHeading,
  ProgressBar,
} from '../components/ui.jsx'

function StatCard({ label, value, sub, icon: Icon, accent = false }) {
  return (
    <div className="rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-soft dark:border-ink-700 dark:bg-ink-850">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400 dark:text-zinc-500">
          {label}
        </span>
        {Icon ? (
          <Icon
            className={cn('h-3.5 w-3.5', accent ? 'text-emerald-500' : 'text-zinc-400 dark:text-zinc-500')}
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

function StreakCard({ label, data, icon: Icon, accent = 'emerald' }) {
  const color =
    accent === 'amber'
      ? 'text-amber-500 bg-amber-500/10 border-amber-500/20'
      : accent === 'blue'
        ? 'text-sky-500 bg-sky-500/10 border-sky-500/20'
        : 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20'
  return (
    <div className="rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-soft dark:border-ink-700 dark:bg-ink-850">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">{label}</span>
        <span className={cn('grid h-7 w-7 place-items-center rounded-lg border', color)}>
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="tabular text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {data.current}
        </span>
        <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
          day{data.current === 1 ? '' : 's'}
        </span>
      </div>
      <p className="mt-1 text-[10px] text-zinc-400 dark:text-zinc-500">
        Longest {data.longest} · {data.anchorMet ? 'today counted' : 'today pending'}
      </p>
    </div>
  )
}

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
          <Icon className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" aria-hidden="true" />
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
    <Card>
      <CardHeader
        title="Milestones"
        subtitle="Unlocked by real recorded work only."
        action={
          <Badge tone={unlocked.length ? 'green' : 'zinc'}>
            {Object.keys(state.achievements).length} / {ACHIEVEMENTS.length}
          </Badge>
        }
        icon={Trophy}
      />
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
                  <p className="mt-0.5 text-[10px] text-zinc-400 dark:text-zinc-500">
                    {formatShort(achievement.date)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-xl border border-dashed border-zinc-300 p-4 dark:border-ink-700">
            <Target className="h-5 w-5 shrink-0 text-zinc-400 dark:text-zinc-500" />
            <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              No milestones yet. Your first full day — study target and one solved problem —
              unlocks the first one.
            </p>
          </div>
        )}
      </div>
    </Card>
  )
}

function MissionStats({ summary }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      <StatCard
        label="Days completed"
        value={summary.daysCompleted}
        sub={`of ${summary.elapsedDays} elapsed`}
        icon={CalendarCheck}
        accent
      />
      <StatCard
        label="Days remaining"
        value={summary.daysRemaining}
        sub={`until ${formatShort(MISSION.end)}`}
        icon={Target}
      />
      <StatCard
        label="Planned study"
        value={`${MISSION.plannedHours.toLocaleString('en-IN')}h`}
        sub="8h weekdays · 10h weekends"
        icon={Timer}
      />
      <StatCard
        label="Actual study"
        value={formatDuration(summary.actualSeconds)}
        sub={`${summary.overallPercent.toFixed(1)}% of plan`}
        icon={Play}
      />
      <StatCard
        label="Overall completion"
        value={`${summary.overallPercent.toFixed(1)}%`}
        sub="actual ÷ 1,380 planned hours"
        icon={TrendingUp}
        accent
      />
    </div>
  )
}

function ActiveView({ summary }) {
  const { state, today } = useApp()
  const todayStats = summary.todayStats
  const targetHours = dailyTargetHours(today)
  const progress = todayStats ? Math.min(100, (todayStats.studySec / todayStats.targetSec) * 100) : 0
  const pending = [
    !todayStats?.studyMet && 'study target',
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

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow={`Day ${summary.dayNumber} of ${MISSION.totalDays}`}
        title={formatLong(today)}
        description={`${isWeekendKey(today) ? 'Weekend' : 'Weekday'} target: ${targetHours} hours. ${
          todayStats.complete
            ? 'Both daily tasks are complete.'
            : 'The day is not complete yet.'
        }`}
        action={<Badge tone="green">Asia/Kolkata</Badge>}
      />

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card className="relative overflow-hidden p-5 sm:p-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <ProgressRing
              value={progress}
              size={132}
              stroke={11}
              label={`${Math.round(progress)}%`}
              sublabel="of target"
              tone={todayStats.studyMet ? 'emerald' : progress > 0 ? 'amber' : 'red'}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={isWeekendKey(today) ? 'violet' : 'zinc'}>
                  {isWeekendKey(today) ? 'Weekend' : 'Weekday'} · {targetHours}h target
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
                      ? `Target met${todayStats.extraSec > 0 ? ` · +${formatDuration(todayStats.extraSec)}` : ''}`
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
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 rounded-lg border border-zinc-200 px-2.5 py-1.5 dark:border-ink-700">
                  <span className="text-[10px] uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
                    Daily score
                  </span>
                  <span className="tabular text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                    {todayStats.score}
                  </span>
                  <span className="text-[10px] text-zinc-400">/ 100</span>
                </div>
                <ButtonLink href="#/study" size="sm" variant="secondary">
                  <Timer className="h-3.5 w-3.5" />
                  Log study time
                </ButtonLink>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400 dark:text-zinc-500">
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
            </div>
            <Badge tone={paceTone === 'zinc' ? 'zinc' : paceTone}>
              {summary.pace === 'behind' ? 'Falling behind' : summary.pace === 'ahead' ? 'Ahead' : 'Stable'}
            </Badge>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
            {summary.dayNumber <= 1
              ? 'Pace is measured from completed days. Protect today and the baseline starts tomorrow.'
              : `${formatDuration(summary.actualThroughYesterdayHours * 3600)} logged vs ${formatDuration(summary.plannedThroughYesterdayHours * 3600)} planned through yesterday.`}
          </p>

          <div className="mt-5 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-zinc-500 dark:text-zinc-400">Mission progress</span>
              <span className="tabular font-medium text-zinc-700 dark:text-zinc-300">
                {summary.overallPercent.toFixed(1)}%
              </span>
            </div>
            <ProgressBar value={summary.overallPercent} label="Mission progress" />
            <div className="flex items-center justify-between pt-1 text-[10px] text-zinc-400 dark:text-zinc-500">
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
          'overflow-hidden border',
          todayStats.complete ? 'border-emerald-500/30' : 'border-amber-500/30',
        )}
      >
        <CardHeader
          title={todayStats.complete ? 'All daily tasks complete' : 'Today is not complete'}
          subtitle={
            todayStats.complete
              ? 'Study target and a solved problem are both recorded.'
              : `Still pending: ${pending.join(', ')}.`
          }
          action={
            <Badge tone={todayStats.complete ? 'green' : 'amber'}>
              {todayStats.tasksMet} / 2
            </Badge>
          }
        />
        {!todayStats.complete ? (
          <div className="px-5 pt-4">
            <InlineAlert
              tone={todayStats.studyMet ? 'amber' : 'red'}
              title={todayStats.studyMet ? 'Day not complete yet' : 'Study target is incomplete'}
            >
              {todayStats.studyMet
                ? 'A day only counts when both mandatory tasks are complete.'
                : `${formatDuration(todayStats.remainingSec)} of study remain. Do not mark this day done early.`}
            </InlineAlert>
          </div>
        ) : null}
        <div className="mt-3 divide-y divide-zinc-100 dark:divide-ink-800">
          <TaskRow
            met={todayStats.studyMet}
            icon={Timer}
            title="Study target"
            detail={`${formatDuration(todayStats.studySec)} / ${targetHours}h${
              todayStats.studyMet
                ? ' · target met'
                : ` · ${formatDuration(todayStats.remainingSec)} remaining`
            }`}
            href="#/study"
            action={todayStats.studyMet ? 'Review' : 'Log time'}
            badge={<Badge tone={todayStats.studyMet ? 'green' : 'amber'}>{targetHours}h</Badge>}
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

      <MissionStats summary={summary} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <StreakCard label="Study streak" data={summary.streaks.study} icon={Flame} />
        <StreakCard
          label="LeetCode streak"
          data={summary.streaks.leetcode}
          icon={Code2}
          accent="blue"
        />
        <div className="rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-soft dark:border-ink-700 dark:bg-ink-850">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
              Weekly consistency
            </span>
            <span className="grid h-7 w-7 place-items-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-500">
              <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="tabular text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              {summary.weekly.percent}%
            </span>
          </div>
          <p className="mt-1 text-[10px] text-zinc-400 dark:text-zinc-500">
            {summary.weekly.complete} of {summary.weekly.elapsed} full days this week
          </p>
        </div>
      </div>

      <AchievementsPanel state={state} />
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
        action={<Badge tone={summary.daysCompleted === MISSION.totalDays ? 'green' : 'zinc'}>Final</Badge>}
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
                <p className="text-[10px] text-zinc-500 dark:text-zinc-400">longest study streak</p>
              </div>
              <div>
                <p className="tabular text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                  {summary.streaks.leetcode.longest}
                </p>
                <p className="text-[10px] text-zinc-500 dark:text-zinc-400">longest LeetCode streak</p>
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
      <MissionStats summary={summary} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <StreakCard label="Study streak" data={summary.streaks.study} icon={Flame} />
        <StreakCard label="LeetCode streak" data={summary.streaks.leetcode} icon={Code2} accent="blue" />
        <StatCard
          label="Problems solved"
          value={summary.solvedTotal}
          sub={`${summary.difficulty.Easy}E · ${summary.difficulty.Medium}M · ${summary.difficulty.Hard}H`}
          icon={Trophy}
          accent
        />
      </div>
      <AchievementsPanel state={state} limit={8} />
    </div>
  )
}

export function Dashboard() {
  const { state, summary } = useApp()
  if (summary.phase === 'ended') return <EndedView summary={summary} state={state} />
  return <ActiveView summary={summary} />
}
