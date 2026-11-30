// Google reviews (src/data/reviews.json). Review text is verbatim: never edit it here.
import data from '../data/reviews.json';
import { course, group, url } from './data.js';

export const listingUrl = data.listingUrl;
export const reviews = data.reviews;

const byAuthor = (...names) => names.map((n) => {
  const r = reviews.find((x) => x.author === n);
  if (!r) throw new Error(`reviews.js: no review by "${n}"`);
  return r;
});

export const homeReviews = byAuthor('Julia', 'Garry Leigh', 'Wyedean Scaffolding Ltd');
export const fallbackReviews = byAuthor('Laura Thomas', 'TKM Engineering Gloucester Ltd', 'The Grand Pier WSM');

/** Reviews tagged with this exact page path. */
export const reviewsTagged = (path) => reviews.filter((r) => r.tags.includes(path));

/** Reviews tagged with this path or any page below it (e.g. a hub and its courses). */
export const reviewsUnder = (prefix) => reviews.filter((r) => r.tags.some((t) => t === prefix || t.startsWith(`${prefix}/`)));

/**
 * Most relevant reviews for any page, max `n`: tagged with the page itself, then with
 * pages in the same group / category, topped up from the general fallback set, so every
 * course and hub page shows testimonials (client: "Customer testimonials on multiple pages").
 */
export function reviewsForPage(path, n = 3) {
  const c = course(path);
  const scopes = [path, c?.group, c?.category ?? group(path)?.category, path.split('/')[0]].filter(Boolean);
  const out = [];
  for (const scope of scopes) for (const r of reviewsUnder(scope)) if (!out.includes(r)) out.push(r);
  for (const r of fallbackReviews) if (out.length < n && !out.includes(r)) out.push(r);
  return out.slice(0, n);
}

/** Kept for existing callers: course pages use the same relevance rules. */
export const reviewsForCourse = (path) => reviewsForPage(path);

/** A short review for sidebars (shortest five-star text). */
export const shortReview = [...reviews].filter((r) => r.rating === 5).sort((a, b) => a.text.length - b.text.length)[0];
export const averageRating = reviews.reduce((n, r) => n + r.rating, 0) / reviews.length;

/** Course pages a review is tagged with (non-course tags such as "elearning" are skipped). */
export const courseLinksFor = (r) =>
  r.tags.map((t) => course(t)).filter(Boolean).map((c) => ({ title: c.navTitle, href: url(c.path) }));
