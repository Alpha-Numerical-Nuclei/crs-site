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
