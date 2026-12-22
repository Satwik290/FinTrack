'use client';
import { Receipt, Gauge, Scale, TrendingUp, Target, Sparkles } from 'lucide-react';
import type { Advisor, Filing } from '@/lib/copilot/command';

type Card = { Icon: typeof Receipt; title: string; text: string };

export function starterCards(advisor: Advisor, filing: Filing): Card[] {
  if (advisor === 'cfa') {
    return [
      { Icon: Scale, title: 'Check my portfolio', text: 'Is my portfolio balanced?' },
      { Icon: Target, title: 'Start a goal', text: 'Save 3 lakh for emergency fund by december 2027' },
      { Icon: TrendingUp, title: 'Plan a big purchase', text: 'Save 1 lakh for a trip in 12 months' },
    ];
  }
  const tax = { salaried: 'Old or new regime on 14 lakh?', self: 'Do I need to pay advance tax?', business: 'Can I claim a laptop for the business?' }[filing];
  return [
    { Icon: Receipt, title: 'Log an expense', text: 'Spent 450 on Swiggy yesterday' },
    { Icon: Gauge, title: 'Set a budget', text: 'Set food budget to 8000' },
    { Icon: Scale, title: 'Ask a tax question', text: tax },
  ];
}

/** Empty state: one proactive line from the user's own numbers, then three things worth trying. */
export function CopilotHero({ advisor, filing, insight, onPick }: { advisor: Advisor; filing: Filing; insight?: string; onPick: (text: string) => void }) {
  return (
    <div className="ft-cpx-hero">
      <span className="ft-cpx-orb is-big" aria-hidden><Sparkles size={22} /></span>
      <h2>{advisor === 'ca' ? 'What can I sort out?' : 'What shall we grow?'}</h2>
      <p className="ft-cpx-lede">{advisor === 'ca' ? 'Bills, budgets and tax, worked out from your own numbers.' : 'Investments and goals, checked against your plan.'}</p>
      {insight && <p className="ft-cpx-insight"><small>Today</small>{insight}</p>}
      <div className="ft-cpx-cards">
        {starterCards(advisor, filing).map(({ Icon, title, text }) => (
          <button key={title} type="button" onClick={() => onPick(text)}>
            <span aria-hidden><Icon size={18} /></span>
            <b>{title}</b>
            <small>{text}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
