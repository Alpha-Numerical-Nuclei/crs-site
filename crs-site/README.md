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
| `src/data/reviews.json` | Google reviews, copied verbatim (never edit the text). `tags` = page paths a review appears on |
| `functions/api/` | Cloudflare Pages Functions: `enquiry.js`, `callback.js` (email via Resend) |
| `public/_redirects` | 301s for old footer URLs (Cloudflare Pages) |

## Design system (ported from Emergent)
- Tailwind 4 tokens live in `src/styles/emergent.css` (`bg-accent`, `text-ink`, `border-line`, `font-disp`, `font-mono-crs`, `animate-crs-*`). Fonts (Archivo, IBM Plex Mono) are self-hosted via Fontsource.
- Homepage sections are `.astro` files in `src/components/emergent/`. Only `EnquiryForm.jsx` is React (`client:visible`), so no other page ships JS.
- Shared form/button class strings live in `src/lib/ui.js`; inner pages use `PageHero.astro`.
- In `.astro` files pass `className=` (not `class=`) to lucide-react icons.

## Content: before launch
- Course copy in `courses.json` is **structured and lightly reworded** from the live site. For the client's exact wording run `npm run import:wp`, then set `"useOriginalCopy": true` in `site.json`.
- **Trailer/B+E page:** old site says a B+E test is required. That test was abolished Dec 2021. Rewritten accordingly; confirm certification wording with client (`[CLIENT TO CONFIRM]`).
- Fill blank facts (duration/certification) for: MEWPs, overhead crane, tail lift, banksman, fire courses, abrasive wheels.
- eLearning sub-pages are placeholders: add course lists/pricing.
- Forms post to `/api/enquiry` and `/api/callback` (Pages Functions). Set `RESEND_API_KEY` (secret), `MAIL_FROM` (a Resend-verified sender) and `MAIL_TO` in Cloudflare Pages > Settings > Variables. See `.dev.vars.example`. No rate limiting yet: add a Cloudflare WAF rate-limit rule or Turnstile if spam appears.
- Add address, email, opening hours (not on current site).

## Google reviews
- `src/data/reviews.json` holds a hand-picked selection of Google reviews, copied verbatim. Never reword, shorten or fix typos in them. No API, no build-time fetching.
- `tags` lists page paths: a course page (or the tachograph page) shows reviews tagged with its path, otherwise Laura Thomas, TKM Engineering and The Grand Pier (max 3). The eLearning hub shows reviews tagged `elearning`. Homepage shows Julia, Garry Leigh and Wyedean Scaffolding. Logic: `src/lib/reviews.js`.
- `/testimonials/` shows all of them. No average rating or review total is shown (it's a selection), and no Review/AggregateRating schema is output.

## Deploy (Cloudflare Pages)
Build command `npm run build`, output `dist`.
