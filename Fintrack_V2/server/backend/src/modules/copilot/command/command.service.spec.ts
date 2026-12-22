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
