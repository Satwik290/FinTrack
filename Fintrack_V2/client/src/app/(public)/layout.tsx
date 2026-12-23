import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = { metadataBase: new URL(SITE_URL) };

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="ft-pub">
      <header className="ft-pub-header">
        <Link href="/" className="ft-logo">Fin<em>track</em></Link>
        <nav className="ft-pub-nav">
          <Link href="/calculators">Calculators</Link>
          <Link href="/auth">Sign in</Link>
        </nav>
      </header>
      <main className="ft-pub-main">{children}</main>
      <footer className="ft-pub-footer">
        <span>Estimates only, not financial advice.</span>
        <Link href="/calculators">All calculators</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
      </footer>
    </div>
  );
}
