// Supabase project and publishable key come from the environment: .env.local
// when developing (see .env.example), GitHub repo secrets in CI. Only the
// publishable key belongs here, never a secret key. Every admin read and
// action runs in the `admin` Edge Function, which holds the service key and
// checks the admin role on each request.
function env(name: 'VITE_SUPABASE_URL' | 'VITE_SUPABASE_PUBLISHABLE_KEY'): string {
  const value = import.meta.env[name]
  if (!value) throw new Error(`${name} is not set. Copy .env.example to .env.local and fill it in.`)
  return value
}
export const SUPABASE_URL = env('VITE_SUPABASE_URL')
export const SUPABASE_PUBLISHABLE_KEY = env('VITE_SUPABASE_PUBLISHABLE_KEY')

export const SITE_HOST = 'admin.praneeth-rdy.com'
export const AUTH_URL = 'https://auth.praneeth-rdy.com'

// The session cookie is shared by every *.praneeth-rdy.com site. Locally it
// stays on the dev host.
export const COOKIE_DOMAIN: string | undefined =
  typeof location !== 'undefined' && /(^|\.)praneeth-rdy\.com$/.test(location.hostname) ? '.praneeth-rdy.com' : undefined

// Free tier database size; the overview turns orange at 80%.
export const DB_LIMIT_BYTES = 500 * 1024 * 1024
export const DB_WARN_SHARE = 0.8

export const PER_PAGE = 25
export const GRACE_DAYS = 30
export const TOAST_MS = 6000
export const LOADING_DELAY_MS = 300
