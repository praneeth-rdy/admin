# admin: notes for Claude

The admin panel at admin.praneeth-rdy.com for the praneeth-rdy apps (vibeboard, nxt, remember and any later app). Designs: https://claude.ai/artifact/8Yq5GsySoVQErjLx2zzQcw (screens, text and the "Admin rules" board are followed as they are). Decisions are recorded in `../auth/docs/DECISIONS.md` (admin section) and `docs/DECISIONS.md` here; add new ones, dated, with who decided.

## Rules

- Never add Claude co-author or any Claude attribution to commits or PRs.
- Ask the owner before adding anything that isn't in the designs.
- No separate sign-in: the session comes from auth.praneeth-rdy.com's cookie on `.praneeth-rdy.com`.
- The admin role is checked on the server for every request (the `admin` Edge Function in the auth repo), never only in the UI.
- Only the publishable key goes in this front end. The service key lives only in the Edge Function.
- Metadata only: never fetch or show board, task or card content, not even in API responses. Counts, dates and sizes only.
- Free Supabase tier (500 MB): no event, trace or audit tables. Figures are counted from existing tables when a page loads.
- Never hard-code the apps list: apps come from the data. An app's icon is `https://auth.praneeth-rdy.com/apps/<app>-icon.svg`; its numbers come from the optional `private.admin_metrics_<app>(uuid)` SQL function.
- Red is only for destructive actions; destructive actions need the user's email typed to confirm.
- Run `npm run typecheck && npm test && npm run build` before pushing. Push to `main`.

## Stack

React 19, react-router 8, Vite 8, Tailwind 4, TypeScript, Vitest; `@supabase/ssr` browser client (session only). Hosted on GitHub Pages from the `build` branch (CI publishes `dist/` on every push to `main`). Server side (SQL and the `admin` Edge Function) lives in the auth repo under `supabase/`.
