# CRS Training — Astro site

Static multi-page site. Every course page is generated from **one template + data**, with URLs matching the old WordPress site 1:1.

## Commands
    npm install
    npm run dev        # localhost:4321
    npm run build      # → dist/
    npm run import:wp  # pull original copy from WordPress REST API

## Where things live
| File | What |
|---|---|
| `src/data/courses.json` | Every course: title, summary, facts strip, sections, nav label. Add a course = add an object. |
| `src/data/site.json` | Categories/groups (drives mega menu, hubs, breadcrumbs), phone, areas, `useOriginalCopy` toggle |
| `src/pages/[...slug].astro` | Generates all category hubs, sub-category hubs and course pages |
| `src/pages/index.astro` | Homepage, composed from `src/components/emergent/*` |
| `src/pages/courses.astro` | Searchable/filterable course finder |
| `src/styles/emergent.css` | Design tokens, fonts, keyframes (Tailwind 4 `@theme`) |
| `functions/api/` | Cloudflare Pages Functions: `enquiry.js`, `callback.js` (email via Resend) |
| `public/_redirects` | 301s for old footer URLs (Cloudflare Pages) |

## Design system (ported from Emergent)
- Tailwind 4 tokens live in `src/styles/emergent.css` (`bg-accent`, `text-ink`, `border-line`, `font-disp`, `font-mono-crs`, `animate-crs-*`). Fonts (Archivo, IBM Plex Mono) are self-hosted via Fontsource.
- Homepage sections are `.astro` files in `src/components/emergent/`. Only `EnquiryForm.jsx` is React (`client:visible`), so no other page ships JS.
- `src/styles/global.css` is the legacy stylesheet, imported as a low-priority `legacy` layer. Only `contact/*` still depends on it; delete it once those pages are restyled.
- In `.astro` files pass `className=` (not `class=`) to lucide-react icons.

## Content: before launch
- Course copy in `courses.json` is **structured and lightly reworded** from the live site. For the client's exact wording run `npm run import:wp`, then set `"useOriginalCopy": true` in `site.json`.
- **Trailer/B+E page:** old site says a B+E test is required. That test was abolished Dec 2021. Rewritten accordingly; confirm certification wording with client (`[CLIENT TO CONFIRM]`).
- Fill blank facts (duration/certification) for: MEWPs, overhead crane, tail lift, banksman, fire courses, abrasive wheels.
- eLearning sub-pages are placeholders: add course lists/pricing.
- Forms post to `/api/enquiry` and `/api/callback` (Pages Functions). Set `RESEND_API_KEY` (secret), `MAIL_FROM` (a Resend-verified sender) and `MAIL_TO` in Cloudflare Pages > Settings > Variables. See `.dev.vars.example`. No rate limiting yet: add a Cloudflare WAF rate-limit rule or Turnstile if spam appears.
- Add address, email, opening hours (not on current site).

## Deploy (Cloudflare Pages)
Build command `npm run build`, output `dist`.
