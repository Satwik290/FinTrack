'use client';
import { Sheet } from '@/components/ui/Sheet';
import { PaymentForm } from '@/components/quickadd/PaymentForm';

export function AddSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  // Mounted fresh on every open, so the form never needs a reset.
  return open ? <Sheet title="Add a payment" onClose={onClose}><PaymentForm onDone={onClose} /></Sheet> : null;
}
