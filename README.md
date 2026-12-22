# admin.praneeth-rdy.com

The admin panel for the praneeth-rdy apps. Only accounts with the admin role get in; everyone else sees "This site is for admins".

- **Sign-in:** the shared session from [auth.praneeth-rdy.com](https://auth.praneeth-rdy.com). No separate login.
- **Server:** every read and action goes through the `admin` Supabase Edge Function (in the auth repo), which checks the admin role on each request and holds the service key.
- **Metadata only:** counts, dates and sizes. Board, task and card content is never fetched.

## Develop

```sh
cp .env.example .env.local   # Supabase URL and publishable key
npm install
npm run dev                  # http://localhost:5181
npm run typecheck && npm test && npm run build
```

Locally the session cookie isn't shared, so sign-in redirects to auth.praneeth-rdy.com and won't come back to localhost. Use the deployed site to try it end to end.

## Deploy

Pushes to `main` are tested, built and published to the `build` branch, which GitHub Pages serves at admin.praneeth-rdy.com (`public/CNAME`). Repo secrets: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`.
