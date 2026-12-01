# Penetration testing record

## What was actually executed (audit environment)

| Test | Result |
|---|---|
| Manual source review of all 76 files; grep for DOM sinks (`innerHTML`, `insertAdjacentHTML`, `eval`, `document.write`), URL-derived inputs, `postMessage`, redirects, external hosts, secrets | Findings F1-F8 in `audit-report.md` |
| Headless Chromium (Playwright) before/after tests against the original and fixed copies, external network blocked | See below |
| `npm audit` on `chart.js@4.4.4` and `firebase@12.1.0` | 0 vulnerabilities / 4 "high" via `@grpc/grpc-js` (Node-only dependency; see F9) |
| Local CSP Report-Only check (site served with `_headers` values) | 0 violations on 11 pages; positive control confirmed reporting works |

Before/after browser tests (original -> fixed):
- Terminal input `<img src=x onerror=...>` in `classic.html`: payload executed -> not executed; `about` command still works.
- Admin `renderBars()` with hostile keys/values (real functions extracted from `admin.html`): payload executed, 2 injected elements -> none executed, 0 injected; normal row still renders.
- Birthday-page compliment cards with hostile name: payload executed -> not executed; 5 cards still built.
- Chart.js self-hosted file: loads and renders with correct SRI hash (v4.4.4); blocked by the browser when the hash is wrong.
- Regression: 10 HTML pages loaded in both versions - **0 JavaScript errors and 0 failed same-origin requests in each, identical**. This did not exercise animations/navigation by clicking, and it ran offline, so third-party scripts (GTM, fonts, ads, Firebase) were not loaded.

## What was NOT executed - do not treat as done
OWASP ZAP, Burp Suite, Nmap, Nikto, securityheaders.com, Mozilla Observatory, or any test against the live site or live Firebase. The sandbox has no route to them (and writing hostile data to your production database was out of scope). Anything below is a runbook for **you**, against **your own** site only.

## Runbook (non-destructive; only your own hostnames)
1. **Headers:** `curl -sI https://<your-site>/` then securityheaders.com and the Mozilla Observatory. Expect A-grade items for nosniff/frame/referrer; CSP will read as "report-only".
2. **ZAP passive baseline** (spiders and passively analyses, no attacks):
   `docker run --rm -t ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t https://<your-site>/ -r zap.html`
   Review warnings; expect CSP `unsafe-inline` and third-party-script notes. Do not run the *active* scan against Cloudflare/GitHub infrastructure; if you want one, run it against a local copy (`python3 -m http.server`).
3. **Burp Suite Community:** proxy your browser, walk the site, and test the one interesting input surface - `admin.html` login (Firebase handles rate limiting) and the terminal/birthday inputs. Don't automate credential guessing.
4. **Nmap/Nikto:** not useful here. Workers.dev and GitHub Pages are shared platforms you don't operate; scanning them tells you nothing about your code. If you have a custom domain on Cloudflare, an `nmap -sV` shows only Cloudflare's edge ports.
5. **Firebase rules:** after publishing, in Rules Playground confirm: unauthenticated `get` on `stats/totals` = denied; unauthenticated `update` that sets `totalViews` to a non-`old+1` value = denied; a normal `+1` update with a server timestamp = allowed. With the Firebase Emulator Suite on your machine you can also replay `analytics.js` writes.
6. **Browser checks:** DevTools Console on every page for errors/CSP reports; Application > Service Workers to confirm `aashir-x-v11` is active.
7. Re-test F1 end to end: log into `/admin.html`, and confirm the dashboard still loads and charts (self-hosted file) render.

## Classification of what was found
- **Static front-end:** F1, F4, F7 (code issues, fixed).
- **Database configuration (Firebase):** F2.
- **Third-party/supply chain:** F3, F7.
- **Hosting/platform & Cloudflare configuration:** F6, F8; details in `cloudflare-configuration.md`.
- **No back end of your own exists**, so SQL injection, command injection, server-side CSRF and file-upload attacks do not apply.
