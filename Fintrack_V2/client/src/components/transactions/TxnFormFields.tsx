'use client';
import { useFormState, useWatch, type UseFormReturn } from 'react-hook-form';
import { currencySymbol } from '@/lib/format';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '@/lib/dashboard/categories';
import type { TxnForm } from '@/lib/transactions/schema';

/** Shared by the inline edit row and the add sheet. */
export function TxnFormFields({ form, idPrefix }: { form: UseFormReturn<TxnForm>; idPrefix: string }) {
  const { register, control } = form;
  // Subscribe here, not through `form`, so this component re-renders when they change.
  const { errors } = useFormState({ control });
  const type = useWatch({ control, name: 'type' });
  const current = useWatch({ control, name: 'category' });
  const list = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const options = current && !list.includes(current) ? [...list, current] : list;
  const id = (n: string) => `${idPrefix}-${n}`;

  return (
    <div className="ft-tx-form">
      <div className="ft-tx-kind" role="radiogroup" aria-label="Type">
        {(['expense', 'income'] as const).map((t) => (
          <label key={t} className={type === t ? 'is-on' : ''}>
            <input type="radio" value={t} {...register('type', { onChange: (e) => form.setValue('category', e.target.value === 'income' ? 'Salary' : 'Food') })} />
            {t === 'expense' ? 'Spent' : 'Earned'}
          </label>
        ))}
      </div>
      <div className="ft-tx-field">
        <label htmlFor={id('amount')}>Amount ({currencySymbol()})</label>
        <input id={id('amount')} type="number" inputMode="decimal" step="0.01" min="0" {...register('amount')} aria-invalid={!!errors.amount} />
        {errors.amount && <p role="alert">{errors.amount.message}</p>}
      </div>
      <div className="ft-tx-field">
        <label htmlFor={id('merchant')}>Merchant</label>
        <input id={id('merchant')} type="text" autoComplete="off" {...register('merchant')} aria-invalid={!!errors.merchant} />
        {errors.merchant && <p role="alert">{errors.merchant.message}</p>}
      </div>
      <div className="ft-tx-field">
        <label htmlFor={id('category')}>Category</label>
        <select id={id('category')} {...register('category')}>
          {options.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="ft-tx-field">
        <label htmlFor={id('date')}>Date</label>
        <input id={id('date')} type="date" max={new Date().toLocaleDateString('en-CA')} {...register('date')} aria-invalid={!!errors.date} />
        {errors.date && <p role="alert">{errors.date.message}</p>}
      </div>
      {type === 'income' && (
        <div className="ft-tx-field is-wide">
          <label htmlFor={id('stream')}>Is this income earned by working, or does it come on its own?</label>
          <select id={id('stream')} {...register('stream')}>
            <option value="">Not sure (decide for me)</option>
            <option value="active">Earned by working, such as salary or fees</option>
            <option value="passive">Comes on its own, such as rent, interest or dividends</option>
          </select>
        </div>
      )}
      <div className="ft-tx-field is-wide">
        <label htmlFor={id('note')}>Note (optional)</label>
        <input id={id('note')} type="text" autoComplete="off" {...register('note')} />
      </div>
    </div>
  );
}
