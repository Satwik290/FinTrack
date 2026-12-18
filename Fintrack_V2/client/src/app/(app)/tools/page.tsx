'use client';
import Link from 'next/link';
import { CALCULATORS } from '@/lib/calculators';

export default function ToolsPage() {
  return (
    <main style={{ padding: '24px 16px', maxWidth: 960, margin: '0 auto' }}>
      <h1 style={{ fontSize: 24, fontWeight: 600, marginBottom: 4 }}>Calculators</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: 20 }}>Inputs start from your own data where we have it.</p>
      <ul style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', listStyle: 'none', padding: 0 }}>
        {CALCULATORS.map((c) => (
          <li key={c.slug}>
            <Link href={`/tools/${c.slug}`} className="ft-card" style={{ display: 'block', padding: 16, textDecoration: 'none', color: 'inherit', height: '100%' }}>
              <strong>{c.title}</strong>
              <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 6 }}>{c.shortDescription}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
