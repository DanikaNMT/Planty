import { useRef, useState } from 'react';
import { Camera, Droplet, Leaf, Pencil, Share2, Sprout } from 'lucide-react';
import { createPlant, feedPlant, getCareHistory, getPlant, markAlive, markDead, updatePlant, uploadPicture, waterPlant } from '../api/plants.js';
import { getLocations } from '../api/locations.js';
import { createSpecies, getSpecies } from '../api/species.js';
import { roles, ShareType } from '../api/shares.js';
import { canCare, canEdit, canShare, keepSharing, small } from '../lib/care.js';
import { daysFromToday, every, formatDay, formatDue, formatPast, formatTime } from '../lib/dates.js';
import { useAction, useLoad } from '../lib/useLoad.js';
import { navigate } from '../router.js';
import { PlantPhoto } from '../components/PlantArt.jsx';
import { ShareDialog } from '../components/ShareDialog.jsx';
import { Dialog, ErrorNote, Field, Link, Loaded, PageHead, useToast } from '../components/ui.jsx';

const NEW = 'new';

function PlantForm({ plant, onSave, onCancel, submitLabel }) {
  const lists = useLoad(() => Promise.all([getSpecies(), getLocations()]).then(([species, locations]) => ({ species, locations })));
  const [form, setForm] = useState({
    name: plant?.name ?? '', speciesId: plant?.speciesId ?? '', description: plant?.description ?? '', locationId: plant?.locationId ?? null
  });
  const [species, setSpecies] = useState({ name: '', wateringIntervalDays: 7, fertilizationIntervalDays: '' });
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const setS = (key) => (e) => setSpecies({ ...species, [key]: e.target.value });

  return (
    <Loaded state={lists}>{(data) => {
      const usable = plant?.isShared
        ? { species: data.species.filter((s) => s.id === plant.speciesId || !s.isShared || s.ownerId === plant.ownerId), locations: data.locations.filter((l) => l.id === plant.locationId || !l.isShared || l.ownerId === plant.ownerId) }
        : { species: data.species.filter((s) => !s.isShared), locations: data.locations.filter((l) => !l.isShared || l.userRole >= 2) };
      const locationId = form.locationId ?? (plant ? '' : data.locations.find((l) => l.isDefault && !l.isShared)?.id ?? '');
      return <Inner {...{ form, set, species, setS, usable, locationId, onSave, onCancel, submitLabel, setForm, reloadLists: lists.reload }} />;
    }}</Loaded>
  );
}

function Inner({ form, set, setForm, species, setS, usable, locationId, onSave, onCancel, submitLabel, reloadLists }) {
  const { run, busy, error } = useAction(async () => {
    let speciesId = form.speciesId;
    if (speciesId === NEW) {
      speciesId = (await createSpecies({ ...species, name: species.name || form.name })).id;
      // Saving the plant can still fail, and trying again shouldn't add the species twice
      await reloadLists();
      setForm({ ...form, speciesId });
    }
    await onSave({ ...form, speciesId, locationId });
  });
  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); run(); }}>
      <Field label="Name">{(p) => <input {...p} required maxLength={100} value={form.name} onChange={set('name')} placeholder="Kitchen basil" />}</Field>
      <Field label="Species" hint="The species decides how often a plant needs water and food.">{(p) => (
        <select {...p} value={form.speciesId} onChange={set('speciesId')}>
          <option value="">No species, no schedule</option>
          <option value={NEW}>Add a new species</option>
          {usable.species.length > 0 && <optgroup label="Your species">
            {usable.species.map((s) => <option key={s.id} value={s.id}>{s.name}{s.wateringIntervalDays ? ` (water ${every(s.wateringIntervalDays)})` : ''}</option>)}
          </optgroup>}
        </select>
      )}</Field>
      {form.speciesId === NEW && (
        <div className="nested">
          <Field label="Name of the species">{(p) => <input {...p} required maxLength={100} value={species.name} onChange={setS('name')} placeholder="Basil" />}</Field>
          <div className="pair">
            <Field label="Water every … days">{(p) => <input {...p} type="number" inputMode="numeric" min="1" max="365" value={species.wateringIntervalDays} onChange={setS('wateringIntervalDays')} />}</Field>
            <Field label="Feed every … days">{(p) => <input {...p} type="number" inputMode="numeric" min="1" max="365" value={species.fertilizationIntervalDays} onChange={setS('fertilizationIntervalDays')} placeholder="Optional" />}</Field>
          </div>
        </div>
      )}
      <Field label="Location">{(p) => (
        <select {...p} value={locationId} onChange={set('locationId')}>
          <option value="">No location</option>
          {usable.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      )}</Field>
      <Field label="Notes">{(p) => <textarea {...p} rows={3} maxLength={500} value={form.description} onChange={set('description')} />}</Field>
      <ErrorNote>{error}</ErrorNote>
      <div className="actions">
        <button className="button primary" disabled={busy}>{submitLabel}</button>
        {onCancel && <button type="button" className="button quiet" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

export function NewPlantPage() {
  return (
    <>
      <PageHead title="Add a plant" back={{ to: '/', label: 'Plants' }} />
      <PlantForm submitLabel="Add plant" onSave={async (plant) => navigate(`/plant/${(await createPlant(plant)).id}`, { replace: true })} />
    </>
  );
}

function CareLine({ kind, icon: Icon, label, last, interval, due, allowed, onDo, busy }) {
  const late = due && daysFromToday(due) < 0;
  return (
    <div className="care-line">
      <i className={`kind ${kind}`}><Icon aria-hidden="true" /></i>
      <div>
        <b className={late ? 'late' : undefined}>{due ? `${label} ${formatDue(due)}` : `${label}: no schedule`}</b>
        <span className="muted">Last time: {formatPast(last)}{interval ? `, ${every(interval)}` : ''}</span>
      </div>
      {allowed && <button className={`button ${kind}`} disabled={busy} onClick={onDo}>{label} now</button>}
    </div>
  );
}

/** The local date as a date field wants it. */
const dateValue = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

function DiedDialog({ plant, onDone, onClose }) {
  const today = dateValue(new Date());
  const [date, setDate] = useState(today);
  const { run, busy, error } = useAction(async () => {
    // Noon, so the date stays the same in nearby time zones; for today, right now
    onDone(await markDead(plant.id, (date === today ? new Date() : new Date(`${date}T12:00`)).toISOString()));
    onClose();
  });
  return (
    <Dialog title={`Mark ${plant.name} as dead`} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); run(); }}>
        <p>It won't ask for water or food anymore. Its pictures and history stay, and you can undo this.</p>
        <Field label="When did it die?">{(p) => <input {...p} type="date" required max={today} value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
        <ErrorNote>{error}</ErrorNote>
        <button className="button primary" disabled={busy}>Mark as dead</button>
      </form>
    </Dialog>
  );
}

const events = {
  Died: { kind: 'photo', icon: Leaf, text: 'Died' },
  Watering: { kind: 'water', icon: Droplet, text: 'Watered' },
  Fertilization: { kind: 'feed', icon: Sprout, text: 'Fed' },
  Picture: { kind: 'photo', icon: Camera, text: 'Picture added' }
};

export function PlantPage({ id }) {
  const state = useLoad(() => Promise.all([getPlant(id), getCareHistory(id)]).then(([plant, history]) => ({ plant, history })), [id]);
  const [editing, setEditing] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [dying, setDying] = useState(false);
  const [all, setAll] = useState(false);
  const file = useRef(null);
  const toast = useToast();

  const care = useAction(async (send, done) => {
    const updated = await send(id);
    const history = await getCareHistory(id);
    state.setData((d) => ({ plant: keepSharing(updated, d.plant), history }));
    toast(done);
  });
  const showPlant = (updated) => state.setData((d) => ({ ...d, plant: keepSharing(updated, d.plant) }));
  const revive = useAction(async (name) => { showPlant(await markAlive(id)); toast(`${name} is alive again`); });
  const upload = useAction(async (picture) => {
    if (picture.size > 10 * 1024 * 1024) throw new Error('That picture is bigger than 10 MB. Choose a smaller one.');
    await uploadPicture(id, picture);
    await state.reload();
    toast('Picture added');
  });

  return (
    <Loaded state={state}>{({ plant, history: past }) => {
      const history = plant.diedAt
        ? [...past, { id: 'died', type: 'Died', timestamp: plant.diedAt }].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        : past;
      const pictures = history.filter((e) => e.imageUrl);
      const shown = all ? history : history.slice(0, 15);
      if (editing) {
        return (
          <>
            <PageHead title={`Edit ${plant.name}`} />
            <PlantForm plant={plant} submitLabel="Save changes" onCancel={() => setEditing(false)} onSave={async (form) => {
              const updated = await updatePlant(id, form);
              state.setData((d) => ({ ...d, plant: keepSharing(updated, d.plant) }));
              setEditing(false);
              toast('Changes saved');
            }} />
          </>
        );
      }
      return (
        <>
          <PageHead title={plant.name} back={{ to: '/', label: 'Plants' }}>
            {canShare(plant) && <button className="button" onClick={() => setSharing(true)}><Share2 aria-hidden="true" />Share</button>}
            {canEdit(plant) && <button className="button" onClick={() => setEditing(true)}><Pencil aria-hidden="true" />Edit</button>}
          </PageHead>
          <div className="plant">
            <PlantPhoto plant={plant} url={plant.latestPictureUrl} alt={`Latest picture of ${plant.name}`} className={`large ${plant.diedAt ? 'faded' : ''}`} />
            <div className="plant-info">
              {plant.isShared && <p className="note">Shared by {plant.ownerName}. You can: {roles[plant.userRole]?.can.replace(/^Also /, '').toLowerCase()}.</p>}
              {plant.diedAt ? (
                <div className="note row">
                  <span>{plant.name} died {formatPast(plant.diedAt)}. Its pictures and history stay here.</span>
                  {canEdit(plant) && <button className="button" disabled={revive.busy} onClick={() => revive.run(plant.name)}>It's still alive</button>}
                </div>
              ) : <>
              <CareLine kind="water" icon={Droplet} label="Water" last={plant.lastWatered} interval={plant.wateringIntervalDays} due={plant.nextWateringDue}
                allowed={canCare(plant)} busy={care.busy} onDo={() => care.run(waterPlant, `${plant.name} watered`)} />
              <CareLine kind="feed" icon={Sprout} label="Feed" last={plant.lastFertilized} interval={plant.fertilizationIntervalDays} due={plant.nextFertilizationDue}
                allowed={canCare(plant)} busy={care.busy} onDo={() => care.run(feedPlant, `${plant.name} fed`)} />
              </>}
              <ErrorNote>{care.error || upload.error || revive.error}</ErrorNote>
              <dl className="facts">
                {plant.speciesId && <><dt>Species</dt><dd><Link to={`/species/${plant.speciesId}`}>{plant.speciesName}</Link></dd></>}
                {plant.locationId && <><dt>Location</dt><dd><Link to={`/locations/${plant.locationId}`}>{plant.location}</Link></dd></>}
                <dt>Added</dt><dd>{formatDay(plant.dateAdded)}</dd>
              </dl>
              {plant.description && <p className="prose">{plant.description}</p>}
              {!plant.diedAt && canEdit(plant) && <button className="button quiet died" onClick={() => setDying(true)}>Mark as dead</button>}
            </div>
          </div>

          <section>
            <div className="list-head">
              <h2>Pictures</h2>
              {canCare(plant) && (
                <>
                  <input ref={file} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) upload.run(f); }} />
                  <button className="button" disabled={upload.busy} onClick={() => file.current.click()}><Camera aria-hidden="true" />{upload.busy ? 'Adding picture' : 'Add picture'}</button>
                </>
              )}
            </div>
            {pictures.length
              ? <ul className="pictures">{pictures.map((e) => <li key={e.id}><a href={e.imageUrl} target="_blank" rel="noreferrer"><img src={small(e.imageUrl)} alt={`${plant.name} on ${formatDay(e.timestamp)}`} loading="lazy" /></a><time>{formatDay(e.timestamp)}</time></li>)}</ul>
              : <p className="muted">Add one now and then to see how it grows.</p>}
          </section>

          <section>
            <h2>History</h2>
            {history.length === 0 && <p className="muted">Nothing yet. Everything you do for {plant.name} shows up here.</p>}
            <ol className="history">
              {shown.map((e) => {
                const { kind, icon: Icon, text } = events[e.type];
                return <li key={e.id}><i className={`kind ${kind}`}><Icon aria-hidden="true" /></i><span>{text}{e.userName && ` by ${e.userName}`}{e.notes && <small>{e.notes}</small>}</span><time dateTime={e.timestamp} title={formatTime(e.timestamp)}>{formatDay(e.timestamp)}</time></li>;
              })}
            </ol>
            {history.length > shown.length && <button className="button quiet" onClick={() => setAll(true)}>Show all {history.length}</button>}
          </section>
          {dying && <DiedDialog plant={plant} onClose={() => setDying(false)} onDone={(updated) => { showPlant(updated); toast(`${plant.name} marked as dead`); }} />}
          {sharing && <ShareDialog item={{ type: ShareType.Plant, id, name: plant.name }} onClose={() => setSharing(false)} />}
        </>
      );
    }}</Loaded>
  );
}
