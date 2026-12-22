import { checkTaxRetirementEstate } from './tax-retirement-estate';
import { baseFacts } from './fixture';
import { IN } from '../rules/IN';

describe('checkTaxRetirementEstate', () => {
  it('is always nodata, even with plenty of data', () => {
    const p = checkTaxRetirementEstate(baseFacts({ liquid: 1e7, avgIncome: 500000 }), IN);
    expect(p.status).toBe('nodata');
    expect(p.advisor).toBe('CA');
    expect(p.id).toBe('tax-retirement-estate');
  });

  it('lists what project C will ask for', () => {
    expect(checkTaxRetirementEstate(baseFacts(), IN).dataNeeded).toEqual([
      'Income type (salaried, self-employed, business)',
      'Tax regime',
      'Retirement accounts (EPF, PPF, NPS)',
      'Nominees and will',
    ]);
  });
});
