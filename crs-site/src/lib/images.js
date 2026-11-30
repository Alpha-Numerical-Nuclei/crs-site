// Photos in src/assets/photos, referenced by file name (without extension) from the data
// files' "image" fields. Courses fall back to their group's or category's photo; pages
// with no photo show an icon panel instead (the client will supply machinery photos).
import { course, group, category, sectionOf } from './data.js';

const files = import.meta.glob('../assets/photos/*.{jpg,jpeg,png,webp}', { eager: true, import: 'default' });
export const photos = Object.fromEntries(
  Object.entries(files).map(([p, img]) => [p.split('/').pop().replace(/\.\w+$/, ''), img])
);

export function photo(key) {
  if (!key) return null;
  if (!photos[key]) throw new Error(`images.js: no photo "${key}" in src/assets/photos`);
  return photos[key];
}

/**
 * Best photo for a page path: its own, else its group's. Heroes (`withCategory`) also
 * fall back to the category photo; cards don't, so one generic photo isn't repeated
 * across a whole grid (they show an icon panel instead).
 */
export function imageFor(path, { withCategory = true } = {}) {
  const c = course(path);
  const g = group(path) ?? (c?.group ? group(c.group) : null);
  const cat = withCategory ? category(path) ?? category(c?.category ?? g?.category) : null;
  return photo(c?.image ?? g?.image ?? cat?.image ?? null);
}

/** Icon name (lucide-react) for the page's menu section. */
export const iconFor = (path) => sectionOf(path)?.icon ?? 'GraduationCap';
