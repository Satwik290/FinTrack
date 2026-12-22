import { profileSchema, documentNoteSchema } from './profile.schema';

describe('profileSchema', () => {
  it('rejects birthYear in the future', () => {
    expect(profileSchema.safeParse({ birthYear: new Date().getFullYear() + 1 }).success).toBe(false);
  });
  it('rejects dependents 21', () => {
    expect(profileSchema.safeParse({ dependents: 21 }).success).toBe(false);
  });
  it('rejects unknown riskProfile', () => {
    expect(profileSchema.safeParse({ riskProfile: 'yolo' }).success).toBe(false);
  });
  it('accepts an empty object', () => {
    expect(profileSchema.safeParse({}).success).toBe(true);
  });
});

describe('documentNoteSchema', () => {
  it('rejects an unknown kind', () => {
    expect(documentNoteSchema.safeParse({ kind: 'pets', location: 'x' }).success).toBe(false);
  });
  it('rejects a location over 200 characters', () => {
    expect(documentNoteSchema.safeParse({ kind: 'will', location: 'a'.repeat(201) }).success).toBe(false);
  });
});
