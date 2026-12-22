import { useMemo, useState } from 'react'
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { BarChart3, CalendarCheck, Code2, Flame, PieChart as PieIcon, Timer } from 'lucide-react'
import { useApp } from '../store/AppContext.jsx'
import { MISSION } from '../lib/constants.js'
import { formatDuration } from '../lib/dates.js'
import {
  getCategoryTotals,
  getCumulativeSeries,
  getDailySeries,
  getMonthBuckets,
  getWeekBuckets,
} from '../lib/stats.js'
import { cn } from '../lib/utils.js'
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  MetricStrip,
  PageHeading,
  ProgressBar,
  Tabs,
} from '../components/ui.jsx'

function useChartTheme() {
  const { state } = useApp()
  const dark = state.settings.theme !== 'light'
  return useMemo(
    () => ({
      dark,
      axis: dark ? '#a1a1aa' : '#71717a',
      grid: dark ? '#27272a' : '#e4e4e7',
      emerald: '#22c55e',
      amber: '#f59e0b',
      blue: '#38bdf8',
      violet: '#a78bfa',
      red: '#ef4444',
      tooltip: {
        contentStyle: {
          backgroundColor: dark ? '#101014' : '#ffffff',
          border: `1px solid ${dark ? '#26262e' : '#e4e4e7'}`,
          borderRadius: 12,
          fontSize: 12,
          color: dark ? '#e4e4e7' : '#18181b',
          boxShadow: '0 8px 24px -12px rgba(0,0,0,0.4)',
        },
        labelStyle: { color: dark ? '#a1a1aa' : '#52525b', fontSize: 11 },
        itemStyle: { fontSize: 11 },
      },
    }),
    [dark],
  )
}

function ChartCard({ title, subtitle, icon, action, children }) {
  return (
    <Card>
      <CardHeader title={title} subtitle={subtitle} icon={icon} action={action} />
      <div className="p-4 pt-3 sm:p-5 sm:pt-3">{children}</div>
    </Card>
  )
}

function ChartEmpty({ title, description }) {
  return <EmptyState icon={BarChart3} title={title} description={description} />
}

function DailyChart() {
  const { state, today } = useApp()
  const theme = useChartTheme()
  const data = useMemo(() => getDailySeries(state, today, 14), [state, today])
  return (
    <div className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: theme.axis, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            minTickGap={18}
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fill: theme.axis, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            unit="h"
            width={40}
          />
          <Tooltip
            {...theme.tooltip}
            formatter={(value, name) => [`${Number(value).toFixed(1)}h`, name]}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar
            dataKey="hours"
            name="Studied"
            fill={theme.emerald}
            radius={[4, 4, 0, 0]}
            maxBarSize={26}
            isAnimationActive={false}
          />
          <Line
            type="stepAfter"
            dataKey="target"
            name="Minimum"
            stroke={theme.amber}
            strokeWidth={1.5}
            strokeDasharray="4 3"
            dot={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

function WeeklyChart() {
  const { state, today } = useApp()
  const theme = useChartTheme()
  const weeks = useMemo(() => getWeekBuckets(state, today, 8), [state, today])
  if (!weeks.length) {
    return (
      <ChartEmpty
        title="No weekly data yet"
        description="Weekly study hours appear after the first day."
      />
    )
  }
  return (
    <div className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={weeks} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} vertical={false} />
          <XAxis
            dataKey="shortLabel"
            tick={{ fill: theme.axis, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: theme.axis, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            unit="h"
            width={40}
          />
          <Tooltip
            {...theme.tooltip}
            labelFormatter={(label, payload) => payload?.[0]?.payload?.label ?? label}
            formatter={(value, name) => [`${Number(value).toFixed(1)}h`, name]}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar
            dataKey="hours"
            name="Studied"
            fill={theme.emerald}
            radius={[4, 4, 0, 0]}
            maxBarSize={30}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="planned"
            name="Planned"
            stroke={theme.amber}
            strokeWidth={1.5}
            strokeDasharray="4 3"
            dot={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

function LeetCodeChart() {
  const { state, today } = useApp()
  const theme = useChartTheme()
  const weeks = useMemo(() => getWeekBuckets(state, today, 8), [state, today])
  if (!weeks.some((w) => w.solved > 0)) {
    return (
      <ChartEmpty
        title="No solved problems yet"
        description="Attempted entries are excluded. Solved problems appear here by week."
      />
    )
  }
  return (
    <div className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={weeks} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} vertical={false} />
          <XAxis
            dataKey="shortLabel"
            tick={{ fill: theme.axis, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: theme.axis, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
            width={34}
          />
          <Tooltip
            {...theme.tooltip}
            labelFormatter={(label, payload) => payload?.[0]?.payload?.label ?? label}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar
            dataKey="easy"
            name="Easy"
            stackId="a"
            fill={theme.emerald}
            maxBarSize={30}
            isAnimationActive={false}
          />
          <Bar
            dataKey="medium"
            name="Medium"
            stackId="a"
            fill={theme.amber}
            maxBarSize={30}
            isAnimationActive={false}
          />
          <Bar
            dataKey="hard"
            name="Hard"
            stackId="a"
            fill={theme.red}
            radius={[4, 4, 0, 0]}
            maxBarSize={30}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

function CumulativeChart() {
  const { state, today } = useApp()
  const theme = useChartTheme()
  const data = useMemo(() => getCumulativeSeries(state, today), [state, today])
  if (!data.length) {
    return (
      <ChartEmpty
        title="No cumulative data yet"
        description="Planned vs actual appears after the mission starts."
      />
    )
  }
  return (
    <div className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="actualFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={theme.emerald} stopOpacity={0.28} />
              <stop offset="100%" stopColor={theme.emerald} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: theme.axis, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            minTickGap={26}
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fill: theme.axis, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            unit="h"
            width={44}
          />
          <Tooltip
            {...theme.tooltip}
            formatter={(value, name) => [`${Number(value).toFixed(1)}h`, name]}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Area
            type="monotone"
            dataKey="actual"
            name="Actual"
            stroke={theme.emerald}
            strokeWidth={2}
            fill="url(#actualFill)"
            dot={false}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="planned"
            name="Planned"
            stroke={theme.axis}
            strokeWidth={1.5}
            strokeDasharray="4 3"
            dot={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

function CategoryChart() {
  const { state, today } = useApp()
  const theme = useChartTheme()
  const categories = useMemo(() => getCategoryTotals(state, today), [state, today])
  const nonZero = categories.filter((c) => c.hours > 0)
  const total = categories.reduce((sum, c) => sum + c.seconds, 0)

  return (
    <Card>
      <CardHeader
        title="Category distribution"
        subtitle="Where your actual study time went."
        icon={PieIcon}
      />
      <div className="p-4 pt-3 sm:p-5 sm:pt-3">
        {total === 0 ? (
          <ChartEmpty
            title="No category data yet"
            description="Add a study entry to see how your hours are distributed."
          />
        ) : (
          <div className="grid items-center gap-4 sm:grid-cols-[190px_1fr]">
            <div className="h-[190px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={nonZero}
                    dataKey="hours"
                    nameKey="label"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={2}
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {nonZero.map((entry) => (
                      <Cell key={entry.id} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    {...theme.tooltip}
                    formatter={(value) => [`${Number(value).toFixed(1)}h`, 'Studied']}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="space-y-2">
              {categories.map((category) => (
                <li key={category.id} className="flex items-center gap-2 text-[11px]">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: category.color }}
                  />
                  <span className="min-w-0 flex-1 truncate text-zinc-600 dark:text-zinc-300">
                    {category.label}
                  </span>
                  <span className="tabular text-zinc-500 dark:text-zinc-400">
                    {formatDuration(category.seconds)}
                  </span>
                  <span className="tabular w-9 text-right font-medium text-zinc-700 dark:text-zinc-300">
                    {category.percent}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Card>
  )
}

function StreaksCard() {
  const { summary } = useApp()
  const rows = [
    { label: 'Study', data: summary.streaks.study, icon: Timer, color: 'text-emerald-500' },
    { label: 'LeetCode', data: summary.streaks.leetcode, icon: Code2, color: 'text-sky-500' },
  ]
  return (
    <Card>
      <CardHeader
        title="Streaks & consistency"
        subtitle="Current and longest, computed from real records."
        icon={Flame}
      />
      <div className="p-4 pt-4 sm:p-5">
        <ul className="divide-y divide-zinc-100 dark:divide-ink-800">
          {rows.map((row) => {
            const Icon = row.icon
            return (
              <li key={row.label} className="flex items-center gap-3 py-3 first:pt-0">
                <Icon className={cn('h-4 w-4 shrink-0', row.color)} aria-hidden="true" />
                <span className="min-w-0 flex-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  {row.label}
                </span>
                <span className="tabular text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {row.data.current}
                </span>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">current</span>
                <span className="tabular text-xs text-zinc-500 dark:text-zinc-400">
                  {row.data.longest}
                </span>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">longest</span>
              </li>
            )
          })}
        </ul>
        <div className="mt-3 rounded-xl border border-zinc-200 p-3 dark:border-ink-700">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-zinc-500 dark:text-zinc-400">Weekly consistency</span>
            <span className="tabular font-semibold text-zinc-800 dark:text-zinc-200">
              {summary.weekly.percent}%
            </span>
          </div>
          <ProgressBar
            value={summary.weekly.percent}
            className="mt-2 h-1.5"
            label="Weekly consistency"
          />
          <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
            {summary.weekly.complete} of {summary.weekly.elapsed} elapsed days this week were fully
            complete.
          </p>
        </div>
      </div>
    </Card>
  )
}

function MonthlyCard() {
  const { state, today } = useApp()
  const months = useMemo(() => getMonthBuckets(state, today), [state, today])
  return (
    <ChartCard title="Monthly record" subtitle="Actual vs planned study hours." icon={CalendarCheck}>
      {!months.length ? (
        <ChartEmpty
          title="No monthly record yet"
          description="Monthly totals appear after the mission starts."
        />
      ) : (
        <ul className="space-y-3">
          {months.map((month) => {
            const progress = month.planned ? Math.min(100, (month.hours / month.planned) * 100) : 0
            return (
              <li key={month.month}>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px]">
                  <span className="text-zinc-600 dark:text-zinc-300">{month.label}</span>
                  <span className="tabular text-zinc-500 dark:text-zinc-400">
                    {month.hours.toFixed(1)}h / {month.planned}h · {month.solved} solved
                  </span>
                </div>
                <ProgressBar
                  value={progress}
                  tone={progress >= 100 ? 'emerald' : 'amber'}
                  className="mt-1.5 h-1.5"
                  label={`${month.label} study progress`}
                />
              </li>
            )
          })}
        </ul>
      )}
    </ChartCard>
  )
}

const ANALYTICS_TABS = [
  { id: 'trends', label: 'Study trends' },
  { id: 'breakdown', label: 'Study mix' },
  { id: 'leetcode', label: 'LeetCode & streaks' },
]

export function Analytics() {
  const { summary } = useApp()
  const [tab, setTab] = useState('trends')

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeading
        title="Analytics"
        description="Every chart is derived from recorded sessions and solved problems. No mock data."
        action={<Badge tone="zinc">Read-only</Badge>}
      />

      <MetricStrip
        items={[
          {
            label: 'Actual study',
            value: formatDuration(summary.actualSeconds),
            sub: `${summary.actualHours.toFixed(1)}h of ${summary.plannedToDateHours.toFixed(1)}h planned to date`,
            icon: Timer,
            accent: true,
          },
          {
            label: 'Overall completion',
            value: `${summary.overallPercent.toFixed(1)}%`,
            sub: `of ${MISSION.plannedHours.toLocaleString('en-IN')}h planned`,
            icon: BarChart3,
          },
          {
            label: 'Full days',
            value: summary.daysCompleted,
            sub: `of ${summary.elapsedDays} elapsed`,
            icon: CalendarCheck,
          },
          {
            label: 'Problems solved',
            value: summary.solvedTotal,
            sub: `${summary.attemptedTotal} attempted excluded`,
            icon: Code2,
          },
        ]}
      />

      <Tabs
        idBase="analytics"
        tabs={ANALYTICS_TABS}
        value={tab}
        onChange={setTab}
        label="Analytics sections"
      />

      <div
        role="tabpanel"
        id={`analytics-panel-${tab}`}
        aria-labelledby={`analytics-tab-${tab}`}
        className="space-y-4"
      >
        {tab === 'trends' ? (
          <>
            <ChartCard
              title="Daily study hours"
              subtitle="Last 14 mission days. The dashed line is the automatic 8h/10h minimum."
              icon={Timer}
              action={<Badge tone="green">Last 14 days</Badge>}
            >
              <DailyChart />
            </ChartCard>
            <ChartCard
              title="Planned vs actual"
              subtitle="Cumulative study hours across the mission."
              icon={BarChart3}
            >
              <CumulativeChart />
            </ChartCard>
          </>
        ) : null}

        {tab === 'breakdown' ? (
          <>
            <div className="grid items-start gap-4 lg:grid-cols-2">
              <ChartCard
                title="Weekly study hours"
                subtitle="Actual bars against planned hours."
                icon={BarChart3}
              >
                <WeeklyChart />
              </ChartCard>
              <CategoryChart />
            </div>
            <MonthlyCard />
          </>
        ) : null}

        {tab === 'leetcode' ? (
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <ChartCard
              title="LeetCode solved per week"
              subtitle="Stacked by difficulty. Attempted is excluded."
              icon={Code2}
            >
              <LeetCodeChart />
            </ChartCard>
            <StreaksCard />
          </div>
        ) : null}
      </div>
    </div>
  )
}
