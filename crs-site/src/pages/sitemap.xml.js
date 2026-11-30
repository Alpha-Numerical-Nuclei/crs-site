// /sitemap.xml: every built page (course data, eLearning catalogue and static pages).
import { courses, categories, allGroups } from '../lib/data.js';
import { elearning } from '../lib/elearning.js';

const statics = ['', 'courses', 'testimonials', 'faqs', 'contact', 'contact/about', 'contact/request-a-call-back', 'contact/site-map',
  'elearning/using-our-courses-tips-and-hints', 'privacy', 'cookies', 'terms-of-use'];

export function GET({ site }) {
  const base = (site ?? new URL('https://crstraining.co.uk')).href.replace(/\/$/, '');
  const paths = [...new Set([
    ...statics, ...categories.map((c) => c.path), ...allGroups.map((g) => g.path),
    ...courses.map((c) => c.path), ...elearning.map((c) => c.path),
  ])];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths
    .map((p) => `  <url><loc>${base}/${p ? `${p}/` : ''}</loc></url>`).join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
