# Cloudflare & headers configuration guide

Plan availability below reflects Cloudflare's documentation as I know it; Cloudflare changes plan limits often, so **check each item in your dashboard** and treat "Free" labels as "verify". Nothing here has been applied to your account by the audit.

## 1. First, work out where the site is really served

You said GitHub Pages + Cloudflare DNS, but the site's canonical URLs, sitemap and robots.txt all point at `muhammadaashirabbas.aashirrajpoot757.workers.dev`. That is a Cloudflare **Workers** URL. It decides which header mechanism works:

| Situation | How to set headers |
|---|---|
| Live site is on **Cloudflare Workers static assets / Pages** (workers.dev, or a custom domain attached to that Worker) | Use the delivered **`_headers`** file (repo root). Nothing to configure in the dashboard. Transform Rules are not available for a plain `workers.dev` host (you don't own that zone). |
| Live site is on **GitHub Pages**, with a custom domain whose DNS is **proxied (orange cloud)** in Cloudflare | `_headers` is ignored by GitHub Pages - delete it. Use **Rules > Transform Rules > Modify Response Header** (section 2). |
| GitHub Pages with the DNS record **grey-clouded / DNS only** | No header control at all. Turn the proxy on, or accept the limitation. |

How to tell: open DevTools > Network on your live page > main document > Response Headers. `server: cloudflare` with a `cf-ray` header on the workers.dev URL = Workers/Pages. `server: GitHub.com` = GitHub Pages.

## 2. Headers (Transform Rules route; same values as `_headers`)

Rules > Transform Rules > Modify Response Header > Create rule, "If: All incoming requests", then **Set static** for each:

| Header | Value |
|---|---|
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` (no page frames your own pages; the only iframe is Google Tag Manager's `<noscript>` one) |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `geolocation=(self), camera=(), microphone=(), payment=(), usb=(), serial=(), bluetooth=(), interest-cohort=()` (geolocation is needed for the weather widget in `app.js`) |
| `Content-Security-Policy-Report-Only` | the long value from `_headers` (section 3) |

`Cross-Origin-Resource-Policy`, `Cross-Origin-Opener-Policy`/`Embedder-Policy`: **not recommended** here - they can break ad scripts, popups and social-card image fetching, and add little for a public portfolio.

Verify afterwards with `curl -sI https://<site>/` and https://securityheaders.com or https://developer.mozilla.org/observatory (these need the live URL; I could not run them).

## 3. Content-Security-Policy rollout (do not skip the report-only phase)

The delivered CSP allows exactly what the code uses: self; Google Tag Manager/Analytics (`googletagmanager.com`, `google-analytics.com`); Firebase (`gstatic.com` for SDK modules, `firestore.googleapis.com`, `identitytoolkit.googleapis.com`, `securetoken.googleapis.com`, the `…firebaseapp.com` auth iframe); weather (`api.open-meteo.com`, `api.bigdatacloud.net`); Google Fonts; and the ad network `n6wxm.com`. It also sets `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`.

Known limits - be aware before enforcing:
1. **`'unsafe-inline'` is required** because many pages have inline `<script>`/`style=` blocks (including GTM's snippet). With it, the CSP will not stop an injected inline script. Getting rid of it means moving inline scripts to files or hashing them - a refactor the audit rules told me not to do.
2. **The ad network will likely load other domains** (scripts, images, frames, connect). Enforcing now would break ads and might break pages. Report-Only lets you see them.
3. Local test result: served with this header, 11 pages produced **zero violations** in headless Chromium with external hosts blocked, and a control request to a non-allowed host *was* reported. That shows the policy is syntactically active and the site's own code is covered - not that third-party behaviour is covered.

Rollout:
1. Deploy as `Content-Security-Policy-Report-Only` (already so in `_headers`).
2. For 1-2 weeks, browse every page (home, classic, about, social, download-app, admin login + dashboard, the games, the AASHIR OS desktop, the weather permission prompt) with DevTools Console open; list every `[Report Only] Refused to…` line.
3. Add legitimate hosts, drop what you don't need (e.g. the ad network if you remove it), re-test.
4. Rename the header to `Content-Security-Policy` (enforced). Keep a quick rollback ready.
5. Optional later: a reporting endpoint (`report-to`/`report-uri`) via a service such as Report URI/Sentry so you see real-visitor violations without opening DevTools.

## 4. Cloudflare dashboard checklist (custom domain in your Cloudflare account)

Items 1-12 follow your list. Not available for a bare `workers.dev` host (no zone) except where noted.

1. **SSL/TLS mode - Full (strict)** (SSL/TLS > Overview). Free. Valid when the origin presents a valid certificate; GitHub Pages does (enable "Enforce HTTPS" in the repo's Pages settings). Not applicable to Workers/Pages (no separate origin).
2. **Always Use HTTPS** (SSL/TLS > Edge Certificates). Free. Enable.
3. **Automatic HTTPS Rewrites**. Free. Enable (rewrites mixed-content links in HTML). Test pages afterwards.
4. **HSTS** (SSL/TLS > Edge Certificates > HSTS). Free. Deploy in stages: max-age 300 s -> 1 week -> 6 months; leave *includeSubDomains* and *preload* **off** until every subdomain you own is HTTPS-only. Preload is hard to undo. (`.dev` hosts incl. `workers.dev` are already preloaded by browsers.)
5. **WAF Managed Rules** (Security > WAF > Managed rules). The Cloudflare Free Managed Ruleset is available on the Free plan; the OWASP Core Ruleset and the full Managed Ruleset need Pro or higher. Enable what your plan has; start with default actions.
6. **Bot Fight Mode** (Security > Bots). Free. Enable, then check Security Events for false positives (it can challenge legitimate crawlers; your robots.txt welcomes search/AI bots - verified bots are normally allowed). Super Bot Fight Mode is Pro+.
7. **Rate limiting** (Security > WAF > Rate limiting rules). Limited rules on Free (verify count). A static site has no API to protect; the only candidate is `/admin*` (e.g. >20 requests/min per IP -> managed challenge). Note: your Firestore/Auth traffic goes straight to Google, not through Cloudflare, so Cloudflare cannot rate-limit it - use App Check and rules for that.
8. **Security Level** (Security > Settings). Free. Keep *Medium*; don't use *I'm Under Attack* except during an attack - it challenges every visitor.
9. **Browser Integrity Check**. Free. Keep on (default).
10. **DDoS protection**. Automatic, always on, all plans; nothing to configure for the static site.
11. **DNSSEC** (DNS > Settings). Free. Enable, then add the DS record at your registrar. Wait for it to validate (use a DNSSEC checker) before assuming it works.
12. **Security Events** (Security > Events). Free. Review monthly: look for repeated hits on `/admin*`, `.env`, `.git`, `wp-login.php` (normal internet noise on any site).
13. **Headers/CSP**: section 2-3.

Extra, recommended:
- **Cloudflare Access (Zero Trust, free tier up to 50 users)** in front of `/admin*`: adds a second login (email OTP) before the page even loads, so the Firebase login form is not exposed to the internet. Needs a custom domain in your account (for `workers.dev`, check the Workers settings for the Access option). It does **not** fix finding F3 (a same-origin script stealing the session); use a separate origin for that.
- Leave **Rocket Loader** and **Auto Minify** off - Rocket Loader rewrites script tags and conflicts with a CSP and with GTM.
- **Turnstile**: not applicable. The contact form only opens the visitor's mail app (`mailto:`); there is no endpoint to protect. Adding Turnstile would add a dependency and protect nothing.

## 5. Firebase-side settings (not Cloudflare, but they matter more than most items above)
See `security-checklist.md`: API-key referrer restriction, authorized domains, App Check, rules deployment.

## 6. Risks that frontend code cannot remove
- The public Firestore write path exists by design (anonymous analytics); rules limit abuse, only App Check/quotas can rate-limit it.
- Third-party scripts (ads, GTM) are trusted code on your origin.
- Static hosting means no server-side validation anywhere; the contact form is a mailto link and your email address is visible to scrapers.
- A CSP with `'unsafe-inline'` is a seat belt, not a wall.
