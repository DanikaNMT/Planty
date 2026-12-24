import { useEffect, useRef, useState } from 'react';
import { Droplet, Plus, Sprout, UsersRound } from 'lucide-react';
import { feedPlant, getPlants, waterPlant } from '../api/plants.js';
import { canCare, dueTasks, isAlive, keepSharing, small } from '../lib/care.js';
import { daysFromToday, formatDay, formatDue, plural } from '../lib/dates.js';
import { clearDraft, importDraft, readDraft } from '../lib/draft.js';
import { useAction, useLoad } from '../lib/useLoad.js';
import { PlantPhoto } from '../components/PlantArt.jsx';
import { Empty, ErrorNote, Link, Loaded, PageHead, useToast } from '../components/ui.jsx';

const jobs = {
  water: { icon: Droplet, label: 'Water', done: 'watered', send: waterPlant },
  feed: { icon: Sprout, label: 'Feed', done: 'fed', send: feedPlant }
};

function Task({ task, onDo, busy }) {
  const { plant, kind, due } = task;
  const { icon: Icon, label } = jobs[kind];
  const late = daysFromToday(due) < 0;
  return (
    <li className="task">
      <Link to={`/plant/${plant.id}`}>
        <PlantPhoto plant={plant} url={small(plant.latestPictureUrl)} />
        <span><b>{plant.name}</b><span className={late ? 'late' : 'muted'}>{late ? formatDue(due) : plant.location || 'Due today'}</span></span>
      </Link>
      {canCare(plant) && <button className={`button ${kind}`} disabled={busy} onClick={() => onDo(task)} aria-label={`${label} ${plant.name}`}><Icon aria-hidden="true" />{label}</button>}
    </li>
  );
}

function PlantTile({ plant }) {
  const due = plant.nextWateringDue;
  return (
    <li>
      <Link to={`/plant/${plant.id}`} className={`tile ${plant.diedAt ? 'dead' : ''}`}>
        <PlantPhoto plant={plant} url={small(plant.latestPictureUrl)} />
        <b>{plant.name}</b>
        {plant.speciesName && plant.speciesName !== plant.name && <span>{plant.speciesName}</span>}
        <span className={due && daysFromToday(due) < 0 ? 'late' : 'muted'}>{plant.diedAt ? `Died ${formatDay(plant.diedAt)}` : due ? `Water ${formatDue(due)}` : 'No schedule'}</span>
        {plant.isShared && <span className="muted with-icon"><UsersRound aria-hidden="true" />{plant.ownerName}</span>}
      </Link>
    </li>
  );
}

export function PlantsPage() {
  const state = useLoad(getPlants);
  const [draft, setDraft] = useState(readDraft);
  const [query, setQuery] = useState('');
  const [place, setPlace] = useState('');
  const [busy, setBusy] = useState({});
  const [error, setError] = useState(null);
  const imported = useRef(false);
  const toast = useToast();

  const adding = useAction(async () => {
    try { await importDraft(readDraft()); toast('Your schedule is saved'); }
    finally { setDraft(readDraft()); await state.reload(); }
  });

  // Straight from the front page into an empty account: no need to ask
  useEffect(() => {
    if (state.data?.length === 0 && draft.length > 0 && !imported.current) {
      imported.current = true;
      adding.run();
    }
  });

  async function doTask({ plant, kind }) {
    const key = `${plant.id}-${kind}`;
    setBusy((b) => ({ ...b, [key]: true }));
    setError(null);
    try {
      const updated = await jobs[kind].send(plant.id);
      state.setData((plants) => plants.map((p) => (p.id === plant.id ? keepSharing(updated, p) : p)));
      toast(`${plant.name} ${jobs[kind].done}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy((b) => ({ ...b, [key]: false }));
    }
  }

  return (
    <>
      <PageHead title="Your plants">
        <Link to="/new" className="button primary"><Plus aria-hidden="true" />Add plant</Link>
      </PageHead>
      <ErrorNote>{error || adding.error}</ErrorNote>
      {draft.length > 0 && !adding.busy && state.data?.length > 0 && (
        <div className="note row">
          <span>You picked {draft.map((p) => p.name).join(', ')} before logging in.</span>
          <span className="actions">
            <button className="button" onClick={adding.run}>Add {draft.length === 1 ? 'it' : 'them'}</button>
            <button className="button quiet" onClick={() => { clearDraft(); setDraft([]); }}>No thanks</button>
          </span>
        </div>
      )}
      <Loaded state={state}>{(all) => {
        if (adding.busy) return <p className="loading" role="status">Saving your schedule</p>;
        const plants = all.filter(isAlive);
        const dead = all.filter((p) => p.diedAt).sort((a, b) => new Date(b.diedAt) - new Date(a.diedAt));
        if (!all.length) {
          return (
            <Empty title="Start with the plant closest to you" action={<Link to="/new" className="button primary">Add your first plant</Link>}>
              Give it a name and say how often it needs water. It shows up here when it's due.
            </Empty>
          );
        }
        const tasks = dueTasks(plants);
        const places = [...new Set(plants.map((p) => p.location).filter(Boolean))].sort();
        const text = query.trim().toLowerCase();
        const shown = plants
          .filter((p) => (!place || p.location === place) && (!text || `${p.name} ${p.speciesName ?? ''}`.toLowerCase().includes(text)))
          .sort((a, b) => a.name.localeCompare(b.name));
        const next = plants.filter((p) => p.nextWateringDue).sort((a, b) => new Date(a.nextWateringDue) - new Date(b.nextWateringDue))[0];
        return (
          <>
            {plants.length > 0 && <section className="today">
              <h2>{tasks.length ? `${plural(tasks.length, 'thing')} to do today` : 'Nothing to do today'}</h2>
              {tasks.length > 0
                ? <ul className="tasks">{tasks.map((t) => <Task key={`${t.plant.id}-${t.kind}`} task={t} busy={busy[`${t.plant.id}-${t.kind}`]} onDo={doTask} />)}</ul>
                : next && <p className="muted">{next.name} is next, {formatDue(next.nextWateringDue)}.</p>}
            </section>}
            <section>
              <div className="list-head">
                <h2>{plants.length ? `All ${plural(plants.length, 'plant')}` : 'No living plants at the moment'}</h2>
                {plants.length > 8 && (
                  <div className="filters">
                    <input type="search" placeholder="Search" aria-label="Search plants" value={query} onChange={(e) => setQuery(e.target.value)} />
                    {places.length > 1 && (
                      <select aria-label="Location" value={place} onChange={(e) => setPlace(e.target.value)}>
                        <option value="">All locations</option>
                        {places.map((p) => <option key={p}>{p}</option>)}
                      </select>
                    )}
                  </div>
                )}
              </div>
              {shown.length ? <ul className="tiles">{shown.map((p) => <PlantTile key={p.id} plant={p} />)}</ul> : plants.length > 0 && <p className="muted">No plants match.</p>}
            </section>
            {dead.length > 0 && (
              <details className="graveyard">
                <summary>{plural(dead.length, 'dead plant')}</summary>
                <ul className="tiles">{dead.map((p) => <PlantTile key={p.id} plant={p} />)}</ul>
              </details>
            )}
          </>
        );
      }}</Loaded>
    </>
  );
}
