// Apps aren't listed here: the panel shows whatever apps have data in the
// database. Each app lives at https://<app>.praneeth-rdy.com and its icon is
// served by the auth site at /apps/<app>-icon.svg (added there with the app).
export const appIcon = (app: string) => `https://auth.praneeth-rdy.com/apps/${encodeURIComponent(app)}-icon.svg`
