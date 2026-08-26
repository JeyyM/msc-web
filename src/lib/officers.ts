import type { Person } from '../types';

export type OfficerTier = Person['category'];

export function isLeaderCategory(category: OfficerTier): boolean {
  return category === 'Executive Board' || category === 'Committee Head';
}

export function committeeKey(name: string | null | undefined): string {
  return (name ?? '').trim().toLowerCase();
}

export function sameCommittee(a: string, b: string): boolean {
  const left = committeeKey(a);
  const right = committeeKey(b);
  return left.length > 0 && left === right;
}

export const CORE_COMMITTEE = 'Core';

const PLACEHOLDER_COMMITTEES = new Set(['', 'core', 'executive board']);

export function isVicePresidentRole(role: string): boolean {
  const normalized = role.trim().toLowerCase();
  if (!normalized.includes('vice president')) return false;
  return !normalized.includes('executive vice president');
}

export function committeeForReclassifiedVp(person: Pick<Person, 'role' | 'committee'>): string {
  const current = person.committee.trim();
  if (current && !PLACEHOLDER_COMMITTEES.has(current.toLowerCase())) return current;

  const forMatch = person.role.match(/\bfor\s+(.+)$/i);
  if (forMatch) return forMatch[1].trim();

  const vpMatch = person.role.match(/vice president\s*[-–—:]\s*(.+)$/i);
  if (vpMatch) return vpMatch[1].trim();

  return current;
}

export function committeeLabel(name: string, category?: OfficerTier): string {
  if (category === 'Executive Board') return CORE_COMMITTEE;
  return name.trim();
}

export function leaderMemberCommittee(leader: Person): string {
  if (leader.category === 'Executive Board') return CORE_COMMITTEE;
  return leader.committee.trim();
}

export function sortByPriority(a: Person, b: Person): number {
  if (a.displayOrder !== b.displayOrder) return a.displayOrder - b.displayOrder;
  return a.fullName.localeCompare(b.fullName);
}

export const LEADER_TIERS = ['Executive Board', 'Committee Head'] as const;

export function tierRank(category: OfficerTier): number {
  const index = (LEADER_TIERS as readonly string[]).indexOf(category);
  return index === -1 ? 99 : index;
}

export function sortLeaders(a: Person, b: Person): number {
  const tier = tierRank(a.category) - tierRank(b.category);
  if (tier !== 0) return tier;
  return sortByPriority(a, b);
}

export function leaderCards(members: Person[]): Person[] {
  return members.filter((m) => m.isActive && isLeaderCategory(m.category)).sort(sortLeaders);
}

/** Pack each page-role into its own rows of `rowSize` so tiers never share a row. */
export function rowsByTier<T extends { category: OfficerTier }>(items: T[], rowSize = 4): T[][] {
  const rows: T[][] = [];
  for (const tier of LEADER_TIERS) {
    const group = items.filter((item) => item.category === tier);
    for (let i = 0; i < group.length; i += rowSize) {
      rows.push(group.slice(i, i + rowSize));
    }
  }
  return rows;
}

export function committeeMembersFor(leader: Person, members: Person[]): Person[] {
  if (leader.category !== 'Executive Board' && leader.category !== 'Committee Head') return [];
  const key = committeeKey(leaderMemberCommittee(leader));
  if (!key) return [];
  return members
    .filter(
      (m) =>
        m.isActive &&
        m.id !== leader.id &&
        m.category === 'Member' &&
        committeeKey(m.committee) === key,
    )
    .sort(sortByPriority);
}

export function coreMembersList(members: Person[]): Person[] {
  return members
    .filter(
      (m) => m.isActive && m.category === 'Member' && sameCommittee(m.committee, CORE_COMMITTEE),
    )
    .sort(sortByPriority);
}
