'use client';
import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useDeleteTransaction, useUpdateTransaction, type Transaction } from '@/hooks/useTransactions';
import { tintFor } from '@/lib/dashboard/categories';
import { currencySymbol, formatMoney } from '@/lib/format';
import { txnSchema, type TxnForm } from '@/lib/transactions/schema';
import { localDate } from '@/lib/dashboard/period';
import { TxnFormFields } from './TxnFormFields';

export function TxnRow({ txn, open, onToggle, masked }: { txn: Transaction; open: boolean; onToggle: () => void; masked: boolean }) {
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<'view' | 'edit' | 'confirm'>('view');
  const update = useUpdateTransaction();
  const del = useDeleteTransaction();
  const income = txn.type === 'income';
  const [bg, fg] = tintFor(income ? 'Salary' : txn.category);
  const label = txn.merchant || txn.category;

  const current: TxnForm = { type: txn.type, amount: txn.amount, category: txn.category, merchant: txn.merchant, date: txn.date.slice(0, 10), note: txn.note ?? '', stream: txn.stream ?? undefined };
  const form = useForm<TxnForm>({ resolver: zodResolver(txnSchema) as Resolver<TxnForm>, defaultValues: current });

  const close = () => { setMode('view'); if (open) onToggle(); };
  const save = form.handleSubmit((v) => update.mutate({ id: txn.id, ...v, note: v.note || undefined }, { onSuccess: () => setMode('view') }));

  return (
    <li className={`ft-tx-item${open ? ' is-open' : ''}`} onKeyDown={(e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); close(); } }}>
      <button className="ft-tx-row" aria-expanded={open} onClick={onToggle}>
        <span className="ft-avatar-sm" style={{ background: bg, color: fg }} aria-hidden>{income ? currencySymbol() : label.charAt(0).toUpperCase()}</span>
        <span className="ft-tx-main">
          <b>{label}</b>
          <small>
            <span className="ft-tx-cat" style={{ background: bg, color: fg }}>{txn.category}</span>
            {txn.note && !open && <span className="ft-tx-rownote"> {txn.note}</span>}
          </small>
        </span>
        <span className={`ft-tx-amt${income ? ' is-income' : ''}`}>
          {masked ? '••••' : `${income ? '+' : '−'}${formatMoney(txn.amount)}`}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            className="ft-tx-detail"
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="ft-tx-detail-in">
              {mode === 'view' && (
                <>
                  <p className="ft-tx-when">{new Intl.DateTimeFormat(undefined, { dateStyle: 'full' }).format(localDate(txn.date))}</p>
                  {txn.note && <p className="ft-tx-quote">{txn.note}</p>}
                  <div className="ft-tx-actions">
                    <button className="ft-tx-btn" onClick={() => { form.reset(current); setMode('edit'); }}>Edit</button>
                    <button className="ft-tx-btn is-danger" onClick={() => setMode('confirm')}>Delete</button>
                  </div>
                </>
              )}
              {mode === 'confirm' && (
                <div role="alertdialog" aria-label="Delete this payment?">
                  <p className="ft-tx-when">Delete this payment? It can&apos;t be undone.</p>
                  <div className="ft-tx-actions">
                    <button className="ft-tx-btn is-danger" disabled={del.isPending} onClick={() => del.mutate(txn.id)}>Delete</button>
                    <button className="ft-tx-btn" onClick={() => setMode('view')}>Keep</button>
                  </div>
                </div>
              )}
              {mode === 'edit' && (
                <form onSubmit={save} noValidate>
                  <TxnFormFields form={form} idPrefix={`edit-${txn.id}`} />
                  <div className="ft-tx-actions">
                    <button type="submit" className="ft-tx-btn is-primary" disabled={update.isPending}>{update.isPending ? 'Saving…' : 'Save'}</button>
                    <button type="button" className="ft-tx-btn" onClick={() => setMode('view')}>Cancel</button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}
