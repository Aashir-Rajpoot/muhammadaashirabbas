# Security checklist

Tick these after deploying. "Verify" items must be checked on the live site - nothing below was confirmed against production by the audit (the audit environment had no access to the live site).

## Deploy the code changes
- [ ] Commit the changed files and the new `chart.umd.js`, `_headers`, `SECURITY.md`, `security-*.md` / `audit-report.md` / `cloudflare-configuration.md` / `penetration-testing.md` files.
- [ ] Verify `https://<your-site>/chart.umd.js` returns 200 and the admin dashboard charts render.
- [ ] Open the site in a browser you used before and confirm it picks up the new service-worker cache (`aashir-x-v11` in DevTools > Application > Cache Storage).

## Firebase (manual, in the Firebase / Google Cloud console)
- [ ] Open Firestore and inspect `stats/totals` and recent `dailyStats` docs: delete any key in `pages`, `referrers`, `browsers`, `os` that contains `<`, `>`, `"`, spaces or looks like HTML. (Pre-existing junk would be rendered by the *old* admin page.)
- [ ] Test the new `firestore.rules` in **Rules Playground**, then publish. Re-check the dashboard after a day: counters must still increase.
- [ ] Google Cloud Console > APIs & Services > Credentials > the browser API key: add **HTTP referrer restrictions** (your site's origin) and limit to the Firebase APIs actually used.
- [ ] Firebase Authentication > Settings > Authorized domains: only your real domains.
- [ ] Consider Firebase **App Check** (reCAPTCHA Enterprise/v3) in *monitor* mode first, then enforce. Needs a small client change in `firebase-config.js`; not done by the audit because a misconfigured enforcement would silently stop analytics.
- [ ] Admin account: long unique password; no other users in Authentication.

## Cloudflare / hosting (see `cloudflare-configuration.md`)
- [ ] Confirm where the site is really hosted (Workers/Pages vs GitHub Pages) - sets which header mechanism applies.
- [ ] Deploy headers, check with securityheaders.com / Mozilla Observatory.
- [ ] CSP stays Report-Only until the console is clean, then enforce.
- [ ] SSL/TLS, Always Use HTTPS, DNSSEC, Bot Fight Mode, Security Events review (plan-dependent items marked in the guide).
- [ ] Protect `/admin*` with Cloudflare Access if the site is on a custom domain in your account.

## Decisions only you can make
- [ ] Ad-network scripts (`n6wxm.com` in `index.html`/`classic.html`, `5gvci.com` in `sw.js`): keep or remove? If kept, host the admin dashboard on a separate origin (finding F3).
- [ ] Make sure the demo strings in `os-auth.js` (`admin`/`admin`) and `github-access-popup.js` are not used as real passwords anywhere (F5).

## Recurring
- [ ] Re-run `npm audit` against any library you add; re-check Firebase SDK version (pinned `12.1.0` in the code at audit time).
- [ ] Review Cloudflare Security Events monthly.
- [ ] Never commit secrets; if one leaks, rotate it - deleting the file does not remove it from Git history.
