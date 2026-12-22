import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../src/config', () => ({
  AUTH_URL: 'https://auth.praneeth-rdy.com',
  SITE_HOST: 'admin.praneeth-rdy.com',
  GRACE_DAYS: 30,
  LOADING_DELAY_MS: 0,
  TOAST_MS: 6000,
  PER_PAGE: 25,
  DB_LIMIT_BYTES: 500 * 1024 * 1024,
  DB_WARN_SHARE: 0.8,
  SUPABASE_URL: 'https://x.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
}))
vi.mock('../src/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: { access_token: 't', user: { email: 'karthik.m@example.com' } } } }),
    },
  },
}))

import { App } from '../src/App'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('App gate', () => {
  it('shows "This site is for admins" when the server says no', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: 'not_admin' }), { status: 403 })))
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    )
    expect(await screen.findByText('This site is for admins')).toBeTruthy()
    expect(screen.getByText(/karthik.m@example.com, which doesn't have admin access/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Go to your account' }).getAttribute('href')).toBe('https://auth.praneeth-rdy.com/account')
  })

  it('opens the panel for an admin', async () => {
    const fetch = vi.fn(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body))
      if (body.action === 'me') return new Response(JSON.stringify({ email: 'admin@example.com' }))
      return new Response(JSON.stringify({ error: 'server_error' }), { status: 500 })
    })
    vi.stubGlobal('fetch', fetch)
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    )
    expect(await screen.findByText(/Signed in as admin@example.com/)).toBeTruthy()
    expect(fetch.mock.calls[0][1].headers).toMatchObject({ Authorization: 'Bearer t' })
  })
})
