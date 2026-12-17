'use client';
import { motion, useReducedMotion } from 'framer-motion';
import { formatMoney } from '@/lib/format';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const CURRENCY = /\p{Sc}/u;

/** Money that rolls into place digit by digit; the currency symbol is set in the serif accent. */
export function Odometer({ value, masked, compact = false }: { value: number; masked: boolean; compact?: boolean }) {
  const reduce = useReducedMotion();
  const text = formatMoney(value, { masked, compact });

  return (
    <span className="ft-odo">
      <span className="sr-only">{masked ? 'Hidden amount' : text}</span>
      {[...text].map((ch, i) => {
        if (CURRENCY.test(ch)) return <span key={i} className="ft-odo-sym" aria-hidden>{ch}</span>;
        if (masked || reduce || !/\d/.test(ch)) return <span key={i} aria-hidden>{ch}</span>;
        return (
          <span key={i} className="ft-odo-col" aria-hidden>
            <motion.span
              className="ft-odo-strip"
              initial={{ y: '0em' }}
              animate={{ y: `${-Number(ch)}em` }}
              transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1], delay: i * 0.08 }}
            >
              {DIGITS.map((d) => <span key={d}>{d}</span>)}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}
