import { getPlants } from '../api/plants.js';
import { comingDays, isAlive } from '../lib/care.js';
import { daysFromToday, formatDue, plural } from '../lib/dates.js';
import { useLoad } from '../lib/useLoad.js';
import { Rota } from '../components/Rota.jsx';
import { Empty, Link, Loaded, PageHead } from '../components/ui.jsx';

const DAYS = 21;

export function SchedulePage() {
  const state = useLoad(() => getPlants().then((plants) => plants.filter(isAlive)));
  return (
    <>
      <PageHead title="Schedule" note="The next three weeks, if everything is done on the day it's due." />
      <Loaded state={state}>{(plants) => {
        const planned = plants.filter((p) => p.nextWateringDue || p.nextFertilizationDue);
        const rest = plants.length - planned.length;
        if (!planned.length) {
          return (
            <Empty title="No schedule yet" action={<Link to="/species" className="button primary">Go to species</Link>}>
              Plants get their schedule from their species. Set how often a species needs water, and pick it for your plant.
            </Empty>
          );
        }
        const first = (p) => Math.min(...[p.nextWateringDue, p.nextFertilizationDue].filter(Boolean).map((d) => +new Date(d)));
        const rows = planned.sort((a, b) => first(a) - first(b)).map((p) => {
          const late = p.nextWateringDue && daysFromToday(p.nextWateringDue) < 0;
          return {
            id: p.id,
            late,
            water: comingDays(p.nextWateringDue, p.wateringIntervalDays, DAYS),
            feed: comingDays(p.nextFertilizationDue, p.fertilizationIntervalDays, DAYS),
            label: <Link to={`/plant/${p.id}`}><b>{p.name}</b>{late && <span className="late">{formatDue(p.nextWateringDue)}</span>}</Link>
          };
        });
        return (
          <>
            <Rota rows={rows} days={DAYS} caption="Watering and feeding for the next three weeks" />
            <p className="legend"><span><i className="mark water" />Water</span><span><i className="mark water late" />Late</span><span><i className="mark feed" />Feed</span></p>
            {rest > 0 && <p className="muted">{plural(rest, 'plant')} {rest === 1 ? "isn't" : "aren't"} shown, because {rest === 1 ? 'its' : 'their'} species has no schedule.</p>}
          </>
        );
      }}</Loaded>
    </>
  );
}
