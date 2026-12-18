'use client';
import { useEffect } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { useCreateTransaction } from '@/hooks/useTransactions';
import { txnSchema, type TxnForm } from '@/lib/transactions/schema';
import { TxnFormFields } from './TxnFormFields';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const blank = (): TxnForm => ({ type: 'expense', amount: '' as unknown as number, category: 'Food', merchant: '', date: today(), note: '' });

export function AddSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  // Mounted fresh on every open, so the form never needs a reset.
  return open ? <AddDialog onClose={onClose} /> : null;
}

function AddDialog({ onClose }: { onClose: () => void }) {
  const create = useCreateTransaction();
  const form = useForm<TxnForm>({ resolver: zodResolver(txnSchema) as Resolver<TxnForm>, defaultValues: blank() });
  const { setFocus } = form;

  useEffect(() => {
    const f = requestAnimationFrame(() => setFocus('amount'));
    return () => cancelAnimationFrame(f);
  }, [setFocus]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = form.handleSubmit((v) => create.mutate({ ...v, note: v.note || undefined }, { onSuccess: onClose }));

  return (
    <>
      <div className="ft-sheet-scrim" onClick={onClose} aria-hidden />
      <div className="ft-tx-sheet" role="dialog" aria-modal="true" aria-labelledby="ft-tx-sheet-title">
        <div className="ft-sheet-grip ft-tx-grip" />
        <div className="ft-tx-sheet-head">
          <h2 id="ft-tx-sheet-title">Add a payment</h2>
          <button className="ft-iconbtn" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        <form onSubmit={submit} noValidate>
          <TxnFormFields form={form} idPrefix="add" />
          <div className="ft-tx-actions">
            <button type="submit" className="ft-tx-btn is-primary" disabled={create.isPending}>{create.isPending ? 'Saving…' : 'Add payment'}</button>
            <button type="button" className="ft-tx-btn" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </>
  );
}
