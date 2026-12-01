# AI chat assistant: plan (deferred)

Status: **planned, not started.** Saved 1 Dec 2026 at the user's request. Nothing has been built yet.
Planned for the CRS Training Astro site (`crs-site/`). Brief: a chat assistant that answers visitor questions using only the site's data, plus a clearly separated set of SAMPLE data for demos.

## Decisions still open
1. **One chat button or two.** Stage 9 already added a "Chat with us" button for Tawk.to live chat. Recommended: a single "Ask a question" button that opens the AI panel, with "Call 01594 563 820", "Request a call back" and (once Tawk is set up) "Chat with a person" inside it.
2. **Branch.** Recommended: `feature/ai-chat-assistant`, branched from `redesign/client-brief` (it needs the new course and eLearning data). Don't merge to main.
3. **eLearning in the knowledge base.** Recommended: include the compact list with real prices (+3k tokens).
4. **API key for tests.** Create `crs-site/.dev.vars` containing `ANTHROPIC_API_KEY=sk-ant-...` (git-ignored). Test transcripts should cost under $0.05.

## Architecture
```
Browser                         Cloudflare Pages                       Anthropic
"Ask a question" button ──click──▶ loads chat-widget.js (on demand)
chat panel ──POST /api/chat──▶ functions/api/chat.js ──▶ Messages API (claude-haiku-5-5)
  {messages, page}               · validate, rate-limit (KV)     system = [instructions + knowledge (cached),
                                 · build system prompt              small per-request block: today, current page,
                                 · call the API, 15s timeout        sample-data flag]
  ◀── {reply, demo: bool} ───────· return plain text + links
```

**Knowledge base, built with the site.** `scripts/build-chat-knowledge.mjs` runs as npm `prebuild` and `predev`.
- **Inputs:** `courses.json`, `site.json`, `reviews.json`, `elearning.json`.
- **Output:** `src/data/chat-knowledge.json`, which is generated and git-ignored.
- **Contents:** every course (title, URL, summary, duration, group size, certification, location, entry requirements, sections), plus company info, phone, address, areas, accreditations, venues, FAQs, eLearning how-it-works, the tachograph service and reviews.
- **Review rule:** reviews are a hand-picked selection, so the bot must never state a count or average.
- **Measured size (30 Nov 2026):** about 14k tokens core, about 17k with compact eLearning, about 25k with full eLearning copy.

**Sample data** in `src/data/chat-sample.json` is committed, and every record has `"sample": true`.
- **Top-level marker:** `"_notice": "PLACEHOLDER — replace with client-supplied data before launch"`.
- **Bundling:** the build script copies it into the function bundle only when `CHAT_USE_SAMPLE_DATA=true` at build time; otherwise the bundle gets an empty stub.
- **Runtime check:** the function also checks `env.CHAT_USE_SAMPLE_DATA === 'true'` on each request.
- **Branch guard:** the build fails if `CHAT_USE_SAMPLE_DATA=true` and `CF_PAGES_BRANCH === 'main'`.
- **Where it's set:** Cloudflare Pages Preview environment only, never Production.

## Files
| File | What |
|---|---|
| `scripts/build-chat-knowledge.mjs` | Builds the knowledge file, adds or stubs the sample data, enforces the branch guard |
| `src/data/chat-knowledge.json` | Generated, git-ignored |
| `src/data/chat-sample.json` | Sample data |
| `functions/api/chat.js` | Endpoint: validation, limits, Anthropic SDK call, fallbacks |
| `functions/_shared/chat-prompt.js` | System prompt and prompt builder |
| `functions/_shared/rate-limit.js` | Per-IP limit in Cloudflare KV (hashed IP, short expiry) |
| `src/components/ChatAssistant.astro` | Button plus a tiny loader (under 1 KB); the panel script is downloaded on first click |
| `src/scripts/chat-widget.js` | Vanilla JS panel: modal `<dialog>` (focus trap, Esc closes), aria-live messages, suggested questions, safe link rendering |
| `Layout.astro`, `privacy.astro`, `README.md`, `.dev.vars.example`, `package.json` | Wiring: add `@anthropic-ai/sdk` and the `prebuild`/`predev` hooks, a chat section in the privacy notice, setup docs |
| `scripts/test-chat.mjs` | Runs the test conversations through the real function code |

## Model and API settings
- **Model:** `claude-haiku-5-5`, called through the official `@anthropic-ai/sdk` (runs on Cloudflare Workers).
- **Thinking off, low effort:** `thinking: {type: "disabled"}` with `output_config: {effort: "low"}`. It's grounded Q&A, so this is cheaper and faster, and leaves no thinking blocks to carry between turns in a stateless chat. Haiku 5.5 allows disabled thinking at effort `high` or below.
- **Prompt caching:** `cache_control` on the instructions + knowledge block (5-minute TTL). The current page, today's date and the demo flag go in a second system block after it.
- **Limits:** `max_tokens` 500, messages up to 500 characters, 10 visitor turns per conversation (server and browser), 15s timeout with 1 retry.
- **Rate limit:** per IP in KV, e.g. 10 messages a minute and 60 a day. A Cloudflare WAF rule on `/api/chat` is an optional extra.
- **Refusals:** check `stop_reason` before reading content. Haiku 5.5 has no server-side refusal fallback, so a refusal shows the friendly "call 01594 563 820 / request a call back" message.
- **Grounding and safety:**
  - The browser turns a URL into a link only if it's a known site path, a `tel:` link or crstraining.co.uk.
  - Answers are inserted with `textContent`, never `innerHTML`.
- **Prices:** eLearning prices are real (migrated from the live site), so they can be quoted (+VAT). Practical course prices only come from sample data when it's on; otherwise the bot says to call.
- **Course pages:** the browser sends `location.pathname`. The server checks it's a known course and adds "visitor is viewing X".

## System prompt rules
- Answer only from the knowledge provided.
- UK English; short, friendly answers.
- Always link to the relevant course page.
- If it doesn't know, or the question is about booking, real prices, or anything outside the knowledge, say so and offer 01594 563 820 or `/contact/request-a-call-back/`.
- Never invent prices, dates, accreditations or legal/safety advice.
- Politely refuse off-topic requests.
- When sample data is used, say the figures are examples.

## Estimated cost
Assumptions: Haiku 5.5 at $0.10 / $0.50 per million input/output tokens (prompts up to 100K tokens), cache reads about 0.1x and 5-minute cache writes 1.25x. About 20k-token prefix, average 4 turns per chat, about 250 output tokens per answer.

| Scenario | Per 1,000 chats |
|---|---|
| Typical for this site: low traffic, so each chat starts with a cold cache | about $4 |
| Busy: cache stays warm between chats | about $1.70 |
| Worst case: every chat hits the 10-turn limit with no caching | about $23 |

- **Cloudflare:** Pages Functions fit in the free tier. The KV free tier allows about 1,000 writes a day, which caps the rate limiter at about 1,000 messages a day. Above that, Workers Paid is $5 a month.
- **Before building:** re-check the model ID and prices, since these were cached figures from Nov 2026.

## Sample data to create (fictional, `sample: true`)
- **Prices:** per practical course and level (per delegate), group and on-site day rates, conversions and refreshers.
- **Course dates:** about 30 dates over the next 8 weeks, with seats left and venue, and a Christmas closure. Dates go stale, so roll or replace them. The bot is told today's date and skips past dates.
- **FAQs:** what to bring, PPE, parking, lunch, cancellation and rescheduling, certificate validity and renewal reminders, payment methods, and funding.
- **Opening hours.** The address stays the real one from `site.json`.
- **Visible marking:** a "Demo data — prices and dates are examples" badge in the panel while sample data is on.

## Privacy (UK GDPR)
- **No storage by default:** the conversation stays in page memory only, with no browser storage and no cookies, so no consent prompt is needed.
- **Rate limiting:** a hashed IP in KV, kept only for its time window (legitimate interest).
- **Privacy notice, needed even without logging:** messages go to Anthropic as a processor (outside the UK) to generate replies. Under Anthropic's commercial terms, API data isn't used for training by default and is kept for a limited period; check the current retention wording before writing it. Visitors should be told not to enter sensitive details.
- **If logging is added later:** opt-in and anonymised. The notice then needs a purpose, a lawful basis, a retention period and where logs are stored.

## Verification
- **Build and URLs:** `npm run build` and `npm run check` (`scripts/urls.txt`).
- **Transcripts:** course recommendation, duration question, price question with sample data on and off, off-topic question, question with no answer in the knowledge base.
- **No key leaks:** search `dist/` and the client JS for the key and `sk-ant`.
- **Accessibility:** axe scan with the panel open (the CDP harness used in the client-brief build works).
- **Screenshots** of the panel.
- **README:** getting an Anthropic API key, adding the `ANTHROPIC_API_KEY` Cloudflare secret, the KV binding, switching sample data off, and replacing it with real data.
