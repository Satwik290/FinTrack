'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { LogOut } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { useDashboardStore } from '@/hooks/useDashboard';
import { useAuth } from '@/hooks/useAuth';
import { Card } from '@/components/dashboard/Card';
import { ProfileForm } from '@/components/settings/ProfileForm';
import { RecordsList } from '@/components/settings/RecordsList';
import { TaxProfileForm } from '@/components/settings/TaxProfileForm';
import { RetirementList } from '@/components/settings/RetirementList';
import { EstateChecklist } from '@/components/settings/EstateChecklist';
import { parseTabParam } from '@/lib/health/profileView';

const TABS = [
  { id: 'profile', label: 'Profile' },
  { id: 'records', label: 'Records' },
  { id: 'tax', label: 'Tax' },
  { id: 'retirement', label: 'Retirement' },
  { id: 'estate', label: 'Estate' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'security', label: 'Security' },
  { id: 'data', label: 'Data & privacy' },
] as const;
type TabId = (typeof TABS)[number]['id'];

function Row({ label, hint, children }: { label: string; hint: string; children: ReactNode }) {
  return (
    <div className="ft-st-row">
      <div className="ft-st-text">
        <p className="ft-st-label">{label}</p>
        <p className="ft-st-hint">{hint}</p>
      </div>
      {children}
    </div>
  );
}

function Switch({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className="ft-st-switch" onClick={onChange} />;
}

function Soon() {
  return <button type="button" className="ft-tx-btn" disabled>Coming soon</button>;
}

export default function SettingsPage() {
  const isDark = useAppStore((s) => s.isDarkMode);
  const toggleDark = useAppStore((s) => s.toggleDarkMode);
  const user = useAppStore((s) => s.user);
  const masked = useDashboardStore((s) => s.isMasked);
  const toggleMask = useDashboardStore((s) => s.togglePrivacyMode);
  const { logout } = useAuth();

  const [tab, setTab] = useState<TabId>('profile');
  // Insights links here with ?tab=profile or ?tab=records; read it once on arrival.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- URL is only readable after hydration
  useEffect(() => setTab(parseTabParam(new URLSearchParams(window.location.search).get('tab'))), []);
  // ponytail: local only, not saved to the account yet; persist when the server has a preferences endpoint.
  const [budgetAlerts, setBudgetAlerts] = useState(true);

  const email = user?.email ?? '';
  const name = email.split('@')[0] || 'Your account';

  return (
    <div className="ft-st-wrap">
      <div className="ft-tx-head">
        <h1 className="ft-greet">Settings, <em>your way.</em></h1>
        <p className="ft-tx-sub">Look, alerts, security and privacy for {email || 'your account'}.</p>
      </div>

      <div className="ft-tx-chips" role="tablist" aria-label="Settings sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`st-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls="st-panel"
            className={`ft-tx-chip${tab === t.id ? ' is-on' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Card className="ft-st-card">
        <div id="st-panel" role="tabpanel" aria-labelledby={`st-tab-${tab}`}>
          {tab === 'profile' && (
            <>
              <div className="ft-st-who">
                <span className="ft-st-avatar" aria-hidden>{name.slice(0, 2).toUpperCase()}</span>
                <div>
                  <p className="ft-st-name">{name}</p>
                  <p className="ft-st-hint">{email || 'Not signed in'}</p>
                </div>
              </div>
              <Row label="Sign out" hint="Log out of this device.">
                <button type="button" className="ft-tx-btn is-danger" onClick={logout}><LogOut size={15} /> Sign out</button>
              </Row>
              <ProfileForm />
            </>
          )}

          {tab === 'records' && <RecordsList />}
          {tab === 'tax' && <TaxProfileForm />}
          {tab === 'retirement' && <RetirementList />}
          {tab === 'estate' && <EstateChecklist />}

          {tab === 'appearance' && (
            <Row label="Dark mode" hint="Switch between the light and dark theme.">
              <Switch on={isDark} onChange={toggleDark} label="Dark mode" />
            </Row>
          )}

          {tab === 'notifications' && (
            <Row label="Budget alerts" hint="Tell me when a category reaches 50%, 80% and 100% of its limit.">
              <Switch on={budgetAlerts} onChange={() => setBudgetAlerts((v) => !v)} label="Budget alerts" />
            </Row>
          )}

          {tab === 'security' && (
            <>
              <Row label="Two-factor sign-in" hint="Add a second step when you sign in.">
                <Soon />
              </Row>
              <Row label="Change password" hint="Update the password for this account.">
                <Soon />
              </Row>
            </>
          )}

          {tab === 'data' && (
            <>
              <Row label="Hide amounts" hint="Show •••• instead of money across the app. Handy in public.">
                <Switch on={masked} onChange={toggleMask} label="Hide amounts" />
              </Row>
              <Row label="Connected accounts" hint="Link a bank to bring in payments automatically.">
                <Soon />
              </Row>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
