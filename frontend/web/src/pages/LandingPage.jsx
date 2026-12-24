import { useEffect, useState } from 'react';
import { Camera, Droplet, Minus, Plus, Sprout, X } from 'lucide-react';
import { googleEnabled, GOOGLE_START } from '../api/auth.js';
import { roles } from '../api/shares.js';
import { saveDraft } from '../lib/draft.js';
import { addDays, formatDay, plural } from '../lib/dates.js';
import { navigate } from '../router.js';
import { PlantArt } from '../components/PlantArt.jsx';
import { Rota } from '../components/Rota.jsx';
import { Brand, GoogleMark, Link } from '../components/ui.jsx';

// Starting points only. How often a plant needs water depends on its pot, the light and the season.
const catalogue = { Monstera: 8, 'Snake plant': 14, Pothos: 7, Basil: 2, 'Peace lily': 5, Cactus: 14 };
const start = ['Monstera', 'Basil', 'Peace lily'].map((name) => ({ name, days: catalogue[name] }));

const coming = (interval, length) => {
  const days = [];
  for (let day = interval; day < length; day += interval) days.push(day);
  return days;
};

function Planner({ plants, setPlants }) {
  const step = (name, by) => setPlants(plants.map((p) => (p.name === name ? { ...p, days: Math.min(60, Math.max(1, p.days + by)) } : p)));
  const rows = plants.map(({ name, days }) => ({
    id: name,
    water: coming(days, 14),
    label: (
      <div className="planner-plant">
        <PlantArt kind={name} />
        <div>
          <b>{name}</b>
          <span className="stepper">
            <button type="button" onClick={() => step(name, -1)} disabled={days === 1} aria-label={`Water ${name} more often`}><Minus aria-hidden="true" /></button>
            <span aria-live="polite">{days === 1 ? 'every day' : `${days} days`}</span>
            <button type="button" onClick={() => step(name, 1)} aria-label={`Water ${name} less often`}><Plus aria-hidden="true" /></button>
            <button type="button" className="remove" onClick={() => setPlants(plants.filter((p) => p.name !== name))} aria-label={`Remove ${name}`}><X aria-hidden="true" /></button>
          </span>
        </div>
      </div>
    )
  }));
  const left = Object.keys(catalogue).filter((name) => !plants.some((p) => p.name === name));

  return (
    <section className="planner" aria-labelledby="planner-title">
      <h2 id="planner-title">Your next two weeks</h2>
      {plants.length > 0
        ? <Rota rows={rows} days={14} caption="Which plants need water in the next two weeks" />
        : <p className="planner-empty">Pick a plant below to see when it needs water.</p>}
      {left.length > 0 && (
        <div className="planner-add">
          <span>Add yours:</span>
          {left.map((name) => (
            <button type="button" key={name} onClick={() => setPlants([...plants, { name, days: catalogue[name] }])}><Plus aria-hidden="true" />{name}</button>
          ))}
        </div>
      )}
      <div className="planner-foot">
        <button type="button" className="button primary" disabled={!plants.length} onClick={() => { saveDraft(plants); navigate('/register'); }}>Save this schedule</button>
        <span>Takes a free account. You can change everything later.</span>
      </div>
    </section>
  );
}

const Signup = ({ google }) => (
  <div className="signup">
    <Link to="/register" className="button tag">Create a free account</Link>
    {google && <a href={GOOGLE_START} className="button google"><GoogleMark />Continue with Google</a>}
  </div>
);

export function LandingPage() {
  const [google, setGoogle] = useState(false);
  const [plants, setPlants] = useState(start);
  useEffect(() => {
    document.title = 'Planty: a watering schedule for your houseplants';
    googleEnabled().then(setGoogle);
  }, []);

  const today = new Date();
  const history = [
    { icon: Droplet, kind: 'water', text: 'Watered by Sam', when: today },
    { icon: Camera, kind: 'photo', text: 'Picture added: first split leaf', when: addDays(today, -3) },
    { icon: Droplet, kind: 'water', text: 'Watered by you', when: addDays(today, -8) },
    { icon: Sprout, kind: 'feed', text: 'Fed by you', when: addDays(today, -8) }
  ];

  return (
    <div className="landing">
      <div className="hero">
        <header className="landing-bar"><Brand /><Link to="/login">Log in</Link></header>
        <div className="hero-grid">
          <div className="hero-text">
            <h1>Know which plant needs water today</h1>
            <p>Planty keeps a watering and feeding schedule for every plant you own. Try it with yours. You don't need an account yet.</p>
            <Signup google={google} />
          </div>
          <Planner plants={plants} setPlants={setPlants} />
        </div>
      </div>

      <section className="band split">
        <div>
          <h2>Going away? Hand over the watering, not your password</h2>
          <p>Share one plant, a room or everything you have. The person looking after them sees what's due and ticks it off, and you see that it happened.</p>
        </div>
        <table className="roles">
          <caption>You decide what they can do</caption>
          <tbody>{roles.map((r) => <tr key={r.name}><th scope="row">{r.name}</th><td>{r.can}</td></tr>)}</tbody>
        </table>
      </section>

      <section className="band split flip">
        <div>
          <h2>When did I last water that?</h2>
          <p>One tap records it. Every plant keeps its own history of water, food and pictures, so you can see what you did before it started to droop, or how much it has grown since spring.</p>
        </div>
        <figure className="example">
          <figcaption><PlantArt kind="Monstera" /><span><b>Monstera</b>Living room</span></figcaption>
          <ol className="history">
            {history.map(({ icon: Icon, kind, text, when }) => (
              <li key={text}><i className={`kind ${kind}`}><Icon aria-hidden="true" /></i><span>{text}</span><time>{formatDay(when)}</time></li>
            ))}
          </ol>
        </figure>
      </section>

      <section className="band faq">
        <h2>Good to know</h2>
        <div>
          <details><summary>What does it cost?</summary><p>Nothing. Planty is free.</p></details>
          <details><summary>Does it know how often my plant needs water?</summary><p>You decide. The numbers above are starting points, because light, pot size and season matter more than the species. If the soil is still wet when a watering is due, make the interval longer.</p></details>
          <details><summary>Do I have to install something?</summary><p>No. It works in the browser on your phone, tablet and computer, and everything stays in sync.</p></details>
          <details><summary>Will it send me reminders?</summary><p>Not at the moment. When you open Planty, what's due today is at the top.</p></details>
        </div>
      </section>

      <section className="closing">
        <h2>{plants.length ? `${plural(plants.length, 'plant')} in your schedule so far` : 'Start with one plant'}</h2>
        <p>{plants.length ? 'Save it now and add the rest whenever you walk past them.' : 'Add the rest whenever you walk past them.'}</p>
        <button type="button" className="button tag" onClick={() => { if (plants.length) saveDraft(plants); navigate('/register'); }}>{plants.length ? 'Save this schedule' : 'Create a free account'}</button>
      </section>

      <footer className="landing-foot"><span>Planty is made by <a href="https://arnodece.com">Arno Deceuninck</a></span><span className="links"><Link to="/privacy">Privacy</Link><Link to="/login">Log in</Link></span></footer>
    </div>
  );
}
