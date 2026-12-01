# Security Policy

This is a personal portfolio site (static front end + a small Firebase Firestore/Auth back end used only for privacy-friendly page-view analytics).

## Reporting a vulnerability

Please report security issues privately instead of opening a public issue:

- Email: aashirrajpoot757@gmail.com (subject: `SECURITY: <short summary>`)
- Or use GitHub's **Report a vulnerability** button on the repository's *Security* tab, if enabled.

Include the affected URL/file, steps to reproduce, and the impact you observed. I aim to acknowledge reports within a few days.

## Scope

In scope: the site's own pages and scripts, `admin.html`, and the Firestore rules in `firestore.rules`.

Out of scope: denial-of-service/volumetric testing, social engineering, automated scanning that generates large write volume against the Firestore database, and third-party services (Google, Cloudflare, GitHub, ad networks) - report those to their owners.

## Notes for contributors

- Never commit credentials. `.gitignore` blocks the common files, but anything already pushed stays in Git history - rotate it instead of just deleting it.
- Firebase web config values in `firebase-config.js` are public identifiers, not secrets; access control is enforced by `firestore.rules`.
- Do not put untrusted text into `innerHTML`; use `textContent`, or escape first (see `esc()` in `admin.html`).
- Details: `audit-report.md`, `security-checklist.md`.
