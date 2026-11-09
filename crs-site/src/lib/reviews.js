// Google reviews (src/data/reviews.json). Review text is verbatim: never edit it here.
import data from '../data/reviews.json';
import { course, url } from './data.js';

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

/** For course pages: tagged reviews, else the general fallback set. Max 3. */
export const reviewsForCourse = (path) => {
  const tagged = reviewsTagged(path);
  return (tagged.length ? tagged : fallbackReviews).slice(0, 3);
};

/** Course pages a review is tagged with (non-course tags such as "elearning" are skipped). */
export const courseLinksFor = (r) =>
  r.tags.map((t) => course(t)).filter(Boolean).map((c) => ({ title: c.navTitle, href: url(c.path) }));
