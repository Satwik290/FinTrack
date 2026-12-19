'use client';
import { Sheet } from '@/components/ui/Sheet';
import { PaymentForm } from '@/components/quickadd/PaymentForm';
import { BudgetForm } from '@/components/quickadd/BudgetForm';
import { AssetForm, FundForm, LoanForm, PolicyForm, StockForm } from '@/components/wealth/daily/forms';
import { useQuickAddStore, type QuickKind } from '@/store/useQuickAddStore';

export const QUICK_TITLES: Record<QuickKind, string> = {
  payment: 'Add a payment', budget: 'Add a budget', stock: 'Add stock', fund: 'Add fund',
  sip: 'Add SIP', asset: 'Add asset', loan: 'Add loan', policy: 'Add policy',
};

/** The one place the dock's add forms open, over whatever page you are on. */
export function QuickAddHost() {
  const kind = useQuickAddStore((s) => s.kind);
  const close = useQuickAddStore((s) => s.close);
  if (!kind) return null;
  return (
    <Sheet title={QUICK_TITLES[kind]} onClose={close}>
      {kind === 'payment' && <PaymentForm onDone={close} />}
      {kind === 'budget' && <BudgetForm onDone={close} />}
      {kind !== 'payment' && kind !== 'budget' && (
        <div className="ft-paper ft-qa-paper">
          {kind === 'stock' && <StockForm onDone={close} />}
          {(kind === 'fund' || kind === 'sip') && <FundForm sip={kind === 'sip'} onDone={close} />}
          {kind === 'asset' && <AssetForm onDone={close} />}
          {kind === 'loan' && <LoanForm onDone={close} />}
          {kind === 'policy' && <PolicyForm onDone={close} />}
        </div>
      )}
    </Sheet>
  );
}
