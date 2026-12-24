import { useState } from 'react';
import { Pencil, Plus, Share2, Trash2 } from 'lucide-react';
import { createLocation, deleteLocation, getLocation, getLocations, updateLocation } from '../api/locations.js';
import { getPlants, updatePlant } from '../api/plants.js';
import { ShareType } from '../api/shares.js';
import { canEdit, canShare, isAlive } from '../lib/care.js';
import { plural } from '../lib/dates.js';
import { useAction, useLoad } from '../lib/useLoad.js';
import { navigate } from '../router.js';
import { ShareDialog } from '../components/ShareDialog.jsx';
import { Dialog, ErrorNote, Field, Link, Loaded, PageHead, useToast } from '../components/ui.jsx';
import { PlantRows } from './SpeciesPages.jsx';

function LocationForm({ location, submitLabel, onSave, onCancel }) {
  const [form, setForm] = useState({ name: location?.name ?? '', description: location?.description ?? '' });
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const { run, busy, error } = useAction(() => onSave(form));
  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); run(); }}>
      <Field label="Name">{(p) => <input {...p} required maxLength={100} value={form.name} onChange={set('name')} placeholder="Balcony" />}</Field>
      <Field label="Notes">{(p) => <textarea {...p} rows={3} maxLength={500} value={form.description} onChange={set('description')} placeholder="Morning sun, windy" />}</Field>
      <ErrorNote>{error}</ErrorNote>
      <div className="actions">
        <button className="button primary" disabled={busy}>{submitLabel}</button>
        {onCancel && <button type="button" className="button quiet" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

export function NewLocationPage() {
  return (
    <>
      <PageHead title="Add a location" back={{ to: '/locations', label: 'Locations' }} />
      <LocationForm submitLabel="Add location" onSave={async (form) => navigate(`/locations/${(await createLocation(form)).id}`, { replace: true })} />
    </>
  );
}

export function LocationsPage() {
  const state = useLoad(getLocations);
  return (
    <>
      <PageHead title="Locations" note="Rooms, windowsills, the balcony. You can share a location with someone who waters there.">
        <Link to="/locations/new" className="button primary"><Plus aria-hidden="true" />Add location</Link>
      </PageHead>
      <Loaded state={state}>{(locations) => (
        <table className="rows">
          <thead><tr><th>Name</th><th>Notes</th><th>Plants</th></tr></thead>
          <tbody>
            {locations.map((l) => (
              <tr key={l.id}>
                <th scope="row"><Link to={`/locations/${l.id}`}>{l.name}</Link>{l.isShared && <span className="muted">Shared by {l.ownerName}</span>}</th>
                <td>{l.description}</td>
                <td data-label="Plants">{l.plantCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}</Loaded>
    </>
  );
}

export function LocationPage({ id }) {
  const state = useLoad(() => Promise.all([getLocation(id), getPlants()]).then(([location, plants]) => ({ location, plants: plants.filter(isAlive) })), [id]);
  const [editing, setEditing] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [moving, setMoving] = useState(false);
  const toast = useToast();
  const remove = useAction(async (location) => {
    if (!window.confirm(`Delete ${location.name}? Its plants stay, without a location. You can't undo this.`)) return;
    await deleteLocation(id);
    toast(`${location.name} deleted`);
    navigate('/locations');
  });
  const move = useAction(async (plant) => {
    await updatePlant(plant.id, { ...plant, locationId: id });
    await state.reload();
    toast(`${plant.name} moved here`);
  });

  return (
    <Loaded state={state}>{({ location, plants }) => {
      if (editing) {
        return (
          <>
            <PageHead title={`Edit ${location.name}`} />
            <LocationForm location={location} submitLabel="Save changes" onCancel={() => setEditing(false)} onSave={async (form) => {
              await updateLocation(id, form);
              await state.reload();
              setEditing(false);
              toast('Changes saved');
            }} />
          </>
        );
      }
      const here = plants.filter((p) => p.locationId === id);
      const elsewhere = plants.filter((p) => p.locationId !== id && canEdit(p)).sort((a, b) => (a.location ?? '').localeCompare(b.location ?? '') || a.name.localeCompare(b.name));
      return (
        <>
          <PageHead title={location.name} back={{ to: '/locations', label: 'Locations' }} note={location.isShared && `Shared by ${location.ownerName}`}>
            {canShare(location) && <button className="button" onClick={() => setSharing(true)}><Share2 aria-hidden="true" />Share</button>}
            {!location.isDefault && canEdit(location) && <button className="button" onClick={() => setEditing(true)}><Pencil aria-hidden="true" />Edit</button>}
            {!location.isDefault && canShare(location) && <button className="button danger" disabled={remove.busy} onClick={() => remove.run(location)}><Trash2 aria-hidden="true" />Delete</button>}
          </PageHead>
          <ErrorNote>{remove.error}</ErrorNote>
          {location.description && !location.isDefault && <p className="prose">{location.description}</p>}
          <section>
            <div className="list-head">
              <h2>{here.length ? plural(here.length, 'plant') : 'No plants here yet'}</h2>
              {canEdit(location) && elsewhere.length > 0 && <button className="button" onClick={() => setMoving(true)}>Move plants here</button>}
            </div>
            <PlantRows plants={here} />
          </section>
          {sharing && <ShareDialog item={{ type: ShareType.Location, id, name: location.name }} onClose={() => setSharing(false)} />}
          {moving && (
            <Dialog title={`Move plants to ${location.name}`} onClose={() => setMoving(false)}>
              <ErrorNote>{move.error}</ErrorNote>
              <ul className="plant-rows">
                {elsewhere.map((p) => (
                  <li key={p.id}>
                    <span className="label"><b>{p.name}</b><span className="muted">{p.location || 'No location'}</span></span>
                    <button className="button" disabled={move.busy} onClick={() => move.run(p)} aria-label={`Move ${p.name} here`}>Move</button>
                  </li>
                ))}
              </ul>
              {!elsewhere.length && <p className="muted">All your plants are here now.</p>}
            </Dialog>
          )}
        </>
      );
    }}</Loaded>
  );
}
