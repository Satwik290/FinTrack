'use client';
import { useEffect, useId, useState } from 'react';
import { useForm, type UseFormRegisterReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { nameSchema } from '@/lib/authSchema';
import { GoogleButton } from '@/components/GoogleButton';
import { useAuth } from '@/hooks/useAuth';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password'),
  code: z.string().trim().optional(),
});
const signupSchema = z.object({
  firstName: nameSchema,
  lastName: nameSchema,
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Use 8 or more characters'),
});
type LoginForm = z.infer<typeof loginSchema>;
type SignupForm = z.infer<typeof signupSchema>;

/* Illustrative stage data, random per visit. Never real user data. */
const BUDGET = 1800; // ponytail: fixed sample budget, it is only decoration
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const ITEMS = ['Groceries', 'Coffee', 'Metro card', 'Rent share', 'Phone plan', 'Gym', 'Books', 'Takeaway', 'Pharmacy', 'Cinema', 'Fuel', 'Streaming'];
const GREETINGS = ['Welcome back.', 'Good to see you.', 'Pick up where you left off.'];
const TAGLINES = ['Know what is left before you spend it.', 'Small purchases add up. Now you can see them.', 'One calm place for every payment.'];

function makeSample() {
  const lines = [...ITEMS].sort(() => Math.random() - 0.5).slice(0, 6)
    .map((name) => ({ name, amt: 5 + Math.random() * 95 }));
  const spent = lines.reduce((s, l) => s + l.amt, 0) + 400 + Math.floor(Math.random() * 300);
  return { greeting: pick(GREETINGS), tagline: pick(TAGLINES), lines, left: BUDGET - spent };
}
type Sample = ReturnType<typeof makeSample>;
const n2 = (x: number) => Math.max(x, 0).toFixed(2);
const css = (o: Record<string, string | number>) => o as React.CSSProperties;

/* Odometer: every digit is a column of 0-9-0-9 that rolls to its value, staggered. */
function Odo({ v }: { v: number }) {
  const [go, setGo] = useState(false);
  useEffect(() => { const t = setTimeout(() => setGo(true), 350); return () => clearTimeout(t); }, []);
  return (
    <div className="au-odo" role="img" aria-label={`${n2(v)} left to spend`}>
      {n2(v).split('').map((c, i) => c === '.'
        ? <span key={i} className="au-dot">.</span>
        : (
          <span key={i} className="au-dig" style={css({ '--i': i, '--d': go ? Number(c) + 10 : 0 })}>
            <span>{Array.from({ length: 20 }, (_, k) => <i key={k}>{k % 10}</i>)}</span>
          </span>
        ))}
    </div>
  );
}

/* One headline word per mask so it rises into place. */
const Words = ({ text }: { text: string }) => (
  <>{text.split(' ').map((w, i) => <span key={w + i}><span className="au-w"><span style={css({ '--i': i })}>{w}</span></span>{' '}</span>)}</>
);

function Field({ label, error, reg, type, ...rest }: {
  label: string; error?: string; reg: UseFormRegisterReturn;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const [show, setShow] = useState(false);
  const isPw = type === 'password';
  return (
    <div className="au-field">
      <input id={id} placeholder=" " type={isPw && show ? 'text' : type} {...rest} {...reg} aria-invalid={!!error} />
      <label htmlFor={id}>{label}</label>
      {isPw && <button type="button" className="au-eye" onClick={() => setShow(!show)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>}
      {error && <p role="alert" className="au-err">{error}</p>}
    </div>
  );
}

const Arrow = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

export default function AuthPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  // Random content is made after mount so server and client HTML match.
  const [s, setS] = useState<Sample | null>(null);
  const [left, setLeft] = useState(0);
  const [evt, setEvt] = useState<{ k: number; name: string; amt: number } | null>(null);
  useEffect(() => {
    const m = makeSample(); setS(m); setLeft(m.left);
    if (new URLSearchParams(window.location.search).get('mode') === 'signup') setMode('signup');
  }, []);
  const { loginMutation, signupMutation, googleMutation } = useAuth();
  const isLogin = mode === 'login';

  // A small purchase lands every few seconds and the odometer rolls. Off for reduced motion.
  useEffect(() => {
    if (!s || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let k = 0;
    const t = setInterval(() => {
      const amt = 3 + Math.random() * 38;
      setLeft((l) => (l - amt < 250 ? s.left : l - amt));
      setEvt({ k: ++k, name: pick(ITEMS), amt });
    }, 4200);
    return () => clearInterval(t);
  }, [s]);

  const loginForm = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });
  const signupForm = useForm<SignupForm>({ resolver: zodResolver(signupSchema) });
  const busy = isLogin ? loginMutation.isPending : signupMutation.isPending;

  const glow = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
  };
  const spentPct = Math.min(100, Math.max(0, ((BUDGET - left) / BUDGET) * 100));
  const reel = s ? [...s.lines, ...s.lines] : [];

  return (
    <div className="au" data-mode={mode}>
      <style>{CSS}</style>

      <section className="au-stage" onPointerMove={glow}>
        <div className="au-aurora" aria-hidden="true" />
        <div className="au-spot" aria-hidden="true" />
        <div className="au-grain" aria-hidden="true" />

        <div className="au-logo">Fin<em>track</em></div>

        <div className="au-hero">
          <div className="au-lbl">Left to spend this month</div>
          {s && <Odo v={left} />}
          <div className="au-hair" aria-hidden="true"><i style={{ width: `${spentPct}%` }} /></div>
          <div className="au-evt" aria-hidden="true">
            {evt && <span key={evt.k}><b>−{n2(evt.amt)}</b> {evt.name}</span>}
          </div>
        </div>

        <div className="au-foot">
          <p className="au-tag">{s?.tagline ?? ''}</p>
          <div className="au-reel" aria-hidden="true">
            <div>{reel.map((l, i) => <span key={i}>{l.name} <b>{n2(l.amt)}</b></span>)}</div>
          </div>
        </div>
      </section>

      <main className="au-sheet">
        <div className="au-col" key={mode}>
          <div className="au-seg" role="group" aria-label="Choose log in or sign up">
            <i aria-hidden="true" />
            <button type="button" aria-pressed={isLogin} onClick={() => setMode('login')}>Log in</button>
            <button type="button" aria-pressed={!isLogin} onClick={() => setMode('signup')}>Sign up</button>
          </div>

          <div>
            <h1><Words text={isLogin ? (s?.greeting ?? 'Welcome back.') : 'Start your first month.'} /></h1>
            <p className="au-sub">
              {isLogin ? 'Log in to see where your money went and what is left.' : 'Free to start. No card needed.'}
            </p>
          </div>


          <GoogleButton onCredential={googleMutation.mutate} />

          {isLogin ? (
            <form className="au-form" noValidate
              onSubmit={loginForm.handleSubmit((d) => loginMutation.mutate(d))}>
              <Field label="Email" type="email" autoComplete="email"
                reg={loginForm.register('email')} error={loginForm.formState.errors.email?.message} />
              <Field label="Password" type="password" autoComplete="current-password"
                reg={loginForm.register('password')} error={loginForm.formState.errors.password?.message} />
              <Link href="/auth/reset" className="au-forgot">Forgot password?</Link>
              {loginMutation.data?.otpRequired && (
                <Field label="Code from your authenticator app" autoComplete="one-time-code" autoFocus
                  reg={loginForm.register('code')} />
              )}
              <button type="submit" className="au-primary" disabled={busy}>
                <span>{busy ? 'Logging in…' : 'Log in'}</span><Arrow />
              </button>
            </form>
          ) : (
            <form className="au-form" noValidate
              onSubmit={signupForm.handleSubmit((d) =>
                // name fields are collected but the API stores email and password only for now
                signupMutation.mutate({ email: d.email, password: d.password }, { onSuccess: () => setMode('login') }))}>
              <div className="au-names">
                <Field label="First name" autoComplete="given-name"
                  reg={signupForm.register('firstName')} error={signupForm.formState.errors.firstName?.message} />
                <Field label="Last name" autoComplete="family-name"
                  reg={signupForm.register('lastName')} error={signupForm.formState.errors.lastName?.message} />
              </div>
              <Field label="Email" type="email" autoComplete="email"
                reg={signupForm.register('email')} error={signupForm.formState.errors.email?.message} />
              <Field label="Password" type="password" autoComplete="new-password"
                reg={signupForm.register('password')} error={signupForm.formState.errors.password?.message} />
              <button type="submit" className="au-primary" disabled={busy}>
                <span>{busy ? 'Creating account…' : 'Create account'}</span><Arrow />
              </button>
              <p className="au-legal">By creating an account you agree to the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</p>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

const GRAIN = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

const CSS = `
.au{--mx:30%;--my:30%;min-height:100vh;min-height:100dvh;display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);background:var(--hero);color:var(--text-primary);font-family:var(--font-sans),system-ui,sans-serif}

/* stage */
.au-stage{--pad:56px;position:relative;overflow:hidden;color:var(--text-on-hero);padding:40px var(--pad);display:flex;flex-direction:column;justify-content:space-between;gap:32px;min-width:0}
.au-aurora{position:absolute;inset:-30%;background:conic-gradient(from 0deg at 50% 50%,#0B0A12,rgba(18,194,164,.55),#0B0A12 35%,rgba(255,138,76,.5) 60%,#0B0A12 80%);filter:blur(90px);opacity:.75;animation:au-spin 40s linear infinite}
.au-spot{position:absolute;inset:0;background:radial-gradient(420px circle at var(--mx) var(--my),rgba(255,255,255,.11),transparent 65%)}
.au-grain{position:absolute;inset:0;background-image:${GRAIN};opacity:.16;mix-blend-mode:overlay;pointer-events:none}
.au-stage>*:not(.au-aurora):not(.au-spot):not(.au-grain){position:relative}
.au-logo{font-size:20px;font-weight:600;letter-spacing:-.02em}
.au-logo em{font-family:var(--font-serif),Georgia,serif;font-style:italic;font-weight:400;font-size:24px}
.au-lbl{font-size:14px;color:var(--warm-hi);opacity:.9;margin-bottom:6px}
.au-odo{display:flex;align-items:flex-end;font-family:var(--font-serif),Georgia,serif;font-size:clamp(84px,12.5vw,196px);line-height:1;letter-spacing:-.03em;--u:1.08em}
.au-dig{display:inline-flex;justify-content:center;width:.44em;height:var(--u);overflow-x:visible;overflow-y:clip}
.au-dig>span{display:flex;flex-direction:column;transform:translateY(calc(var(--d)*var(--u)*-1));transition:transform 2.1s cubic-bezier(.16,1,.3,1) calc(var(--i)*90ms)}
.au-dig i{display:block;height:var(--u);line-height:var(--u);font-style:normal}
.au-dot{height:var(--u);line-height:var(--u);padding:0 .02em;color:var(--accent-ember)}
.au-hair{height:2px;margin-top:22px;background:rgba(255,255,255,.14);border-radius:2px;overflow:hidden}
.au-hair i{display:block;height:100%;background:linear-gradient(90deg,var(--accent-teal),var(--accent-ember));transition:width 2s cubic-bezier(.16,1,.3,1)}
.au-evt{height:28px;margin-top:14px;font-size:14px;color:rgba(255,255,255,.75)}
.au-evt span{display:inline-block;animation:au-evt 4.2s var(--ease-out) both}
.au-evt b{color:var(--accent-ember);font-weight:600;font-variant-numeric:tabular-nums;margin-right:6px}
.au-tag{margin:0 0 22px;max-width:30ch;min-height:2.4em;font-family:var(--font-serif),Georgia,serif;font-size:28px;line-height:1.2;color:var(--warm-hi)}
.au-reel{overflow:hidden;border-top:1px solid rgba(255,255,255,.14);padding-top:14px;-webkit-mask:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent);mask:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)}
.au-reel>div{display:flex;width:max-content;animation:au-reel 38s linear infinite}
.au-reel span{font-size:13px;white-space:nowrap;color:rgba(255,255,255,.6);padding-right:34px}
.au-reel span::after{content:"";display:inline-block;width:5px;height:5px;margin-left:34px;border-radius:50%;background:var(--accent-teal);vertical-align:middle;opacity:.7}
.au-reel b{font-weight:600;color:#fff;margin-left:6px;font-variant-numeric:tabular-nums}

/* sheet */
.au-sheet{position:relative;z-index:1;margin-left:-36px;background:var(--bg-base);border-radius:36px 0 0 36px;padding:48px 56px 48px 72px;display:flex;align-items:center;min-width:0;animation:au-sheet .9s var(--ease-out) backwards}
.au-col{width:100%;max-width:400px;margin:0 auto;display:flex;flex-direction:column;gap:24px}
.au-col>:not(h1){animation:au-rise .7s var(--ease-out) backwards}
.au-col>:nth-child(2){animation-delay:.08s}.au-col>:nth-child(3){animation-delay:.16s}.au-col>:nth-child(4){animation-delay:.22s}.au-col>:nth-child(5){animation-delay:.28s}
.au h1{margin:0 0 10px;font-family:var(--font-serif),Georgia,serif;font-weight:400;font-size:clamp(44px,4.6vw,64px);line-height:1;letter-spacing:-.02em}
.au-w{display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.12em}
.au-w>span{display:inline-block;animation:au-word .9s var(--ease-out) backwards;animation-delay:calc(.15s + var(--i)*.08s)}
.au-sub{margin:0;font-size:15px;line-height:1.5;color:var(--text-secondary)}

.au-seg{position:relative;display:grid;grid-template-columns:1fr 1fr;padding:4px;border-radius:99px;background:var(--track);align-self:flex-start;width:230px}
.au-seg i{position:absolute;top:4px;bottom:4px;left:4px;width:calc(50% - 4px);border-radius:99px;background:var(--bg-surface);box-shadow:0 2px 8px rgba(20,20,22,.12);transition:transform .45s var(--spring)}
.au[data-mode=signup] .au-seg i{transform:translateX(100%)}
.au-seg button{position:relative;height:38px;border:0;background:none;border-radius:99px;font:600 14px var(--font-sans),system-ui,sans-serif;color:var(--text-secondary);cursor:pointer;transition:color .25s}
.au-seg button[aria-pressed=true]{color:var(--ink)}


.au-form{display:flex;flex-direction:column;gap:20px}
.au-names{display:flex;gap:16px}.au-names>*{flex:1;min-width:0}
.au-field{position:relative}
.au-field input{width:100%;box-sizing:border-box;height:58px;padding:22px 0 6px;background:transparent;border:0;border-bottom:1.5px solid var(--border-strong);border-radius:0;font:400 17px var(--font-sans),system-ui,sans-serif;color:var(--text-primary);outline:none}
.au-field label{position:absolute;left:0;top:19px;font-size:16px;color:var(--text-muted);pointer-events:none;transform-origin:left top;transition:transform .3s var(--ease-out),color .3s}
.au-field input:focus+label,.au-field input:not(:placeholder-shown)+label{transform:translateY(-15px) scale(.76)}
.au-field input:focus+label{color:var(--ink)}
.au-field::after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;background:linear-gradient(90deg,var(--accent-teal),var(--accent-ember));transform:scaleX(0);transform-origin:left;transition:transform .5s var(--ease-out)}
.au-field:focus-within::after{transform:scaleX(1)}
.au-field input[aria-invalid=true]{border-bottom-color:var(--danger)}
.au-field input:-webkit-autofill{-webkit-text-fill-color:var(--text-primary);transition:background-color 99999s}
.au-eye{position:absolute;right:0;top:20px;border:0;background:none;padding:4px 0;font:600 13px var(--font-sans),system-ui,sans-serif;color:var(--text-secondary);cursor:pointer}
.au-eye:hover{color:var(--ink)}
.au-forgot{align-self:flex-end;margin-top:-10px;font-size:13px;color:var(--text-secondary)}
.au-legal{margin:0;font-size:12px;text-align:center;color:var(--text-muted)}
.au-legal a{color:var(--text-primary)}
.au-err{margin:6px 0 0;font-size:12px;color:var(--danger-text)}

.au-primary{position:relative;overflow:hidden;height:60px;margin-top:6px;display:flex;align-items:center;justify-content:space-between;padding:0 10px 0 28px;background:var(--ink);color:var(--text-inverse);border:0;border-radius:99px;font:600 16px var(--font-sans),system-ui,sans-serif;cursor:pointer;box-shadow:0 14px 30px rgba(20,20,22,.2);transition:color .35s,transform .3s var(--spring)}
.au-primary::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,var(--accent-teal),var(--accent-ember));transform:translateX(-101%);transition:transform .6s var(--ease-out)}
.au-primary>*{position:relative}
.au-primary svg{width:40px;height:40px;padding:11px;box-sizing:border-box;border-radius:50%;background:color-mix(in srgb,currentColor 14%,transparent);transition:transform .45s var(--spring),background .3s}
.au-primary:hover::before{transform:none}
.au-primary:hover{color:#141416}
.au-primary:hover svg{transform:translateX(-2px) rotate(-45deg);background:rgba(11,10,18,.12)}
.au-primary:active{transform:scale(.985)}
.au-primary:disabled{opacity:.6;cursor:not-allowed}
.au-primary:focus-visible,.au-seg button:focus-visible,.au-eye:focus-visible{outline:2px solid var(--info);outline-offset:3px}

@keyframes au-spin{to{transform:rotate(360deg)}}
@keyframes au-reel{to{transform:translateX(-50%)}}
@keyframes au-evt{0%{opacity:0;transform:translateY(10px)}12%,80%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-6px)}}
@keyframes au-word{from{transform:translateY(110%)}}
@keyframes au-rise{from{opacity:0;transform:translateY(16px)}}
@keyframes au-sheet{from{transform:translateX(60px);opacity:0}}

@media (max-width:859px){
  .au{grid-template-columns:minmax(0,1fr);grid-template-rows:auto 1fr}
  .au-stage{--pad:clamp(20px,6vw,40px);padding:max(20px,env(safe-area-inset-top)) var(--pad) 56px;gap:clamp(14px,4vw,28px)}
  .au-odo{font-size:clamp(64px,20vw,132px)}
  .au-hair{margin-top:clamp(12px,3vw,20px)}
  .au-evt{margin-top:10px;height:24px}
  .au-tag,.au-reel{display:none}
  .au-sheet{margin:-32px 0 0;border-radius:32px 32px 0 0;padding:28px var(--pad,22px) max(40px,env(safe-area-inset-bottom));align-items:flex-start;animation-name:au-sheet-up}
  .au-col{gap:22px}
  .au h1{font-size:clamp(36px,10.5vw,52px)}
}
@media (max-width:859px) and (min-width:600px){
  .au-sheet{padding-top:36px}
  .au-col{max-width:460px}
}
@media (max-width:380px){
  .au-seg{width:100%}
  .au-names{gap:12px}
  .au-primary{height:56px;padding-left:22px}
}
@media (min-width:860px) and (max-height:640px){
  .au-stage,.au-sheet{padding-top:28px;padding-bottom:28px}
  .au-tag{display:none}
}
@media (min-width:860px) and (max-width:1100px){
  .au-stage{padding-left:40px;padding-right:56px}
  .au-sheet{padding-left:40px;padding-right:40px}
}
@keyframes au-sheet-up{from{transform:translateY(40px);opacity:0}}
@media (prefers-reduced-motion:reduce){
  .au *,.au *::before{animation:none!important}
  .au-dig>span,.au-hair i,.au-seg i,.au-field label,.au-field::after{transition:none!important}
}
`;
