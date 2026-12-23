import { z } from 'zod';
import { estateItemSchema, estateItemPatchSchema } from './tax.schema';
import { retirementAccountSchema, taxProfileSchema } from './tax.schema';
import { TaxProfileService } from './tax-profile.service';
import { EstateItemsService } from './estate-items.service';
import { RetirementAccountsService } from './retirement-accounts.service';
import { profileSchema } from '../profile/profile.schema';

describe('tax schemas', () => {
  it('negative balance rejected', () => {
    expect(retirementAccountSchema.safeParse({ type: 'EPF', balance: -1 }).success).toBe(false);
  });
  it('unknown account type rejected', () => {
    expect(retirementAccountSchema.safeParse({ type: 'GOLD', balance: 1 }).success).toBe(false);
  });
  it('financialYear "2026-27" accepted and "2026" rejected', () => {
    expect(taxProfileSchema.safeParse({ financialYear: '2026-27' }).success).toBe(true);
    expect(taxProfileSchema.safeParse({ financialYear: '2026' }).success).toBe(false);
  });
  it('retirementAge 30 rejected', () => {
    expect(profileSchema.safeParse({ retirementAge: 30 }).success).toBe(false);
    expect(profileSchema.safeParse({ retirementAge: 60 }).success).toBe(true);
  });
});

describe('tax services', () => {
  it('put upserts tax profile on userId', async () => {
    const prisma: any = { taxProfile: { upsert: jest.fn().mockResolvedValue({}) } };
    await new TaxProfileService(prisma).put('u1', { financialYear: '2026-27', regime: 'new' });
    expect(prisma.taxProfile.upsert.mock.calls[0][0].where).toEqual({ userId: 'u1' });
  });
  it("delete of another user's estate item throws and deletes nothing", async () => {
    const prisma: any = { estateItem: { findFirstOrThrow: jest.fn().mockRejectedValue(new Error('nf')), delete: jest.fn() } };
    await expect(new EstateItemsService(prisma).remove('u1', 'x')).rejects.toThrow();
    expect(prisma.estateItem.delete).not.toHaveBeenCalled();
  });
  it('estate add and update stamp lastReviewed so a kept checklist is not stale', async () => {
    const prisma: any = { estateItem: { create: jest.fn().mockResolvedValue({}), update: jest.fn().mockResolvedValue({}), findFirstOrThrow: jest.fn().mockResolvedValue({}) } };
    const svc = new EstateItemsService(prisma);
    await svc.add('u1', { kind: 'bank', label: 'x' });
    expect(prisma.estateItem.create.mock.calls[0][0].data.lastReviewed).toBeInstanceOf(Date);
    await svc.update('u1', 'i', { hasNominee: true });
    expect(prisma.estateItem.update.mock.calls[0][0].data.lastReviewed).toBeInstanceOf(Date);
  });
  it('a body userId cannot override the signed-in user', async () => {
    const prisma: any = { estateItem: { create: jest.fn().mockResolvedValue({}) } };
    await new EstateItemsService(prisma).add('u1', { kind: 'bank', label: 'x', userId: 'evil' });
    expect(prisma.estateItem.create.mock.calls[0][0].data.userId).toBe('u1');
  });
  it('list returns only the caller\'s rows', async () => {
    const prisma: any = { retirementAccount: { findMany: jest.fn().mockResolvedValue([]) } };
    await new RetirementAccountsService(prisma).list('u1');
    expect(prisma.retirementAccount.findMany.mock.calls[0][0].where).toEqual({ userId: 'u1' });
  });
});

// Swagger builds JSON Schema from every DTO at boot; a bare z.date() there kills the server.
describe('estate schema in Swagger', () => {
  it('converts to JSON Schema and still parses lastReviewed to a Date', () => {
    expect(() => z.toJSONSchema(estateItemSchema, { io: 'input' })).not.toThrow();
    expect(() => z.toJSONSchema(estateItemPatchSchema, { io: 'input' })).not.toThrow();
    const base = { kind: 'will', label: 'Will' };
    expect(estateItemSchema.parse({ ...base, lastReviewed: '2026-12-01' }).lastReviewed).toBeInstanceOf(Date);
    expect(estateItemSchema.parse({ ...base, lastReviewed: '2026-12-01T10:00:00+05:30' }).lastReviewed).toBeInstanceOf(Date);
    expect(estateItemSchema.parse({ ...base, lastReviewed: null }).lastReviewed).toBeNull();
  });
});
