import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, CheckCircle2, ChevronDown, Info, X, XCircle } from 'lucide-react'
import { cn } from '../lib/utils.js'

export function Card({ className, children, ...props }) {
  return (
    <section
      className={cn(
        'rounded-2xl border border-zinc-200/80 bg-white shadow-soft dark:border-ink-700/80 dark:bg-ink-850',
        className,
      )}
      {...props}
    >
      {children}
    </section>
  )
}

export function CardHeader({ title, subtitle, action, className, icon: Icon }) {
  return (
    <div className={cn('flex items-start justify-between gap-4 px-5 pt-5', className)}>
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          {Icon ? <Icon className="h-4 w-4 text-emerald-500" aria-hidden="true" /> : null}
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">{subtitle}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}

export function CollapsibleCard({
  title,
  subtitle,
  icon: Icon,
  action,
  defaultOpen = false,
  className,
  children,
}) {
  const [open, setOpen] = useState(defaultOpen)

  useEffect(() => {
    if (defaultOpen) setOpen(true)
  }, [defaultOpen])

  return (
    <Card className={className}>
      <div className="px-4 pt-2 sm:px-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              <button
                type="button"
                onClick={() => setOpen((current) => !current)}
                aria-expanded={open}
                className="flex min-h-11 w-full items-center gap-2 rounded-lg text-left hover:text-emerald-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 dark:hover:text-emerald-400"
              >
                {Icon ? (
                  <Icon className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                ) : null}
                <span className="min-w-0 flex-1">{title}</span>
                <ChevronDown
                  className={cn('h-4 w-4 shrink-0 text-zinc-500', open && 'rotate-180')}
                  aria-hidden="true"
                />
              </button>
            </h2>
            {subtitle ? (
              <p className="-mt-1 pb-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                {subtitle}
              </p>
            ) : null}
          </div>
          {action ? (
            <div className="flex min-h-11 shrink-0 items-center">{action}</div>
          ) : null}
        </div>
      </div>
      {open ? <div>{children}</div> : null}
    </Card>
  )
}

export function MetricStrip({ items, columns = 4, className }) {
  return (
    <dl
      className={cn(
        'grid gap-px overflow-hidden rounded-2xl border border-zinc-200/80 bg-zinc-200/70 shadow-soft dark:border-ink-700/80 dark:bg-ink-800',
        columns === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4',
        className,
      )}
    >
      {items.map((item) => {
        const Icon = item.icon
        return (
          <div key={item.label} className="min-w-0 bg-white p-3.5 dark:bg-ink-850">
            <dt className="flex items-start justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
              <span className="min-w-0">{item.label}</span>
              {Icon ? (
                <Icon
                  className={cn(
                    'h-3.5 w-3.5 shrink-0',
                    item.accent ? 'text-emerald-500' : 'text-zinc-400 dark:text-zinc-500',
                  )}
                  aria-hidden="true"
                />
              ) : null}
            </dt>
            <dd className="mt-1.5">
              <span
                className={cn(
                  'tabular block text-lg font-semibold leading-tight tracking-tight',
                  item.tone === 'amber'
                    ? 'text-amber-600 dark:text-amber-400'
                    : item.tone === 'violet'
                      ? 'text-violet-600 dark:text-violet-400'
                      : 'text-zinc-900 dark:text-zinc-50',
                )}
              >
                {item.value}
              </span>
              {item.sub ? (
                <span className="mt-0.5 block text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
                  {item.sub}
                </span>
              ) : null}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}

export function Tabs({ idBase, tabs, value, onChange, label, className }) {
  const refs = useRef([])

  const selectTab = (index) => {
    const next = tabs[index]
    if (!next) return
    onChange(next.id)
    refs.current[index]?.focus()
  }

  const onKeyDown = (event, index) => {
    let nextIndex = null
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = tabs.length - 1
    if (nextIndex === null) return
    event.preventDefault()
    selectTab(nextIndex)
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        'inline-flex w-fit max-w-full flex-wrap items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 p-1 dark:border-ink-700 dark:bg-ink-900',
        className,
      )}
    >
      {tabs.map((tab, index) => {
        const Icon = tab.icon
        const selected = tab.id === value
        return (
          <button
            key={tab.id}
            ref={(node) => {
              refs.current[index] = node
            }}
            id={idBase ? `${idBase}-tab-${tab.id}` : undefined}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={idBase ? `${idBase}-panel-${tab.id}` : undefined}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              'inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40',
              selected
                ? 'bg-white text-zinc-900 shadow-sm dark:bg-ink-750 dark:text-zinc-50'
                : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200',
            )}
          >
            {Icon ? <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}

export function PageHeading({ title, description, action, eyebrow, className }) {
  return (
    <div className={cn('mb-7 flex flex-wrap items-end justify-between gap-4', className)}>
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-[26px] font-semibold leading-tight tracking-tight text-zinc-900 sm:text-[30px] dark:text-zinc-50">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  )
}

const buttonVariants = {
  primary: 'bg-emerald-600 text-white shadow-sm disabled:bg-emerald-600/50',
  secondary:
    'border border-zinc-300 bg-white text-zinc-800 dark:border-ink-700 dark:bg-ink-800 dark:text-zinc-200',
  ghost: 'text-zinc-600 dark:text-zinc-400',
  danger:
    'border border-red-500/25 bg-red-500/10 text-red-600 dark:text-red-400',
  subtle:
    'bg-zinc-100 text-zinc-700 dark:bg-ink-800 dark:text-zinc-300',
}

const buttonHover = {
  primary: 'hover:bg-emerald-500 active:bg-emerald-700',
  secondary: 'hover:bg-zinc-100 dark:hover:bg-ink-750',
  ghost:
    'hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-ink-800 dark:hover:text-zinc-100',
  danger: 'hover:bg-red-500/15',
  subtle: 'hover:bg-zinc-200 dark:hover:bg-ink-750',
}

const buttonSizes = {
  sm: 'h-11 gap-1.5 rounded-lg px-3 text-xs',
  md: 'h-11 gap-2 rounded-xl px-4 text-sm',
  lg: 'h-12 gap-2 rounded-xl px-5 text-sm',
  icon: 'h-11 w-11 rounded-lg',
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  disabled = false,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={cn(
        'inline-flex select-none items-center justify-center whitespace-nowrap font-medium disabled:cursor-not-allowed disabled:opacity-50',
        buttonVariants[variant],
        !disabled && buttonHover[variant],
        buttonSizes[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

export function ButtonLink({ variant = 'primary', size = 'md', className, children, ...props }) {
  return (
    <a
      className={cn(
        'inline-flex select-none items-center justify-center whitespace-nowrap font-medium',
        buttonVariants[variant],
        buttonHover[variant],
        buttonSizes[size],
        className,
      )}
      {...props}
    >
      {children}
    </a>
  )
}

const badgeTones = {
  green:
    'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  amber: 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  red: 'border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-400',
  zinc: 'border-zinc-300 bg-zinc-100 text-zinc-600 dark:border-ink-700 dark:bg-ink-800 dark:text-zinc-400',
  blue: 'border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-400',
  violet:
    'border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-400',
}

export function Badge({ tone = 'zinc', className, children, dot = false }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-5',
        badgeTones[tone],
        className,
      )}
    >
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" /> : null}
      {children}
    </span>
  )
}

const progressTones = {
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  red: 'bg-red-500',
  zinc: 'bg-zinc-500',
}

export function ProgressBar({ value, className, tone = 'emerald', label }) {
  const safe = Math.max(0, Math.min(100, Number(value) || 0))
  return (
    <div
      className={cn('h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-ink-750', className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(safe)}
      aria-label={label}
    >
      <div
        className={cn('h-full rounded-full', progressTones[tone])}
        style={{ width: `${safe}%` }}
      />
    </div>
  )
}

export function Field({ label, hint, error, children, htmlFor, className }) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label ? (
        <label
          htmlFor={htmlFor}
          className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
        >
          {label}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="text-[11px] font-medium text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">{hint}</p>
      ) : null}
    </div>
  )
}

const fieldClass =
  'w-full rounded-xl border border-zinc-300 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-500 hover:border-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-ink-700 dark:bg-ink-900 dark:text-zinc-100 dark:placeholder:text-zinc-400 dark:hover:border-ink-600'

export function Input({ className, ...props }) {
  return <input className={cn(fieldClass, 'h-11', className)} {...props} />
}

export function Select({ className, children, ...props }) {
  return (
    <select className={cn(fieldClass, 'h-11 pr-8', className)} {...props}>
      {children}
    </select>
  )
}

export function Textarea({ className, ...props }) {
  return <textarea className={cn(fieldClass, 'min-h-[76px] py-2.5', className)} {...props} />
}

export function Toggle({ checked, onChange, disabled = false, label, description, id }) {
  const generatedId = useId()
  const inputId = id || generatedId
  return (
    <div className={cn('flex items-start justify-between gap-4', disabled && 'opacity-60')}>
      <div className="min-w-0">
        <label
          htmlFor={inputId}
          className={cn(
            'block text-sm font-medium text-zinc-800 dark:text-zinc-200',
            disabled ? 'cursor-not-allowed' : 'cursor-pointer',
          )}
        >
          {label}
        </label>
        {description ? (
          <p className="mt-0.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
            {description}
          </p>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-2 pt-0.5">
        <span
          aria-hidden="true"
          className={cn(
            'text-[11px] font-semibold uppercase tracking-wide',
            checked ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-500 dark:text-zinc-400',
          )}
        >
          {checked ? 'On' : 'Off'}
        </span>
        <label
          htmlFor={inputId}
          className={cn(
            'relative inline-flex h-11 w-11 shrink-0 items-center',
            disabled ? 'cursor-not-allowed' : 'cursor-pointer',
          )}
        >
          <input
            id={inputId}
            type="checkbox"
            role="switch"
            aria-checked={checked}
            checked={checked}
            disabled={disabled}
            onChange={(event) => onChange(event.target.checked)}
            className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
            aria-label={label}
          />
          <span
            aria-hidden="true"
            className={cn(
              'absolute inset-x-0 top-1/2 h-6 -translate-y-1/2 rounded-full border peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-500/60 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-zinc-50 dark:peer-focus-visible:ring-offset-ink-950',
              checked
                ? 'border-emerald-500/40 bg-emerald-500'
                : 'border-zinc-300 bg-zinc-300 dark:border-ink-600 dark:bg-ink-700',
            )}
          />
          <span
            aria-hidden="true"
            className={cn(
              'absolute left-0.5 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-white shadow-sm',
              checked ? 'translate-x-5' : 'translate-x-0',
            )}
          />
        </label>
      </div>
    </div>
  )
}

export function Modal({ open, onClose, title, description, children, footer, size = 'md' }) {
  const panelRef = useRef(null)
  const onCloseRef = useRef(onClose)
  const titleId = useId()

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return undefined
    const previousFocus = document.activeElement
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onCloseRef.current?.()
        return
      }
      if (event.key !== 'Tab') return
      const panel = panelRef.current
      if (!panel) return
      const focusable = [
        ...panel.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ].filter((node) => node.getClientRects().length > 0)
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    // Only move focus into the dialog if it is not already inside it.
    // Re-running this on every parent render would steal focus mid-typing.
    const timer = setTimeout(() => {
      const panel = panelRef.current
      if (panel && !panel.contains(document.activeElement)) panel.focus()
    }, 30)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      clearTimeout(timer)
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus()
    }
  }, [open])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4">
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          'relative max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-zinc-200 bg-white p-5 shadow-xl outline-none sm:rounded-2xl dark:border-ink-700/80 dark:bg-ink-850',
          size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-lg',
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-ink-800 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
        {footer ? <div className="mt-5 flex flex-wrap justify-end gap-2">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  )
}

export function EmptyState({ icon: Icon = Info, title, description, children }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 px-5 py-10 text-center dark:border-ink-700">
      <div className="mb-3 grid h-10 w-10 place-items-center rounded-full bg-zinc-100 text-zinc-500 dark:bg-ink-800 dark:text-zinc-400">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{title}</h3>
      {description ? (
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
          {description}
        </p>
      ) : null}
      {children ? <div className="mt-4">{children}</div> : null}
    </div>
  )
}

const toastTones = {
  success: { icon: CheckCircle2, className: 'text-emerald-500' },
  error: { icon: XCircle, className: 'text-red-500' },
  warning: { icon: AlertTriangle, className: 'text-amber-500' },
  info: { icon: Info, className: 'text-sky-500' },
}

export function ToastViewport({ toasts, onDismiss }) {
  if (!toasts.length) return null
  return (
    <div
      className="pointer-events-none fixed inset-x-4 top-[4.75rem] z-[80] flex flex-col gap-2 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:top-auto sm:w-[360px]"
      aria-live="polite"
      role="status"
    >
      {toasts.map((toast) => {
        const tone = toastTones[toast.tone] ?? toastTones.info
        const Icon = tone.icon
        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-start gap-3 rounded-xl border border-zinc-200 bg-white/95 p-3.5 shadow-lg backdrop-blur dark:border-ink-700 dark:bg-ink-800/95"
          >
            <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', tone.className)} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium leading-snug text-zinc-900 dark:text-zinc-100">
                {toast.title}
              </p>
              {toast.description ? (
                <p className="mt-0.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {toast.description}
                </p>
              ) : null}
            </div>
            {toast.action ? (
              <button
                type="button"
                onClick={toast.action.onClick}
                className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-3 text-xs font-semibold text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400"
              >
                {toast.action.label}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-ink-700 dark:hover:text-zinc-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )
      })}
    </div>
  )
}

export function InlineAlert({ tone = 'amber', title, children, icon: Icon }) {
  const tones = {
    amber: {
      wrapper: 'border-amber-500/25 bg-amber-500/[0.07]',
      icon: 'text-amber-500',
      Fallback: AlertTriangle,
    },
    red: {
      wrapper: 'border-red-500/25 bg-red-500/[0.07]',
      icon: 'text-red-500',
      Fallback: XCircle,
    },
    green: {
      wrapper: 'border-emerald-500/25 bg-emerald-500/[0.07]',
      icon: 'text-emerald-500',
      Fallback: CheckCircle2,
    },
    blue: {
      wrapper: 'border-sky-500/25 bg-sky-500/[0.07]',
      icon: 'text-sky-500',
      Fallback: Info,
    },
  }
  const style = tones[tone] ?? tones.amber
  const AlertIcon = Icon ?? style.Fallback
  return (
    <div className={cn('flex items-start gap-3 rounded-xl border p-3.5', style.wrapper)}>
      <AlertIcon className={cn('mt-0.5 h-4 w-4 shrink-0', style.icon)} aria-hidden="true" />
      <div className="min-w-0 text-sm">
        {title ? <p className="font-medium text-zinc-900 dark:text-zinc-100">{title}</p> : null}
        <div className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">{children}</div>
      </div>
    </div>
  )
}
