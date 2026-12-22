import { DocumentNotesService } from './document-notes.service';

describe('DocumentNotesService', () => {
  it("remove throws for another user's note and deletes nothing", async () => {
    const prisma: any = { documentNote: { findFirstOrThrow: jest.fn().mockRejectedValue(new Error('nf')), delete: jest.fn() } };
    const svc = new DocumentNotesService(prisma);
    await expect(svc.remove('u1', 'note-of-u2')).rejects.toThrow();
    expect(prisma.documentNote.findFirstOrThrow).toHaveBeenCalledWith({ where: { id: 'note-of-u2', userId: 'u1' } });
    expect(prisma.documentNote.delete).not.toHaveBeenCalled();
  });
});
