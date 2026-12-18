'use client';
import { useEffect } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCreateBudget } from '@/hooks/useBudgets';

const CATEGORIES = ['Food', 'Transport', 'Shopping', 'Entertainment', 'Healthcare', 'Utilities', 'Other'];

const schema = z.object({
  category: z.string().min(1),
  limit: z.preprocess((v) => Number(v), z.number().positive('Limit must be above zero')),
});
type FormData = { category: string; limit: number };

/** The add-budget form body. Used by the Budget page sheet and the dock's quick-add host. */
export function BudgetForm({ onDone }: { onDone: () => void }) {
  const create = useCreateBudget();
  const { register, handleSubmit, setFocus, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: { category: 'Food' },
  });

  useEffect(() => {
    const f = requestAnimationFrame(() => setFocus('limit'));
    return () => cancelAnimationFrame(f);
  }, [setFocus]);

  const submit = handleSubmit((d) => create.mutate({ ...d, period: 'monthly' }, { onSuccess: onDone }));

  return (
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
        <button type="button" className="ft-tx-btn" onClick={onDone}>Cancel</button>
      </div>
    </form>
  );
}
