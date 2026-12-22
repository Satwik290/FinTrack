import type { Facts, Pillar, Rules } from '../health.types';

// Placeholder until project C (tax, retirement, estate). Always 'nodata' in A.
export function checkTaxRetirementEstate(_f: Facts, _r: Rules): Pillar {
  return {
    id: 'tax-retirement-estate',
    name: 'Tax, retirement and estate',
    advisor: 'CA',
    status: 'nodata',
    headline: 'Not set up yet',
    metrics: [],
    note: 'Tax, retirement and estate checks are coming. These are the details they will need.',
    dataNeeded: [
      'Income type (salaried, self-employed, business)',
      'Tax regime',
      'Retirement accounts (EPF, PPF, NPS)',
      'Nominees and will',
    ],
  };
}
