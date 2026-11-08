// Pulls the ORIGINAL page copy from the live WordPress site via its REST API
// and saves it to src/data/wp-pages.json, keyed by URL path.
//
//   npm run import:wp
//
// Then set "useOriginalCopy": true in src/data/site.json to render the original
// wording on course pages instead of the structured summaries in courses.json.
// (Hero, facts strip, booking card, nav and related courses still come from courses.json.)
//
// If the REST API is disabled, export via WP Admin → Tools → Export instead.

import { writeFile, readFile } from 'node:fs/promises';

const BASE = 'https://crstraining.co.uk';
const courses = JSON.parse(await readFile(new URL('../src/data/courses.json', import.meta.url)));
const wanted = new Set(courses.map((c) => c.path));

const out = {};
for (let page = 1; ; page++) {
  const res = await fetch(`${BASE}/wp-json/wp/v2/pages?per_page=100&page=${page}&_fields=link,title,content`);
  if (!res.ok) break;
  const items = await res.json();
  if (!items.length) break;
  for (const it of items) {
    const path = new URL(it.link).pathname.replace(/^\/|\/$/g, '');
    if (!wanted.has(path)) continue;
    out[path] = {
      title: it.title.rendered,
      html: clean(it.content.rendered),
    };
  }
  if (items.length < 100) break;
}

function clean(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\s(class|style|id|data-[\w-]+)="[^"]*"/g, '')   // strip builder markup
    .replace(/<(div|span|section)>\s*<\/\1>/g, '')
    .replace(/\[\/?[\w_-]+[^\]]*\]/g, '')                     // leftover shortcodes
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

await writeFile(new URL('../src/data/wp-pages.json', import.meta.url), JSON.stringify(out, null, 2));
const missing = [...wanted].filter((p) => !out[p]);
console.log(`Imported ${Object.keys(out).length}/${wanted.size} course pages.`);
if (missing.length) console.log('Not found (check manually):\n  ' + missing.join('\n  '));
