// Dev only. Seeds the local Docker DB through the real API: demo@fintrack.test (6 months of data) and empty@fintrack.test.
// Usage: DEV_SEED_PASSWORD=<any> node server/backend/scripts/dev-seed.mjs  (prints DEMO_TOKEN / EMPTY_TOKEN)
import { execFileSync } from 'node:child_process';
const PASSWORD = process.env.DEV_SEED_PASSWORD;
if (!PASSWORD) { console.error('Set DEV_SEED_PASSWORD'); process.exit(1); }
const API = process.env.API_URL ?? 'http://localhost:3001/api';
const unwrap = (j) => j?.data ?? j;

async function call(path, body, token, method = 'POST') {
  const r = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const t = await r.text();
  if (!r.ok && r.status !== 409) throw new Error(`${method} ${path} ${r.status} ${t.slice(0, 200)}`);
  return t ? unwrap(JSON.parse(t)) : null;
}

async function account(email) {
  await call('/auth/signup', { email, password: PASSWORD }).catch(() => {}); // already signed up (the API answers 409 or 500); login below fails loudly if it was something else
  return (await call('/auth/login', { email, password: PASSWORD })).token;
}

const demo = await account('demo@fintrack.test');
const empty = await account('empty@fintrack.test');

const existing = await call('/transactions', null, demo, 'GET');
if (!existing?.length) {
  const now = new Date();
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const cats = [['Food', 'Swiggy'], ['Transport', 'Uber'], ['Shopping', 'Amazon'], ['Bills', 'Electricity board'], ['Entertainment', 'Netflix'], ['Health', 'Apollo Pharmacy']];
  const txns = [];
  for (let m = 5; m >= 0; m--) {
    const y = now.getFullYear(), mo = now.getMonth() - m;
    txns.push({ type: 'income', amount: m === 2 ? 142000 : 118000, category: 'Salary', merchant: 'Acme Corp', date: ymd(new Date(y, mo, 1)) });
    const days = m === 0 ? now.getDate() : 28;
    for (let d = 1; d <= days; d += 2) {
      const [c, merch] = cats[(d + m) % cats.length];
      const travel = m === 3 && d === 9;
      txns.push({ type: 'expense', amount: travel ? 38000 : 250 + ((d * 37 + m * 91) % 2200), category: travel ? 'Travel' : c, merchant: travel ? 'IndiGo Travel' : merch, date: ymd(new Date(y, mo, d)), ...(c === 'Health' && !travel ? { note: 'Prescription refill' } : {}) });
    }
  }
  for (const t of txns) await call('/transactions', t, demo);
  for (const [category, limit] of [['Food', 15000], ['Shopping', 12000], ['Transport', 6000], ['Bills', 9000]]) await call('/budgets', { category, limit, period: 'monthly' }, demo);
  await call('/wealth/assets', { name: 'Fixed deposit', type: 'FD', currentValueInCents: 300000_00 }, demo);
  await call('/wealth/assets', { name: 'Gold', type: 'GOLD', currentValueInCents: 240000_00 }, demo);
  await call('/wealth/assets', { name: 'Savings account', type: 'CASH', currentValueInCents: 2600000_00 }, demo);
  await call('/wealth/liabilities', { loanName: 'Car loan', category: 'Car Loan', totalPrincipalInCents: 800000_00, interestRate: 9.1, remainingBalanceInCents: 640000_00 }, demo);
  console.log('seeded', txns.length, 'transactions');
}

// Monthly snapshots (the real cron writes these on the 1st of each month).
const sql = `
WITH u AS (SELECT id FROM "User" WHERE email = 'demo@fintrack.test')
INSERT INTO "NetWorthSnapshot" (id, "userId", "totalAssetsInCents", "totalLiabsInCents", "netWorthInCents", "timestamp")
SELECT gen_random_uuid(), u.id, (v + 640000) * 100, 640000 * 100, v * 100, date_trunc('month', now()) - make_interval(months => 11 - i)
FROM u, unnest(ARRAY[2140000,2210000,2190000,2330000,2400000,2480000,2520000,2610000,2580000,2700000,2760000,2830000]) WITH ORDINALITY AS t(v, i0), LATERAL (SELECT (i0 - 1)::int AS i) s
WHERE NOT EXISTS (SELECT 1 FROM "NetWorthSnapshot" n WHERE n."userId" = u.id);`;
console.log(execFileSync('docker', ['exec', '-i', 'fintrack-pg-local', 'psql', '-U', 'fintrack', '-d', 'fintrack', '-c', sql]).toString().trim());
console.log('DEMO_TOKEN=' + demo);
console.log('EMPTY_TOKEN=' + empty);
