import Link from 'next/link';

export default function NotFound() {
  return (
    <main style={{ minHeight: '100dvh', display: 'grid', placeContent: 'center', justifyItems: 'center', gap: 16, padding: 24, textAlign: 'center' }}>
      <Link href="/" className="ft-logo" style={{ fontSize: 24 }}>Fin<em>track</em></Link>
      <h1>Page not found</h1>
      <p style={{ color: 'var(--text-secondary)' }}>The page you were looking for does not exist or has moved.</p>
      <Link href="/" style={{ padding: '12px 24px', borderRadius: 99, background: 'var(--ink)', color: 'var(--text-inverse)', textDecoration: 'none', fontWeight: 600 }}>Back to Home</Link>
    </main>
  );
}
