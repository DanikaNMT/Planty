const DAY = 86_400_000;

export const startOfDay = (value = new Date()) => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
};

export const addDays = (value, days) => {
  const date = new Date(value);
  date.setDate(date.getDate() + days);
  return date;
};

/** Calendar days from today: 0 is today, negative is in the past. */
export const daysFromToday = (value) => Math.round((startOfDay(value) - startOfDay()) / DAY);

const thisYear = (date) => date.getFullYear() === new Date().getFullYear();

export function formatDay(value) {
  const date = new Date(value);
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: thisYear(date) ? undefined : 'numeric' });
}

export const formatTime = (value) => new Date(value).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export function formatPast(value) {
  if (!value) return 'never';
  const days = -daysFromToday(value);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 14) return `${days} days ago`;
  return formatDay(value);
}

export function formatDue(value) {
  const days = daysFromToday(value);
  if (days < -1) return `${-days} days late`;
  if (days === -1) return '1 day late';
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days < 14) return `in ${days} days`;
  return formatDay(value);
}

export const plural = (count, word, many = `${word}s`) => `${count} ${count === 1 ? word : many}`;
export const every = (days) => (days === 1 ? 'every day' : `every ${days} days`);
