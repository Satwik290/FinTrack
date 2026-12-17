import Link from 'next/link';

export function Logo() {
  return (
    <Link href="/dashboard" className="ft-logo" aria-label="FinTrack home">
      Fin<em>track</em>
    </Link>
  );
}
