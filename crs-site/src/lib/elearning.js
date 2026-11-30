// eLearning catalogue (src/data/elearning.json), migrated from the live site's course pages.
// Course pages keep their original URLs; purchase and trial links go to VideoTile.
import data from '../data/elearning.json';
import { group, course } from './data.js';

export const elearning = data.courses;
export const topics = data.topics;
export const bundles = data.bundles;
export const platformLogin = data.platformLogin;

export const elearningCourse = (path) => elearning.find((c) => c.path === path);
export const elearningIn = (groupPath) => elearning.filter((c) => c.group === groupPath);
export const byTopic = (list) => topics.map((t) => ({ topic: t, items: list.filter((c) => c.topic === t) })).filter((t) => t.items.length);

/** Practical (classroom / on-site) course that matches an online one, if we run it. */
const practical = {
  'manual-handling-online-training': 'operator-training/health-safety-training/manual-handling-course',
  'banksman-training-course': 'operator-training/driving/banksman',
  'abrasive-wheels-safety-training': 'operator-training/abrasive-wheel-safety-training',
  'ladder-safety-training-course': 'operator-training/health-safety-training/ladder-safety',
  'fire-marshal': 'operator-training/fire-risk/fire-warden',
  'basic-fire-safety-awareness': 'operator-training/fire-risk/staff-basic-fire-training',
  'emergency-first-aid-at-work-online-annual-refresher': 'operator-training/health-safety-training/first-aid',
};
export const practicalFor = (c) => course(practical[c.path.split('/').pop()]) ?? null;

export function elearningCrumbs(c) {
  const g = group(c.group);
  return [
    { title: 'Home', href: '/' },
    { title: 'eLearning', href: '/elearning/' },
    { title: g.title, href: `/${g.path}/` },
    { title: c.title, href: `/${c.path}/` },
  ];
}

// Build-time guard: every course belongs to a known group and topic.
for (const c of elearning) {
  if (!group(c.group)) throw new Error(`elearning.json: unknown group "${c.group}" for ${c.path}`);
  if (!topics.includes(c.topic)) throw new Error(`elearning.json: unknown topic "${c.topic}" for ${c.path}`);
}
for (const b of bundles) for (const p of b.courses) if (!elearningCourse(p)) throw new Error(`elearning.json bundle ${b.slug}: no course ${p}`);
