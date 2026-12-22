import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { DB_LIMIT_BYTES, DB_WARN_SHARE } from '@/config'
import { api, type Overview as Data } from '@/lib/api'
import { dayMonth, mb, mbWhole, num, plural, providerColour, providerLongName, providerName, shares, timeAgo } from '@/lib/format'
import { useLoad } from '@/lib/useLoad'
import { AppIcon, buttonClass, Card, ErrorNote, Loading, PageTitle, SectionTitle } from '@/ui/kit'

export function Overview() {
  const load = useLoad(api.overview, 'overview')
  return (
    <>
      <PageTitle
        title="Overview"
        sub={<span className="hidden md:inline">Counted from your users and app tables when the page loads.</span>}
        action={
          <Link to="/users" className={`${buttonClass('primary')} hidden !px-4 !text-sm hover:!text-white md:inline-flex`}>
            Find a user
          </Link>
        }
      />
      <PhoneSearch />
      {load.state === 'loading' && <Loading what="overview" />}
      {load.state === 'error' && <ErrorNote onRetry={load.reload}>Couldn't load the overview. Check your connection and try again.</ErrorNote>}
      {load.state === 'done' && <Body data={load.data} />}
    </>
  )
}

function PhoneSearch() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    navigate(q.trim() ? `/users?q=${encodeURIComponent(q.trim())}` : '/users')
  }
  return (
    <form onSubmit={submit} className="md:hidden">
      <label className="flex flex-col gap-1 text-xs font-bold text-quiet">
        Find a user
        <input
          type="search"
          placeholder="Name or email"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="h-11 rounded-lg border border-rule px-3 font-sans text-[15px] font-normal text-ink"
        />
      </label>
    </form>
  )
}

function Stat({ label, short, value, note, noteShort, delay, green, link }: {
  label: string
  short: string
  value: string
  note: string
  noteShort: string
  delay: number
  green?: boolean
  link?: string
}) {
  return (
    <div className="card rise flex flex-col gap-0.5 px-4 py-3.5 md:block md:px-5 md:py-[18px]" style={{ animationDelay: `${delay}s` }}>
      <span className="text-[13px] text-quiet">
        <span className="md:hidden">{short}</span>
        <span className="hidden md:inline">{label}</span>
      </span>
      <b className="block text-[26px] font-extrabold tracking-[-.5px] text-ink md:mt-1 md:text-[30px] md:tracking-[-.6px]">{value}</b>
      {link ? (
        <>
          <span className="text-[12.5px] text-quiet md:hidden">{noteShort}</span>
          <Link to={link} className="hidden text-[12.5px] font-bold md:inline">
            {note}
          </Link>
        </>
      ) : (
        <span className="text-[12.5px]" style={{ color: green ? '#17673B' : '#5E5E5E' }}>
          <span className="md:hidden">{noteShort}</span>
          <span className="hidden md:inline">{note}</span>
        </span>
      )}
    </div>
  )
}

function Body({ data }: { data: Data }) {
  const signedInShare = data.total ? Math.round((data.signed_in_30d / data.total) * 100) : 0
  const reviewLink = data.suspended > 0 || data.pending === 0 ? '/users?status=suspended' : '/users?status=pending'
  const dbShare = data.db_bytes / DB_LIMIT_BYTES
  const dbWarn = dbShare >= DB_WARN_SHARE
  // Over 80%, the biggest app tables come first.
  const apps = dbWarn ? [...data.apps].sort((a, b) => b.bytes - a.bytes) : data.apps

  return (
    <>
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-[repeat(auto-fit,minmax(180px,1fr))] md:gap-3.5">
        <Stat label="Total users" short="Total users" value={num(data.total)} note={`+${num(data.new_30d)} in 30 days`} noteShort={`+${num(data.new_30d)} in 30 days`} green delay={0} />
        <Stat
          label="Signed in, last 30 days"
          short="Signed in, 30 days"
          value={num(data.signed_in_30d)}
          note={`${signedInShare}% of all users`}
          noteShort={`${signedInShare}% of users`}
          delay={0.05}
        />
        <Stat
          label="Unverified emails"
          short="Unverified"
          value={num(data.unverified)}
          note="Signed up, never entered the code"
          noteShort="Never entered code"
          delay={0.1}
        />
        <Stat
          label="Suspended · deletion pending"
          short="Suspended · pending"
          value={`${num(data.suspended)} · ${num(data.pending)}`}
          note="Review"
          noteShort="Review in Users"
          link={reviewLink}
          delay={0.15}
        />
      </div>

      <div className="hidden gap-3.5 md:grid md:grid-cols-[repeat(auto-fit,minmax(320px,1fr))]">
        <Weekly weeks={data.weeks} />
        <SignIn data={data} dbWarn={dbWarn} dbShare={dbShare} />
      </div>

      <Apps apps={apps} dbBytes={data.db_bytes} />

      {/* Phone: database, then sign-in methods. */}
      <Card className="flex flex-col gap-2 p-4 md:hidden">
        <Database bytes={data.db_bytes} share={dbShare} warn={dbWarn} short />
      </Card>
      <Card className="flex flex-col gap-2.5 p-4 md:hidden">
        <h2 className="m-0 text-base font-extrabold text-ink">How people sign in</h2>
        <MethodBar providers={data.providers} height={12} />
        <span className="text-[13px] text-body">
          {methodShares(data.providers)
            .map((m) => `${providerName(m.provider)} ${m.share}%`)
            .join(' · ')}
        </span>
      </Card>
    </>
  )
}

function Weekly({ weeks }: { weeks: Data['weeks'] }) {
  const max = Math.max(1, ...weeks.map((w) => w.count))
  const first = weeks[0]
  const last = weeks[weeks.length - 1]
  return (
    <Card className="flex flex-col gap-3.5 px-[22px] py-5">
      <SectionTitle title="New sign-ups per week" sub="Last 12 weeks, from account creation dates" />
      <div
        role="img"
        aria-label={`Weekly sign-ups for ${weeks.length} weeks: ${weeks.map((w) => w.count).join(', ')}`}
        className="flex h-[150px] items-end gap-2 border-b border-rule"
      >
        {weeks.map((w, i) => (
          <span
            key={w.week}
            title={`Week of ${dayMonth(w.week)}: ${w.count}`}
            className="flex-1 rounded-t"
            style={{
              height: `${Math.max(w.count ? 4 : 1, (w.count / max) * 100)}%`,
              background: i === weeks.length - 1 ? '#3EB0EF' : '#A9D8F5',
              transformOrigin: 'bottom',
              animation: `grow .5s ${(i * 0.03).toFixed(2)}s both`,
            }}
          />
        ))}
      </div>
      <div className="flex justify-between text-xs text-quiet">
        <span>{first ? dayMonth(first.week) : ''}</span>
        <span>
          This week: <b className="text-ink">{num(last?.count ?? 0)}</b>
        </span>
      </div>
    </Card>
  )
}

function methodShares(providers: Data['providers']) {
  const pct = shares(providers.map((p) => p.count))
  return providers.map((p, i) => ({ ...p, share: pct[i], colour: providerColour(p.provider, i) }))
}

function MethodBar({ providers, height }: { providers: Data['providers']; height: number }) {
  const rows = methodShares(providers)
  return (
    <div
      role="img"
      aria-label={rows.map((m) => `${providerName(m.provider)} ${m.share} percent`).join(', ') || 'No sign-ins yet'}
      className="flex gap-0.5 overflow-hidden bg-line"
      style={{ height, borderRadius: height / 2 }}
    >
      {rows.map((m) => (
        <span key={m.provider} style={{ width: `${m.share}%`, background: m.colour }} />
      ))}
    </div>
  )
}

function SignIn({ data, dbWarn, dbShare }: { data: Data; dbWarn: boolean; dbShare: number }) {
  return (
    <Card className="flex flex-col gap-3.5 px-[22px] py-5">
      <SectionTitle title="How people sign in" sub="Share of users by sign-in method" />
      <MethodBar providers={data.providers} height={14} />
      <div className="flex flex-col gap-2 text-sm">
        {methodShares(data.providers).map((m) => (
          <div key={m.provider} className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: m.colour }} />
            {providerLongName(m.provider)}
            <b className="ml-auto text-ink">{m.share}%</b>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2 border-t border-line pt-3">
        <Database bytes={data.db_bytes} share={dbShare} warn={dbWarn} />
        <span className="text-[12.5px] text-quiet">Free tier limit. Turns orange at 80%.</span>
      </div>
    </Card>
  )
}

function Database({ bytes, share, warn, short = false }: { bytes: number; share: number; warn: boolean; short?: boolean }) {
  const used = short ? `${Math.round(bytes / 1024 / 1024)} of 500 MB` : `${mbWhole(bytes)} of 500 MB`
  return (
    <>
      <div className="flex justify-between text-sm">
        <span>Database used</span>
        <b style={{ color: warn ? '#8A4B00' : '#131313' }}>{used}</b>
      </div>
      <div
        role="progressbar"
        aria-label="Database used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(share * 100)}
        className="h-2 overflow-hidden rounded bg-line"
      >
        <span className="block h-full" style={{ width: `${Math.min(100, share * 100)}%`, background: warn ? '#D97706' : '#131313' }} />
      </div>
    </>
  )
}

function Apps({ apps, dbBytes }: { apps: Data['apps']; dbBytes: number }) {
  const items = (a: Data['apps'][number]) => (a.main ? plural(a.items, `${a.main.replace(/_/g, ' ')}s`) : '0')
  return (
    <>
      <Card className="hidden flex-col gap-2.5 px-[22px] py-5 md:flex">
        <SectionTitle title="Apps" sub="Users with data in each app, what they store and how much space it takes" />
        {apps.length === 0 ? (
          <p className="m-0 py-2 text-sm text-quiet">No app has synced data yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="t min-w-[640px]">
              <thead>
                <tr>
                  <th scope="col" style={{ width: '26%' }}>App</th>
                  <th scope="col" style={{ width: '16%', textAlign: 'right' }}>Users</th>
                  <th scope="col" style={{ width: '22%', textAlign: 'right' }}>Items stored</th>
                  <th scope="col" style={{ width: '18%', textAlign: 'right' }}>Storage</th>
                  <th scope="col" style={{ width: '18%' }}>Last sync</th>
                </tr>
              </thead>
              <tbody>
                {apps.map((a) => (
                  <tr key={a.app}>
                    <th scope="row" className="!p-3 text-left">
                      <span className="flex items-center gap-2.5 font-bold text-ink">
                        <AppIcon app={a.app} size={24} radius={6} />
                        {a.app}
                      </span>
                    </th>
                    <td className="text-right">{num(a.users)}</td>
                    <td className="text-right">{items(a)}</td>
                    <td className="text-right">{mb(a.bytes)}</td>
                    <td>{timeAgo(a.last_sync)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <span className="text-[12.5px] text-quiet">
          The rest of the {mbWhole(dbBytes)} is accounts and sessions. New apps get a row when their first user syncs.
        </span>
      </Card>

      <Card className="flex flex-col gap-1.5 p-4 md:hidden">
        <h2 className="m-0 text-base font-extrabold text-ink">Apps</h2>
        {apps.length === 0 && <p className="m-0 py-2 text-sm text-quiet">No app has synced data yet.</p>}
        {apps.map((a) => (
          <div key={a.app} className="flex items-center gap-2.5 border-t border-line py-2">
            <AppIcon app={a.app} size={28} radius={7} />
            <span className="flex-1 leading-[1.35]">
              <b className="text-sm text-ink">{a.app}</b>
              <br />
              <span className="text-[12.5px] text-quiet">
                {plural(a.users, 'users')} · {items(a)}
              </span>
            </span>
            <b className="text-[13px] text-ink">{mb(a.bytes)}</b>
          </div>
        ))}
      </Card>
    </>
  )
}
