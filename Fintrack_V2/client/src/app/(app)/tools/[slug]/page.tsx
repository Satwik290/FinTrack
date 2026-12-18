'use client';
import { use } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { getCalculator } from '@/lib/calculators';
import CalculatorView from '@/components/calculators/CalculatorView';
import { useCalculatorPrefill } from '@/hooks/useCalculatorPrefill';
import { useGoals } from '@/hooks/useGoals';
import { Skeleton } from '@/components/ui/Skeleton';
import type { Calculator } from '@/lib/calculators/types';

function Tool({ calc }: { calc: Calculator }) {
  const { values, ready } = useCalculatorPrefill(calc);
  const { addGoal } = useGoals();
  return (
    <main style={{ padding: '24px 16px', maxWidth: 960, margin: '0 auto' }}>
      <Link href="/tools" style={{ fontSize: 14 }}>← All calculators</Link>
      <h1 style={{ fontSize: 24, fontWeight: 600, margin: '8px 0 16px' }}>{calc.title}</h1>
      {ready ? (
        // CalculatorView reads prefill only on mount, so it renders once the data has settled.
        <CalculatorView
          key={calc.slug}
          calc={calc}
          prefill={values}
          onSaveGoal={(g) => {
            addGoal(g);
            toast.success('Added to Goals for this session. Goals are not stored yet.');
          }}
        />
      ) : (
        <Skeleton style={{ height: 360, borderRadius: 16 }} />
      )}
    </main>
  );
}

export default function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const calc = getCalculator(slug);
  if (!calc) return <main style={{ padding: 24 }}><p>Calculator not found. <Link href="/tools">See all calculators</Link></p></main>;
  return <Tool calc={calc} />;
}
