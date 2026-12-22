import type { Rules } from '../health.types';
import { IN } from './IN';

const REGIONS: Record<string, Rules> = { IN };

export const getRules = (region: string): Rules => REGIONS[region] ?? IN;
