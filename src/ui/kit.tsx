import { clsx } from 'clsx'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { Link } from 'react-router'
import { LOADING_DELAY_MS, TOAST_MS } from '@/config'
import { appIcon } from '@/lib/apps'
import type { Status } from '@/lib/api'
import { STATUS } from '@/lib/format'

/* Buttons. Ink is primary; red only for destructive actions. */

export type Tone = 'primary' | 'outline' | 'danger' | 'danger-outline'

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-lg font-bold text-[13.5px] no-underline whitespace-nowrap box-border cursor-pointer disabled:cursor-default'
const TONES: Record<Tone, string> = {
  primary: 'bg-ink text-white border-0',
  outline: 'bg-white text-ink border border-rule',
  danger: 'bg-error text-white border-0',
  'danger-outline': 'bg-white text-error border border-error-rule',
}
const OFF = 'bg-line text-quiet border-0'

export function buttonClass(tone: Tone, size: 'md' | 'sm' = 'md', off = false) {
  return clsx(BASE, size === 'md' ? 'h-10 px-3.5' : 'h-9 px-3.5', off ? OFF : TONES[tone])
}

export function Button({
  tone = 'outline',
  size = 'md',
  busy = false,
  className,
  children,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone; size?: 'md' | 'sm'; busy?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={clsx(buttonClass(tone, size, !!disabled && !busy), className)}
    >
      {busy && <Spinner light={tone === 'primary' || tone === 'danger'} />}
      {children}
    </button>
  )
}

export function Spinner({ light = false }: { light?: boolean }) {
  const c = light ? '#ffffff' : '#131313'
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" style={{ animation: 'spin .8s linear infinite', flex: 'none' }}>
      <circle cx="12" cy="12" r="9" fill="none" stroke={c} strokeOpacity=".25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

/* Status: always a dot and a word, never colour alone. */
export function Pill({ status }: { status: Status }) {
  const s = STATUS[status]
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-[3px] text-[12.5px] font-bold"
      style={{ color: s.fg, background: s.bg }}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: s.fg }} />
      {s.label}
    </span>
  )
}

export function Avatar({ text, size = 32 }: { text: string; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="grid flex-none place-items-center rounded-full bg-line font-extrabold text-ink"
      style={{ width: size, height: size, fontSize: size >= 56 ? 21 : 12 }}
    >
      {text}
    </span>
  )
}

/** The app's icon from the auth site; its first letter if there is none. */
export function AppIcon({ app, size, radius, title = false }: { app: string; size: number; radius: number; title?: boolean }) {
  const [failed, setFailed] = useState(false)
  const style: CSSProperties = { width: size, height: size, borderRadius: radius, flex: 'none' }
  if (failed) {
    return (
      <span
        role={title ? 'img' : undefined}
        aria-label={title ? app : undefined}
        aria-hidden={title ? undefined : true}
        title={title ? app : undefined}
        className="grid place-items-center bg-line font-extrabold text-ink"
        style={{ ...style, fontSize: size * 0.45 }}
      >
        {app.charAt(0).toUpperCase()}
      </span>
    )
  }
  return <img src={appIcon(app)} alt={title ? app : ''} title={title ? app : undefined} style={style} onError={() => setFailed(true)} />
}

export function Card({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <section className={clsx('card', className)} style={style}>
      {children}
    </section>
  )
}

export function SectionTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="m-0 text-[17px] font-extrabold text-ink">{title}</h2>
      {sub && <span className="text-[13px] text-quiet">{sub}</span>}
    </div>
  )
}

export function PageTitle({ title, sub, action }: { title: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="m-0 text-[26px] font-extrabold tracking-[-.6px] text-ink md:text-[32px] md:tracking-[-.8px]">{title}</h1>
        {sub && <p className="m-0 mt-1 text-[13px] text-quiet md:text-sm">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

/** The blinking terminal cursor. */
export const Cursor = () => (
  <span
    aria-hidden="true"
    className="ml-[.08em] inline-block h-[.1em] w-[.62em] bg-ink"
    style={{ animation: 'blink 1s step-end infinite' }}
  />
)

/** "> loading users _", shown only after 300 ms so fast loads never flash. */
export function Loading({ what }: { what: string }) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setShown(true), LOADING_DELAY_MS)
    return () => clearTimeout(t)
  }, [])
  if (!shown) return <div aria-hidden="true" className="min-h-[60px]" />
  return (
    <div className="fade-in flex max-w-[360px] flex-col gap-3 py-2">
      <p role="status" className="m-0 text-[15px] font-bold tracking-[.03em] text-ink">
        &gt; loading {what}
        <Cursor />
      </p>
      <div className="h-1 overflow-hidden rounded-sm bg-line">
        <div className="h-full w-2/5 bg-sky" style={{ animation: 'bar 1.2s ease-in-out infinite' }} />
      </div>
    </div>
  )
}

export function ErrorNote({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <div role="alert" className="flex gap-2.5 rounded-lg bg-error-bg px-3 py-2.5 text-[13.5px] leading-normal text-error">
        <span>{children}</span>
      </div>
      {onRetry && (
        <Button size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-xs font-bold text-quiet">{label}</span>
      <span className="text-[14.5px] text-ink [overflow-wrap:anywhere]">{children}</span>
    </div>
  )
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1.5 self-start text-[13.5px] font-semibold text-quiet no-underline">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M19 12H5m6-6-6 6 6 6" />
      </svg>
      {children}
    </Link>
  )
}

/* Toasts: bottom of the screen, 6 seconds, with undo where it can be undone. */

interface ToastItem {
  id: number
  text: string
  undo?: () => void
}

const ToastCtx = createContext<(text: string, undo?: () => void) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastItem | null>(null)
  const seq = useRef(0)
  const show = useCallback((text: string, undo?: () => void) => setToast({ id: ++seq.current, text, undo }), [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast((cur) => (cur?.id === toast.id ? null : cur)), TOAST_MS)
    return () => clearTimeout(t)
  }, [toast])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4">
        <div role="status" aria-live="polite" className="w-full max-w-[420px]">
          {toast && (
            <div
              key={toast.id}
              className="pointer-events-auto flex items-center gap-3 rounded-[10px] bg-ink px-3.5 py-3 text-sm text-white"
              style={{ animation: 'rise .3s both' }}
            >
              <span className="flex-1">{toast.text}</span>
              {toast.undo && (
                <button
                  type="button"
                  className="cursor-pointer border-0 bg-transparent p-0 font-sans text-sm font-bold text-sky"
                  onClick={() => {
                    const undo = toast.undo
                    setToast(null)
                    undo?.()
                  }}
                >
                  Undo
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </ToastCtx.Provider>
  )
}

/* Dialogs: can't be closed while an action runs. */

export function Dialog({
  title,
  onClose,
  busy,
  children,
}: {
  title: string
  onClose: () => void
  busy: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const busyRef = useRef(busy)
  busyRef.current = busy
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    const first = ref.current?.querySelector<HTMLElement>('input, button, select')
    first?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busyRef.current) onClose()
      if (e.key === 'Tab' && ref.current) {
        const items = [...ref.current.querySelectorAll<HTMLElement>('input, button:not([disabled]), select, a[href]')]
        if (!items.length) return
        const [a, z] = [items[0], items[items.length - 1]]
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault()
          z.focus()
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault()
          a.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      prev?.focus()
    }
  }, [onClose])
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[rgba(19,19,19,.45)] p-6"
      style={{ animation: 'fade .2s both' }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className="box-border flex w-full max-w-[512px] flex-col gap-4 rounded-[14px] bg-white p-[26px] shadow-[0_20px_60px_rgba(19,19,19,.25)]"
        style={{ animation: 'rise .25s both' }}
      >
        <h2 id="dialog-title" className="m-0 text-[21px] font-extrabold tracking-[-.3px] text-ink">
          {title}
        </h2>
        {children}
      </div>
    </div>
  )
}

/** A radio option drawn as in the design. */
export function Choice({
  name,
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  name: string
  checked: boolean
  onChange: () => void
  label: string
  hint?: string
  disabled?: boolean
}) {
  return (
    <label
      className={clsx(
        'flex cursor-pointer items-start gap-2.5 rounded-[10px] border px-3 py-2.5 text-sm font-bold text-ink',
        checked ? 'border-ink' : 'border-rule',
        'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sky',
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} disabled={disabled} className="absolute h-px w-px opacity-0" />
      <span
        aria-hidden="true"
        className={clsx('mt-px grid h-[18px] w-[18px] flex-none place-items-center rounded-full border-2', checked ? 'border-ink' : 'border-rule')}
      >
        {checked && <span className="h-2 w-2 rounded-full bg-ink" />}
      </span>
      <span>
        {label}
        {hint && <span className="block text-[13px] font-normal text-quiet">{hint}</span>}
      </span>
    </label>
  )
}

export const textInputClass = 'h-[42px] rounded-lg border border-rule px-3 font-sans text-sm font-normal text-ink'
