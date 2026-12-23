'use client';

import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import Link from 'next/link';
import { ArrowRight, Check, FileText, ChartColumn, Moon, Play, ShieldCheck, Sparkles, Sun, UserRound, Zap } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { useLandingMotion } from './useLandingMotion';

/* Colours come from the tokens in app/globals.css, so the app's .dark class switches the whole page.
   The hero and closing panels use the signature palette (--hero, --warm-hi, --mint-hi) in both themes. */

const REPO = 'https://github.com/Satwik290/FinTrack';

type Status = 'good' | 'watch' | 'act';
const STATUS: Record<Status, { label: string; dot: string; fg: string; bg: string }> = {
  good: { label: 'Good', dot: '#3BD580', fg: '#6BE3A0', bg: 'rgba(59,213,128,0.12)' },
  watch: { label: 'Watch', dot: '#F5B342', fg: '#F8CB7A', bg: 'rgba(245,179,66,0.12)' },
  act: { label: 'Act', dot: '#FF6B60', fg: '#FF9A92', bg: 'rgba(255,107,96,0.12)' },
};

const PILLARS: [string, Status][] = [
  ['Income and cash flow', 'good'],
  ['Saving and liquidity', 'good'],
  ['Debt and credit', 'act'],
  ['Investing', 'good'],
  ['Insurance', 'watch'],
  ['Tax, retirement and estate', 'watch'],
  ['Habits and hygiene', 'good'],
];

const SOURCES = ['Yahoo Finance', 'CoinGecko', 'MFAPI', 'Frankfurter', 'OpenRouter', 'Gemini'];

const STATS = [
  ['7', 'areas in every Money Health check'],
  ['0', 'paisa of rounding drift'],
  ['3', 'fallbacks so you always get an answer'],
  ['100%', 'of document reading on your device'],
];

const FORECAST = [25, 28, 31, 38, 36, 45, 51, 60, 70, 55, 82, 100];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ONE_OFF_MONTH = 9;

const CORE = [
  ['Exact to the paisa', 'Amounts stored as whole numbers, so totals never drift.'],
  ['Live prices', 'Stocks, mutual funds, crypto and currency rates kept current.'],
  ['Budgets and alerts', 'Category limits and a flag when spending suddenly jumps.'],
  ['Insurance tracker', 'Health, life and vehicle policies with expiry reminders.'],
  ['Net worth history', 'Automatic snapshots build your growth chart over time.'],
  ['Privacy mode', 'Blur every number with one tap when someone is looking.'],
];

const ADVISOR = {
  CA: {
    name: 'CA mode',
    ask: 'Which tax regime should I pick this year?',
    kind: 'REGIME COMPARISON · EXAMPLE',
    rows: [['Old regime tax', '₹1,84,600'], ['New regime tax', '₹1,62,400'], ['80C headroom left', '₹45,000']],
    confirm: 'Save to tax profile',
    chips: ['Advance tax due?', 'Read my Form 16', 'Deductions left'],
  },
  CFA: {
    name: 'CFA mode',
    ask: 'Am I too heavy in equity for my age?',
    kind: 'ALLOCATION CHECK · EXAMPLE',
    rows: [['Equity now', '72%'], ['Suggested range', '55–65%'], ['Move to debt funds', '₹4,80,000']],
    confirm: 'Create rebalance plan',
    chips: ['Retirement on track?', 'Raise my SIP', 'Read my holdings'],
  },
} as const;
type Mode = keyof typeof ADVISOR;

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'FinTrack',
  applicationCategory: 'FinanceApplication',
  operatingSystem: 'Web',
  description:
    'Personal finance tracker with a seven-area Money Health check, a copilot that logs and plans for you, tax, retirement and estate planning, and opt-in, privacy-first AI.',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
};

function Em({ children }: { children: React.ReactNode }) {
  return <em className="fl-em">{children}</em>;
}

/* ───────────────────────── NAV ───────────────────────── */
function Nav() {
  const toggleDarkMode = useAppStore((s) => s.toggleDarkMode);
  return (
    <header style={{ borderBottom: '1px solid var(--border)' }}>
      <nav aria-label="Main" className="fl-nav">
        <Link href="/" className="ft-logo" style={{ fontSize: 19 }}>Fin<em>track</em></Link>
        <div className="fl-seg fl-hide-sm">
          <a href="#new">What&apos;s new</a>
          <a href="#copilot">Copilot</a>
          <a href="#forecast">Forecast</a>
          <a href="#privacy">Privacy</a>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button type="button" onClick={toggleDarkMode} aria-label="Toggle dark mode" className="fl-iconbtn">
            <Moon size={18} className="fl-moon" aria-hidden />
            <Sun size={18} className="fl-sun" aria-hidden />
          </button>
          <Link href="/auth" className="fl-hide-sm" style={{ padding: '12px 14px', fontSize: 14, fontWeight: 500, color: 'var(--text-secondary)', textDecoration: 'none' }}>Sign in</Link>
          <Link href="/auth?mode=signup" className="fl-ink" style={{ padding: '12px 20px', fontSize: 14 }}>Get started free</Link>
        </div>
      </nav>
    </header>
  );
}

/* ───────────────────────── HERO ───────────────────────── */
function Hero() {
  return (
    <section id="top" style={{ padding: '24px 24px 0' }}>
      <div className="fl-panel">
        <div className="fl-hero-in">
          <div style={{ flex: '1 1 460px', minWidth: 0 }}>
            <a href="#new" className="fl-pill-link">
              <span style={{ padding: '4px 10px', borderRadius: 999, background: 'var(--mint-hi)', color: '#0B0A12', fontWeight: 600, fontSize: 12 }}>V2</span>
              Money Health, Copilot actions and tax planning <span aria-hidden>→</span>
            </a>
            <h1 className="fl-h1">Know where your money stands. Then <em className="fl-em" style={{ color: 'var(--warm-hi)' }}>fix it.</em></h1>
            <p className="js-hero-fade" style={{ margin: '0 0 36px', fontSize: 19, lineHeight: 1.6, color: 'rgba(246,244,240,0.72)', maxWidth: 540 }}>
              FinTrack tracks every rupee to the paisa, checks your finances across seven areas, and gives you a copilot that does the work: log a bill, compare tax regimes, plan retirement.
            </p>
            <div className="js-hero-fade" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 40 }}>
              <Link href="/auth?mode=signup" className="fl-light-btn">Check my Money Health <ArrowRight size={18} aria-hidden /></Link>
              <a href="#copilot" className="fl-ghost-btn"><Play size={16} fill="currentColor" aria-hidden />Watch the copilot</a>
            </div>
            <ul className="js-hero-fade" style={{ display: 'flex', gap: 28, flexWrap: 'wrap', fontSize: 14, color: 'rgba(246,244,240,0.72)', listStyle: 'none' }}>
              {['Free to use', 'Open source', 'AI is opt-in'].map((t) => (
                <li key={t} style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Check size={16} color="var(--mint-hi)" strokeWidth={2.4} aria-hidden />{t}</li>
              ))}
            </ul>
          </div>

          <div style={{ flex: '1 1 420px', minWidth: 0, maxWidth: 540, position: 'relative', padding: '36px 0 76px 28px' }}>
            <div className="js-hero-card" style={{ background: '#18171D', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 24, padding: 28, boxShadow: '0 26px 64px rgba(0,0,0,0.6)' }}>
              <div style={{ display: 'flex', gap: 24, alignItems: 'center', marginBottom: 22 }}>
                <HealthRing />
                <div style={{ minWidth: 0 }}>
                  <p className="fl-mono" style={{ fontSize: 12, letterSpacing: '0.1em', color: '#9B99A1', marginBottom: 6 }}>MONEY HEALTH · EXAMPLE</p>
                  <p style={{ fontSize: 40, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1, marginBottom: 4, color: '#F4F2EE' }}>4 of 7 <em className="fl-em" style={{ color: 'var(--mint-hi)', fontSize: '1em' }}>good</em></p>
                  <p style={{ fontSize: 14, color: '#C9C7CE' }}>2 to watch, 1 to act on</p>
                </div>
              </div>
              <ul style={{ display: 'flex', flexDirection: 'column', gap: 6, listStyle: 'none' }}>
                {PILLARS.map(([title, s]) => (
                  <li key={title} className="js-pillar" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 12, background: '#222128' }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0, background: STATUS[s].dot }} />
                    <span style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 500, color: '#F4F2EE' }}>{title}</span>
                    <span className="fl-badge" style={{ color: STATUS[s].fg, background: STATUS[s].bg }}>{STATUS[s].label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="fl-float js-float-a" style={{ top: -52, right: -12, minWidth: 184 }}>
              <p style={{ fontSize: 12, color: '#68676C', marginBottom: 4 }}>Net worth</p>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <p className="fl-mono" style={{ fontSize: 20, fontWeight: 600 }}>₹50.5L</p>
                <span style={{ fontSize: 12, fontWeight: 600, color: '#0F5C33' }}>↑ 12.3%</span>
              </div>
              <svg aria-hidden width="150" height="30" viewBox="0 0 150 30" style={{ display: 'block', marginTop: 6 }}>
                <path d="M0 26 L18 22 L36 24 L54 17 L72 19 L90 12 L108 13 L126 6 L150 3" fill="none" stroke="var(--accent-teal)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            <div className="fl-float js-float-b" style={{ bottom: 0, left: 0, width: 300, maxWidth: '80%' }}>
              <p style={{ fontSize: 13, color: '#4A494F', marginBottom: 8 }}>&ldquo;Paid 1,200 for electricity yesterday&rdquo;</p>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <span style={{ width: 30, height: 30, flexShrink: 0, borderRadius: 9, background: 'var(--warm-hi)', display: 'grid', placeItems: 'center' }}><Zap size={16} color="#141416" aria-hidden /></span>
                  <p style={{ fontSize: 14, fontWeight: 600 }}>Utilities · ₹1,200</p>
                </div>
                <span style={{ flexShrink: 0, fontSize: 12, fontWeight: 600, padding: '6px 12px', borderRadius: 10, background: '#141416', color: '#fff' }}>Confirm</span>
              </div>
            </div>
          </div>
        </div>

        <div className="fl-sources">
          <p className="fl-mono js-source" style={{ fontSize: 12, letterSpacing: '0.1em', color: '#9B99A1' }}>LIVE DATA FROM</p>
          {SOURCES.map((s) => <span key={s} className="js-source" style={{ fontSize: 16, fontWeight: 600, letterSpacing: '-0.01em', color: '#C9C7CE' }}>{s}</span>)}
        </div>
      </div>
    </section>
  );
}

/** Seven equal arcs, one per pillar, coloured by status. */
function HealthRing() {
  const C = 2 * Math.PI * 54;
  const seg = C / PILLARS.length;
  return (
    <svg className="js-ring" role="img" aria-label="Money Health: 4 good, 2 to watch, 1 to act on" width="128" height="128" viewBox="0 0 128 128" style={{ flexShrink: 0, transform: 'rotate(-90deg)' }}>
      {PILLARS.map(([title, s], i) => (
        <circle key={title} cx="64" cy="64" r="54" fill="none" stroke={STATUS[s].dot} strokeWidth="12" strokeDasharray={`${seg - 4.5} ${C}`} strokeDashoffset={-i * seg} />
      ))}
    </svg>
  );
}

/* ───────────────────────── STATS ───────────────────────── */
function Stats() {
  return (
    <section aria-label="FinTrack in numbers" style={{ maxWidth: 1264, margin: '0 auto', padding: '24px 24px 0' }}>
      <div className="fl-hairgrid" style={{ boxShadow: 'var(--shadow-sm)' }}>
        {STATS.map(([v, l]) => (
          <div key={l} className="js-rise" style={{ flex: '1 1 240px', minWidth: 0, background: 'var(--bg-surface)', padding: '28px 32px' }}>
            <p style={{ fontSize: 44, fontWeight: 600, letterSpacing: '-0.035em', lineHeight: 1, marginBottom: 6 }}><span className="js-count">{parseInt(v, 10)}</span>{v.replace(/^\d+/, '')}</p>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{l}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ───────────────────────── WHAT'S NEW ───────────────────────── */
function WhatsNew() {
  return (
    <section id="new" className="fl-wrap">
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24, marginBottom: 48 }}>
        <div style={{ maxWidth: 660 }}>
          <p className="fl-eyebrow" style={{ color: 'var(--info-text)' }}>WHAT&apos;S NEW IN V2</p>
          <h2 className="fl-h2">From a tracker to an advisor that <Em>shows its working.</Em></h2>
        </div>
        <p style={{ maxWidth: 360, fontSize: 16, lineHeight: 1.6, color: 'var(--text-secondary)' }}>Every answer comes from rules you can read. AI only joins in when you switch it on.</p>
      </div>

      <div className="fl-row">
        <article className="fl-card fl-tile fl-tile-wide js-rise" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 28 }}>
          <div style={{ flex: '1 1 220px', minWidth: 0 }}>
            <span className="fl-badge" style={{ background: 'var(--success-bg)', color: 'var(--success-text)', display: 'inline-block', marginBottom: 16 }}>New</span>
            <h3 style={{ fontSize: 28, fontWeight: 600, letterSpacing: '-0.025em', marginBottom: 10 }}>Money Health report</h3>
            <p className="fl-body">Seven areas checked against clear rules. Each gets a verdict, the number behind it and one next step. Too little data? It says so instead of guessing.</p>
          </div>
          <div style={{ flex: '1 1 260px', minWidth: 0, background: 'var(--bg-surface-2)', borderRadius: 16, padding: 20, border: '1px solid var(--fl-bad-line)' }}>
            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--danger-text)', marginBottom: 6 }}>Debt and credit · Act now</p>
            <p style={{ fontSize: 20, fontWeight: 600, lineHeight: 1.25, letterSpacing: '-0.02em', marginBottom: 12 }}>Loan payments take 45% of your income</p>
            <div className="fl-bar"><div style={{ width: '45%', background: 'var(--danger)' }} /></div>
            <p style={{ fontSize: 13, lineHeight: 1.55, color: 'var(--text-secondary)' }}>Pay extra in this order: credit card (36%), then personal loan (14%).</p>
          </div>
        </article>

        <article className="fl-card fl-tile js-rise">
          <span className="fl-badge" style={{ alignSelf: 'flex-start', background: 'var(--info-bg)', color: 'var(--info-text)' }}>New</span>
          <h3 className="fl-h3" style={{ fontSize: 24 }}>Copilot actions</h3>
          <p className="fl-body" style={{ marginBottom: 8 }}>Log a payment, add a policy or set a budget by typing it. Nothing changes until you confirm.</p>
          <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="fl-minirow"><span>Set dining budget ₹6,000</span><span style={{ color: 'var(--success-text)', fontWeight: 600 }}>Done</span></div>
            <div className="fl-minirow"><span>Add health policy, renews Jan 9</span><span style={{ color: 'var(--info-text)', fontWeight: 600 }}>Confirm?</span></div>
          </div>
        </article>

        <Tile icon={<FileText size={22} aria-hidden />} title="Reads documents on your device">
          Bills, Form 16 and holdings statements. Figures are pulled out in your browser. Nothing is uploaded.
        </Tile>

        <Tile icon={<ChartColumn size={22} aria-hidden />} title="Tax, retirement, estate"
          extra={
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ width: 36 }}>Old</span><div className="fl-bar fl-bar-lg" style={{ flex: 1, margin: 0 }}><div style={{ width: '82%', background: 'var(--text-muted)' }} /></div></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ width: 36 }}>New</span><div className="fl-bar fl-bar-lg" style={{ flex: 1, margin: 0 }}><div style={{ width: '64%', background: 'var(--info)' }} /></div></div>
            </div>
          }>
          Old vs new regime, deduction headroom, advance tax, a retirement plan and an estate score.
        </Tile>

        <Tile icon={<ShieldCheck size={22} aria-hidden />} title="Privacy-first AI">
          Off by default. When on, models see a short summary with no names, accounts or documents.
        </Tile>

        <Tile icon={<UserRound size={22} aria-hidden />} title="Two advisors in one">
          Ask the CA about tax and filing, or the CFA about your portfolio. Same data, different lens.
        </Tile>

        <article className="fl-tile fl-tile-wide js-rise" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 28, alignItems: 'center', background: 'var(--fl-accent-panel)', border: '1px solid var(--fl-accent-line)', borderRadius: 24 }}>
          <div style={{ flex: '1 1 240px', minWidth: 0 }}>
            <h3 style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-0.025em', marginBottom: 10 }}>Retirement, mapped <Em>year by year</Em></h3>
            <p className="fl-body">See the corpus you need, the gap today, and the monthly SIP that closes it.</p>
          </div>
          <div style={{ flex: '1 1 240px', minWidth: 0, display: 'flex', gap: 12 }}>
            {[['Corpus needed', '₹3.2 Cr', 'var(--text-primary)'], ['Monthly SIP', '₹28,500', 'var(--info-text)']].map(([k, v, col]) => (
              <div key={k} style={{ flex: 1, background: 'var(--bg-surface)', borderRadius: 16, padding: 16 }}>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>{k}</p>
                <p className="fl-mono" style={{ fontSize: 18, fontWeight: 600, color: col }}>{v}</p>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}

function Tile({ icon, title, children, extra }: { icon: React.ReactNode; title: string; children: React.ReactNode; extra?: React.ReactNode }) {
  return (
    <article className="fl-card fl-tile js-rise">
      <span className="fl-icon">{icon}</span>
      <h3 className="fl-h3">{title}</h3>
      <p className="fl-body">{children}</p>
      {extra}
    </article>
  );
}

/* ───────────────────────── COPILOT ───────────────────────── */
function Copilot() {
  const [mode, setMode] = useState<Mode>('CA');
  const v = ADVISOR[mode];
  const chatRef = useRef<HTMLDivElement>(null);
  // Cross-fade the answer when the advisor changes.
  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.from('.js-chat', { y: 10, autoAlpha: 0, stagger: 0.08, duration: 0.6, ease: 'power3.out' });
  }, { scope: chatRef, dependencies: [mode], revertOnUpdate: true });
  return (
    <section id="copilot" className="fl-band" style={{ borderBottom: '1px solid var(--border)' }}>
      <div className="fl-wrap fl-split">
        <div style={{ flex: '1 1 400px', minWidth: 0 }}>
          <p className="fl-eyebrow" style={{ color: 'var(--info-text)' }}>COPILOT</p>
          <h2 className="fl-h2" style={{ marginBottom: 20 }}>Say it once. Confirm. <Em>Done.</Em></h2>
          <p className="fl-lead" style={{ marginBottom: 32 }}>Type what you&apos;d tell a friend. The copilot turns it into an action card, asks only for what&apos;s missing, and waits for your OK.</p>
          <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 10 }}>Ask it as</p>
          <div role="group" aria-label="Advisor" className="fl-seg" style={{ display: 'inline-flex' }}>
            {(['CA', 'CFA'] as const).map((m) => (
              <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={mode === m ? 'is-active' : undefined} style={{ minHeight: 44, padding: '0 18px', fontSize: 14 }}>
                {m === 'CA' ? 'CA — tax and filing' : 'CFA — investing'}
              </button>
            ))}
          </div>
        </div>

        <div ref={chatRef} className="fl-card js-rise" style={{ flex: '1 1 520px', minWidth: 0, overflow: 'hidden', boxShadow: 'var(--shadow-lg)' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ width: 32, height: 32, borderRadius: 10, background: 'var(--ink)', color: 'var(--text-inverse)', display: 'grid', placeItems: 'center' }}><Sparkles size={16} aria-hidden /></span>
              <p style={{ fontSize: 15, fontWeight: 600 }}>Copilot · {v.name}</p>
            </div>
            <span className="fl-badge" style={{ background: 'var(--success-bg)', color: 'var(--success-text)' }}>Answers from rules</span>
          </div>
          <div aria-live="polite" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <p className="js-chat" style={{ marginLeft: 'auto', maxWidth: '80%', padding: '12px 16px', borderRadius: '18px 18px 4px 18px', background: 'var(--ink)', color: 'var(--text-inverse)', fontSize: 15 }}>{v.ask}</p>
            <div className="js-chat" style={{ border: '1px solid var(--border)', borderRadius: 18, background: 'var(--bg-surface-2)', padding: 20 }}>
              <p className="fl-mono" style={{ fontSize: 11, letterSpacing: '0.1em', color: 'var(--info-text)', marginBottom: 14 }}>{v.kind}</p>
              <dl style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
                {v.rows.map(([k, val]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 14, paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
                    <dt style={{ color: 'var(--text-secondary)' }}>{k}</dt>
                    <dd className="fl-mono" style={{ fontWeight: 500 }}>{val}</dd>
                  </div>
                ))}
              </dl>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Link href="/auth?mode=signup" className="fl-ink" style={{ minHeight: 44, padding: '0 18px', fontSize: 14 }}>{v.confirm}</Link>
                <Link href="/auth?mode=signup" className="fl-outline" style={{ minHeight: 44, padding: '0 18px', fontSize: 14 }}>Edit</Link>
              </div>
            </div>
            <div className="js-chat" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {v.chips.map((ch) => <span key={ch} className="fl-chip">{ch}</span>)}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── FORECAST + CORE ───────────────────────── */
function Forecast() {
  return (
    <section id="forecast" className="fl-wrap">
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 48, alignItems: 'flex-end', marginBottom: 40 }}>
        <div style={{ flex: '1 1 420px', minWidth: 0 }}>
          <p className="fl-eyebrow" style={{ color: 'var(--success-text)' }}>12-MONTH FORECAST</p>
          <h2 className="fl-h2">See next December <Em>before it arrives.</Em></h2>
        </div>
        <p className="fl-lead" style={{ flex: '1 1 320px' }}>Your income, spending and investments, projected month by month. Big one-off costs show up before they hit.</p>
      </div>

      <div className="fl-card js-rise" style={{ padding: 32, boxShadow: 'var(--shadow-md)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 16, marginBottom: 28 }}>
          <div>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Projected net worth in 12 months · example</p>
            <p className="fl-mono" style={{ fontSize: 32, fontWeight: 600 }}>₹68.4L</p>
          </div>
          <div style={{ display: 'flex', gap: 20, fontSize: 13, color: 'var(--text-secondary)', alignItems: 'center' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span className="fl-swatch" style={{ background: 'var(--accent-teal)' }} />Monthly gain</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span className="fl-swatch" style={{ background: 'var(--accent-ember)' }} />One-off cost</span>
          </div>
        </div>
        <div role="img" aria-label="Bar chart: monthly gains rising through the year, with one large cost in October" className="fl-chart">
          {FORECAST.map((h, i) => (
            <div key={MONTHS[i]} className="fl-chart-col">
              <div style={{ height: `${h}%`, background: i === ONE_OFF_MONTH ? 'var(--accent-ember)' : 'var(--accent-teal)' }} />
            </div>
          ))}
        </div>
        <div aria-hidden style={{ display: 'flex', gap: 10, marginTop: 10 }}>
          {MONTHS.map((m) => <span key={m} className="fl-mono" style={{ flex: 1, textAlign: 'center', fontSize: 11, color: 'var(--text-muted)' }}>{m}</span>)}
        </div>
      </div>

      <div className="fl-hairgrid" style={{ marginTop: 20 }}>
        {CORE.map(([t, d]) => (
          <div key={t} className="js-rise" style={{ flex: '1 1 360px', minWidth: 0, background: 'var(--bg-surface)', padding: '26px 28px' }}>
            <h3 style={{ fontSize: 17, fontWeight: 600, letterSpacing: '-0.015em', marginBottom: 6 }}>{t}</h3>
            <p style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--text-secondary)' }}>{d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ───────────────────────── PRIVACY ───────────────────────── */
function Privacy() {
  return (
    <section id="privacy" className="fl-band">
      <div className="fl-wrap fl-split">
        <div style={{ flex: '1 1 400px', minWidth: 0 }}>
          <p className="fl-eyebrow" style={{ color: 'var(--success-text)' }}>PRIVATE BY DEFAULT</p>
          <h2 className="fl-h2" style={{ marginBottom: 20 }}>Your numbers <Em>stay yours.</Em></h2>
          <p className="fl-lead" style={{ marginBottom: 28 }}>AI is off until you switch it on. Even then it sees a short summary with no names in it, and FinTrack&apos;s own rules answer if every model is down.</p>
          <div className="fl-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '16px 18px', borderRadius: 16, maxWidth: 440 }}>
            <span style={{ fontSize: 15, fontWeight: 500 }}>Use AI models for richer answers</span>
            <span aria-hidden style={{ width: 46, height: 28, borderRadius: 99, background: 'var(--success)', position: 'relative', flexShrink: 0 }}>
              <span style={{ position: 'absolute', top: 4, right: 4, width: 20, height: 20, borderRadius: '50%', background: '#fff' }} />
            </span>
          </div>
        </div>
        <div style={{ flex: '1 1 440px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="js-rise" style={{ padding: 20, borderRadius: 18, border: '1.5px dashed var(--border-strong)', background: 'var(--bg-surface)' }}>
            <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--success-text)', marginBottom: 8 }}>What a model sees</p>
            <p className="fl-mono" style={{ fontSize: 13, lineHeight: 1.7 }}>Debt: act. Loans take 45% of income.<br />Saving: good. 6.2 months covered.</p>
          </div>
          <div className="fl-card js-rise" style={{ padding: 20, borderRadius: 18, boxShadow: 'none' }}>
            <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--danger-text)', marginBottom: 8 }}>What it never sees</p>
            <p style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--text-secondary)' }}>Your name, account numbers, payees or documents.</p>
          </div>
          <ol aria-label="Answer order" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', fontSize: 13, color: 'var(--text-secondary)', listStyle: 'none' }}>
            {['Free open models', 'Gemini free tier', 'FinTrack rules'].map((t, i) => (
              <li key={t} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {i > 0 && <span aria-hidden>→</span>}
                <span className="fl-chip" style={{ background: 'var(--bg-surface)' }}>{i + 1} · {t}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── CTA + FOOTER ───────────────────────── */
function Closing() {
  return (
      <section id="start" className="fl-band" style={{ padding: '0 24px 24px', borderTop: 0 }}>
        <div className="fl-panel js-cta" style={{ padding: 'clamp(64px, 8vw, 96px) 32px', textAlign: 'center', backgroundSize: '24px 24px' }}>
          <h2 style={{ margin: '0 auto 18px', maxWidth: 800, fontSize: 'clamp(40px, 5.4vw, 64px)', lineHeight: 1.02, letterSpacing: '-0.045em', fontWeight: 600, color: 'var(--text-on-hero)' }}>
            Your first check-up takes <em className="fl-em" style={{ color: 'var(--warm-hi)' }}>five minutes.</em>
          </h2>
          <p style={{ margin: '0 auto 36px', maxWidth: 520, fontSize: 18, lineHeight: 1.6, color: 'rgba(246,244,240,0.72)' }}>Add a few accounts, answer a short profile, and see all seven areas at once.</p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/auth?mode=signup" className="fl-light-btn">Start free <ArrowRight size={18} aria-hidden /></Link>
            <a href={REPO} target="_blank" rel="noopener noreferrer" className="fl-ghost-btn">View source</a>
          </div>
        </div>
      </section>
  );
}

function Footer() {
  return (
      <footer className="fl-band" style={{ borderTop: 0 }}>
        <div style={{ maxWidth: 1264, margin: '0 auto', padding: '24px 32px 32px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 16, fontSize: 13, color: 'var(--text-muted)' }}>
          <span>Fin<em className="fl-em" style={{ fontSize: 16 }}>track</em> v2 · Not financial advice. Confirm tax figures with your CA.</span>
          <div style={{ display: 'flex', gap: 20 }}>
            <a href="/docs/api" className="fl-foot">API docs</a>
            <Link href="/privacy" className="fl-foot">Privacy</Link>
            <Link href="/terms" className="fl-foot">Terms</Link>
            <a href={REPO} target="_blank" rel="noopener noreferrer" className="fl-foot">GitHub</a>
          </div>
        </div>
      </footer>
  );
}

const CSS = `
.fl{--fl-band:var(--bg-surface-2);--fl-accent-panel:var(--indigo-50);--fl-accent-line:var(--indigo-200);--fl-bad-line:rgba(210,56,43,.3);--fl-hero-edge:transparent;
  background:var(--bg-base);color:var(--text-primary);font-family:var(--font-sans),-apple-system,'Segoe UI',sans-serif;min-height:100vh}
.dark .fl{--fl-band:#131217;--fl-accent-panel:rgba(123,147,255,.08);--fl-accent-line:rgba(123,147,255,.3);--fl-bad-line:rgba(255,107,96,.3);--fl-hero-edge:rgba(255,255,255,.08)}
.fl a:focus-visible,.fl button:focus-visible{outline:2px solid var(--accent-blue);outline-offset:2px}
.fl-mono{font-family:var(--font-mono),monospace}
.fl-em{font-family:var(--font-serif),serif;font-style:italic;font-weight:400;font-size:1.15em;letter-spacing:-.01em}
.fl-nav{max-width:1264px;margin:0 auto;padding:12px 32px;display:flex;align-items:center;justify-content:space-between;gap:16px}
.fl-seg{display:flex;gap:2px;padding:4px;border-radius:999px;background:var(--track)}
.fl-seg a,.fl-seg button{padding:10px 16px;border:0;border-radius:999px;background:none;font:inherit;font-size:13px;font-weight:500;color:var(--text-muted);text-decoration:none;cursor:pointer;transition:color .2s}
.fl-seg a:hover,.fl-seg button:hover{color:var(--text-primary)}
.fl-seg .is-active{background:var(--ink);color:var(--text-inverse)}
.fl-seg .is-active:hover{color:var(--text-inverse)}
.fl-iconbtn{width:44px;height:44px;border-radius:999px;border:1px solid var(--border);background:var(--bg-surface);color:var(--text-secondary);display:grid;place-items:center;cursor:pointer}
.fl-iconbtn:hover{color:var(--text-primary)}
.fl-sun{display:none}.dark .fl-sun{display:block}.dark .fl-moon{display:none}
.fl-ink,.fl-outline{display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:12px;font-weight:600;text-decoration:none;transition:transform .2s var(--spring),box-shadow .2s}
.fl-ink{background:var(--ink);color:var(--text-inverse);box-shadow:var(--shadow-sm)}
.fl-ink:hover{transform:translateY(-1px);box-shadow:var(--shadow-md)}
.fl-outline{border:1px solid var(--border);background:var(--bg-surface);color:var(--text-secondary)}
.fl-outline:hover{color:var(--text-primary);border-color:var(--border-strong)}
.fl-panel{max-width:1264px;margin:0 auto;border-radius:var(--radius-hero);background:var(--hero);color:var(--text-on-hero);border:1px solid var(--fl-hero-edge);overflow:hidden;
  background-image:radial-gradient(rgba(255,255,255,.06) 1px,transparent 1px);background-size:28px 28px}
.fl-hero-in{padding:88px 56px 72px;display:flex;flex-wrap:wrap;gap:64px;align-items:center}
.fl-h1{margin:0 0 24px;font-size:clamp(44px,6vw,72px);line-height:1;letter-spacing:-.045em;font-weight:600}
.fl-pill-link{display:inline-flex;align-items:center;gap:10px;max-width:100%;padding:6px 14px 6px 6px;border-radius:999px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:rgba(246,244,240,.78);font-size:13px;text-decoration:none;margin-bottom:28px}
.fl-light-btn,.fl-ghost-btn{display:inline-flex;align-items:center;gap:10px;padding:16px 26px;border-radius:16px;font-size:16px;text-decoration:none;transition:transform .2s var(--spring)}
.fl-light-btn{background:var(--text-on-hero);color:#141416;font-weight:600}
.fl-light-btn:hover{transform:translateY(-1px)}
.fl-ghost-btn{border:1px solid rgba(255,255,255,.16);color:var(--text-on-hero)}
.fl-ghost-btn:hover{border-color:rgba(255,255,255,.32)}
.fl-float{position:absolute;background:var(--text-on-hero);color:#141416;border-radius:18px;padding:14px 16px;box-shadow:0 22px 50px rgba(0,0,0,.45)}
.fl-sources{border-top:1px solid rgba(255,255,255,.08);padding:24px 56px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px 32px}
.fl-badge{flex-shrink:0;font-size:11px;font-weight:600;padding:3px 10px;border-radius:999px}
.fl-hairgrid{display:flex;flex-wrap:wrap;gap:1px;background:var(--border);border:1px solid var(--border);border-radius:24px;overflow:hidden}
.fl-wrap{max-width:1200px;margin:0 auto;padding:clamp(72px,9vw,112px) 32px}
.fl-band{background:var(--fl-band);border-top:1px solid var(--border)}
.fl-split{display:flex;flex-wrap:wrap;gap:64px;align-items:center}
.fl-eyebrow{font-family:var(--font-mono),monospace;font-size:12px;letter-spacing:.12em;margin-bottom:14px}
.fl-h2{font-size:clamp(36px,4.4vw,52px);line-height:1.05;letter-spacing:-.04em;font-weight:600}
.fl-h3{font-size:22px;font-weight:600;letter-spacing:-.025em}
.fl-lead{font-size:17px;line-height:1.65;color:var(--text-secondary)}
.fl-body{font-size:15px;line-height:1.6;color:var(--text-secondary)}
.fl-row{display:flex;flex-wrap:wrap;gap:20px}
.fl-card{background:var(--bg-surface);border:1px solid var(--border);border-radius:24px;box-shadow:var(--shadow-sm)}
.fl-tile{flex:1 1 340px;min-width:0;padding:32px;display:flex;flex-direction:column;gap:12px}
.fl-tile-wide{flex:2 1 560px}
.fl-icon{width:44px;height:44px;border-radius:12px;background:var(--bg-surface-2);display:grid;place-items:center;color:var(--text-primary)}
.fl-minirow{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;background:var(--bg-surface-2);font-size:13px}
.fl-bar{height:8px;border-radius:99px;background:var(--track);margin-bottom:12px;overflow:hidden}
.fl-bar>div{height:100%;border-radius:99px}
.fl-bar-lg{height:10px}
.fl-chip{display:inline-block;padding:8px 12px;border-radius:999px;border:1px solid var(--border);background:var(--bg-surface-2);font-size:13px;color:var(--text-secondary)}
.fl-swatch{width:10px;height:10px;border-radius:3px}
.fl-chart{display:flex;align-items:flex-end;gap:10px;height:220px;border-bottom:1px solid var(--border)}
.fl-chart-col{flex:1;height:100%;display:flex;align-items:flex-end;justify-content:center}
.fl-chart-col>div{width:100%;max-width:48px;border-radius:8px 8px 3px 3px}
.fl-foot{color:var(--text-secondary);text-decoration:none}.fl-foot:hover{color:var(--text-primary)}
.fl-card.fl-tile{transition:transform .5s var(--ease-out),box-shadow .5s var(--ease-out),border-color .5s}
.fl-card.fl-tile:hover{transform:translateY(-4px);box-shadow:var(--shadow-lg);border-color:var(--border-strong)}
.fl-h1 div,.fl-h2 div{will-change:transform}
@media (prefers-reduced-motion:reduce){.fl *{transition:none!important}}
@media (max-width:767px){.fl-hide-sm{display:none!important}.fl-nav{padding:12px 16px}.fl-hero-in{padding:56px 24px 48px;gap:40px}.fl-sources{padding:20px 24px}.fl-wrap{padding-left:20px;padding-right:20px}.fl-tile{padding:24px}}
`;

export default function FinTrackLanding() {
  const root = useRef<HTMLDivElement>(null);
  useLandingMotion(root);
  return (
    <div ref={root} className="fl">
      <style>{CSS}</style>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      <Nav />
      <main>
        <Hero />
        <Stats />
        <WhatsNew />
        <Copilot />
        <Forecast />
        <Privacy />
        <Closing />
      </main>
      <Footer />
    </div>
  );
}
