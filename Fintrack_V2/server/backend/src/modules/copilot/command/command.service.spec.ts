import { BadRequestException } from '@nestjs/common';
import { CommandService } from './command.service';

const create = jest.fn(async (_u: string, d: unknown) => ({ id: 'r1', ...(d as object) }));
const prisma = { transaction: { groupBy: async () => [{ category: 'Food' }] } } as never;
const svc = new CommandService(prisma, { create } as never, { create } as never, { create } as never);
const tx = (over = {}) => ({ action: { type: 'add_transaction', data: { amount: 450, category: 'Food', type: 'expense', merchant: 'Swiggy', date: '2026-01-01', ...over } } });

beforeEach(() => create.mockClear());

describe('CommandService', () => {
  it('parse writes nothing', async () => {
    const r = await svc.parse('u1', { text: 'spent 450 on swiggy' });
    expect(r.kind).toBe('action');
    expect(create).not.toHaveBeenCalled();
  });

  it('confirm saves a valid action once', async () => {
    const r = await svc.confirm('u1', tx());
    expect(r).toMatchObject({ ok: true, record: { id: 'r1' } });
    expect(create).toHaveBeenCalledTimes(1);
  });

  it.each([{ amount: -5 }, { amount: 0 }, { date: '2999-01-01' }, { date: 'tomorrow' }])('confirm rejects tampered %j', async (over) => {
    await expect(svc.confirm('u1', tx(over))).rejects.toBeInstanceOf(BadRequestException);
    expect(create).not.toHaveBeenCalled();
  });

  it('confirm rejects an unknown action type', async () => {
    await expect(svc.confirm('u1', { action: { type: 'delete_all', data: {} } })).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('CommandService advisors', () => {
  // Empty account: every model answers with no rows.
  const empty = new Proxy({}, { get: () => ({ findMany: async () => [], findFirst: async () => null, findUnique: async () => null, groupBy: async () => [] }) }) as never;
  const svc2 = new CommandService(empty, { create } as never, { create } as never, { create } as never);

  it('tax answers are held back while the rules table is unreviewed', async () => {
    const r = await svc2.parse('u1', { text: 'Old or new regime on 14 lakh?' });
    expect(r).toMatchObject({ kind: 'answer', advisor: 'ca', card: { big: 'Not yet' } });
    expect(create).not.toHaveBeenCalled();
  });
  it('a portfolio question goes to the CFA', async () => {
    expect(await svc2.parse('u1', { text: 'Is my portfolio balanced?' })).toMatchObject({ kind: 'answer', advisor: 'cfa' });
  });
  it('a goal command is tagged for the CFA, an expense for the CA', async () => {
    expect(await svc2.parse('u1', { text: 'save 3 lakh for emergency fund by december 2027' })).toMatchObject({ advisor: 'cfa' });
    expect(await svc2.parse('u1', { text: 'spent 450 on swiggy' })).toMatchObject({ advisor: 'ca' });
  });
  it('a document read never writes', async () => {
    const r = await svc2.document('u1', { kind: 'bill', text: 'Cafe Roma\nGrand Total 450.00' });
    expect(r).toMatchObject({ kind: 'action', advisor: 'ca' });
    expect(create).not.toHaveBeenCalled();
  });
});
