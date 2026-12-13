# Security Audit — levan.nebulishvili.cv

Date: 2026-12-13
Branch audited: `security-audit` (from `master`, commit `4993a07`)
Auditor: automated review, user-authorized

## Overall risk level: **Low**

This is a purely static Astro 5 site — no server routes, no forms, no authentication, no database, no third-party runtime scripts, no user input of any kind. The attack surface is limited to supply-chain hygiene at build time, hosting response headers, and the small amount of personal data the CV intentionally publishes. The only elevated-severity items are npm advisories affecting the build toolchain (not the rendered site), and the absence of security response headers at the Vercel edge. Both are fixable without product changes. There are no secrets in the repository or its git history, no unsafe DOM sinks, and no injection surface in the current code.

## Stack and surface (Step 1 summary)

- **Framework**: Astro 5.1.1, `output: 'static'`. One page, `src/pages/index.astro`.
- **Runtime**: Static HTML/CSS/JS files served by Vercel. No server-side code.
- **Client JS**: `src/scripts/main.js` — animations only. No network calls, no storage, no user input handlers.
- **Content source**: `src/content/cv.js` — static CV data only.
- **Third parties at runtime**: none. No external scripts, fonts, analytics, trackers, or CDN assets.
- **Forms / APIs / auth / DB**: none.
- **Data collected from visitors**: none. Vercel edge access logs are the hosting default and out of scope for a code audit.
- **Data intentionally published**: name, role, email (`levan.nebulishvili.1@gmail.com`), phone (`+995 557 762 772`), WhatsApp link, LinkedIn URL, downloadable CV PDF, JSON-LD person schema. Confirmed with owner — accepted disclosure, not a finding.

## Findings

| ID | Issue | Severity | File / evidence | Impact | Status |
|----|-------|----------|-----------------|--------|--------|
| SA-01 | `npm audit` reports 8 advisories in build dependencies (1 critical, 3 high, 3 moderate, 1 low) via `astro@5.1.1` and its transitive deps (`esbuild`, `sharp`, `zod`, `cookie`, server-island issue). Fix requires `astro@7.x` (breaking major bump). | High (supply chain) | `npm audit` output; e.g. `GHSA-j687-52p2-xcff`, `GHSA-g7r4-m6w7-qqqr`, `GHSA-f88m-g3jw-g9cj`, `GHSA-mrhx-c7xc-m3w5` | Build-time only on this project. The static output does not expose server/image/zod code paths. Still should be patched for hygiene and because any future feature touching those APIs would inherit the bug. | Fix attempted |
| SA-02 | No HTTP security response headers configured. Missing: `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`. | High | `vercel.json` — only `cleanUrls` / `trailingSlash` set. | Clickjacking (no XFO/CSP frame-ancestors), MIME sniffing (no nosniff), weaker TLS downgrade protection (no HSTS), no XSS mitigation defence-in-depth. | Fix applied |
| SA-03 | External `target="_blank"` anchors use `rel="noopener"` only; missing `noreferrer`. | Low | `src/pages/index.astro:306`, `:310`; dynamic `:205` for projects list. | Leaks the full referring URL to third parties (`linkedin.com`, `wa.me`, project domains). Low impact since the site publishes no secrets in URLs, but `Referrer-Policy` + `noreferrer` is best practice. | Fix applied (both header-level in SA-02 and per-link) |
| SA-04 | `set:html` used for JSON-LD serialization at `src/pages/index.astro:38` with `JSON.stringify(...)`. | Informational | All values static (`DATA.first`, etc., from `src/content/cv.js`), no user input. Astro escapes `<` in JSON stringify output of static strings; no attacker-controlled data flows into this sink. | No current XSS; flagged so future contributors treat this sink carefully. | No change needed; documented |
| SA-05 | PDF at `public/assets/Levan-Nebulishvili-CV.pdf` carries metadata `/Author`, `/Creator=Canva`, `/Producer=Canva`. | Informational | `pdfinfo`-style strings scan. | Discloses the authoring tool (Canva) and the author's name (already public on the site). No sensitive EXIF, GPS or system paths. | No change needed |
| SA-06 | Personal email, phone and WhatsApp link rendered directly in HTML and JSON-LD. | Accepted (not a finding) | `src/content/cv.js:258–262`; `src/pages/index.astro:38–48`, `:303–315`. | Will be harvested by scrapers; owner has confirmed this is intentional for a CV site. | Accepted by owner; documented |
| SA-07 | `robots.txt` has `Allow: /`. Site is fully indexable including `/assets/Levan-Nebulishvili-CV.pdf`. | Informational | `public/robots.txt` | Intentional for a CV. Flagged so owner is aware the PDF is crawlable. | Accepted; documented |
| SA-08 | No Subresource Integrity (SRI) attributes. | Not applicable | No external scripts or stylesheets are loaded, so SRI has nothing to protect. | n/a | No change needed |
| SA-09 | No CAPTCHA / rate limiting / CSRF / CORS config. | Not applicable | No forms, no APIs, no session state. | n/a | No change needed |
| SA-10 | `.gitignore` covers `node_modules`, `dist`, `.astro`, `.env`, `.env.local`, `.DS_Store`, `.vercel`. No `.env*` present in repo or git history. | Clean | `.gitignore`, `git log -p` scanned for typical key patterns. | n/a | No change needed |

### Manual-action items (require your action outside the code)

- **M-1 Deploy security headers**: the `vercel.json` change in SA-02 only takes effect after the next Vercel deployment. Verify by running `curl -sI https://levan-nebulishvili.vercel.app/` after deploy, or by scanning at `https://securityheaders.com/`.
- **M-2 Email/phone exposure acceptance**: If you later want to reduce scraping, options are (a) replace `mailto:` + tel with a server-side contact form (would require moving away from static output), (b) obfuscate client-side (weak, breaks `mailto:` for screen readers). No action requested right now.
- **M-3 Email auth records**: If the mailbox `levan.nebulishvili.1@gmail.com` is ever used to send on behalf of a custom domain, configure SPF, DKIM, DMARC at the DNS level. Not applicable while using the stock `@gmail.com` address.
- **M-4 External scanners after deploy**: `securityheaders.com`, `observatory.mozilla.org`, `ssllabs.com/ssltest/` — all read-only and safe to run on the Vercel URL.
- **M-5 PDF metadata**: Optional. If you re-export the CV, you can strip metadata in Canva or with a one-liner like `qpdf --linearize --object-streams=generate in.pdf out.pdf` + `exiftool -all=` to clean it. Not blocking.

## Verification plan (Step 5 — populated after fixes)

After each fix commit:
- Re-run `npm audit`.
- Run `npm run build`.
- Re-check each row's **Status** and append verification notes under *Verification log* below.

### Verification log

Run date: 2026-12-13, branch `security-audit`.

| ID | Before | After | Status |
|----|--------|-------|--------|
| SA-01 | 8 advisories (1 critical, 3 high, 3 moderate, 1 low) on astro@5.1.1 toolchain | 4 moderate advisories, none reachable in this project's inputs (static output, no node adapter, no dynamic tags, trusted SVG inputs); clearing them requires astro ≥ 7.5.1 which requires Node ≥ 22.23.4 (see M-6). | Partially fixed |
| SA-02 | No security headers in `vercel.json`. | HSTS, CSP (strict `script-src` with sha256 of inline JSON-LD; `style-src 'self' 'unsafe-inline'`; `frame-ancestors 'none'`; `object-src 'none'`), X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, COOP, CORP; PDF route gets explicit `Content-Type` + `Content-Disposition: attachment`. | Fixed in code — **needs deploy to take effect (M-1)** |
| SA-03 | 5 external anchors with `rel="noopener"`. | All 5 updated to `rel="noopener noreferrer"` (verified in built `dist/index.html`). | Fixed |
| SA-04 | `set:html` JSON-LD sink. | No code change; documented. The JSON-LD now has a stable sha256 hash that CSP's `script-src` pins — any future tampering with the data flowing in would break the page under CSP (defence-in-depth). | No change needed |
| SA-05 | PDF carries Canva metadata. | No change; documented. | No change needed |
| SA-06 | Email / phone exposed. | Accepted by owner. | Accepted |
| SA-07 | PDF is crawlable via `/`. | Accepted. | Accepted |
| SA-08–SA-10 | n/a. | n/a. | n/a |

Final tool outputs:
- `npm audit`: **4 moderate** (was 8; critical, all high, and the low cleared).
- `npm run build`: succeeds in ~1.3s with astro 7.3.8.
- Built HTML: `rel` attribute audit shows `5 rel="noopener noreferrer"` plus the icon/canonical/stylesheet rels (no stray `rel="noopener"` alone remains).

### Manual-action checklist (hand off to owner)

- [ ] **M-1** Merge `security-audit` → `master` and redeploy on Vercel so SA-02 headers go live.
- [ ] **M-4** After deploy, verify with:
  - `curl -sI https://levan-nebulishvili.vercel.app/` — check all 8 headers from SA-02 are present.
  - `https://securityheaders.com/?q=levan-nebulishvili.vercel.app` — should score A/A+.
  - `https://observatory.mozilla.org/analyze/levan-nebulishvili.vercel.app` — should score A/B+.
  - `https://www.ssllabs.com/ssltest/analyze.html?d=levan-nebulishvili.vercel.app` — Vercel default TLS is A.
- [ ] **M-6 (optional)** Bump local Node to ≥ 22.23.4 and run `npm install astro@latest && npm audit` to clear the remaining 4 moderate advisories. Vercel's build environment already satisfies the engine requirement.
- [ ] Browser smoke-test on the deployed site: open DevTools → Console; confirm **no CSP violations** on page load, hero animations, teletype typing, ticker, glitch hovers, PDF download, LinkedIn/WhatsApp link clicks.
- [ ] (Optional, M-5) Strip PDF metadata on next CV export.

Nothing was deleted, no history was rewritten, no hosting/DNS settings were changed. All four commits sit on the `security-audit` branch; `master` is untouched until you merge.
