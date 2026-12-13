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

_(filled in by the verification step)_
