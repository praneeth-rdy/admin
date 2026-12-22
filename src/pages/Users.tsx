import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { PER_PAGE } from '@/config'
import { api, type UserPage, type UserRow } from '@/lib/api'
import { daysAgo, displayName, initials, num, providerName, shortDate, STATUS } from '@/lib/format'
import { useLoad } from '@/lib/useLoad'
import { AppIcon, Avatar, Button, Card, ErrorNote, Loading, PageTitle, Pill } from '@/ui/kit'

const STATUS_OPTIONS = Object.entries(STATUS) as [keyof typeof STATUS, (typeof STATUS)[keyof typeof STATUS]][]

const selectClass = 'h-[38px] rounded-lg border border-rule bg-white px-2.5 font-sans text-[13.5px] font-semibold text-ink'

export function Users() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const status = params.get('status') ?? ''
  const app = params.get('app') ?? ''
  const provider = params.get('method') ?? ''
  const page = Math.max(1, Number(params.get('page')) || 1)

  // The search box updates the URL after a short pause.
  const [text, setText] = useState(q)
  const searchRef = useRef<HTMLInputElement>(null)
  useEffect(() => setText(q), [q])
  useEffect(() => {
    if (text === q) return
    const t = setTimeout(() => update({ q: text.trim(), page: '' }), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  const update = (next: Record<string, string>) => {
    const p = new URLSearchParams(params)
    for (const [k, v] of Object.entries(next)) {
      if (v) p.set(k, v)
      else p.delete(k)
    }
    setParams(p, { replace: true })
  }

  const key = JSON.stringify({ q, status, app, provider, page })
  const load = useLoad(() => api.users({ search: q, status, app, provider, page }), key)

  // Keep the filter options and count from the last page while the next one loads.
  const [options, setOptions] = useState<{ apps: string[]; providers: string[]; all: number } | null>(null)
  useEffect(() => {
    if (load.state === 'done') setOptions({ apps: load.data.apps, providers: load.data.providers, all: load.data.all })
  }, [load.state, load.state === 'done' ? load.data : null])

  const filtered = !!(q || status || app || provider)

  return (
    <>
      <PageTitle title="Users" sub={options ? `${num(options.all)} ${options.all === 1 ? 'account' : 'accounts'}` : '\u00a0'} />
      <Card className="flex flex-col gap-4 px-4 py-4 md:px-[22px] md:py-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-[1_1_260px] flex-col gap-1 text-xs font-bold text-quiet">
            Search
            <span className="relative block">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5E5E5E" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" className="absolute left-3 top-[11px]">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                ref={searchRef}
                type="search"
                placeholder="Name or email"
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="box-border h-[38px] w-full rounded-lg border border-rule pl-9 pr-3 font-sans text-sm font-normal text-ink"
              />
            </span>
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold text-quiet">
            Status
            <select className={selectClass} value={status} onChange={(e) => update({ status: e.target.value, page: '' })}>
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map(([k, s]) => (
                <option key={k} value={k}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold text-quiet">
            App
            <select className={selectClass} value={app} onChange={(e) => update({ app: e.target.value, page: '' })}>
              <option value="">All apps</option>
              {(options?.apps ?? (app ? [app] : [])).map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold text-quiet">
            Sign-in
            <select className={selectClass} value={provider} onChange={(e) => update({ method: e.target.value, page: '' })}>
              <option value="">All methods</option>
              {(options?.providers ?? (provider ? [provider] : [])).map((p) => (
                <option key={p} value={p}>
                  {providerName(p)}
                </option>
              ))}
            </select>
          </label>
        </div>

        {load.state === 'loading' && <Loading what="users" />}
        {load.state === 'error' && <ErrorNote onRetry={load.reload}>Couldn't load users. Check your connection and try again.</ErrorNote>}
        {load.state === 'done' && load.data.rows.length === 0 && (
          <Empty
            q={q}
            filtered={filtered}
            onClear={() => {
              setText('')
              setParams(new URLSearchParams(), { replace: true })
              searchRef.current?.focus()
            }}
          />
        )}
        {load.state === 'done' && load.data.rows.length > 0 && (
          <>
            <Table rows={load.data.rows} />
            <Pager data={load.data} onPage={(p) => update({ page: p > 1 ? String(p) : '' })} />
          </>
        )}
      </Card>
    </>
  )
}

function Empty({ q, filtered, onClear }: { q: string; filtered: boolean; onClear: () => void }) {
  return (
    <div className="fade-in flex flex-col items-center gap-2 py-2.5 text-center">
      <b className="text-[15px] text-ink">{q ? `No users match "${q}"` : filtered ? 'No users match these filters' : 'No users yet'}</b>
      {q && <span className="text-[13.5px] text-quiet">Check the spelling or search by email.</span>}
      {filtered && (
        <Button size="sm" onClick={onClear}>
          {q ? 'Clear search' : 'Clear filters'}
        </Button>
      )}
    </div>
  )
}

const methods = (u: UserRow) => u.providers.map(providerName).join(', ') || '—'

function Table({ rows }: { rows: UserRow[] }) {
  return (
    <div className="fade-in">
      {/* Desktop and tablet: the table. */}
      <div className="hidden overflow-x-auto md:block">
        <table className="t min-w-[820px]">
          <thead>
            <tr>
              <th scope="col" style={{ width: '34%' }}>User</th>
              <th scope="col" style={{ width: '14%' }}>Apps</th>
              <th scope="col" style={{ width: '12%' }}>Sign-in</th>
              <th scope="col" style={{ width: '16%' }}>Status</th>
              <th scope="col" style={{ width: '12%' }}>Joined</th>
              <th scope="col" style={{ width: '12%' }}>Last sign-in</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id}>
                <th scope="row" className="text-left font-normal">
                  <UserCell u={u} />
                </th>
                <td>
                  <span className="flex gap-1">
                    {u.apps.length ? u.apps.map((a) => <AppIcon key={a} app={a} size={20} radius={5} title />) : <span className="text-quiet">—</span>}
                  </span>
                </td>
                <td>{methods(u)}</td>
                <td>
                  <Pill status={u.status} />
                </td>
                <td className="whitespace-nowrap">{shortDate(u.created_at)}</td>
                <td className="whitespace-nowrap">{daysAgo(u.last_sign_in_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Phone: stacked rows. */}
      <ul className="m-0 flex list-none flex-col p-0 md:hidden">
        {rows.map((u) => (
          <li key={u.id} className="flex flex-col gap-2 border-b border-line py-3 last:border-b-0">
            <div className="flex items-center gap-2.5">
              <span className="min-w-0 flex-1">
                <UserCell u={u} />
              </span>
              <Pill status={u.status} />
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-[42px] text-[12.5px] text-quiet">
              {u.apps.length > 0 && (
                <span className="flex gap-1">
                  {u.apps.map((a) => (
                    <AppIcon key={a} app={a} size={18} radius={5} title />
                  ))}
                </span>
              )}
              <span>{methods(u)}</span>
              <span>Joined {shortDate(u.created_at)}</span>
              <span>Last sign-in {daysAgo(u.last_sign_in_at).toLowerCase()}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function UserCell({ u }: { u: UserRow }) {
  return (
    <Link to={`/users/${u.id}`} className="flex min-w-0 items-center gap-2.5 no-underline">
      <Avatar text={initials(u.name, u.email)} />
      <span className="flex min-w-0 flex-col leading-[1.35]">
        <b className="truncate text-sm text-ink">{displayName(u.name, u.email)}</b>
        <span className="truncate text-[13px] text-quiet">{u.email}</span>
      </span>
    </Link>
  )
}

function Pager({ data, onPage }: { data: UserPage; onPage: (p: number) => void }) {
  const from = (data.page - 1) * PER_PAGE + 1
  const to = Math.min(data.total, data.page * PER_PAGE)
  const last = Math.max(1, Math.ceil(data.total / PER_PAGE))
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 text-[13.5px] text-quiet">
      <span>
        Showing {num(from)}–{num(to)} of {num(data.total)}
      </span>
      <span className="flex gap-2">
        <Button size="sm" disabled={data.page <= 1} onClick={() => onPage(data.page - 1)}>
          Previous
        </Button>
        <Button size="sm" disabled={data.page >= last} onClick={() => onPage(data.page + 1)}>
          Next
        </Button>
      </span>
    </div>
  )
}
