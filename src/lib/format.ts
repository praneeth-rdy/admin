import type { Status } from './api'

const DAY = 24 * 60 * 60 * 1000

export const num = (n: number) => n.toLocaleString('en-US')

/** "3 Mar 2026" */
export const shortDate = (iso: string | Date) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

/** "21 January 2027" */
export const longDate = (iso: string | Date) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

/** "29 Sep" */
export const dayMonth = (iso: string | Date) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()

/** Day-level: "Today", "Yesterday", "3 days ago", "2 weeks ago", else the date. */
export function daysAgo(iso: string | null, now = new Date()): string {
  if (!iso) return 'Never'
  const days = Math.round((startOfDay(now) - startOfDay(new Date(iso))) / DAY)
  if (days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days} days ago`
  if (days < 35) {
    const w = Math.floor(days / 7)
    return w === 1 ? '1 week ago' : `${w} weeks ago`
  }
  return shortDate(iso)
}

/** Time-level: "2 min ago", "1 hr ago", "2 hours ago", "yesterday", "3 days ago". */
export function timeAgo(iso: string | null, now = new Date()): string {
  if (!iso) return 'never'
  const ms = now.getTime() - new Date(iso).getTime()
  const min = Math.floor(ms / 60000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min} min ago`
  const hr = Math.floor(min / 60)
  if (hr < 24) return hr === 1 ? '1 hr ago' : `${hr} hours ago`
  const days = Math.round((startOfDay(now) - startOfDay(new Date(iso))) / DAY)
  if (days <= 1) return 'yesterday'
  if (days < 7) return `${days} days ago`
  if (days < 35) {
    const w = Math.floor(days / 7)
    return w === 1 ? '1 week ago' : `${w} weeks ago`
  }
  return shortDate(iso)
}

const MB = 1024 * 1024

/** "142 MB", "1.8 MB", "0.4 MB", "<0.1 MB" */
export function mb(bytes: number): string {
  if (bytes <= 0) return '0 MB'
  const v = bytes / MB
  if (v < 0.1) return '<0.1 MB'
  return `${v < 10 ? v.toFixed(1) : Math.round(v)} MB`
}

/** Whole megabytes, for "142 MB of 500 MB". */
export const mbWhole = (bytes: number) => `${Math.round(bytes / MB)} MB`

export function initials(name: string | null, email: string | null): string {
  const src = (name ?? '').trim()
  if (src) {
    const parts = src.split(/\s+/).filter(Boolean)
    return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '')).toUpperCase()
  }
  return (email ?? '?').slice(0, 2).toUpperCase()
}

export const displayName = (name: string | null, email: string | null) => name?.trim() || email?.split('@')[0] || 'Unknown'

/** "a1f3…9c2e" */
export const shortId = (id: string) => `${id.replace(/-/g, '').slice(0, 4)}…${id.replace(/-/g, '').slice(-4)}`

// Supabase identity providers → the names people know. Unknown providers
// show with a capital letter, so new methods appear without a code change.
const PROVIDER_NAMES: Record<string, string> = { email: 'Email', google: 'Google', azure: 'Microsoft', apple: 'Apple', github: 'GitHub' }
export const providerName = (p: string) => PROVIDER_NAMES[p] ?? p.charAt(0).toUpperCase() + p.slice(1)

/** Long form for the overview legend and the user page. */
export const providerLongName = (p: string, hasPassword = true) =>
  p === 'email' ? (hasPassword ? 'Email and password' : 'Email code') : providerName(p)

const PROVIDER_COLOURS: Record<string, string> = { email: '#131313', google: '#3EB0EF', azure: '#B5B9BD' }
const SPARE_COLOURS = ['#7A8288', '#A9D8F5', '#D9DFE2']
export const providerColour = (p: string, i: number) => PROVIDER_COLOURS[p] ?? SPARE_COLOURS[i % SPARE_COLOURS.length]

export const STATUS: Record<Status, { label: string; fg: string; bg: string }> = {
  active: { label: 'Active', fg: '#17673B', bg: '#E6F4EC' },
  unverified: { label: 'Unverified', fg: '#5E5E5E', bg: '#EDF1F3' },
  suspended: { label: 'Suspended', fg: '#B42318', bg: '#FDECEA' },
  pending: { label: 'Deletion pending', fg: '#8A4B00', bg: '#FFF1E0' },
}

/** Whole percentages that add up to 100. */
export function shares(counts: number[]): number[] {
  const total = counts.reduce((a, b) => a + b, 0)
  if (!total) return counts.map(() => 0)
  const raw = counts.map((c) => (c * 100) / total)
  const out = raw.map(Math.floor)
  let left = 100 - out.reduce((a, b) => a + b, 0)
  const order = raw.map((r, i) => [r - Math.floor(r), i] as const).sort((a, b) => b[0] - a[0])
  for (const [, i] of order) {
    if (left-- <= 0) break
    out[i]++
  }
  return out
}

export const plural = (n: number, word: string) => `${num(n)} ${n === 1 ? word.replace(/s$/, '') : word}`

export const addDays = (d: Date, days: number) => new Date(d.getTime() + days * DAY)
