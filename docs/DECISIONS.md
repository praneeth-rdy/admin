# Decision log (admin)

The full record, including the database and server side, is in the auth repo's `docs/DECISIONS.md` under "Admin panel". Newest last.

## 2026-12-22

- Built from the admin design canvas; screens, text and the "Admin rules" board followed as they are. *(owner)*
- Same stack and hosting as auth: React, Vite, Tailwind, GitHub Pages from the `build` branch; public repo `praneeth-rdy/admin`. *(owner chose public)*
- DNS: CNAME `admin` → `praneeth-rdy.github.io.` on Namecheap, TTL Automatic, like the other subdomains. *(owner asked; Claude added it)*
- Per-app numbers come from optional SQL functions `private.admin_metrics_<app>(uuid)` found by name, so new apps show up without changes here. *(owner)*
- vibeboard card shows boards only: "shared" (no sharing exists) and "Biggest board" (would need board content) are dropped. *(owner)*
- Deletions add no fields: the pending banner says "Requested on <date>" (30 days before the deletion date), not who asked. Whole-account deletes email the user; app-data deletes don't. *(owner)*
- "Send password reset" and "Resend verification" send a short email with a link to the auth site (no code, since codes need a page the person opened). *(owner)*
- Not drawn but needed, kept minimal: "Resend verification" replaces "Send password reset" for unverified users (owner asked for the action); a suspended user's page shows the end date and reason under the header; deleted app data shows "Restore app data" during the 30 days; the server refuses to suspend or delete the admin's own account. *(Claude; listed for the owner to review)*
