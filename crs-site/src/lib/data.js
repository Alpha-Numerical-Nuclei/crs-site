import site from '../data/site.json';
import courses from '../data/courses.json';

export { site, courses };

export const url = (path) => (path ? `/${path}/` : '/');

export const categories = site.categories;
export const category = (path) => categories.find((c) => c.path === path);

export const allGroups = categories.flatMap((c) =>
  c.groups.filter((g) => g.path).map((g) => ({ ...g, category: c.path }))
);
export const group = (path) => allGroups.find((g) => g.path === path);

export const coursesIn = (catPath) => courses.filter((c) => c.category === catPath);
export const coursesInGroup = (groupPath) => courses.filter((c) => c.group === groupPath);
export const course = (path) => courses.find((c) => c.path === path);

/** Nav structure: category -> [{title, path, courses}] including an "ungrouped" bucket */
export function navFor(cat) {
  const list = coursesIn(cat.path);
  const buckets = cat.groups
    .filter((g) => g.path)
    .map((g) => ({ title: g.title, path: g.path, items: list.filter((c) => c.group === g.path) }));
  const loose = list.filter((c) => !c.group);
  if (loose.length) {
    const named = cat.groups.find((g) => !g.path);
    buckets.push({ title: named?.title ?? 'Courses', path: null, items: loose });
  }
  return buckets;
}

/* ---------- Site navigation (site.json "nav") ----------
 * The menu follows the client's proposed page structure (CRS Website Site Map v1),
 * independent of URL folders, so URLs stay unchanged while each course appears
 * in exactly one place. Checked at build time below. */
export const nav = site.nav;
export const companyNav = site.companyNav;

/** Title for any page path used in the nav: course, group or category. */
export const titleFor = (path) => course(path)?.navTitle ?? group(path)?.title ?? category(path)?.title;

/** The top-level nav section a page sits under (null for company pages). */
export function sectionOf(path) {
  return nav.find((s) => s.path === path || s.columns.some((col) => col.path === path || col.items.includes(path))) ?? null;
}

// Build-time guard: every nav entry resolves, and every course is listed exactly once.
{
  const seen = new Map();
  for (const s of nav) {
    const paths = [s.path, ...s.columns.flatMap((c) => [c.path, ...c.items])].filter(Boolean);
    for (const p of paths) {
      if (!titleFor(p)) throw new Error(`site.json nav: "${p}" is not a course, group or category`);
    }
    for (const p of s.columns.flatMap((c) => c.items)) seen.set(p, (seen.get(p) ?? 0) + 1);
  }
  const dupes = [...seen].filter(([, n]) => n > 1).map(([p]) => p);
  const missing = courses.map((c) => c.path).filter((p) => !seen.has(p) && !nav.some((s) => s.path === p));
  if (dupes.length) throw new Error(`site.json nav: listed more than once: ${dupes.join(', ')}`);
  if (missing.length) throw new Error(`site.json nav: courses missing from the menu: ${missing.join(', ')}`);
}

export function crumbs(path) {
  const parts = path.split('/');
  const out = [{ title: 'Home', href: '/' }];
  for (let i = 1; i <= parts.length; i++) {
    const p = parts.slice(0, i).join('/');
    const t = category(p)?.title ?? group(p)?.title ?? course(p)?.navTitle;
    if (t) out.push({ title: t, href: url(p) });
  }
  return out;
}

/** Sibling levels for a course in a group (Novice / Experienced / Refresher / Conversion tabs) */
export const levelOrder = ['novice', 'experienced', 'refresher', 'conversion'];
export function levelsFor(c) {
  if (!c.group) return [];
  const sibs = coursesInGroup(c.group);
  const isLevelled = sibs.every((s) => levelOrder.includes(s.path.split('/').pop()));
  if (!isLevelled) return [];
  return [...sibs].sort(
    (a, b) => levelOrder.indexOf(a.path.split('/').pop()) - levelOrder.indexOf(b.path.split('/').pop())
  );
}

export function related(c, n = 3) {
  const same = courses.filter((x) => x.path !== c.path && (x.group ?? x.category) === (c.group ?? c.category));
  const cat = courses.filter((x) => x.path !== c.path && x.category === c.category && !same.includes(x));
  return [...same, ...cat].slice(0, n);
}
