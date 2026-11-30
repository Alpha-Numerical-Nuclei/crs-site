#!/usr/bin/env node
// Verifies the built site (dist/) after `npm run build`:
//  1. every URL in scripts/urls.txt (pre-redesign Astro site) and scripts/live-urls.txt
//     (the live WordPress site, captured 2026-11-30) is either a built page or a 301 in
//     public/_redirects whose destination is a built page;
//  2. every internal link in the built HTML resolves the same way.
// Exits 1 on any failure.  Usage: node scripts/check-urls.mjs
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
if (!existsSync(dist)) { console.error('dist/ not found: run `npm run build` first'); process.exit(1); }

const lines = (f) => existsSync(f) ? readFileSync(f, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')) : [];

// public/_redirects → Map(source → { to, status })
const redirects = new Map();
for (const l of lines(join(root, 'public/_redirects'))) {
  const [from, to, status = '302'] = l.split(/\s+/);
  redirects.set(from, { to, status });
}

const isPage = (u) => {
  const p = u.split(/[?#]/)[0];
  if (p.endsWith('/')) return existsSync(join(dist, p, 'index.html'));
  return existsSync(join(dist, p)) && statSync(join(dist, p)).isFile();
};
/** 'page' | 'redirect' | null */
function resolve(u) {
  if (isPage(u)) return 'page';
  const r = redirects.get(u.split(/[?#]/)[0]);
  if (r && r.status === '301' && isPage(r.to)) return 'redirect';
  return null;
}

let failed = 0;
for (const [label, file] of [['pre-redesign URLs', 'scripts/urls.txt'], ['live WordPress URLs', 'scripts/live-urls.txt']]) {
  const urls = lines(join(root, file));
  const res = urls.map((u) => [u, resolve(u)]);
  const bad = res.filter(([, r]) => !r);
  const pages = res.filter(([, r]) => r === 'page').length;
  console.log(`${label}: ${urls.length} checked, ${pages} pages, ${urls.length - pages - bad.length} via 301, ${bad.length} missing`);
  for (const [u] of bad) console.log(`  MISSING ${u}`);
  failed += bad.length;
}

// Internal links in built HTML
const htmlFiles = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') && htmlFiles.push(p); } })(dist);
const broken = new Map();
for (const f of htmlFiles) {
  const html = readFileSync(f, 'utf8');
  for (const m of html.matchAll(/\shref="(\/[^"]*)"/g)) {
    const href = m[1].replace(/&amp;/g, '&');
    if (href.startsWith('//') || href.startsWith('/_astro/') || href.startsWith('/api/')) continue;
    if (!resolve(href)) broken.set(href, (broken.get(href) ?? new Set()).add(f.slice(dist.length).replace(/index\.html$/, '')));
  }
}
console.log(`internal links: ${htmlFiles.length} pages scanned, ${broken.size} broken targets`);
for (const [href, from] of broken) console.log(`  BROKEN ${href}  (from ${[...from].slice(0, 3).join(', ')}${from.size > 3 ? ', …' : ''})`);
failed += broken.size;

process.exit(failed ? 1 : 0);
