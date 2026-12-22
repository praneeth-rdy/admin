import { createBrowserClient } from '@supabase/ssr'
import { COOKIE_DOMAIN, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '@/config'

// Reads the session that auth.praneeth-rdy.com keeps in a cookie on
// .praneeth-rdy.com. There is no separate admin sign-in.
export const supabase = createBrowserClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  cookieOptions: {
    domain: COOKIE_DOMAIN,
    path: '/',
    sameSite: 'lax',
    secure: typeof location !== 'undefined' && location.protocol === 'https:',
  },
})
