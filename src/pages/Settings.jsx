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
      subtitle="Dark is the default. The choice is saved with your data."
      icon={Moon}
    >
      <div className="grid grid-cols-2 gap-3">
        {[
          { id: 'dark', label: 'Dark', icon: Moon, description: 'Default, focused' },
          { id: 'light', label: 'Light', icon: Sun, description: 'Optional' },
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
                'flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition-colors',
                active
                  ? 'border-emerald-500/40 bg-emerald-500/[0.06]'
                  : 'border-zinc-200 hover:border-zinc-300 dark:border-ink-700 dark:hover:border-ink-600',
              )}
            >
              <span className="flex w-full items-center justify-between">
                <Icon className={cn('h-4 w-4', active ? 'text-emerald-500' : 'text-zinc-400')} />
                {active ? <Check className="h-4 w-4 text-emerald-500" /> : null}
              </span>
              <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                {option.label}
              </span>
              <span className="text-[10px] text-zinc-400 dark:text-zinc-500">
                {option.description}
              </span>
            </button>
          )
        })}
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
          description="Checked at the configured times while this tab is open, using Asia/Kolkata time."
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
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400 dark:text-zinc-500">
            Reminder times (IST)
          </p>
          <div className="flex flex-wrap gap-2">
            {settings.reminderTimes.map((time) => (
              <span
                key={time}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 px-2.5 py-1 text-[11px] text-zinc-600 dark:border-ink-700 dark:text-zinc-300"
              >
                <Clock3 className="h-3 w-3 text-zinc-400" />
                {time}
                <button
                  type="button"
                  onClick={() => removeTime(time)}
                  className="ml-0.5 rounded-full p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-red-500 dark:hover:bg-ink-800"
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

        <InlineAlert tone="amber" title="Browser notifications are not background push">
          They are sent only while this tab is open. A service worker plus push backend would be
          required for reminders when the site is closed — that is not implemented. Dashboard
          alerts remain visible whenever you open the app.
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

  const confirmImport = () => {
    if (!importPreview) return
    dispatch({ type: 'IMPORT_DATA', state: importPreview.state, now: Date.now() })
    notify(
      'Backup imported',
      `${importPreview.dayCount} daily record${importPreview.dayCount === 1 ? '' : 's'} restored.`,
      'success',
    )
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
      action={<Badge tone={exportAge === null || exportAge > 7 ? 'amber' : 'green'}>{lastExportLabel}</Badge>}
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
              <p className="text-[9px] uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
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

        <InlineAlert
          tone={exportAge === null || exportAge > 7 ? 'amber' : 'blue'}
          title={exportAge === null ? 'No backup yet' : exportAge > 7 ? 'Backup is getting old' : 'Backup is recent'}
        >
          {exportAge === null
            ? 'Export a JSON file now. LocalStorage can be lost if browser data is cleared.'
            : exportAge > 7
              ? `Your last export was ${exportAge} days ago. Export a fresh copy.`
              : `Last export: ${lastExportLabel}. Keep the file outside this browser.`}
        </InlineAlert>

        <div className="rounded-xl border border-red-500/20 bg-red-500/[0.04] p-3">
          <p className="text-xs font-medium text-red-700 dark:text-red-400">Danger zone</p>
          <p className="mt-1 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
            Reset deletes every record, achievement, and setting in this browser. Export
            first. This action cannot be undone.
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
        </div>
      </div>

      <Modal
        open={Boolean(importPreview)}
        onClose={() => setImportPreview(null)}
        title="Replace current data with this backup?"
        description="Import replaces all current records. Export the current state first if you are unsure."
        footer={
          <>
            <Button variant="secondary" onClick={() => setImportPreview(null)}>
              Cancel
            </Button>
            <Button onClick={confirmImport}>Import and replace</Button>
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
              Import replaces current records with the backup's saved study entries.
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
    ['Weekday target', `${MISSION.weekdayTargetHours} hours (Mon–Fri)`],
    ['Weekend target', `${MISSION.weekendTargetHours} hours (Sat–Sun)`],
    ['Planned study', `${MISSION.plannedHours.toLocaleString('en-IN')} hours`],
    ['Daily LeetCode', 'At least 1 solved problem'],
    ['Time zone', 'Asia/Kolkata (IST)'],
  ]
  return (
    <Section
      title="Mission rules"
      subtitle="Fixed by design. The tracker does not let you lower a target."
      icon={ShieldCheck}
      action={<Badge tone="green">Strict</Badge>}
    >
      <dl className="divide-y divide-zinc-100 dark:divide-ink-800">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-4 py-2.5 text-xs">
            <dt className="text-zinc-500 dark:text-zinc-400">{label}</dt>
            <dd className="text-right font-medium text-zinc-800 dark:text-zinc-200">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[10px] leading-relaxed text-zinc-400 dark:text-zinc-500">
        A day is only complete when the full study target and at least one solved LeetCode problem
        are both recorded. {summary.daysCompleted} of {summary.elapsedDays} elapsed days are
        complete.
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
      <ul className="space-y-2 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
        <li>· Local-first: no account, no server database, no analytics.</li>
        <li>· Records are stored per date and never automatically reset.</li>
        <li>· Export JSON regularly; LocalStorage is not a multi-device sync service.</li>
        <li>· Everything is stored locally in this browser; no account or sync.</li>
        <li>· Browser notifications only run while the tab is open.</li>
      </ul>
    </Section>
  )
}

export function Settings() {
  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Configuration"
        title="Settings"
        description="Theme, reminders, backups, and the strict rules behind every calculation."
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <ThemeSection />
          <MissionSection />
        </div>
        <div className="space-y-4">
          <RemindersSection />
          <DataSection />
          <AboutSection />
        </div>
      </div>
    </div>
  )
}
