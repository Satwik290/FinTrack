import Link from 'next/link';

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
      </footer>
    </div>
  );
}
