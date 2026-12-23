'use client';
import { useEffect } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCreateBudget, useDeleteBudget, useUpdateBudget, type Budget } from '@/hooks/useBudgets';
import { EXPENSE_CATEGORIES } from '@/lib/dashboard/categories';

const schema = z.object({
  category: z.string().min(1),
  limit: z.preprocess((v) => Number(v), z.number().positive('Limit must be above zero')),
});
type FormData = { category: string; limit: number };

/** Add, edit or delete a budget. Used by the Budget page sheet and the dock's quick-add host. */
export function BudgetForm({ onDone, budget }: { onDone: () => void; budget?: Budget }) {
  const create = useCreateBudget();
  const update = useUpdateBudget();
  const remove = useDeleteBudget();
  const busy = create.isPending || update.isPending || remove.isPending;
  const options = budget && !EXPENSE_CATEGORIES.includes(budget.category) ? [...EXPENSE_CATEGORIES, budget.category] : EXPENSE_CATEGORIES;
  const { register, handleSubmit, setFocus, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: budget ? { category: budget.category, limit: budget.limit } : { category: 'Food' },
  });

  useEffect(() => {
    const f = requestAnimationFrame(() => setFocus('limit'));
    return () => cancelAnimationFrame(f);
  }, [setFocus]);

  const submit = handleSubmit((d) => (budget
    ? update.mutate({ id: budget.id, ...d }, { onSuccess: onDone })
    : create.mutate({ ...d, period: 'monthly' }, { onSuccess: onDone })));

  return (
    <form onSubmit={submit} noValidate style={{ display: 'grid', gap: 14 }}>
      <div className="ft-tx-field">
        <label htmlFor="bg-cat">Category</label>
        <select id="bg-cat" {...register('category')}>
          {options.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <div className="ft-tx-field">
        <label htmlFor="bg-limit">Monthly limit</label>
        <input id="bg-limit" type="number" inputMode="numeric" min="0" placeholder="0" aria-invalid={!!errors.limit} {...register('limit')} />
        {errors.limit && <p role="alert">{errors.limit.message}</p>}
      </div>
      <div className="ft-tx-actions">
        <button type="submit" id="save-budget-btn" className="ft-tx-btn is-primary" disabled={busy}>{busy ? 'Saving…' : budget ? 'Save' : 'Create budget'}</button>
        <button type="button" className="ft-tx-btn" onClick={onDone}>Cancel</button>
        {budget && (
          <button type="button" className="ft-tx-btn is-danger" disabled={busy}
            onClick={() => window.confirm(`Delete the ${budget.category} budget?`) && remove.mutate(budget.id, { onSuccess: onDone })}>Delete</button>
        )}
      </div>
    </form>
  );
}
