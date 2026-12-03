# CRS Training — Astro site

Static multi-page site for CRS Training Services, rebuilt to the client brief (Nov 2026).
Every page is generated from **templates + data files**; URLs match the old WordPress site
(old URLs that no longer exist have 301s in `public/_redirects`).

## Commands
    npm install
    npm run dev        # localhost:4321
    npm run build      # → dist/
    npm run check      # every old URL (scripts/urls.txt, scripts/live-urls.txt) resolves; no broken internal links
    npm run audit      # titles, descriptions, one h1, image alt, valid JSON-LD on every page
    npm run import:wp  # optional: pull original course copy from the WordPress REST API

## Editing content (no code needed)
| File | What |
|---|---|
| `src/data/courses.json` | Every practical course: title, summary, key facts, sections, category codes (`classes`), photo (`image`), optional `metaTitle`/`metaDescription`. `"draft": true` marks copy written for review. Add a course = add an object (and list it in `site.json` `nav`). |
| `src/data/site.json` | Phone, address, venues, team, FAQs, accreditations, areas, **menu (`nav`)**, URL categories/groups (incl. counterbalance/reach category codes, duration tables, conversions note), analytics and chat IDs, `showDraftNotes`. |
| `src/data/elearning.json` | 64 eLearning courses (migrated from the live site): copy, duration, price, approvals, VideoTile buy/trial links, topic; bundles. |
| `src/data/reviews.json` | Google reviews, copied verbatim (never edit the text). `tags` = page paths a review belongs to. |
| `src/assets/photos/` | Photos referenced by name from the data files (`"image": "reach-truck"`). |

The build fails with a clear message if the menu lists a page that doesn't exist, lists a course
twice, or leaves a course out; or if an eLearning course has an unknown group/topic.

## How it fits together
| File | What |
|---|---|
| `src/pages/[...slug].astro` | Dispatches every category, group, course and eLearning URL to a template in `src/components/pages/` |
| `src/components/pages/` | `CoursePage`, `HubPage`, `ElearningPage`, `ElearningCoursePage` |
| `src/components/` | Header/Footer (driven by `site.json` `nav`), PageHero, CourseCard, BookingForm, Venues, Team, Reviews, Consent, MapEmbed |
| `src/lib/` | `data.js` (lookups, nav guard), `elearning.js`, `reviews.js` (relevance per page), `images.js`, `ui.js` (shared button/field classes) |
| `src/styles/site.css` | Tailwind 4 tokens: logo blue `brand` #00468b, amber `cta` for booking actions, Figtree font |
| `functions/api/` | Cloudflare Pages Functions: `enquiry.js` (booking form), `callback.js`; email via Resend |
| `public/_redirects` | 301s: old footer URLs, removed Instructor pages, old eLearning Social Care area |

Accessibility target is WCAG 2.2 AA: keep text contrast ≥ 4.5:1 (use the tokens), give icons
`aria-hidden`, and in `.astro` files pass `className=` (not `class=`) to lucide-react icons.

## Cookies, analytics and chat
Nothing non-essential loads until the visitor consents (banner + settings dialog, `src/components/Consent.astro`).
- **GA4:** put CRS's measurement ID in `site.json` → `analytics.ga4Id`. Conversions sent: `generate_lead` (booking and call-back forms), `chat_started`, `phone_click`, `begin_checkout` / `elearning_trial` (eLearning clicks).
- **Live chat (Tawk.to):** connected. Property/widget IDs are in `site.json` → `chat` (taken from the Tawk embed URL `https://embed.tawk.to/<propertyId>/<widgetId>`). Don't paste Tawk's own snippet into the layout: it would load before consent. The "Chat with us" button asks for chat consent if needed, then loads Tawk and opens it; once Tawk loads, its own bubble replaces our button. If visitors have already accepted chat cookies, Tawk loads on every page. Clear `propertyId` to switch chat off.
- **Google Maps** (contact page) loads only on consent or when the visitor clicks "Show map".

## Forms
`BookingForm.astro` posts to `/api/enquiry`; the call-back page posts to `/api/callback`. Both work without
JavaScript. Set `RESEND_API_KEY` (secret), `MAIL_FROM` (Resend-verified sender) and `MAIL_TO` in
Cloudflare Pages > Settings > Variables (see `.dev.vars.example`). No rate limiting yet: add a Cloudflare
WAF rate-limit rule or Turnstile if spam appears.

## Before launch (waiting on CRS)
- Set `"showDraftNotes": false` in `site.json` (hides the yellow review notes).
- Review draft copy: the 12 new course pages (`"draft": true`), FAQs (`faqsNote`), privacy notice (`/privacy/`, marked draft), Small Warehouse bundle contents and price.
- Confirm the training centre address (`addressNote`) and accreditations.
- Team names, roles, bios and photos (`site.json` `team`). Machinery photos for each course (`src/assets/photos`, then `"image"` on the course). The current photos are generic stock placeholders.
- GA4 measurement ID and Tawk.to IDs from accounts CRS owns; Resend variables.
- **Trailer/B+E page:** old site says a B+E test is required. That test was abolished Dec 2021. Rewritten accordingly; confirm certification wording (`[CLIENT TO CONFIRM]`).
- Fill blank facts (duration/certification) for: MEWPs, overhead crane, tail lift, banksman, fire courses, abrasive wheels.
- eLearning course PDFs ("Course Detail") were hosted on the old WordPress site and are not migrated.
- For the client's exact original course wording: `npm run import:wp`, then `"useOriginalCopy": true`.
- CMS: the brief prefers WordPress "though we are open to alternative recommendations". Content is in JSON files so a git-based editor (e.g. Pages CMS or Decap) can be added for staff; not set up yet.

## Google reviews
- `reviews.json` is a hand-picked selection of Google reviews, copied verbatim. Never reword, shorten or fix typos.
- Every course and hub page shows up to three: reviews tagged with that page, then its group/category, then the general set (Laura Thomas, TKM Engineering, The Grand Pier). Logic: `src/lib/reviews.js`.
- No average rating or review total is shown (it's a selection), and no Review/AggregateRating schema is output.

## Deploy (Cloudflare Pages)
Build command `npm run build`, output `dist`.
