import { useEffect, useState } from 'react'
import {
  BarChart3,
  CalendarDays,
  Code2,
  Keyboard,
  LayoutDashboard,
  Moon,
  RotateCcw,
  Settings,
  Sun,
  Timer,
  TriangleAlert,
} from 'lucide-react'
import { useApp } from '../store/AppContext.jsx'
import { formatDuration, formatLong } from '../lib/dates.js'
import { MISSION } from '../lib/constants.js'
import { requestQuickLog } from '../lib/quickLog.js'
import { cn } from '../lib/utils.js'
import { Badge, Modal, ProgressBar } from './ui.jsx'

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', short: 'Home', icon: LayoutDashboard },
  { id: 'study', label: 'Study Tracker', short: 'Study', icon: Timer },
  { id: 'leetcode', label: 'LeetCode', short: 'Code', icon: Code2 },
  { id: 'revise', label: 'Revision', short: 'Revise', icon: RotateCcw },
  { id: 'analytics', label: 'Analytics', short: 'Stats', icon: BarChart3 },
  { id: 'settings', label: 'Settings', short: 'Settings', icon: Settings },
]

const SHORTCUTS = [
  ['L', 'Log study time (opens the quick log)'],
  ['C', 'Open the LeetCode tracker'],
  ['?', 'Show keyboard shortcuts'],
  ['Esc', 'Close an open dialog'],
]

function Brand() {
  return (
    <a href="#/dashboard" className="flex items-center gap-2.5" aria-label="DSA Mission dashboard">
      <span className="grid h-9 w-9 place-items-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 font-mono text-[11px] font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
        DSA
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Mission 161
        </span>
        <span className="block text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
          Discipline tracker
        </span>
      </span>
    </a>
  )
}

function PhaseBadge() {
  const { summary } = useApp()
  if (summary.phase === 'ended') {
    return <Badge tone="zinc">Mission ended</Badge>
  }
  return (
    <Badge tone="green" dot>
      Day {summary.dayNumber} / {MISSION.totalDays}
    </Badge>
  )
}

function Sidebar({ route }) {
  const { summary } = useApp()
  const pct = summary.overallPercent
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-zinc-200/80 bg-white/70 backdrop-blur lg:flex dark:border-ink-800 dark:bg-ink-900/60">
      <div className="flex h-16 items-center px-5">
        <Brand />
      </div>
      <nav className="flex-1 space-y-1 px-3 py-2" aria-label="Sidebar navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = route === item.id
          return (
            <a
              key={item.id}
              href={`#/${item.id}`}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                active
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                  : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-ink-800 dark:hover:text-zinc-200',
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </a>
          )
        })}
      </nav>
      <div className="space-y-3 px-3 pb-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-3 dark:border-ink-700/80 dark:bg-ink-850">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
              Mission progress
            </span>
            <span className="tabular text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {pct.toFixed(1)}%
            </span>
          </div>
          <ProgressBar value={pct} className="mt-2 h-1.5" label="Mission progress" />
          <p className="mt-2 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
            {formatDuration(summary.actualSeconds)} of {MISSION.plannedHours.toLocaleString('en-IN')}h
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            {summary.phase === 'ended' ? 'Final record' : `${summary.daysRemaining} days remaining`}
          </p>
        </div>
        <p className="px-1 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
          Local-first · Asia/Kolkata
        </p>
      </div>
    </aside>
  )
}

function TopBar({ onShortcuts }) {
  const { state, dispatch, today } = useApp()
  const isDark = state.settings.theme !== 'light'
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-zinc-50/85 backdrop-blur-md dark:border-ink-800 dark:bg-ink-950/85">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div className="lg:hidden">
            <Brand />
          </div>
          <div className="hidden items-center gap-2 text-xs text-zinc-500 lg:flex dark:text-zinc-400">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="truncate">{formatLong(today)}</span>
            <span className="text-zinc-300 dark:text-zinc-700">·</span>
            <span>IST</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <PhaseBadge />
          <button
            type="button"
            onClick={onShortcuts}
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts (?)"
            className="hidden h-11 w-11 place-items-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-800 sm:grid dark:text-zinc-400 dark:hover:bg-ink-800 dark:hover:text-zinc-100"
          >
            <Keyboard className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              dispatch({ type: 'SET_SETTINGS', patch: { theme: isDark ? 'light' : 'dark' } })
            }
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Light theme' : 'Dark theme'}
            className="grid h-11 w-11 place-items-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-ink-800 dark:hover:text-zinc-100"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  )
}

function MobileNav({ route }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 backdrop-blur-md safe-bottom lg:hidden dark:border-ink-800 dark:bg-ink-950/95"
      aria-label="Primary navigation"
    >
      <div className="grid grid-cols-6 gap-0.5 px-1.5 pt-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = route === item.id
          return (
            <a
              key={item.id}
              href={`#/${item.id}`}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-1 text-[10px] font-medium transition-colors',
                active
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200',
              )}
            >
              <span
                className={cn(
                  'grid h-7 w-11 place-items-center rounded-lg transition-colors',
                  active && 'bg-emerald-500/10',
                )}
              >
                <Icon
                  className={cn('h-[18px] w-[18px]', active && 'stroke-[2.25]')}
                  aria-hidden="true"
                />
              </span>
              {item.short}
            </a>
          )
        })}
      </div>
    </nav>
  )
}

function StorageErrorBanner() {
  const { storageError } = useApp()
  if (!storageError) return null
  return (
    <div className="border-b border-red-500/20 bg-red-500/[0.08] px-4 py-2 text-[11px] text-red-700 sm:px-6 lg:px-8 dark:text-red-400">
      <div className="mx-auto flex max-w-6xl items-center gap-2">
        <TriangleAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Changes could not be saved to this browser (storage may be full or blocked). Export a backup
        before closing this tab.
      </div>
    </div>
  )
}

export function Layout({ route, children }) {
  const [shortcutsOpen, setShortcutsOpen] = useState(false)

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target
      if (
        target instanceof HTMLElement &&
        target.closest('input, textarea, select, [contenteditable="true"]')
      ) {
        return
      }
      if (document.querySelector('[role="dialog"]')) return
      if (event.key === '?') {
        event.preventDefault()
        setShortcutsOpen((open) => !open)
        return
      }
      const key = event.key.toLowerCase()
      if (key === 'c') {
        event.preventDefault()
        window.location.hash = '#/leetcode'
        return
      }
      if (key === 'l') {
        event.preventDefault()
        if (route === 'dashboard') {
          window.dispatchEvent(new CustomEvent('dsa:quick-log'))
        } else {
          requestQuickLog()
          window.location.hash = '#/dashboard'
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [route])

  return (
    <div className="min-h-screen">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[90] focus:rounded-lg focus:bg-emerald-600 focus:px-3 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to content
      </a>
      <Sidebar route={route} />
      <div className="lg:pl-60">
        <TopBar onShortcuts={() => setShortcutsOpen(true)} />
        <StorageErrorBanner />
        <main
          id="main"
          className="mx-auto w-full max-w-6xl px-4 pb-32 pt-6 sm:px-6 lg:px-8 lg:pb-14 lg:pt-8"
        >
          {children}
        </main>
      </div>
      <MobileNav route={route} />
      <Modal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        title="Keyboard shortcuts"
        description="Shortcuts are ignored while typing in a field."
      >
        <ul className="space-y-2">
          {SHORTCUTS.map(([key, label]) => (
            <li
              key={key}
              className="flex items-center justify-between gap-4 rounded-xl border border-zinc-200 px-3 py-2.5 text-xs dark:border-ink-700"
            >
              <span className="text-zinc-600 dark:text-zinc-300">{label}</span>
              <kbd className="rounded-md border border-zinc-300 bg-zinc-100 px-2 py-0.5 font-mono text-[11px] text-zinc-700 dark:border-ink-700 dark:bg-ink-800 dark:text-zinc-200">
                {key}
              </kbd>
            </li>
          ))}
        </ul>
      </Modal>
    </div>
  )
}
