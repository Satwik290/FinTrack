'use client';
import { useState, type ReactNode } from 'react';
import type { Story } from '@/lib/wealth/edition';

interface Props { story: Story; chart: ReactNode; filedAt: string; collapsible?: boolean }

export function LeadStory({ story, chart, filedAt, collapsible }: Props) {
  const [open, setOpen] = useState(false);
  const words = [story.lead, story.accent, ...story.paras].join(' ').split(/\s+/).length;
  const mins = Math.max(1, Math.round(words / 200));
  const paras = collapsible && !open ? story.paras.slice(0, 1) : story.paras;
  return (
    <article className="wp-enter">
      <div className="wp-kicker">{story.kicker}</div>
      <h1 className="wp-hl">{story.lead} <em>{story.accent}</em></h1>
      <div className="wp-byline"><span>By <b>your portfolio desk</b></span><span>{mins} min read</span><span>Filed {filedAt}</span></div>
      {chart}
      <div className="wp-story" style={collapsible || story.paras.length < 2 ? { columns: 1 } : undefined}>
        {paras.map((p, i) => <p key={i}>{p}</p>)}
      </div>
      {collapsible && story.paras.length > 1 && (
        <button type="button" className="wp-link" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? 'Show less' : 'Read the full story'}
        </button>
      )}
    </article>
  );
}
