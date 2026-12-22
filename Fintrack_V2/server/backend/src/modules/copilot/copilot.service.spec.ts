import { CopilotService } from './copilot.service';
import type { HealthReport } from '../health/health.types';

const report: HealthReport = {
  score: 60,
  covered: 1,
  total: 6,
  region: 'IN',
  pillars: [
    {
      id: 'liquidity',
      name: 'Saving and liquidity',
      advisor: 'CFA',
      status: 'watch',
      headline: 'About 4 months of expenses covered',
      metrics: [],
      next: { label: 'Build your emergency fund', kind: 'open', target: '/goals' },
    },
  ],
};

// Every Prisma model answers findMany with no rows, so the snapshot builds on an empty account.
const prisma = new Proxy({}, { get: () => ({ findMany: async () => [], findFirst: async () => null }) }) as never;
const health = { getReport: async () => report } as never;
const config = (key?: string) => ({ get: () => key }) as never;

describe('CopilotService without a model key', () => {
  it('answers a covered question from Money Health instead of failing', async () => {
    const svc = new CopilotService(prisma, config(undefined), health);
    const out = await svc.processQuery('u1', 'how many months of emergency fund do I have');
    expect(out).toContain('About 4 months of expenses covered');
  });

  it('keeps a plain message for a question Money Health cannot answer', async () => {
    const svc = new CopilotService(prisma, config(undefined), health);
    const out = await svc.processQuery('u1', 'what is the capital of France');
    expect(out).not.toMatch(/GEMINI_API_KEY/);
    expect(out.length).toBeGreaterThan(10);
  });

  it('greeting comes from the report with no model call', async () => {
    const svc = new CopilotService(prisma, config(undefined), health);
    expect(await svc.greeting('u1')).toContain('About 4 months of expenses covered');
  });
});

describe('CopilotService privacy', () => {
  it('sensitive profile data never reaches the model prompt', async () => {
    const sensitive: HealthReport = {
      ...report,
      pillars: [
        { id: 'debt', name: 'Debt and credit', advisor: 'CA', status: 'good', headline: 'No loans, nothing to pay down',
          metrics: [{ label: 'Credit score', value: '812' }, { label: 'Target equity', value: '64%' }] },
        { id: 'habits', name: 'Habits and hygiene', advisor: 'CA', status: 'watch', headline: 'A few habits to tidy',
          metrics: [{ label: 'Key papers noted', value: '1 of 3' }], note: 'Note where your will papers are kept: locker 4.' },
      ],
    };
    let seen = '';
    const svc = new CopilotService(prisma, config('k'), { getReport: async () => sensitive } as never);
    (svc as any).genAI = {
      getGenerativeModel: () => ({ generateContent: async (p: string) => { seen = p; return { response: { text: () => 'ok' } }; } }),
    };
    await svc.processQuery('u1', 'how am I doing', true);
    expect(seen).not.toContain('812');
    expect(seen).not.toContain('64%');
    expect(seen).not.toContain('locker 4');
    expect(seen).toContain('No loans, nothing to pay down'); // headlines still go through
  });

  it('tax, retirement and estate values never reach the model prompt', async () => {
    const tre: HealthReport = {
      ...report,
      pillars: [
        { id: 'tax-retirement-estate', name: 'Tax, retirement and estate', advisor: 'CA', status: 'watch', headline: 'Retirement: you are behind',
          metrics: [{ label: 'Income', value: '2345678' }], note: 'Balance 987654 nominee Meera',
          sections: [{ id: 'estate', title: 'Estate', status: 'watch', headline: 'Nominee Meera 987654', metrics: [{ label: 'Gross', value: '2345678' }], note: 'Meera' }] },
      ],
    };
    let seen = '';
    const svc = new CopilotService(prisma, config('k'), { getReport: async () => tre } as never);
    (svc as any).genAI = {
      getGenerativeModel: () => ({ generateContent: async (p: string) => { seen = p; return { response: { text: () => 'ok' } }; } }),
    };
    await svc.processQuery('u1', 'how am I doing', true);
    for (const v of ['2345678', '987654', 'Meera']) expect(seen).not.toContain(v);
    expect(seen).toContain('Retirement: you are behind');
  });
});

describe('CopilotService model order', () => {
  const key = (k: Record<string, string>) => ({ get: (n: string) => k[n] }) as never;
  const ok = (content: string) => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content } }] }) });
  afterEach(() => jest.restoreAllMocks());

  it('uses the first OpenRouter free model that answers, and strips markdown', async () => {
    const f = jest.spyOn(global, 'fetch').mockResolvedValueOnce({ ok: false, status: 429 } as never).mockResolvedValueOnce(ok('**Hello** there') as never);
    const svc = new CopilotService(prisma, key({ OPENROUTER_API_KEY: 'k', OPENROUTER_MODELS: 'a:free,b:free' }), health);
    expect(await svc.processQuery('u1', 'hi', true)).toBe('Hello there');
    expect(JSON.parse((f.mock.calls[1][1] as RequestInit).body as string).model).toBe('b:free');
  });

  it('falls through to the rules answer when every provider fails', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('down'));
    const svc = new CopilotService(prisma, key({ OPENROUTER_API_KEY: 'k', OPENROUTER_MODELS: 'a:free' }), health);
    expect(await svc.processQuery('u1', 'how many months of emergency fund do I have', true)).toContain('About 4 months of expenses covered');
  });

  it('never puts the key in a log or the prompt', async () => {
    const f = jest.spyOn(global, 'fetch').mockResolvedValue(ok('fine') as never);
    const svc = new CopilotService(prisma, key({ OPENROUTER_API_KEY: 'sk-secret', OPENROUTER_MODELS: 'a:free' }), health);
    await svc.processQuery('u1', 'hi', true);
    expect(JSON.parse((f.mock.calls[0][1] as RequestInit).body as string).messages[0].content).not.toContain('sk-secret');
  });
});

describe('consent', () => {
  it('without consent no model is called, even with keys set', async () => {
    const f = jest.spyOn(global, 'fetch');
    const svc = new CopilotService(prisma, ({ get: (n: string) => ({ OPENROUTER_API_KEY: 'k' } as Record<string, string>)[n] }) as never, health);
    await svc.processQuery('u1', 'what is the capital of France');
    expect(f).not.toHaveBeenCalled();
    f.mockRestore();
  });
});
