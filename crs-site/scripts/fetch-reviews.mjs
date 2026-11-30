#!/usr/bin/env node
/**
 * Refresh src/data/reviews.json from Google Places API (New) Place Details.
 * Runs automatically before `npm run build` (the "prebuild" script).
 *
 *   GOOGLE_PLACES_API_KEY   required to fetch (never commit it; set it in Cloudflare Pages)
 *   GOOGLE_PLACE_ID         optional; overrides "placeId" in reviews.json
 *
 *   node scripts/fetch-reviews.mjs --find "CRS Training Services Lydney"
 *     prints matching places with their Place IDs (needs the API key).
 *
 * This script NEVER fails the build: every problem is logged and it exits 0,
 * leaving reviews.json as it was.
 *
 * Review text is stored exactly as Google returns it (originalText = the language the
 * reviewer wrote in). Manually added "course" tags are kept across refreshes, matched by
 * Google's review id.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const FILE = fileURLToPath(new URL('../src/data/reviews.json', import.meta.url));
const API = process.env.PLACES_API_BASE || 'https://places.googleapis.com/v1'; // override only for tests
const KEY = process.env.GOOGLE_PLACES_API_KEY;
const log = (msg) => console.log(`[fetch-reviews] ${msg}`);

async function find(query) {
  const res = await fetch(`${API}/places:searchText`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': KEY, 'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.googleMapsUri' },
    body: JSON.stringify({ textQuery: query, regionCode: 'GB' }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) return log(`search failed (${res.status}): ${body?.error?.message ?? 'unknown error'}`);
  if (!body.places?.length) return log('no matches');
  for (const p of body.places) console.log(`\n  ${p.displayName?.text}\n  ${p.formattedAddress}\n  Place ID: ${p.id}\n  ${p.googleMapsUri}`);
}

async function refresh() {
  let current;
  try {
    current = JSON.parse(await readFile(FILE, 'utf8'));
  } catch (e) {
    return log(`could not read reviews.json (${e.message}); leaving it untouched.`);
  }
  const placeId = process.env.GOOGLE_PLACE_ID || current.placeId;
  if (!KEY) return log('GOOGLE_PLACES_API_KEY is not set; skipping, reviews.json left untouched.');
  if (!placeId) return log('no placeId in reviews.json (or GOOGLE_PLACE_ID); skipping, reviews.json left untouched.');

  const res = await fetch(`${API}/places/${encodeURIComponent(placeId)}?languageCode=en`, {
    headers: { 'X-Goog-Api-Key': KEY, 'X-Goog-FieldMask': 'rating,userRatingCount,reviews,googleMapsUri' },
    signal: AbortSignal.timeout(15000),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) return log(`Places API error ${res.status}: ${body?.error?.message ?? 'unknown error'}; reviews.json left untouched.`);

  // Keep manual course tags, matched by Google's review resource name.
  const tags = new Map((current.reviews ?? []).filter((r) => r.id && r.course).map((r) => [r.id, r.course]));
  const reviews = (body.reviews ?? [])
    .map((r) => ({
      id: r.name ?? null,
      author: r.authorAttribution?.displayName ?? 'Google user',
      authorUrl: r.authorAttribution?.uri ?? null,
      rating: r.rating ?? null,
      text: r.originalText?.text ?? r.text?.text ?? '',
      date: r.publishTime ?? null,
      url: r.googleMapsUri ?? null,
      ...(tags.has(r.name) ? { course: tags.get(r.name) } : {}),
    }))
    .filter((r) => r.text.trim() && r.rating);

  const next = {
    ...current,
    placeId,
    listingUrl: body.googleMapsUri || current.listingUrl,
    rating: body.rating ?? current.rating,
    total: body.userRatingCount ?? current.total,
    fetchedAt: new Date().toISOString(),
    reviews,
  };
  await writeFile(FILE, JSON.stringify(next, null, 2) + '\n');
  log(`updated: ${next.rating}★ from ${next.total} ratings, ${reviews.length} reviews stored.`);
}

try {
  const i = process.argv.indexOf('--find');
  if (i !== -1) {
    if (!KEY) log('set GOOGLE_PLACES_API_KEY to search.');
    else await find(process.argv.slice(i + 1).join(' ') || 'CRS Training Services Lydney');
  } else {
    await refresh();
  }
} catch (e) {
  log(`unexpected error (${e?.message ?? e}); reviews.json left untouched.`);
}
process.exit(0);
