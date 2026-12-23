'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';

const control = { height: 52, borderRadius: 99, fontSize: 16, padding: '0 20px' } as const;

/* One page for both steps: the emailed link carries #token=…, which never reaches server logs. */
export default function ResetPage() {
  const [token, setToken] = useState<string | null>(null);
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState('');

  useEffect(() => { setToken(new URLSearchParams(window.location.hash.slice(1)).get('token')); }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = String(new FormData(e.currentTarget).get('value'));
    setState('busy');
    setError('');
    try {
      if (token) await api.post('/auth/reset-password', { token, password: value });
      else await api.post('/auth/forgot-password', { email: value });
      setState('done');
    } catch {
      setState('idle');
      setError(token ? 'That did not work. The link may have expired, so ask for a new one.' : 'Could not send the link. Check the email and try again.');
    }
  }

  const label = token ? 'New password' : 'Email';
  return (
    <main style={{ minHeight: '100dvh', display: 'grid', placeContent: 'center', gap: 16, padding: 24, width: '100%', maxWidth: 420, margin: '0 auto' }}>
      <Link href="/" className="ft-logo" style={{ fontSize: 24 }}>Fin<em>track</em></Link>
      <h1>{token ? 'Set a new password' : 'Forgot password'}</h1>
      {state === 'done' ? (
        <p role="status">{token ? 'Your password is changed.' : 'If that email has an account, a reset link is on its way. It works for 30 minutes.'}</p>
      ) : (
        <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
          <label htmlFor="value" style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{label}</label>
          <input key={label} id="value" name="value" required
            type={token ? 'password' : 'email'} autoComplete={token ? 'new-password' : 'email'}
            minLength={token ? 8 : undefined} maxLength={token ? 72 : undefined}
            style={{ ...control, border: '1.5px solid var(--border-strong)', background: 'var(--bg-surface)', color: 'var(--text-primary)' }} />
          <button type="submit" disabled={state === 'busy'} style={{ ...control, border: 0, fontWeight: 600, cursor: 'pointer', background: 'var(--ink)', color: 'var(--text-inverse)' }}>
            {token ? 'Save password' : 'Send reset link'}
          </button>
          {error && <p role="alert" style={{ color: 'var(--danger-text)', fontSize: 14 }}>{error}</p>}
        </form>
      )}
      <Link href="/auth" style={{ color: 'var(--text-primary)' }}>Back to Log in</Link>
    </main>
  );
}
