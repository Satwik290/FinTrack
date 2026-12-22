import type { Pillar, Section } from './types.ts';

export const sectionsOf = (p: Pillar): Section[] => p.sections ?? [];
export const needsDetails = (s: Section): boolean => s.status === 'nodata' && !!s.dataNeeded?.length;
