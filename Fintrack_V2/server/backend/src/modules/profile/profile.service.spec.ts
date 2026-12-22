import { ProfileService } from './profile.service';

const mk = () => {
  const prisma: any = { userProfile: { findUnique: jest.fn(), upsert: jest.fn((a) => a) } };
  return { prisma, svc: new ProfileService(prisma) };
};

describe('ProfileService', () => {
  it('get returns null when no profile', async () => {
    const { prisma, svc } = mk();
    prisma.userProfile.findUnique.mockResolvedValue(null);
    expect(await svc.get('u1')).toBeNull();
  });
  it('put upserts on the caller userId only', async () => {
    const { prisma, svc } = mk();
    await svc.put('u1', { dependents: 2 });
    const arg = prisma.userProfile.upsert.mock.calls[0][0];
    expect(arg.where).toEqual({ userId: 'u1' });
    expect(arg.create.userId).toBe('u1');
    expect(arg.update.userId).toBeUndefined();
  });
});
