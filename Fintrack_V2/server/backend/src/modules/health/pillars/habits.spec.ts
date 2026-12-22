import { checkHabits } from './habits';
import { baseFacts, noBadNumbers } from './fixture';
import { IN } from '../rules/IN';

describe('checkHabits', () => {
  it('is nodata with nothing recorded', () => {
    const p = checkHabits(baseFacts(), IN);
    expect(p.status).toBe('nodata');
    expect(p.id).toBe('habits');
    expect(p.advisor).toBe('CA');
    expect(p.dataNeeded?.length).toBeGreaterThan(0);
  });
  it('is watch when a snapshot is 60 days old', () => {
    const p = checkHabits(baseFacts({ snapshotAgeDays: 60, documentKinds: ['will', 'insurance', 'tax'] }), IN);
    expect(p.status).toBe('watch');
  });
  it('is watch when the will note is missing', () => {
    const p = checkHabits(baseFacts({ snapshotAgeDays: 5, documentKinds: ['insurance', 'tax'] }), IN);
    expect(p.status).toBe('watch');
    expect(p.note).toMatch(/will/i);
  });
  it('is good with a fresh snapshot and all three notes', () => {
    const p = checkHabits(baseFacts({ snapshotAgeDays: 5, documentKinds: ['will', 'insurance', 'tax'] }), IN);
    expect(p.status).toBe('good');
    expect(noBadNumbers(p)).toBe(true);
  });
  it('the note always carries the scam line', () => {
    const p = checkHabits(baseFacts({ snapshotAgeDays: 5, documentKinds: ['will', 'insurance', 'tax'] }), IN);
    expect(p.note).toContain('Scam safety: no bank or tax office will ask for your OTP or PIN.');
  });
});

describe('checkHabits without notes', () => {
  it('fresh snapshot and no notes is nodata, not a verdict', () => {
    expect(checkHabits(baseFacts({ snapshotAgeDays: 5 }), IN).status).toBe('nodata');
  });
  it('stale snapshot alone is still watch', () => {
    expect(checkHabits(baseFacts({ snapshotAgeDays: 90 }), IN).status).toBe('watch');
  });
});
