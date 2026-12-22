import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '@/config'
import { supabase } from './supabase'

// Everything goes through the `admin` Edge Function, which checks the admin
// role on every request. The browser holds only the user's own session.

export type Status = 'active' | 'unverified' | 'suspended' | 'pending'

export interface AppRow {
  app: string
  users: number
  last_sync: string | null
  bytes: number
  main: string | null
  items: number
}

export interface Overview {
  total: number
  new_30d: number
  signed_in_30d: number
  unverified: number
  suspended: number
  pending: number
  weeks: { week: string; count: number }[]
  providers: { provider: string; count: number }[]
  db_bytes: number
  apps: AppRow[]
}

export interface UserRow {
  id: string
  email: string | null
  name: string | null
  created_at: string
  last_sign_in_at: string | null
  status: Status
  providers: string[]
  apps: string[]
}

export interface UserPage {
  total: number
  /** every account, filters aside */
  all: number
  page: number
  per_page: number
  apps: string[]
  providers: string[]
  rows: UserRow[]
}

export interface UserFilters {
  search?: string
  status?: string
  app?: string
  provider?: string
  page?: number
}

export interface Metric {
  value: number
  label: string
}

export interface UserApp {
  app: string
  first_synced_at: string
  last_synced_at: string | null
  deleted_at: string | null
  bytes: number
  metrics: { numbers?: Metric[]; line?: string; error?: boolean } | null
}

export interface UserDetail {
  id: string
  email: string | null
  name: string | null
  has_password: boolean
  created_at: string
  last_sign_in_at: string | null
  email_confirmed_at: string | null
  status: Status
  /** suspended, even while deletion is pending */
  suspended: boolean
  is_admin: boolean
  providers: string[]
  sessions: number
  banned_until: string | null
  suspension: { until: string | null; reason: string | null } | null
  delete_after: string | null
  apps: UserApp[]
}

export class ApiError extends Error {
  constructor(
    public code: string,
    public status: number,
  ) {
    super(code)
  }
}

export const FUNCTION_URL = `${SUPABASE_URL}/functions/v1/admin`

export async function call<T>(action: string, body: Record<string, unknown> = {}): Promise<T> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new ApiError('not_signed_in', 401)
  let res: Response
  try {
    res = await fetch(FUNCTION_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, apikey: SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, action }),
    })
  } catch {
    throw new ApiError('network', 0)
  }
  const json = (await res.json().catch(() => null)) as (T & { error?: string }) | null
  if (!res.ok) throw new ApiError(json?.error ?? 'server_error', res.status)
  return json as T
}

export const api = {
  me: () => call<{ email: string }>('me'),
  overview: () => call<Overview>('overview'),
  users: (f: UserFilters) => call<UserPage>('users', { ...f }),
  user: (id: string) => call<UserDetail>('user', { id }),
  suspend: (id: string, days: 7 | 30 | null, reason: string) => call<{ until: string | null }>('suspend', { id, days, reason }),
  /** Undo of an unsuspend: back to the original end date. */
  resuspend: (id: string, until: string | null, reason: string) =>
    call<{ until: string | null }>('suspend', until ? { id, until, reason } : { id, days: null, reason }),
  unsuspend: (id: string) => call('unsuspend', { id }),
  signOut: (id: string) => call<{ sessions: number }>('sign_out', { id }),
  resetPassword: (id: string) => call('reset_password', { id }),
  resendVerification: (id: string) => call('resend_verification', { id }),
  deleteAccount: (id: string, confirm: string) => call<{ delete_after: string }>('delete_account', { id, confirm }),
  restoreAccount: (id: string) => call('restore_account', { id }),
  deleteApp: (id: string, app: string, confirm: string) => call('delete_app', { id, app, confirm }),
  restoreApp: (id: string, app: string) => call('restore_app', { id, app }),
}
