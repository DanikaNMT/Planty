import { useEffect, useRef, useState } from 'react';
import { finishGoogle, googleEnabled, GOOGLE_START, login, register } from '../api/auth.js';
import { readDraft } from '../lib/draft.js';
import { plural } from '../lib/dates.js';
import { useAction } from '../lib/useLoad.js';
import { navigate } from '../router.js';
import { Brand, ErrorNote, Field, GoogleMark, Link } from '../components/ui.jsx';

export function AuthPage({ mode, ended, onLogin }) {
  const creating = mode === 'register';
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [google, setGoogle] = useState(false);
  // Set when someone comes back from Google and their address already has a password
  const [confirmEmail, setConfirmEmail] = useState(null);
  const [returning, setReturning] = useState(() => new URLSearchParams(window.location.search).get('google'));
  const started = useRef(false);
  const draft = readDraft();
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const { run, busy, error, setError } = useAction(async () => {
    if (confirmEmail) return onLogin((await finishGoogle(form.password)).token);
    if (creating) await register(form.name, form.email, form.password);
    onLogin((await login(form.email, form.password)).token);
  });

  useEffect(() => {
    document.title = `${creating ? 'Create an account' : 'Log in'} | Planty`;
    googleEnabled().then(setGoogle);
    if (!returning || started.current) return;
    started.current = true;
    navigate(window.location.pathname, { replace: true });
    if (returning === 'failed') setError("Google login didn't work. Try again, or use your email address.");
    if (returning === 'finish') {
      finishGoogle().then((result) => {
        if (result.token) return onLogin(result.token);
        setConfirmEmail(result.email);
        setReturning(null);
      }).catch((e) => { setError(e.message); setReturning(null); });
    } else setReturning(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const password = (hint) => (
    <Field label="Password" hint={hint}>{(p) => (
      <input {...p} type="password" required minLength={creating ? 8 : undefined} value={form.password} onChange={set('password')}
        autoComplete={creating ? 'new-password' : 'current-password'} autoFocus={!!confirmEmail} />
    )}</Field>
  );

  return (
    <div className="auth">
      <header className="auth-bar"><Brand /></header>
      <main>
        {returning === 'finish' ? <p className="loading" role="status">Logging you in</p> : confirmEmail ? (
          <>
            <h1>Is this your account?</h1>
            <p className="muted">There's already a Planty account for {confirmEmail}. Enter its password once, and from then on you can log in with Google.</p>
            <form onSubmit={(e) => { e.preventDefault(); run(); }}>
              {password()}
              <ErrorNote>{error}</ErrorNote>
              <button className="button primary wide" disabled={busy}>Connect Google</button>
            </form>
          </>
        ) : (
          <>
            <h1>{creating ? 'Create your account' : 'Log in'}</h1>
            {ended && <p className="note">You were logged out because it's been a while. Log in to continue.</p>}
            {draft.length > 0 && !ended && <p className="note">Your schedule with {plural(draft.length, 'plant')} is ready. We'll add it once you're in.</p>}
            {google && (
              <>
                <a className="button google wide" href={GOOGLE_START}><GoogleMark />Continue with Google</a>
                <p className="or">or with your email address</p>
              </>
            )}
            <form onSubmit={(e) => { e.preventDefault(); run(); }}>
              {creating && (
                <Field label="Name" hint="People you share plants with see this.">{(p) => (
                  <input {...p} required maxLength={100} autoComplete="name" value={form.name} onChange={set('name')} />
                )}</Field>
              )}
              <Field label="Email address">{(p) => (
                <input {...p} type="email" required maxLength={200} autoComplete="email" value={form.email} onChange={set('email')} />
              )}</Field>
              {password(creating ? 'At least 8 characters.' : undefined)}
              <ErrorNote>{error}</ErrorNote>
              <button className="button primary wide" disabled={busy}>{creating ? 'Create account' : 'Log in'}</button>
            </form>
            <p className="auth-switch">
              {creating ? <>Already have an account? <Link to="/login">Log in</Link></> : <>New here? <Link to="/register">Create an account</Link></>}
            </p>
            <p className="auth-switch"><Link to="/privacy">What Planty stores about you</Link></p>
          </>
        )}
      </main>
    </div>
  );
}
