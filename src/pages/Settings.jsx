import { useRef, useState } from 'react'
import {
  Bell,
  BellRing,
  Check,
  Clock3,
  Database,
  Download,
  Moon,
  Plus,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { useApp } from '../store/AppContext.jsx'
import { MISSION } from '../lib/constants.js'
import {
  diffDays,
  formatLong,
  formatShort,
  formatTimeFromMs,
  isTimeKey,
  todayKey,
} from '../lib/dates.js'
import { buildExport, exportFilename, parseImport } from '../lib/storage.js'
import { cn } from '../lib/utils.js'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Field,
  InlineAlert,
  Input,
  Modal,
  PageHeading,
  Toggle,
} from '../components/ui.jsx'

function Section({ title, subtitle, icon: Icon, action, children, className }) {
  return (
    <Card className={className}>
      <CardHeader title={title} subtitle={subtitle} icon={Icon} action={action} />
      <div className="p-5 pt-4">{children}</div>
    </Card>
  )
}

function ThemeSection() {
  const { state, dispatch } = useApp()
  const current = state.settings.theme
  return (
    <Section
      title="Appearance"
      subtitle="Dark is the default. Your choice is saved with your data."
      icon={Moon}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">Theme</p>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Switch between the focused dark view and a bright light view.
          </p>
        </div>
        <div
          className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100/70 p-1 dark:border-ink-700 dark:bg-ink-900"
          role="group"
          aria-label="Theme"
        >
          {[
            { id: 'dark', label: 'Dark', icon: Moon },
            { id: 'light', label: 'Light', icon: Sun },
          ].map((option) => {
            const Icon = option.icon
            const active = current === option.id
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => dispatch({ type: 'SET_SETTINGS', patch: { theme: option.id } })}
                aria-pressed={active}
                className={cn(
                  'inline-flex h-11 items-center gap-2 rounded-lg px-3 text-xs font-medium transition-colors',
                  active
                    ? 'bg-white text-zinc-900 shadow-sm dark:bg-ink-750 dark:text-zinc-50'
                    : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200',
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {option.label}
                {active ? <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" /> : null}
              </button>
            )
          })}
        </div>
      </div>
    </Section>
  )
}

function RemindersSection() {
  const { state, dispatch, notify } = useApp()
  const settings = state.settings
  const [newTime, setNewTime] = useState('20:00')
  const [permission, setPermission] = useState(() =>
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
  )

  const requestPermission = async () => {
    if (typeof Notification === 'undefined') {
      notify('Notifications are unsupported', 'Use the in-app dashboard reminders instead.', 'warning')
      return
    }
    try {
      const result = await Notification.requestPermission()
      setPermission(result)
      dispatch({ type: 'SET_SETTINGS', patch: { notificationsAsked: true } })
      if (result === 'granted') {
        notify('Notifications enabled', 'Reminders will appear while this tab is open.', 'success')
      } else {
        notify(
          'Notifications not granted',
          'In-app reminders will still appear on the dashboard.',
          'warning',
        )
      }
    } catch {
      notify('Could not request permission', 'Use the in-app reminders instead.', 'warning')
    }
  }

  const testNotification = () => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
      notify(
        'Test reminder',
        'Browser notifications are unavailable, so this is the in-app fallback.',
        'info',
      )
      return
    }
    try {
      new Notification('DSA Mission — test reminder', {
        body: 'Notifications work while this tab is open. They stop when the tab is closed.',
        tag: 'dsa-mission-test',
      })
      notify('Test notification sent', 'Check your system notification area.', 'success')
    } catch {
      notify('Test reminder', 'The in-app fallback is working.', 'info')
    }
  }

  const addTime = () => {
    if (!isTimeKey(newTime)) {
      notify('Invalid time', 'Use HH:MM.', 'warning')
      return
    }
    if (settings.reminderTimes.includes(newTime)) {
      notify('Time already exists', newTime, 'warning')
      return
    }
    if (settings.reminderTimes.length >= 8) {
      notify('Reminder limit reached', 'Up to eight reminder times are allowed.', 'warning')
      return
    }
    const times = [...settings.reminderTimes, newTime].sort()
    dispatch({ type: 'SET_SETTINGS', patch: { reminderTimes: times } })
  }

  const removeTime = (time) => {
    const times = settings.reminderTimes.filter((t) => t !== time)
    dispatch({ type: 'SET_SETTINGS', patch: { reminderTimes: times } })
  }

  return (
    <Section
      title="Daily reminders"
      subtitle="In-app alerts always work. Browser notifications require permission and an open tab."
      icon={BellRing}
      action={
        <Badge
          tone={
            permission === 'granted' ? 'green' : permission === 'denied' ? 'red' : 'zinc'
          }
        >
          {permission === 'granted'
            ? 'Browser granted'
            : permission === 'denied'
              ? 'Browser denied'
              : permission === 'unsupported'
                ? 'Unsupported'
                : 'Not requested'}
        </Badge>
      }
    >
      <div className="space-y-4">
        <Toggle
          checked={settings.remindersEnabled}
          onChange={(value) =>
            dispatch({ type: 'SET_SETTINGS', patch: { remindersEnabled: value } })
          }
          label="Enable scheduled reminders"
          description="Checked at the configured times while this tab is open, using Asia/Kolkata time. Incomplete days with a streak warn you that it is at risk."
        />

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={requestPermission}>
            <Bell className="h-3.5 w-3.5" />
            {permission === 'granted' ? 'Permission granted' : 'Request permission'}
          </Button>
          <Button variant="secondary" size="sm" onClick={testNotification}>
            Send test reminder
          </Button>
        </div>

        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
            Reminder times (IST)
          </p>
          <div className="flex flex-wrap gap-2">
            {settings.reminderTimes.map((time) => (
              <span
                key={time}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-zinc-200 pl-3 pr-0.5 text-[11px] text-zinc-600 dark:border-ink-700 dark:text-zinc-300"
              >
                <Clock3 className="h-3 w-3 text-zinc-500 dark:text-zinc-400" />
                {time}
                <button
                  type="button"
                  onClick={() => removeTime(time)}
                  className="ml-0.5 grid h-11 w-11 place-items-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-red-500 dark:text-zinc-400 dark:hover:bg-ink-800"
                  aria-label={`Remove ${time} reminder`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <Input
              type="time"
              value={newTime}
              onChange={(event) => setNewTime(event.target.value)}
              className="w-32"
              aria-label="New reminder time"
            />
            <Button variant="secondary" size="md" onClick={addTime}>
              <Plus className="h-3.5 w-3.5" />
              Add time
            </Button>
          </div>
        </div>

        <InlineAlert tone="amber" title="This tab must stay open">
          Browser notifications are sent only while this tab is open. In-app alerts remain visible
          on the dashboard whenever you open the app.
        </InlineAlert>
      </div>
    </Section>
  )
}

function DataSection() {
  const { state, dispatch, today, notify } = useApp()
  const fileRef = useRef(null)
  const [importPreview, setImportPreview] = useState(null)
  const [importError, setImportError] = useState('')
  const [resetOpen, setResetOpen] = useState(false)
  const [resetText, setResetText] = useState('')

  const dayCount = Object.keys(state.days).length
  const sessionCount = Object.values(state.days).reduce(
    (sum, day) => sum + (day.sessions?.length ?? 0),
    0,
  )
  const problemCount = Object.values(state.days).reduce(
    (sum, day) => sum + (day.leetcode?.length ?? 0),
    0,
  )

  const exportData = () => {
    const blob = new Blob([JSON.stringify(buildExport(state), null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = exportFilename()
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
    dispatch({
      type: 'SET_SETTINGS',
      patch: { lastExportAt: new Date().toISOString() },
    })
    notify('Backup exported', 'Keep the JSON file somewhere safe.', 'success')
  }

  const readFile = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setImportError('')
    try {
      const text = await file.text()
      const result = parseImport(text, today)
      if (!result.ok) {
        setImportError(result.error)
        return
      }
      setImportPreview({ ...result, fileName: file.name })
    } catch {
      setImportError('Could not read that file.')
    }
  }

  const confirmImport = (mode = 'replace') => {
    if (!importPreview) return
    const dayCount = importPreview.dayCount
    if (mode === 'merge') {
      dispatch({ type: 'IMPORT_MERGE', state: importPreview.state, now: Date.now() })
      notify(
        'Backup merged',
        `${dayCount} daily record${dayCount === 1 ? '' : 's'} combined with your current data. Settings stayed local.`,
        'success',
      )
    } else {
      dispatch({ type: 'IMPORT_DATA', state: importPreview.state, now: Date.now() })
      notify(
        'Backup imported',
        `${dayCount} daily record${dayCount === 1 ? '' : 's'} restored.`,
        'success',
      )
    }
    setImportPreview(null)
  }

  const lastExportLabel = state.settings.lastExportAt
    ? `${formatShort(todayKey(new Date(state.settings.lastExportAt)))} at ${formatTimeFromMs(
        new Date(state.settings.lastExportAt).getTime(),
      )}`
    : 'No export yet'
  const exportAge = state.settings.lastExportAt
    ? diffDays(todayKey(new Date(state.settings.lastExportAt)), today)
    : null

  return (
    <Section
      title="Data & backup"
      subtitle="Everything lives in this browser's LocalStorage. Export JSON regularly."
      icon={Database}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2 rounded-xl border border-zinc-200 p-3 text-center dark:border-ink-700">
          {[
            ['Days', dayCount],
            ['Sessions', sessionCount],
            ['Problems', problemCount],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="tabular text-lg font-semibold text-zinc-900 dark:text-zinc-50">{value}</p>
              <p className="text-[11px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                {label}
              </p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={exportData}>
            <Download className="h-4 w-4" />
            Export JSON backup
          </Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" />
            Import backup
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={readFile}
            aria-label="Import JSON backup"
          />
        </div>

        {importError ? (
          <InlineAlert tone="red" title="Import failed">
            {importError}
          </InlineAlert>
        ) : null}

        {exportAge !== null && exportAge <= 7 ? (
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Last export: {lastExportLabel}. Keep the backup file somewhere safe.
          </p>
        ) : null}

        {exportAge === null || exportAge > 7 ? (
          <InlineAlert tone="amber" title={exportAge === null ? 'No backup yet' : 'Backup is getting old'}>
            {exportAge === null
              ? 'Export a JSON file now. LocalStorage can be lost if browser data is cleared.'
              : `Your last export was ${exportAge} days ago. Export a fresh copy.`}
          </InlineAlert>
        ) : null}

        <details className="group rounded-xl border border-red-500/20 bg-red-500/[0.03] p-3">
          <summary className="cursor-pointer select-none text-xs font-medium text-red-700 dark:text-red-400">
            Danger zone
          </summary>
          <p className="mt-2 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
            Reset deletes every record, achievement, and setting in this browser. Export first.
            This action cannot be undone.
          </p>
          <Button
            variant="danger"
            size="sm"
            className="mt-3"
            onClick={() => {
              setResetText('')
              setResetOpen(true)
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Reset all data
          </Button>
        </details>
      </div>

      <Modal
        open={Boolean(importPreview)}
        onClose={() => setImportPreview(null)}
        title="Import this backup?"
        description="Merge adds the backup to what is already here. Replace wipes current records first. Export your current state if you are unsure."
        footer={
          <>
            <Button variant="secondary" onClick={() => setImportPreview(null)}>
              Cancel
            </Button>
            <Button variant="secondary" onClick={() => confirmImport('merge')}>
              Merge with current data
            </Button>
            <Button onClick={() => confirmImport('replace')}>Import and replace</Button>
          </>
        }
      >
        {importPreview ? (
          <div className="space-y-2 rounded-xl border border-zinc-200 p-3 text-xs dark:border-ink-700">
            <p className="font-medium text-zinc-800 dark:text-zinc-200">{importPreview.fileName}</p>
            <p className="text-zinc-500 dark:text-zinc-400">
              {importPreview.dayCount} valid daily record{importPreview.dayCount === 1 ? '' : 's'}.
              Future records are rejected.
            </p>
            <p className="text-zinc-500 dark:text-zinc-400">
              <span className="font-medium text-zinc-700 dark:text-zinc-300">Merge</span> keeps
              your theme, reminders, and existing records, combines sessions and problems, and
              skips exact duplicates.
            </p>
            <p className="text-zinc-500 dark:text-zinc-400">
              <span className="font-medium text-zinc-700 dark:text-zinc-300">Replace</span> swaps
              all current records for the backup.
            </p>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset all data?"
        description="This cannot be undone. Type RESET to confirm."
        footer={
          <>
            <Button variant="secondary" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={resetText.trim().toUpperCase() !== 'RESET'}
              onClick={() => {
                dispatch({ type: 'RESET_DATA' })
                setResetOpen(false)
                setResetText('')
                notify('All data reset', 'A clean record has been created.', 'warning')
              }}
            >
              Reset everything
            </Button>
          </>
        }
      >
        <Field label="Type RESET to confirm" htmlFor="reset-confirm" hint="Capitals are not required.">
          <Input
            id="reset-confirm"
            value={resetText}
            onChange={(event) => setResetText(event.target.value.toUpperCase())}
            placeholder="RESET"
            autoComplete="off"
          />
        </Field>
      </Modal>
    </Section>
  )
}

function MissionSection() {
  const { summary } = useApp()
  const rows = [
    ['Start', formatLong(MISSION.start)],
    ['End', formatLong(MISSION.end)],
    ['Duration', `${MISSION.totalDays} days`],
    ['Weekday minimum', `${MISSION.weekdayTargetHours} hours (Mon–Fri)`],
    ['Weekend minimum', `${MISSION.weekendTargetHours} hours (Sat–Sun)`],
    ['Planned study', `${MISSION.plannedHours.toLocaleString('en-IN')} hours`],
    ['Daily LeetCode', 'At least 1 solved problem'],
    ['Grace day', 'One per month · protects streak'],
    ['Time zone', 'Asia/Kolkata (IST)'],
  ]
  return (
    <Section
      title="Mission rules"
      subtitle="Minimums, not maximums. Extra study always counts; you cannot lower a target."
      icon={ShieldCheck}
      action={<Badge tone="green">Flexible</Badge>}
    >
      <dl className="divide-y divide-zinc-100 dark:divide-ink-800">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-4 py-2.5 text-xs">
            <dt className="text-zinc-500 dark:text-zinc-400">{label}</dt>
            <dd className="text-right font-medium text-zinc-800 dark:text-zinc-200">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
        A day is only complete when the study minimum (8h weekday, 10h weekend) and at least one
        solved LeetCode problem are both recorded. A grace day keeps your streak alive without
        counting the day as complete. {summary.daysCompleted} of {summary.elapsedDays} elapsed
        days are complete.
      </p>
    </Section>
  )
}

function AboutSection() {
  return (
    <Section
      title="About this tracker"
      subtitle="Personal discipline tool, not a SaaS."
      icon={Database}
    >
      <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
        Records live only in this browser. There is no account, server, sync, or analytics, and
        records are never reset automatically. Export a JSON backup regularly. Browser
        notifications only run while this tab is open.
      </p>
    </Section>
  )
}

export function Settings() {
  return (
    <div className="mx-auto max-w-3xl space-y-5 sm:space-y-6">
      <PageHeading
        title="Settings"
        description="Theme, reminders, backups, and the rules behind every calculation."
      />
      <ThemeSection />
      <RemindersSection />
      <DataSection />
      <MissionSection />
      <AboutSection />
    </div>
  )
}
