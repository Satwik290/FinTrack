import type { Filter } from './rows.ts';

export type Section = 'front' | 'markets' | 'debt' | 'cover';
export const SECTION_ANCHOR: Record<Section, string> = { front: 'wp-front', markets: 'wp-markets', debt: 'wp-debt', cover: 'wp-cover' };

const SECTIONS: Section[] = ['front', 'markets', 'debt', 'cover'];
const FILTERS: Filter[] = ['all', 'stocks', 'funds', 'crypto', 'home'];

export function parseSection(s: string | null, f: string | null): { section: Section; filter: Filter } {
  const sec = s?.toLowerCase() as Section;
  const fil = f?.toLowerCase() as Filter;
  return { section: SECTIONS.includes(sec) ? sec : 'front', filter: FILTERS.includes(fil) ? fil : 'all' };
}

export function sectionHref(section: Section, filter?: Filter): string {
  if (section === 'front') return '/wealth';
  return `/wealth?s=${section}${filter && filter !== 'all' ? `&f=${filter}` : ''}`;
}
