import { useEffect, useState } from 'react';
import { LogOut, Share2 } from 'lucide-react';
import { connectGoogle, googleEnabled } from '../api/auth.js';
import { getLocations } from '../api/locations.js';
import { getPlants } from '../api/plants.js';
import { deleteShare, getSharesCreated, getSharesReceived, roles, ShareType, updateShare } from '../api/shares.js';
import { getProfile, updatePassword, updateProfile } from '../api/user.js';
import { canShare, isAlive } from '../lib/care.js';
import { formatDay } from '../lib/dates.js';
import { useAction, useLoad } from '../lib/useLoad.js';
import { navigate } from '../router.js';
import { ShareDialog } from '../components/ShareDialog.jsx';
import { ErrorNote, Field, GoogleMark, Link, Loaded, PageHead, useToast } from '../components/ui.jsx';

const Tabs = ({ current }) => (
  <nav className="tabs" aria-label="Account">
    <Link to="/settings" aria-current={current === 'account' ? 'page' : undefined}>Your details</Link>
    <Link to="/settings/sharing" aria-current={current === 'sharing' ? 'page' : undefined}>Sharing</Link>
  </nav>
);

const googleMessages = {
  connected: 'Google is connected',
  cancelled: 'Google was not connected',
  taken: 'That Google account already belongs to another Planty account',
  failed: "Google didn't confirm it. Try again."
};

function Details({ profile, onSaved }) {
  const [form, setForm] = useState({ userName: profile.userName, email: profile.email });
  const toast = useToast();
  const { run, busy, error } = useAction(async () => { onSaved(await updateProfile(form)); toast('Changes saved'); });
  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); run(); }}>
      <Field label="Name" hint="People you share plants with see this.">{(p) => <input {...p} required maxLength={100} autoComplete="name" value={form.userName} onChange={(e) => setForm({ ...form, userName: e.target.value })} />}</Field>
      <Field label="Email address">{(p) => <input {...p} type="email" required maxLength={200} autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />}</Field>
      <ErrorNote>{error}</ErrorNote>
      <button className="button primary" disabled={busy}>Save changes</button>
    </form>
  );
}

function Password({ hasPassword, onSaved }) {
  const empty = { currentPassword: '', newPassword: '' };
  const [form, setForm] = useState(empty);
  const toast = useToast();
  const { run, busy, error } = useAction(async () => { await updatePassword(form); setForm(empty); onSaved(); toast(hasPassword ? 'Password changed' : 'Password set'); });
  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); run(); }}>
      {hasPassword && <Field label="Current password">{(p) => <input {...p} type="password" required autoComplete="current-password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />}</Field>}
      <Field label="New password" hint="At least 8 characters.">{(p) => <input {...p} type="password" required minLength={8} autoComplete="new-password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />}</Field>
      <ErrorNote>{error}</ErrorNote>
      <button className="button" disabled={busy}>{hasPassword ? 'Change password' : 'Set password'}</button>
    </form>
  );
}

export function SettingsPage({ logout }) {
  const state = useLoad(getProfile);
  const [google, setGoogle] = useState(false);
  const toast = useToast();
  const connect = useAction(async () => { window.location.assign((await connectGoogle()).url); });

  useEffect(() => {
    googleEnabled().then(setGoogle);
    const result = new URLSearchParams(window.location.search).get('google');
    if (result) { toast(googleMessages[result] ?? googleMessages.failed); navigate('/settings', { replace: true }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <PageHead title="Account"><button className="button" onClick={logout}><LogOut aria-hidden="true" />Log out</button></PageHead>
      <Tabs current="account" />
      <Loaded state={state}>{(profile) => (
        <div className="settings">
          <section><h2>Your details</h2><Details profile={profile} onSaved={state.setData} /></section>
          {google && (
            <section>
              <h2>Google</h2>
              <div>
                {profile.googleConnected ? <p>You can log in with Google.</p> : <>
                  <p className="muted">Log in without a password. Your Google address can be a different one.</p>
                  <button className="button google" disabled={connect.busy} onClick={connect.run}><GoogleMark />Connect Google</button>
                </>}
                <ErrorNote>{connect.error}</ErrorNote>
              </div>
            </section>
          )}
          <section><h2>Password</h2><Password key={String(profile.hasPassword)} hasPassword={profile.hasPassword} onSaved={state.reload} /></section>
        </div>
      )}</Loaded>
    </>
  );
}

const subject = (share) => (share.shareType === ShareType.Plant ? share.plantName : share.shareType === ShareType.Location ? share.locationName : 'All plants');

export function SharingPage() {
  const state = useLoad(() => Promise.all([getSharesCreated(), getSharesReceived(), getPlants(), getLocations()])
    .then(([created, received, plants, locations]) => ({ created, received, plants: plants.filter((p) => canShare(p) && isAlive(p)), locations: locations.filter(canShare) })));
  const [adding, setAdding] = useState(false);
  const toast = useToast();
  const change = useAction(async (share, role) => { await updateShare(share.id, role); await state.reload(); toast(`${share.sharedWithUser.userName} is now ${roles[role].name.toLowerCase()}`); });
  const stop = useAction(async (share) => {
    if (!window.confirm(`Stop sharing ${subject(share)} with ${share.sharedWithUser.userName}?`)) return;
    await deleteShare(share.id);
    await state.reload();
    toast('Sharing stopped');
  });

  return (
    <>
      <PageHead title="Account"><button className="button primary" onClick={() => setAdding(true)}><Share2 aria-hidden="true" />Share plants</button></PageHead>
      <Tabs current="sharing" />
      <ErrorNote>{change.error || stop.error}</ErrorNote>
      <Loaded state={state}>{({ created, received, plants, locations }) => (
        <>
          <section>
            <h2>Shared by you</h2>
            {created.length ? (
              <table className="rows">
                <thead><tr><th>What</th><th>With</th><th>Can</th><th><span className="visually-hidden">Stop</span></th></tr></thead>
                <tbody>{created.map((s) => (
                  <tr key={s.id}>
                    <th scope="row">{subject(s)}</th>
                    <td>{s.sharedWithUser.userName}<span className="muted">{s.sharedWithUser.email}</span></td>
                    <td><select aria-label={`What ${s.sharedWithUser.userName} can do`} value={s.role} disabled={change.busy} onChange={(e) => change.run(s, Number(e.target.value))}>{roles.map((r) => <option key={r.value} value={r.value}>{r.name}</option>)}</select></td>
                    <td><button className="button quiet" disabled={stop.busy} onClick={() => stop.run(s)}>Stop sharing</button></td>
                  </tr>
                ))}</tbody>
              </table>
            ) : <p className="muted">Nothing yet. Share your plants with someone at home, or with whoever waters them while you're away.</p>}
          </section>
          <section>
            <h2>Shared with you</h2>
            {received.length ? (
              <table className="rows">
                <thead><tr><th>What</th><th>By</th><th>You are</th><th>Since</th></tr></thead>
                <tbody>{received.map((s) => (
                  <tr key={s.id}><th scope="row">{subject(s)}</th><td data-label="By">{s.owner.userName}</td><td data-label="You are">{roles[s.role].name}</td><td data-label="Since">{formatDay(s.createdAt)}</td></tr>
                ))}</tbody>
              </table>
            ) : <p className="muted">When someone shares plants with you, they show up here and between your own.</p>}
          </section>
          {adding && <ShareDialog plants={plants} locations={locations} onClose={() => setAdding(false)} onShared={state.reload} />}
        </>
      )}</Loaded>
    </>
  );
}
