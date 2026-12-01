# Security audit report

Scope: the supplied ZIP (`muhammadaashirabbas-main`, 76 files). Method: manual source review (grep for sinks, secrets, external hosts, then reading the code behind every hit), plus local before/after tests in headless Chromium (details in `penetration-testing.md`).
Not done: any test against the live site or live Firebase project - the audit environment could not reach them, and writing to a live database would not have been appropriate. Findings are therefore **code-verified**, and fixes are **verified locally** where stated, not in production.

Status vocabulary: **Fixed (verified locally)** - change made and tested; **Proposed** - change delivered but not testable here; **Open** - needs your decision/manual action; **Info** - no action needed.

## Summary

| ID | Severity | Finding | Status |
|----|----------|---------|--------|
| F1 | High | Admin dashboard renders public-writable Firestore data with `innerHTML` (stored XSS in the admin origin) | Fixed (verified locally, function level) |
| F2 | Medium | Firestore rules accept arbitrary public values - stats can be zeroed/inflated, unlimited docs, arbitrary map keys | Proposed (rules not emulator-tested) |
| F3 | Medium | Third-party ad-network code runs on the same origin as the admin session | Open (architecture decision) |
| F4 | Low | Self-XSS via terminal input (`app.js`) and visitor-name field (`Happy Birthday dear.html`) | Fixed (verified locally) |
| F5 | Low/Info | Demo credentials / access code hard-coded in client JS | Open (informational) |
| F6 | Medium | No security response headers configured anywhere in the repo | Proposed (not verified live) |
| F7 | Low | Admin page pulled Chart.js from three CDNs without SRI | Fixed (verified locally) |
| F8 | Low | Cache-first service worker would keep serving pre-fix `app.js`/`admin.html` | Fixed (syntax + logic reviewed; not run against a real SW update) |
| F9 | Info | `npm audit` flags `@grpc/grpc-js` in the Firebase Node tree | Not applicable to the browser bundle (see below) |
| F10 | Info | Contact form is `mailto:`-only; no backend to attack or spam | No action |
| F11 | Info | `robots.txt` advertises `/admin` | No action (not access control) |

## Findings

### F1 - Stored XSS in the admin dashboard (High)
- **Where:** `admin.html`, `renderBars()` and `fmt()`.
- **What:** keys and values of the `pages`, `referrers`, `browsers`, `os` maps come from `stats/totals`, which the public site is *designed* to write to. `renderBars()` placed each key into `innerHTML` unescaped; `fmt()` returned string values unchanged. The old rules only restricted top-level field names, so a nested key such as `<img src=x onerror=...>` is a valid write for anyone holding the (public) API key. `analytics.js` sanitises keys client-side, but an attacker does not have to use `analytics.js`.
- **Impact:** script runs in the admin page's origin when the admin opens the dashboard - it can use the admin's Firebase session (token is stored in the browser for that origin) to read/modify Firestore.
- **Fix:** `esc()` for keys, numeric coercion in `fmt()` and for values/sort. Existing behaviour for legitimate data is unchanged.
- **Verified:** extracted the real functions from both versions into headless Chromium and fed them hostile map keys/values: original executed the payload and injected 2 elements; fixed version executed nothing, injected 0 elements, and still rendered normal rows.
- **Not verified:** end to end against live Firestore (module imports from `gstatic.com` are not reachable from the audit sandbox, and writing hostile data to your live DB was out of scope).
- **You should also:** inspect existing `stats/totals` for junk keys (checklist), and deploy F2's rules.

### F2 - Firestore rules do not enforce what their comments claim (Medium)
- **Where:** `firestore.rules`. The old comment says counters can only increment and never be overwritten downward; the rules only checked *which top-level fields* were written, not their values.
- **Impact:** anyone can set `totalViews` to any number or delete analytics history by overwriting, create unlimited `visitors/*` docs (storage/cost), and plant arbitrary map keys (enables F1-style payloads). Reads are correctly admin-only.
- **Fix delivered:** counters must be +1, timestamps must be server time, device/browser/os maps limited to the values `analytics.js` can emit, free-form maps size-capped, doc ids format-checked. Comments in the file explain residual limits.
- **Status: Proposed.** The Firebase emulator could not be downloaded in the audit environment, so the rules are syntax-reviewed but never executed. Test in Rules Playground first; a too-strict rule would silently stop analytics counting (the site itself keeps working because `analytics.js` swallows errors).
- **Residual:** an attacker can still replay valid "+1" writes. Use App Check and API-key referrer restrictions (checklist).

### F3 - Ad-network scripts share an origin with the admin session (Medium, open)
- **Where:** `index.html` and `classic.html` line 5 load `https://n6wxm.com/vignette.min.js` (also saved as the file `Vignette created · Robust tag`); `sw.js` calls `importScripts('https://5gvci.com/...')`. Google Tag Manager/gtag are also third-party code, though first-party-grade.
- **Why it matters:** Firebase Auth persists the signed-in admin in the browser per *origin*. Any script on any page of that origin - including an ad network's, which can load further unknown scripts - can read it while the admin session exists. A compromised or malicious ad creative therefore reaches the admin account.
- **Not changed:** removing ads is a business decision and the audit rules forbid removing features.
- **Options, strongest first:** (1) serve `admin.html` from a different origin (separate subdomain/Worker) with no third-party scripts; (2) make the admin sign in with session-only persistence and stay signed out when browsing the site; (3) remove the ad scripts.
- Because ad networks load unpredictable domains, this is also why the CSP below is Report-Only and uses `'unsafe-inline'`.

### F4 - Self-XSS (Low)
- `app.js` terminal echoed the typed command through `innerHTML` (`aashir@os:~$ <input>` and "command not found"). `Happy Birthday dear.html` put the visitor's own name into `innerHTML` in two places.
- Exploitable only if a victim is tricked into typing/pasting a payload themselves - no URL/storage path reaches these sinks (checked: no `location.hash/search` consumers feed them).
- **Fix:** escape at those sinks. **Verified:** original executed the payload in both pages; fixed version does not, and legitimate commands (`about`) and the 5 compliment cards still work. Only `buildCards()` was exercised for the birthday page; the second site uses the identical helper and was reviewed, not clicked through.
- Behaviour note: typing literal HTML in the terminal now prints it as text instead of rendering it.
- Every other `innerHTML` use was read: `os-apps.js`, `os-window.js` and `command-center.js` escape dynamic text with a correct `escapeHtml` (covers quotes) or use `textContent`; `game.js`/`controls.js`/`app.js` templates interpolate developer-defined constants and numbers; `HackMe.html`/`DeleteAashir.html` only use `innerHTML = ''` to clear. Not exploitable as written; keep that discipline when editing.

### F5 - Hard-coded demo credentials (Low/Info, open)
`os-auth.js` checks `admin` / `admin` client-side and `github-access-popup.js` compares an access code in the browser. Both are labelled demos and guard nothing sensitive (the AASHIR OS simulation; a public GitHub link), and client-side checks can never be a security boundary. Left unchanged. Just make sure that access-code string, which looks like a real password, is not reused anywhere real.

### F6 - No security headers (Medium)
Nothing in the repo sets response headers (expected for a static host). Delivered `_headers` (works only on Cloudflare Workers assets/Pages): `nosniff`, `X-Frame-Options: DENY`, referrer policy, permissions policy (geolocation allowed for the weather feature), and a **Report-Only** CSP. No same-origin iframes exist, so framing protection is safe. GitHub Pages ignores `_headers` - see the Cloudflare guide for the Transform Rules route. Status: Proposed; I could not read your live response headers. HSTS is configured in Cloudflare (a `.dev` host such as `workers.dev` is already on the browser HSTS preload list).
Local check: serving the site with these headers produced zero CSP violations across 11 pages, and a positive control confirmed the policy is active. That test blocks all external hosts, so it says nothing about what the ad network will load - hence Report-Only.
Limit to know: the pages use inline scripts, so the CSP needs `'unsafe-inline'`; it restricts *where* scripts/connections go and blocks framing/`<object>`/base-tag tricks, but it does not stop injected inline script. The real XSS controls are the code fixes above.

### F7 - Chart.js from three CDNs (Low)
`admin.html` tried cdnjs, jsDelivr, then unpkg - on the page that holds the admin session, and without SRI. Now self-hosted (`chart.umd.js`, Chart.js 4.4.4 from npm, source-map comment removed) with `integrity` set. **Verified:** loads and constructs a chart with the correct hash; the browser refuses it with a wrong hash.

### F8 - Stale cached code (Low)
`service-worker.js` is cache-first and its cache name never changed, so returning visitors would keep old `app.js`/`index.html`, and the admin page would be cached too. Changed `CACHE` to `aashir-x-v11` and made `/admin(.html)` bypass the cache. Both edits are two lines; syntax-checked, not exercised through a real SW update cycle.

### F9 - Dependency scan
Libraries: Chart.js 4.4.4 (`npm audit`: 0 vulnerabilities); Firebase JS SDK 12.1.0 loaded from `gstatic.com`. `npm audit` on `firebase@12.1.0` reports `@grpc/grpc-js < 1.13.6` (CWE-295, CWE-550). That package belongs to the Node.js SDK; as far as I know the browser bundles you import from `gstatic.com` do not include it, so I treat this as not applicable (I did not unpack the bundle). The registry's latest `firebase` is 13.x; upgrading is optional and should be tested - not done. No other dependencies (no `package.json`).
SRI is not applicable to the Firebase ES-module imports, Google Fonts CSS, or the dynamically inserted GTM/ad scripts.

### Secrets scan - clean
No private keys, tokens, passwords or service-account files found. What exists is public by design: Firebase web config (`firebase-config.js`), `ADMIN_UID` (also in the rules), GA/GTM IDs, ad-network zone ID, Bing/Google verification tokens. The Firebase API key is **not a secret**, but should be referrer-restricted (checklist). `.gitignore` extended (`.dev.vars`, `.wrangler/`, service-account patterns, key files). No `.env`, `.git`, or `*.map` files in the ZIP. Anything already committed in Git history stays there - rotate rather than delete.

### Checked, no issue found
Open redirects (all `location.href`/`window.open` targets are constants or `noopener`); `postMessage`/`window.name` (unused); `eval` / `new Function` / `document.write` / string-argument `setTimeout` (none in any file); file upload (only a local avatar, re-encoded through canvas to JPEG, never uploaded); SQL/command injection (no such back end); CSRF (no cookie-based endpoints).
