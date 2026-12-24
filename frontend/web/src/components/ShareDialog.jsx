import { useState } from 'react';
import { createShare, roles, ShareType } from '../api/shares.js';
import { useAction } from '../lib/useLoad.js';
import { Dialog, ErrorNote, Field, useToast } from './ui.jsx';

/** Share one thing (`item`), or let the person choose from `plants` and `locations`. */
export function ShareDialog({ item, plants = [], locations = [], onClose, onShared }) {
  const [what, setWhat] = useState(item ? `${item.type}:${item.id}` : `${ShareType.Collection}:`);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState(1);
  const toast = useToast();
  const { run, busy, error } = useAction(async () => {
    const [type, id] = what.split(':');
    await createShare({
      shareType: Number(type),
      plantId: Number(type) === ShareType.Plant ? id : null,
      locationId: Number(type) === ShareType.Location ? id : null,
      sharedWithUserEmail: email.trim(),
      role
    });
    toast(`Shared with ${email.trim()}`);
    onShared?.();
    onClose();
  });

  return (
    <Dialog title={item ? `Share ${item.name}` : 'Share plants'} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); run(); }}>
        {!item && (
          <Field label="What to share">{(p) => (
            <select {...p} value={what} onChange={(e) => setWhat(e.target.value)}>
              <option value={`${ShareType.Collection}:`}>All my plants</option>
              {locations.length > 0 && <optgroup label="A location">{locations.map((l) => <option key={l.id} value={`${ShareType.Location}:${l.id}`}>{l.name}</option>)}</optgroup>}
              {plants.length > 0 && <optgroup label="One plant">{plants.map((l) => <option key={l.id} value={`${ShareType.Plant}:${l.id}`}>{l.name}</option>)}</optgroup>}
            </select>
          )}</Field>
        )}
        <Field label="Their email address" hint="They need a Planty account with this address.">{(p) => (
          <input {...p} type="email" required autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
        )}</Field>
        <fieldset className="field">
          <legend>What they can do</legend>
          {roles.map((r) => (
            <label key={r.value} className="radio">
              <input type="radio" name="role" checked={role === r.value} onChange={() => setRole(r.value)} />
              <span><b>{r.name}</b>{r.can}</span>
            </label>
          ))}
        </fieldset>
        <ErrorNote>{error}</ErrorNote>
        <button className="button primary" disabled={busy}>{busy ? 'Sharing' : 'Share'}</button>
      </form>
    </Dialog>
  );
}
