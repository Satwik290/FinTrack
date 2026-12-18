'use client';
import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Plus, X } from 'lucide-react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useBudgets, useCreateBudget, CATEGORY_COLORS, type Budget } from '@/hooks/useBudgets';
import { useDashboardStore } from '@/hooks/useDashboard';
import { Card } from '@/components/dashboard/Card';
import { formatMoney } from '@/lib/format';

const CATEGORIES = ['Food', 'Transport', 'Shopping', 'Entertainment', 'Healthcare', 'Utilities', 'Other'];

const schema = z.object({
  category: z.string().min(1),
  limit: z.preprocess((v) => Number(v), z.number().positive('Limit must be above zero')),
});
type FormData = { category: string; limit: number };

type Status = 'over' | 'ahead' | 'ok';

/** Share of the month gone, e.g. 0.5 on the 15th of a 30-day month. */
function monthProgress(now: Date) {
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return { days, left: days - now.getDate(), frac: now.getDate() / days };
}

function statusOf(spent: number, limit: number, frac: number): Status {
  if (limit > 0 && spent > limit) return 'over';
  // ponytail: flat 10-point grace; make it a user setting if people want stricter pacing.
  if (limit > 0 && spent / limit > frac + 0.1) return 'ahead';
  return 'ok';
}

const STATUS_LABEL: Record<Status, string> = { over: 'Over budget', ahead: 'Ahead of pace', ok: 'On pace' };

export default function BudgetPage() {
  const reduce = useReducedMotion();
  const masked = useDashboardStore((s) => s.isMasked);
  const { data, isLoading, isError, refetch } = useBudgets();
  const [addOpen, setAddOpen] = useState(false);
  const [now] = useState(() => new Date());

  const m = monthProgress(now);
  const money = (n: number) => formatMoney(n, { masked });

  const v = useMemo(() => {
    const list = [...(data ?? [])]
      .map((b) => ({ b, status: statusOf(b.spent, b.limit, m.frac), pct: b.limit > 0 ? (b.spent / b.limit) * 100 : 0 }))
      .sort((a, z) => z.pct - a.pct); // closest to the limit first
    const limit = list.reduce((s, x) => s + x.b.limit, 0);
    const spent = list.reduce((s, x) => s + x.b.spent, 0);
    return { list, limit, spent, left: Math.max(limit - spent, 0), over: list.filter((x) => x.status === 'over').length };
  }, [data, m.frac]);

  const month = now.toLocaleString('en-IN', { month: 'long' });
  const allStatus = statusOf(v.spent, v.limit, m.frac);

  return (
    <div className="ft-bg-wrap">
      <div className="ft-bg-head">
        <div className="ft-tx-head">
          <h1 className="ft-greet">
            {v.list.length === 0 ? <>Plan {month}, <em>one limit at a time.</em></>
              : allStatus === 'over' ? <>{month} is <em>over budget.</em></>
              : allStatus === 'ahead' ? <>{month} is <em>running hot.</em></>
              : <>{month} is <em>on pace.</em></>}
          </h1>
          {v.list.length > 0 && (
            <p className="ft-tx-sub">
              {money(v.spent)} of {money(v.limit)} used, {m.left} {m.left === 1 ? 'day' : 'days'} left.
              {v.left > 0 && m.left > 0 && <> About {money(Math.floor(v.left / m.left))} a day keeps you inside.</>}
            </p>
          )}
        </div>
        <button className="ft-tx-btn is-primary" id="add-budget-btn" onClick={() => setAddOpen(true)}>
          <Plus size={16} /> Add budget
        </button>
      </div>

      {isLoading && (
        <Card className="ft-tx-card" style={{ padding: 18 }}>
          <div aria-busy="true" aria-label="Loading budgets" style={{ display: 'grid', gap: 14 }}>
            {[0, 1, 2, 3].map((i) => <div key={i} className="ft-tx-skel" style={{ height: 56 }} />)}
          </div>
        </Card>
      )}

      {isError && (
        <Card className="ft-bg-empty" style={{ padding: 28 }}>
          <p>Budgets didn’t load. Check that the server is running, then try again.</p>
          <button className="ft-tx-btn" onClick={() => refetch()}>Try again</button>
        </Card>
      )}

      {!isLoading && !isError && v.list.length === 0 && (
        <Card className="ft-bg-empty" style={{ padding: 28 }}>
          <p>No limits set for {month} yet. Start with the category you spend most on.</p>
          <button className="ft-tx-btn is-primary" onClick={() => setAddOpen(true)}><Plus size={16} /> Add your first budget</button>
        </Card>
      )}

      {v.list.length > 0 && (
        <Card className="ft-tx-card">
          <div className="ft-bg-summary">
            <Bar pct={(v.spent / v.limit) * 100} frac={m.frac} status={allStatus} color="var(--ink)" label="All budgets" reduce={!!reduce} tall />
            <p className="ft-bg-legend">
              The tick marks where you should be today, day {now.getDate()} of {m.days}.
              {v.over > 0 && <> {v.over} {v.over === 1 ? 'budget is' : 'budgets are'} over.</>}
            </p>
          </div>
          <ul className="ft-bg-list">
            {v.list.map(({ b, status, pct }, i) => (
              <Row key={b.id} b={b} status={status} pct={pct} frac={m.frac} money={money} reduce={!!reduce} delay={i * 0.05} />
            ))}
          </ul>
        </Card>
      )}

      <AddBudget open={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  );
}

function Row({ b, status, pct, frac, money, reduce, delay }: {
  b: Budget; status: Status; pct: number; frac: number; money: (n: number) => string; reduce: boolean; delay: number;
}) {
  const diff = b.limit - b.spent;
  return (
    <li className="ft-bg-row">
      <div className="ft-bg-top">
        <span className="ft-bg-name">
          <i className="ft-bg-dot" style={{ background: CATEGORY_COLORS[b.category] ?? 'var(--accent-blue)' }} aria-hidden />
          {b.category}
        </span>
        <span className="ft-bg-amt">
          <b>{money(b.spent)}</b> / {money(b.limit)}
        </span>
      </div>
      <Bar pct={pct} frac={frac} status={status} color={CATEGORY_COLORS[b.category] ?? 'var(--accent-blue)'} label={b.category} reduce={reduce} delay={delay} />
      <p className={`ft-bg-note is-${status}`}>
        {STATUS_LABEL[status]} · {diff >= 0 ? `${money(diff)} left` : `${money(-diff)} over`}
      </p>
    </li>
  );
}

function Bar({ pct, frac, status, color, label, reduce, delay = 0, tall = false }: {
  pct: number; frac: number; status: Status; color: string; label: string; reduce: boolean; delay?: number; tall?: boolean;
}) {
  const fill = status === 'over' ? 'var(--danger)' : status === 'ahead' ? 'var(--warning)' : color;
  const w = `${Math.min(Math.max(pct, 0), 100)}%`;
  return (
    <div className={`ft-bg-track${tall ? ' is-tall' : ''}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(pct, 100))}>
      <motion.div
        className="ft-bg-fill"
        style={{ background: fill }}
        initial={reduce ? false : { width: 0 }}
        animate={{ width: w }}
        transition={{ duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] }}
      />
      <span className="ft-bg-tick" style={{ left: `${frac * 100}%` }} aria-hidden />
    </div>
  );
}

function AddBudget({ open, onClose }: { open: boolean; onClose: () => void }) {
  // Mounted fresh on every open, so the form never needs a reset.
  return open ? <AddDialog onClose={onClose} /> : null;
}

function AddDialog({ onClose }: { onClose: () => void }) {
  const create = useCreateBudget();
  const { register, handleSubmit, setFocus, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: { category: 'Food' },
  });

  useEffect(() => {
    const f = requestAnimationFrame(() => setFocus('limit'));
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => { cancelAnimationFrame(f); window.removeEventListener('keydown', onKey); };
  }, [setFocus, onClose]);

  const submit = handleSubmit((d) => create.mutate({ ...d, period: 'monthly' }, { onSuccess: onClose }));

  return (
    <>
      <div className="ft-sheet-scrim" onClick={onClose} aria-hidden />
      <div className="ft-tx-sheet" role="dialog" aria-modal="true" aria-labelledby="ft-bg-sheet-title">
        <div className="ft-sheet-grip ft-tx-grip" />
        <div className="ft-tx-sheet-head">
          <h2 id="ft-bg-sheet-title">Add a budget</h2>
          <button className="ft-iconbtn" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        <form onSubmit={submit} noValidate style={{ display: 'grid', gap: 14 }}>
          <div className="ft-tx-field">
            <label htmlFor="bg-cat">Category</label>
            <select id="bg-cat" {...register('category')}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="ft-tx-field">
            <label htmlFor="bg-limit">Monthly limit</label>
            <input id="bg-limit" type="number" inputMode="numeric" min="0" placeholder="0" aria-invalid={!!errors.limit} {...register('limit')} />
            {errors.limit && <p role="alert">{errors.limit.message}</p>}
          </div>
          <div className="ft-tx-actions">
            <button type="submit" id="save-budget-btn" className="ft-tx-btn is-primary" disabled={create.isPending}>{create.isPending ? 'Saving…' : 'Create budget'}</button>
            <button type="button" className="ft-tx-btn" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </>
  );
}
