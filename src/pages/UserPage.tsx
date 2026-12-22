import { useState } from 'react'
import { useParams } from 'react-router'
import { GRACE_DAYS } from '@/config'
import { api, ApiError, type UserApp, type UserDetail } from '@/lib/api'
import { addDays, displayName, initials, longDate, mb, num, providerLongName, shortDate, shortId, timeAgo } from '@/lib/format'
import { useLoad } from '@/lib/useLoad'
import { AppIcon, Avatar, BackLink, Button, Card, Choice, Dialog, ErrorNote, Fact, Loading, Pill, SectionTitle, textInputClass, useToast } from '@/ui/kit'

type Busy = null | 'sign_out' | 'reset' | 'verify' | 'unsuspend' | 'restore' | `restore_app:${string}`
type Open = null | { kind: 'suspend' } | { kind: 'delete'; app: string | null }

export function UserPage() {
  const { id = '' } = useParams()
  const load = useLoad(() => api.user(id), id)
  return (
    <>
      <BackLink to="/users">Users</BackLink>
      {load.state === 'loading' && <Loading what="user" />}
      {load.state === 'error' && <ErrorNote onRetry={load.reload}>Couldn't load this user. Check your connection and try again.</ErrorNote>}
      {load.state === 'done' && <Detail user={load.data} reload={load.reload} />}
    </>
  )
}

export function failMessage(e: unknown): string {
  const code = e instanceof ApiError ? e.code : ''
  if (code === 'network') return "Couldn't reach the server. Check your connection and try again."
  if (code === 'not_on_self') return "You can't do that to your own account."
  if (code === 'email_failed') return "The email couldn't be sent. Try again in a moment."
  if (code === 'already_verified') return 'This email is already verified.'
  if (code === 'confirm_mismatch') return "The email typed doesn't match."
  if (code === 'not_admin') return 'Your account no longer has admin access.'
  return 'Something went wrong. Try again.'
}

function Detail({ user, reload }: { user: UserDetail; reload: () => void }) {
  const toast = useToast()
  const [busy, setBusy] = useState<Busy>(null)
  const [open, setOpen] = useState<Open>(null)
  const [error, setError] = useState<string | null>(null)
  const name = displayName(user.name, user.email)
  const pending = user.status === 'pending'
  const suspended = user.suspended

  /** Runs an action with a spinner in its button, then a toast. */
  const run = async (which: Busy, action: () => Promise<unknown>, done: string, undo?: () => Promise<unknown>) => {
    setBusy(which)
    setError(null)
    try {
      await action()
      reload()
      toast(
        done,
        undo &&
          (() => {
            undo().then(reload, (e) => toast(failMessage(e)))
          }),
      )
    } catch (e) {
      setError(failMessage(e))
    } finally {
      setBusy(null)
    }
  }

  const suspension = user.suspension
  const until = suspension?.until ?? (user.banned_until && new Date(user.banned_until).getFullYear() < 2100 ? user.banned_until : null)
  const live = user.apps.filter((a) => !a.deleted_at)

  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        <Avatar text={initials(user.name, user.email)} size={56} />
        <div className="min-w-0 flex-[1_1_240px]">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="m-0 text-[28px] font-extrabold tracking-[-.6px] text-ink [overflow-wrap:anywhere]">{name}</h1>
            <Pill status={user.status} />
          </div>
          <span className="text-sm text-quiet [overflow-wrap:anywhere]">{user.email}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {pending ? (
            <>
              <Button tone="primary" busy={busy === 'restore'} onClick={() => run('restore', () => api.restoreAccount(user.id), `${name}'s account restored.`)}>
                Restore account
              </Button>
              {suspended && (
                <Button
                  busy={busy === 'unsuspend'}
                  disabled={!!busy}
                  onClick={() =>
                    run('unsuspend', () => api.unsuspend(user.id), `${name} unsuspended.`, () =>
                      api.resuspend(user.id, until && new Date(until) > new Date() ? until : null, suspension?.reason ?? ''),
                    )
                  }
                >
                  Unsuspend
                </Button>
              )}
              <Button disabled>Sign out everywhere</Button>
            </>
          ) : (
            <>
              <Button
                busy={busy === 'sign_out'}
                disabled={!!busy}
                onClick={() => run('sign_out', () => api.signOut(user.id), `${name} signed out everywhere.`)}
              >
                Sign out everywhere
              </Button>
              {user.status === 'unverified' ? (
                <Button
                  busy={busy === 'verify'}
                  disabled={!!busy}
                  onClick={() => run('verify', () => api.resendVerification(user.id), `Verification email sent to ${user.email}.`)}
                >
                  Resend verification
                </Button>
              ) : (
                <Button busy={busy === 'reset'} disabled={!!busy} onClick={() => run('reset', () => api.resetPassword(user.id), `Password reset sent to ${user.email}.`)}>
                  Send password reset
                </Button>
              )}
              {suspended ? (
                <Button
                  busy={busy === 'unsuspend'}
                  disabled={!!busy}
                  onClick={() =>
                    run('unsuspend', () => api.unsuspend(user.id), `${name} unsuspended.`, () =>
                      api.resuspend(user.id, until && new Date(until) > new Date() ? until : null, suspension?.reason ?? ''),
                    )
                  }
                >
                  Unsuspend
                </Button>
              ) : (
                <Button tone="danger-outline" disabled={!!busy} onClick={() => setOpen({ kind: 'suspend' })}>
                  Suspend
                </Button>
              )}
              <Button tone="danger" disabled={!!busy} onClick={() => setOpen({ kind: 'delete', app: null })}>
                Delete
              </Button>
            </>
          )}
        </div>
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}

      {pending && user.delete_after && (
        <div role="status" className="rise flex items-start gap-3 rounded-[10px] bg-amber-bg px-4 py-3.5 text-sm leading-[1.55] text-amber">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-px flex-none">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
          <span>
            <b>Account deletion scheduled for {longDate(user.delete_after)}.</b> Requested on{' '}
            {longDate(addDays(new Date(user.delete_after), -GRACE_DAYS))}. They are signed out everywhere. Restoring cancels the deletion and brings
            everything back as it was.
          </span>
        </div>
      )}

      {suspended && (
        <div role="status" className="rise rounded-[10px] bg-error-bg px-4 py-3 text-sm leading-[1.55] text-error">
          <b>{until ? `Suspended until ${longDate(until)}.` : 'Suspended until unsuspended.'}</b>
          {suspension?.reason ? ` Reason: ${suspension.reason}` : ''}
        </div>
      )}

      <Card className="flex flex-col gap-3 px-[22px] py-5">
        <h2 className="m-0 text-[17px] font-extrabold text-ink">Account</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">
          <Fact label="Joined">{shortDate(user.created_at)}</Fact>
          <Fact label="Last sign-in">{user.last_sign_in_at ? shortDate(user.last_sign_in_at) : 'Never'}</Fact>
          <Fact label="Email verified">{verified(user)}</Fact>
          <Fact label="Sign-in methods">{methods(user)}</Fact>
          <Fact label="Active sessions">{num(user.sessions)}</Fact>
          <Fact label="User ID">
            <span title={user.id}>{shortId(user.id)}</span>
          </Fact>
        </div>
      </Card>

      <SectionTitle title="Apps and data" sub="Counts and sizes only. Board, task and card contents are never shown here." />
      {user.apps.length === 0 ? (
        <p className="m-0 text-sm text-quiet">This account hasn't synced any app yet.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-3.5">
          {user.apps.map((a, i) => (
            <AppCard
              key={a.app}
              a={a}
              delay={i * 0.05}
              locked={pending || !!busy}
              restoring={busy === `restore_app:${a.app}`}
              onDelete={() => setOpen({ kind: 'delete', app: a.app })}
              onRestore={() => run(`restore_app:${a.app}`, () => api.restoreApp(user.id, a.app), `${name}'s ${a.app} data restored.`)}
            />
          ))}
        </div>
      )}

      {open?.kind === 'suspend' && (
        <SuspendDialog
          name={name}
          onClose={() => setOpen(null)}
          onDone={() => {
            setOpen(null)
            reload()
            toast(`${name} suspended.`, () => {
              api.unsuspend(user.id).then(reload, (e) => toast(failMessage(e)))
            })
          }}
          suspend={(days, reason) => api.suspend(user.id, days, reason)}
        />
      )}
      {open?.kind === 'delete' && user.email && (
        <DeleteDialog
          name={name}
          email={user.email}
          apps={live.map((a) => a.app)}
          initial={open.app}
          onClose={() => setOpen(null)}
          remove={(app, confirm) => (app ? api.deleteApp(user.id, app, confirm) : api.deleteAccount(user.id, confirm))}
          onDone={(app) => {
            setOpen(null)
            reload()
            toast(app ? `${name}'s ${app} data deleted.` : `${name}'s account scheduled for deletion.`, () => {
              ;(app ? api.restoreApp(user.id, app) : api.restoreAccount(user.id)).then(reload, (e) => toast(failMessage(e)))
            })
          }}
        />
      )}
    </>
  )
}

function verified(u: UserDetail): string {
  if (!u.email_confirmed_at) return 'No'
  const onlyOther = !u.providers.includes('email') && u.providers.length > 0
  return onlyOther ? `Yes, via ${providerLongName(u.providers[0])}` : `Yes, ${shortDate(u.email_confirmed_at)}`
}

function methods(u: UserDetail): string {
  // Google first, as in the design ("Google, Email and password").
  const sorted = [...u.providers].sort((a, b) => (a === 'email' ? 1 : b === 'email' ? -1 : a.localeCompare(b)))
  return sorted.map((p) => providerLongName(p, u.has_password)).join(', ') || '—'
}

function AppCard({
  a,
  delay,
  locked,
  restoring,
  onDelete,
  onRestore,
}: {
  a: UserApp
  delay: number
  locked: boolean
  restoring: boolean
  onDelete: () => void
  onRestore: () => void
}) {
  const numbers = a.metrics?.numbers ?? []
  return (
    <section className="card rise flex flex-col gap-3 px-5 py-[18px]" style={{ animationDelay: `${delay}s` }}>
      <div className="flex items-center gap-3">
        <AppIcon app={a.app} size={36} radius={9} />
        <div className="flex-1 leading-[1.35]">
          <b className="text-[15.5px] text-ink">{a.app}</b>
          <br />
          <span className="text-[12.5px] text-quiet">
            First used {shortDate(a.first_synced_at)} · last sync {timeAgo(a.last_synced_at)}
          </span>
        </div>
      </div>
      {numbers.length > 0 && (
        <div className="flex flex-wrap gap-[22px]">
          {numbers.map((n) => (
            <div key={n.label} className="flex flex-col">
              <b className="text-[22px] font-extrabold tracking-[-.4px] text-ink">{num(n.value)}</b>
              <span className="text-[12.5px] text-quiet">{n.label}</span>
            </div>
          ))}
        </div>
      )}
      {a.metrics?.line && <span className="text-[13px] text-body">{a.metrics.line}</span>}
      {a.metrics?.error && <span className="text-[13px] text-quiet">Couldn't count this app's items.</span>}
      {a.deleted_at && (
        <span className="text-[13px] text-error">Deleted. It can be restored until {longDate(addDays(new Date(a.deleted_at), GRACE_DAYS))}.</span>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-line pt-3">
        <span className="text-[13px] text-quiet">{mb(a.bytes)} stored</span>
        {a.deleted_at ? (
          <Button size="sm" busy={restoring} disabled={locked && !restoring} onClick={onRestore}>
            Restore app data
          </Button>
        ) : (
          <Button size="sm" tone="danger-outline" disabled={locked} onClick={onDelete}>
            Delete app data
          </Button>
        )}
      </div>
    </section>
  )
}

function SuspendDialog({
  name,
  onClose,
  onDone,
  suspend,
}: {
  name: string
  onClose: () => void
  onDone: () => void
  suspend: (days: 7 | 30 | null, reason: string) => Promise<unknown>
}) {
  const [days, setDays] = useState<7 | 30 | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async () => {
    setBusy(true)
    setError(null)
    try {
      await suspend(days, reason.trim())
      onDone()
    } catch (e) {
      setError(failMessage(e))
      setBusy(false)
    }
  }
  return (
    <Dialog title={`Suspend ${name}?`} onClose={onClose} busy={busy}>
      <p className="m-0 text-sm leading-[1.6] text-body">
        They're signed out on every device and can't sign in to any app. Their data stays as it is. You can unsuspend at any time.
      </p>
      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="mb-2 p-0 text-[13px] font-bold text-ink">For how long</legend>
        <Choice name="for" checked={days === null} onChange={() => setDays(null)} label="Until I unsuspend" disabled={busy} />
        <Choice name="for" checked={days === 7} onChange={() => setDays(7)} label="7 days" disabled={busy} />
        <Choice name="for" checked={days === 30} onChange={() => setDays(30)} label="30 days" disabled={busy} />
      </fieldset>
      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-ink">
        Reason (optional, only you see it)
        <input type="text" maxLength={200} placeholder="e.g. Spam sign-ups" value={reason} onChange={(e) => setReason(e.target.value)} disabled={busy} className={textInputClass} />
      </label>
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="flex justify-end gap-2.5">
        <Button onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button tone="danger" busy={busy} onClick={submit}>
          {busy ? 'Suspending' : 'Suspend'}
        </Button>
      </div>
    </Dialog>
  )
}

export function DeleteDialog({
  name,
  email,
  apps,
  initial,
  onClose,
  onDone,
  remove,
  now = new Date(),
}: {
  name: string
  email: string
  apps: string[]
  initial: string | null
  onClose: () => void
  onDone: (app: string | null) => void
  remove: (app: string | null, confirm: string) => Promise<unknown>
  now?: Date
}) {
  const [app, setApp] = useState<string | null>(initial)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Turns red only once the email typed matches exactly.
  const matches = typed === email
  const submit = async () => {
    if (!matches) return
    setBusy(true)
    setError(null)
    try {
      await remove(app, typed)
      onDone(app)
    } catch (e) {
      setError(failMessage(e))
      setBusy(false)
    }
  }
  const label = app ? 'Delete app data' : 'Delete account'
  return (
    <Dialog title={`Delete data for ${name}`} onClose={onClose} busy={busy}>
      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="mb-2 p-0 text-[13px] font-bold text-ink">What to delete</legend>
        <Choice
          name="what"
          checked={app === null}
          onChange={() => setApp(null)}
          label="Whole account"
          hint="Account and data in every app. They're signed out everywhere."
          disabled={busy}
        />
        {apps.map((a, i) => (
          <Choice
            key={a}
            name="what"
            checked={app === a}
            onChange={() => setApp(a)}
            label={`Only ${a} data`}
            hint={i === 0 ? 'Their account and other apps stay.' : undefined}
            disabled={busy}
          />
        ))}
      </fieldset>
      <div className="rounded-lg bg-line px-3 py-2.5 text-[13.5px] leading-normal text-body">
        Scheduled for <b className="text-ink">{longDate(addDays(now, GRACE_DAYS))}</b>. Until then it can be restored from this page, and signing in lets the
        user restore it too.{app === null ? ' We email them about it.' : ''}
      </div>
      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-ink">
        Type their email to confirm
        <input
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          disabled={busy}
          className={textInputClass}
        />
      </label>
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="flex justify-end gap-2.5">
        <Button onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button tone="danger" busy={busy} disabled={!matches} onClick={submit}>
          {busy ? (app ? 'Deleting app data' : 'Deleting account') : label}
        </Button>
      </div>
    </Dialog>
  )
}
