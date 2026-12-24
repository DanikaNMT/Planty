import { addDays } from '../lib/dates.js';

const weekday = (date) => date.toLocaleDateString('en-GB', { weekday: 'narrow' });
const full = (date) => date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

/**
 * The planner: plants down the side, days across the top.
 * rows: [{ id, label, water: [day numbers], feed: [day numbers], late }]
 */
export function Rota({ rows, days, caption }) {
  const dates = Array.from({ length: days }, (_, i) => addDays(new Date(), i));
  return (
    <div className="rota-scroll" tabIndex={0} role="group" aria-label={caption}>
      <table className="rota">
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            <td />
            {dates.map((date, i) => (
              <th key={i} scope="col" className={[0, 6].includes(date.getDay()) ? 'weekend' : undefined} aria-label={full(date)}>
                <span>{weekday(date)}</span>
                <b className={i === 0 ? 'today' : undefined}>{date.getDate()}</b>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row">{row.label}</th>
              {dates.map((date, i) => {
                const water = row.water?.includes(i), feed = row.feed?.includes(i);
                return (
                  <td key={i} className={[0, 6].includes(date.getDay()) ? 'weekend' : undefined}>
                    {(water || feed) && (
                      <span className="marks">
                        {water && <i className={`mark water ${i === 0 && row.late ? 'late' : ''}`}><span className="visually-hidden">Water</span></i>}
                        {feed && <i className="mark feed"><span className="visually-hidden">Feed</span></i>}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
