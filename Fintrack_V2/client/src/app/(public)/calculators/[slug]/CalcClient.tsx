'use client';
import { getCalculator } from '@/lib/calculators';
import CalculatorView from '@/components/calculators/CalculatorView';

/** Calculators hold functions, so they cannot cross the server/client boundary; look up by slug on the client. */
export default function CalcClient({ slug }: { slug: string }) {
  const calc = getCalculator(slug);
  return calc ? <CalculatorView calc={calc} /> : null;
}
