import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { getPlants } from '../api/plants.js';
import { createSpecies, deleteSpecies, getSpecies, getSpeciesById, updateSpecies } from '../api/species.js';
import { isAlive, small } from '../lib/care.js';
import { every, formatDue, plural } from '../lib/dates.js';
import { useAction, useLoad } from '../lib/useLoad.js';
import { navigate } from '../router.js';
import { PlantPhoto } from '../components/PlantArt.jsx';
import { Empty, ErrorNote, Field, Link, Loaded, PageHead, useToast } from '../components/ui.jsx';

function SpeciesForm({ species, submitLabel, onSave, onCancel }) {
  const [form, setForm] = useState({
    name: species?.name ?? '', description: species?.description ?? '',
    wateringIntervalDays: species ? species.wateringIntervalDays ?? '' : 7, fertilizationIntervalDays: species?.fertilizationIntervalDays ?? ''
  });
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const { run, busy, error } = useAction(() => onSave(form));
  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); run(); }}>
      <Field label="Name">{(p) => <input {...p} required maxLength={100} value={form.name} onChange={set('name')} placeholder="Monstera deliciosa" />}</Field>
      <div className="pair">
        <Field label="Water every … days" hint="Empty means no schedule.">{(p) => <input {...p} type="number" inputMode="numeric" min="1" max="365" value={form.wateringIntervalDays} onChange={set('wateringIntervalDays')} />}</Field>
        <Field label="Feed every … days" hint="Empty means no schedule.">{(p) => <input {...p} type="number" inputMode="numeric" min="1" max="365" value={form.fertilizationIntervalDays} onChange={set('fertilizationIntervalDays')} />}</Field>
      </div>
      <Field label="Care notes">{(p) => <textarea {...p} rows={3} maxLength={500} value={form.description} onChange={set('description')} />}</Field>
      <ErrorNote>{error}</ErrorNote>
      <div className="actions">
        <button className="button primary" disabled={busy}>{submitLabel}</button>
        {onCancel && <button type="button" className="button quiet" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

export function NewSpeciesPage() {
  return (
    <>
      <PageHead title="Add a species" back={{ to: '/species', label: 'Species' }} />
      <SpeciesForm submitLabel="Add species" onSave={async (form) => navigate(`/species/${(await createSpecies(form)).id}`, { replace: true })} />
    </>
  );
}

export function SpeciesListPage() {
  const state = useLoad(getSpecies);
  return (
    <>
      <PageHead title="Species" note="All plants of a species share its schedule.">
        <Link to="/species/new" className="button primary"><Plus aria-hidden="true" />Add species</Link>
      </PageHead>
      <Loaded state={state}>{(species) => (species.length ? (
        <table className="rows">
          <thead><tr><th>Name</th><th>Water</th><th>Feed</th><th>Plants</th></tr></thead>
          <tbody>
            {species.map((s) => (
              <tr key={s.id}>
                <th scope="row"><Link to={`/species/${s.id}`}>{s.name}</Link>{s.isShared && <span className="muted">Shared by {s.ownerName}</span>}</th>
                <td data-label="Water">{s.wateringIntervalDays ? every(s.wateringIntervalDays) : 'no schedule'}</td>
                <td data-label="Feed">{s.fertilizationIntervalDays ? every(s.fertilizationIntervalDays) : 'no schedule'}</td>
                <td data-label="Plants">{s.plantCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <Empty title="No species yet" action={<Link to="/species/new" className="button primary">Add a species</Link>}>
          Say once how often a basil needs water, and every basil you add follows that schedule.
        </Empty>
      ))}</Loaded>
    </>
  );
}

export function SpeciesPage({ id }) {
  const state = useLoad(() => Promise.all([getSpeciesById(id), getPlants()]).then(([species, plants]) => ({ species, plants: plants.filter((p) => p.speciesId === id && isAlive(p)) })), [id]);
  const [editing, setEditing] = useState(false);
  const toast = useToast();
  const remove = useAction(async (species) => {
    const used = species.plantCount ? ` ${plural(species.plantCount, 'plant')} will lose ${species.plantCount === 1 ? 'its' : 'their'} schedule.` : '';
    if (!window.confirm(`Delete ${species.name}?${used} You can't undo this.`)) return;
    await deleteSpecies(id);
    toast(`${species.name} deleted`);
    navigate('/species');
  });

  return (
    <Loaded state={state}>{({ species, plants }) => (editing ? (
      <>
        <PageHead title={`Edit ${species.name}`} />
        <SpeciesForm species={species} submitLabel="Save changes" onCancel={() => setEditing(false)} onSave={async (form) => {
          await updateSpecies(id, form);
          await state.reload();
          setEditing(false);
          toast('Changes saved');
        }} />
      </>
    ) : (
      <>
        <PageHead title={species.name} back={{ to: '/species', label: 'Species' }} note={species.isShared && `Shared by ${species.ownerName}`}>
          {!species.isShared && <>
            <button className="button" onClick={() => setEditing(true)}><Pencil aria-hidden="true" />Edit</button>
            <button className="button danger" disabled={remove.busy} onClick={() => remove.run(species)}><Trash2 aria-hidden="true" />Delete</button>
          </>}
        </PageHead>
        <ErrorNote>{remove.error}</ErrorNote>
        <dl className="facts">
          <dt>Water</dt><dd>{species.wateringIntervalDays ? every(species.wateringIntervalDays) : 'no schedule'}</dd>
          <dt>Feed</dt><dd>{species.fertilizationIntervalDays ? every(species.fertilizationIntervalDays) : 'no schedule'}</dd>
        </dl>
        {species.description && <p className="prose">{species.description}</p>}
        <section>
          <h2>{plants.length ? plural(plants.length, 'plant') : 'No plants of this species yet'}</h2>
          <PlantRows plants={plants} />
        </section>
      </>
    ))}</Loaded>
  );
}

export function PlantRows({ plants, action }) {
  return (
    <ul className="plant-rows">
      {plants.map((p) => (
        <li key={p.id}>
          <Link to={`/plant/${p.id}`}>
            <PlantPhoto plant={p} url={small(p.latestPictureUrl)} />
            <span><b>{p.name}</b><span className="muted">{p.nextWateringDue ? `Water ${formatDue(p.nextWateringDue)}` : p.speciesName || 'No schedule'}</span></span>
          </Link>
          {action?.(p)}
        </li>
      ))}
    </ul>
  );
}
