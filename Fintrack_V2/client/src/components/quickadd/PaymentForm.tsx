'use client';
import { useEffect } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCreateTransaction } from '@/hooks/useTransactions';
import { txnSchema, type TxnForm } from '@/lib/transactions/schema';
import { TxnFormFields } from '@/components/transactions/TxnFormFields';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const blank = (): TxnForm => ({ type: 'expense', amount: '' as unknown as number, category: 'Food', merchant: '', date: today(), note: '', stream: undefined });

/** The add-payment form body. Used by the Transactions page sheet and the dock's quick-add host. */
export function PaymentForm({ onDone }: { onDone: () => void }) {
  const create = useCreateTransaction();
  const form = useForm<TxnForm>({ resolver: zodResolver(txnSchema) as Resolver<TxnForm>, defaultValues: blank() });
  const { setFocus } = form;

  useEffect(() => {
    const f = requestAnimationFrame(() => setFocus('amount'));
    return () => cancelAnimationFrame(f);
  }, [setFocus]);

  const submit = form.handleSubmit((v) => create.mutate({ ...v, note: v.note || undefined }, { onSuccess: onDone }));

  return (
    <form onSubmit={submit} noValidate>
      <TxnFormFields form={form} idPrefix="add" />
      <div className="ft-tx-actions">
        <button type="submit" className="ft-tx-btn is-primary" disabled={create.isPending}>{create.isPending ? 'Saving…' : 'Add payment'}</button>
        <button type="button" className="ft-tx-btn" onClick={onDone}>Cancel</button>
      </div>
    </form>
  );
}
