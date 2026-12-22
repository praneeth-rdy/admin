import { clsx } from 'clsx'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router'
import { AUTH_URL, SITE_HOST } from '@/config'
import { api, ApiError } from '@/lib/api'
import { supabase } from '@/lib/supabase'
import { Cursor, ErrorNote, Loading } from '@/ui/kit'
import { Overview } from '@/pages/Overview'
import { Users } from '@/pages/Users'
import { UserPage } from '@/pages/UserPage'

type Gate =
  | { kind: 'checking' }
  | { kind: 'admin'; email: string }
  | { kind: 'not-admin'; email: string }
  | { kind: 'error' }

export const signInUrl = () => `${AUTH_URL}/?return=${encodeURIComponent(location.href)}`

/** Only admins get past this. The server checks again on every request. */
export function App() {
  const [gate, setGate] = useState<Gate>({ kind: 'checking' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    ;(async () => {
      const { data } = await supabase.auth.getSession()
      if (!data.session) {
        location.replace(signInUrl())
        return
      }
      try {
        const me = await api.me()
        if (alive) setGate({ kind: 'admin', email: me.email })
      } catch (e) {
        if (!alive) return
        if (e instanceof ApiError && e.code === 'not_signed_in') location.replace(signInUrl())
        else if (e instanceof ApiError && e.status === 403) setGate({ kind: 'not-admin', email: data.session.user.email ?? '' })
        else if (e instanceof ApiError && e.status === 401) location.replace(signInUrl())
        else setGate({ kind: 'error' })
      }
    })()
    return () => {
      alive = false
    }
  }, [attempt])

  if (gate.kind === 'checking') {
    return (
      <Centered>
        <Loading what="admin" />
      </Centered>
    )
  }
  if (gate.kind === 'error') {
    return (
      <Centered>
        <ErrorNote onRetry={() => setAttempt((n) => n + 1)}>Couldn't reach the server. Check your connection and try again.</ErrorNote>
      </Centered>
    )
  }
  if (gate.kind === 'not-admin') return <NotAdmin email={gate.email} />

  return (
    <Shell email={gate.email}>
      <Routes>
        <Route path="/" element={<Overview />} />
        <Route path="/users" element={<Users />} />
        <Route path="/users/:id" element={<UserPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Shell>
  )
}

function Centered({ children }: { children: ReactNode }) {
  return <div className="grid min-h-screen place-items-center bg-paper p-6">{children}</div>
}

function NotAdmin({ email }: { email: string }) {
  return (
    <Centered>
      <section className="card rise flex w-full max-w-[400px] flex-col gap-3 p-5">
        <b className="text-[15px] text-ink">This site is for admins</b>
        <span className="text-[13.5px] leading-[1.55] text-body">
          You're signed in as {email}, which doesn't have admin access.
        </span>
        <a href={`${AUTH_URL}/account`} className="text-[13.5px] font-bold">
          Go to your account
        </a>
      </section>
    </Centered>
  )
}

function NotFound() {
  return (
    <div className="flex flex-col gap-3">
      <h1 className="m-0 text-[32px] font-extrabold tracking-[-.8px] text-ink">Not found</h1>
      <Link to="/" className="text-sm font-bold">
        Go to the overview
      </Link>
    </div>
  )
}

const OverviewIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="7" height="9" rx="1.5" />
    <rect x="14" y="3" width="7" height="5" rx="1.5" />
    <rect x="14" y="12" width="7" height="9" rx="1.5" />
    <rect x="3" y="16" width="7" height="5" rx="1.5" />
  </svg>
)
const UsersIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6" />
  </svg>
)

const navItem = ({ isActive }: { isActive: boolean }) =>
  clsx(
    'flex items-center gap-2.5 rounded-lg p-2.5 text-sm no-underline',
    isActive ? 'bg-line font-bold text-ink hover:text-ink' : 'font-semibold text-body hover:text-ink',
  )
const plainItem = 'rounded-lg p-2.5 text-sm font-semibold text-body no-underline hover:text-ink text-left bg-transparent border-0 cursor-pointer font-sans'

async function signOut() {
  // Ends this browser's session (shared by the praneeth-rdy sites).
  await supabase.auth.signOut({ scope: 'local' })
  location.assign(AUTH_URL)
}

function NavBody({ email }: { email: string }) {
  return (
    <>
      <div className="flex flex-col gap-1">
        <NavLink to="/" end className={navItem}>
          <OverviewIcon />
          Overview
        </NavLink>
        <NavLink to="/users" className={navItem}>
          <UsersIcon />
          Users
        </NavLink>
      </div>
      <div className="mt-auto flex flex-col gap-1 border-t border-line pt-3.5">
        <span className="px-2.5 text-xs text-quiet [overflow-wrap:anywhere]">Signed in as {email}</span>
        <a href={`${AUTH_URL}/account`} className={plainItem}>
          Your account
        </a>
        <button type="button" className={plainItem} onClick={() => void signOut()}>
          Sign out
        </button>
      </div>
    </>
  )
}

const Brand = ({ size }: { size: number }) => (
  <span className="whitespace-nowrap font-bold tracking-[.05em] text-ink" style={{ fontSize: size }}>
    &gt; praneeth-rdy
    <Cursor />
  </span>
)

function Shell({ email, children }: { email: string; children: ReactNode }) {
  const [menu, setMenu] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setMenu(false), [pathname])

  return (
    <div className="flex min-h-screen flex-col bg-paper text-body md:flex-row">
      {/* Desktop: left menu. */}
      <nav
        aria-label="Admin"
        className="sticky top-0 hidden h-screen w-[240px] flex-none flex-col gap-[22px] border-r border-rule bg-white px-[18px] py-6 md:flex"
      >
        <div className="flex flex-col gap-1.5 px-2">
          <Brand size={18} />
          <span className="text-[12.5px] text-quiet">{SITE_HOST}</span>
        </div>
        <NavBody email={email} />
      </nav>

      {/* Phone: top bar with a menu button. */}
      <header className="sticky top-0 z-30 border-b border-rule bg-white md:hidden">
        <div className="flex items-center justify-between px-[18px] py-4">
          <Brand size={16} />
          <button
            type="button"
            aria-label={menu ? 'Close menu' : 'Open menu'}
            aria-expanded={menu}
            aria-controls="phone-menu"
            onClick={() => setMenu((m) => !m)}
            className="grid h-11 w-11 cursor-pointer place-items-center rounded-[10px] border border-rule bg-white"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#131313" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              {menu ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
        {menu && (
          <nav id="phone-menu" aria-label="Admin" className="fade-in flex flex-col gap-3 border-t border-line px-[18px] pb-4 pt-3">
            <NavBody email={email} />
          </nav>
        )}
      </header>

      <main className="box-border min-w-0 flex-1 px-[18px] py-5 md:px-[clamp(20px,3vw,40px)] md:py-8">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-[14px] md:gap-[22px]">{children}</div>
      </main>
    </div>
  )
}
