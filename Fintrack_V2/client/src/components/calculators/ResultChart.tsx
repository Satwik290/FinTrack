'use client';
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatMoney } from '@/lib/format';

const COLORS = ['#3A5BFF', '#0E8F78', '#C77700', '#D2382B'];

interface Props {
  series: { x: number; [k: string]: number }[];
  keys: string[];
  currency: string;
  locale: string;
}

export default function ResultChart({ series, keys, currency, locale }: Props) {
  const money = (v: number, compact = false) => formatMoney(v, { currency, locale, compact });
  return (
    <div className="ft-calc-chart" role="img" aria-label={`Chart of ${keys.join(', ')} over time`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="currentColor" strokeOpacity={0.12} vertical={false} />
          <XAxis dataKey="x" tick={{ fontSize: 12, fill: 'currentColor' }} stroke="currentColor" strokeOpacity={0.3} />
          <YAxis width={64} tick={{ fontSize: 12, fill: 'currentColor' }} stroke="currentColor" strokeOpacity={0.3}
            tickFormatter={(v: number) => money(v, true)} />
          <Tooltip formatter={(v) => money(Number(v))} labelFormatter={(x) => `Year ${x}`} />
          {keys.length > 1 && <Legend />}
          {keys.map((k, i) => (
            <Area key={k} type="monotone" dataKey={k} name={k.charAt(0).toUpperCase() + k.slice(1)}
              stroke={COLORS[i % COLORS.length]} fill={COLORS[i % COLORS.length]} fillOpacity={0.12} strokeWidth={2} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
