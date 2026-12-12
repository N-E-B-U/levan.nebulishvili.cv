# Levan Nebulishvili — Personal CV Website

Single-page CV site, built with [Astro](https://astro.build) (static output) and plain CSS. Newsprint / broadsheet aesthetic: Source Serif 4, CMYK-misregistered color offsets, canvas dot-terrain hero, live Tbilisi clock, typing teletype, infinite ticker, scroll reveal, timeline fill, glitch hovers.

## Local development

Prerequisites: Node 18.17+ (or 20+).

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # static site in ./dist
npm run preview    # serve the built site
```

## Content

All CV copy lives in `src/content/cv.js` — `DATA` (profile, jobs, projects, education, contact, teletype commands) and `SKILLS` (skill groups). The ticker is auto-flattened from `SKILLS`. The Experience order in `DATA.jobs` is authoritative.

## Assets

- `public/assets/Levan-Nebulishvili-CV.pdf` — served at `/assets/Levan-Nebulishvili-CV.pdf` for the Download CV buttons.
- `public/favicon.svg` — CMYK "LN" plate favicon.
- `public/og.svg` — Open Graph preview image.

## Deploy to Vercel

### Option A — via the Vercel dashboard (recommended)

1. Push this folder to a new GitHub repository.
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```
2. Go to <https://vercel.com/new> and sign in with GitHub.
3. Click **Import** next to your repo. Vercel detects Astro automatically — defaults are correct:
   - Framework Preset: **Astro**
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm install`
4. Click **Deploy**. First build takes ~1 minute. You'll get a `*.vercel.app` URL.
5. (Optional) In **Settings → Domains**, add your custom domain and follow the DNS instructions.

### Option B — via the Vercel CLI

```bash
npm i -g vercel
vercel login
vercel          # first run: links the directory, deploys a preview
vercel --prod   # promote to production
```

Vercel auto-detects Astro and uses the right settings. No `vercel.json` changes are needed for a stock deploy — the one in this repo just enables `cleanUrls`.

### After deploy

- Verify the Download CV button serves the PDF: `https://<your-domain>/assets/Levan-Nebulishvili-CV.pdf`.
- Update `site:` in `astro.config.mjs` and the `siteUrl` constant in `src/pages/index.astro` to your real domain so Open Graph URLs resolve.
- Every push to `main` auto-redeploys production; other branches get preview URLs.

## Accessibility and motion

- All animations respect `prefers-reduced-motion: reduce` — canvas, ticker, typing, and reveals stand down; full text is shown.
- Keyboard focus ring: 2px `#4361EE`, 2px offset.
- Semantic landmarks (`nav`, `main`, `section`) and `aria-label` on icon-only links.
