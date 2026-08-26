import type { Project } from '../types';

export const PROJECT_PAGE_SIZE = 10;

export type ProjectSortKey = 'order' | 'newest' | 'oldest' | 'az' | 'za';

export const PROJECT_SORT_OPTIONS: { value: ProjectSortKey; label: string }[] = [
  { value: 'order', label: 'Display order' },
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'az', label: 'Title A → Z' },
  { value: 'za', label: 'Title Z → A' },
];

export function sortProjects(list: Project[], key: ProjectSortKey): Project[] {
  return [...list].sort((a, b) => {
    switch (key) {
      case 'order':
        return a.displayOrder - b.displayOrder || a.title.localeCompare(b.title);
      case 'newest':
        return (
          new Date(b.publishedAt || 0).getTime() - new Date(a.publishedAt || 0).getTime()
        );
      case 'oldest':
        return (
          new Date(a.publishedAt || 0).getTime() - new Date(b.publishedAt || 0).getTime()
        );
      case 'az':
        return a.title.localeCompare(b.title);
      case 'za':
        return b.title.localeCompare(a.title);
      default:
        return 0;
    }
  });
}

export function filterProjectsBySearch(list: Project[], search: string): Project[] {
  const q = search.trim().toLowerCase();
  if (!q) return list;
  return list.filter(
    (p) =>
      p.title.toLowerCase().includes(q) ||
      p.excerpt.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.location.toLowerCase().includes(q) ||
      p.author.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.tags.some((t) => t.toLowerCase().includes(q)),
  );
}
