import { InsuranceService } from './insurance.service';

describe('premium due dates', () => {
  const prisma = {
    insurance: { create: jest.fn(({ data }) => Promise.resolve(data)), findFirst: jest.fn(), update: jest.fn(({ data }) => Promise.resolve(data)) },
    transaction: { create: jest.fn() },
  };
  const service = new InsuranceService(prisma as never);
  const day = (d: Date) => d.toISOString().slice(0, 10);
  const add = async (startDate: string, frequency: string) => {
    const r = await service.create('u', { type: 'TERM_LIFE', policyName: 'P', provider: 'X', sumInsuredInCents: 1, premiumInCents: 1, frequency, startDate });
    return day(r.nextDueDate);
  };
  const pay = async (nextDueDate: string, startDate: string, frequency: string) => {
    prisma.insurance.findFirst.mockResolvedValue({ nextDueDate: new Date(nextDueDate), startDate: new Date(startDate), frequency, premiumAmount: 1n });
    return day((await service.payPremium('u', 'i')).nextDueDate);
  };

  beforeAll(() => { jest.useFakeTimers({ now: new Date('2026-12-23T10:00:00Z') }); });
  afterAll(() => { jest.useRealTimers(); });

  it('rolls an old policy forward to its next date from today', async () => {
    expect(await add('2020-03-15', 'ANNUAL')).toBe('2027-03-15');
    expect(await add('2020-12-23', 'ANNUAL')).toBe('2026-12-23');
  });
  it('is one period after a start date of today', async () => expect(await add('2026-12-23', 'MONTHLY')).toBe('2027-01-23'));
  it('treats semi-annual as six months', async () => {
    expect(await add('2026-10-01', 'SEMI_ANNUAL')).toBe('2027-04-01');
    expect(await pay('2027-04-01', '2026-10-01', 'SEMI_ANNUAL')).toBe('2027-10-01');
  });
  it('keeps the start day through short months', async () => {
    expect(await add('2026-08-31', 'MONTHLY')).toBe('2026-12-31');
    expect(await pay('2027-01-31', '2026-08-31', 'MONTHLY')).toBe('2027-02-28');
    expect(await pay('2027-02-28', '2026-08-31', 'MONTHLY')).toBe('2027-03-31');
  });
  it('paying an overdue premium moves on by one period only', async () => expect(await pay('2026-10-05', '2026-01-05', 'QUARTERLY')).toBe('2027-01-05'));
});
