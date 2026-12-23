'use client';
import { useEffect, useState } from 'react';
import { toDataURL } from 'qrcode';
import api from '@/lib/api';

type Setup = { secret: string; qr: string };

/** Turn the authenticator-app second step on or off. */
export function TwoFactor() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [setup, setSetup] = useState<Setup | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/auth/2fa').then((r) => setEnabled(r.data.data.enabled)).catch(() => setError('Could not load two-factor settings.'));
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const value = String(new FormData(form).get('value'));
    setBusy(true);
    setError('');
    try {
      if (enabled) {
        await api.post('/auth/2fa/disable', { code: value });
        setEnabled(false);
        setCodes(null);
      } else if (setup) {
        const r = await api.post('/auth/2fa/enable', { code: value });
        setCodes(r.data.data.recoveryCodes);
        setEnabled(true);
        setSetup(null);
      } else {
        const r = await api.post('/auth/2fa/setup', { password: value });
        setSetup({ secret: r.data.data.secret, qr: await toDataURL(r.data.data.url, { margin: 1, width: 200 }) });
      }
      form.reset();
    } catch (err) {
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message ?? 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  }

  const askPassword = !enabled && !setup;
  const label = askPassword ? 'Your password' : enabled ? 'App or backup code' : '6-digit code from the app';
  return (
    <div style={{ padding: '18px 0', display: 'grid', gap: 12, borderBottom: '1px solid var(--border)' }}>
      <div>
        <p className="ft-st-label">Two-factor sign-in {enabled ? '· on' : ''}</p>
        <p className="ft-st-hint">A code from an authenticator app, asked for after your password.</p>
      </div>

      {setup && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
          <img src={setup.qr} alt="QR code to scan with your authenticator app" width={200} height={200} style={{ borderRadius: 12 }} />
          <p className="ft-st-hint">Cannot scan it? Type this key into the app: <code style={{ wordBreak: 'break-all' }}>{setup.secret}</code></p>
        </>
      )}

      {codes && (
        <div role="status">
          <p className="ft-st-hint">Save these backup codes now. Each works once if you lose your phone, and they are not shown again.</p>
          <ul style={{ listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(2, max-content)', gap: '4px 24px', fontFamily: 'var(--font-mono), monospace', marginTop: 8 }}>
            {codes.map((c) => <li key={c}>{c}</li>)}
          </ul>
        </div>
      )}

      {enabled !== null && (
        <form onSubmit={submit} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'end' }}>
          <div className="ft-tx-field">
            <label htmlFor="tf-value">{label}</label>
            <input key={label} id="tf-value" name="value" required type={askPassword ? 'password' : 'text'} autoComplete={askPassword ? 'current-password' : 'one-time-code'} />
          </div>
          <button type="submit" className={`ft-tx-btn ${enabled ? 'is-danger' : 'is-primary'}`} disabled={busy}>
            {enabled ? 'Turn off' : setup ? 'Turn on' : 'Set up'}
          </button>
        </form>
      )}
      {error && <p role="alert" style={{ color: 'var(--danger-text)', fontSize: 14 }}>{error}</p>}
    </div>
  );
}
