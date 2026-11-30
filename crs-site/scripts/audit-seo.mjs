#!/usr/bin/env node
// SEO/accessibility smoke test over dist/: title & description present, unique and sensible
// lengths; exactly one <h1>; every <img> has alt; JSON-LD parses. Usage: node scripts/audit-seo.mjs
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const dist = new URL('../dist/', import.meta.url).pathname;
const files = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') && files.push(p); } })(dist);
const dec = (s) => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
const titles = new Map(), descs = new Map(), problems = [];
for (const f of files) {
  const page = f.slice(dist.length - 1).replace(/index\.html$/, '');
  const h = readFileSync(f, 'utf8');
  const title = dec(h.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
  const desc = dec(h.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '');
  const h1 = (h.match(/<h1[\s>]/g) ?? []).length;
  if (!title) problems.push(`${page}: no <title>`);
  if (title.length > 70) problems.push(`${page}: title ${title.length} chars: "${title}"`);
  if (!desc) problems.push(`${page}: no meta description`);
  else if (desc.length > 170) problems.push(`${page}: description ${desc.length} chars`);
  if (h1 !== 1) problems.push(`${page}: ${h1} <h1> elements`);
  for (const img of h.match(/<img\b[^>]*>/g) ?? []) if (!/\salt(?:[\s=>]|$)/.test(img)) problems.push(`${page}: <img> without alt`);
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch { problems.push(`${page}: invalid JSON-LD`); } }
  titles.set(title, [...(titles.get(title) ?? []), page]);
  if (desc) descs.set(desc, [...(descs.get(desc) ?? []), page]);
}
for (const [t, p] of titles) if (p.length > 1) problems.push(`duplicate title "${t}": ${p.join(', ')}`);
for (const [d, p] of descs) if (p.length > 1) problems.push(`duplicate description on: ${p.join(', ')}`);
console.log(`${files.length} pages audited, ${problems.length} issues`);
for (const p of problems) console.log('  ' + p);
process.exit(problems.length ? 1 : 0);
