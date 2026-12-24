import { daysFromToday } from './dates.js';

const role = (thing) => (thing.isShared ? thing.userRole ?? 0 : 3);
export const canCare = (thing) => role(thing) >= 1;
export const canEdit = (thing) => role(thing) >= 2;
export const canShare = (thing) => role(thing) >= 3;

/** Watering a plant returns it without who shared it, so keep what we already knew. */
export const keepSharing = (updated, { isShared, userRole, ownerId, ownerName }) =>
  ({ ...updated, isShared, userRole, ownerId, ownerName });

/** Everything that has to happen today or should have happened already, most overdue first. */
export function dueTasks(plants) {
  return plants
    .flatMap((plant) => [
      { plant, kind: 'water', due: plant.nextWateringDue },
      { plant, kind: 'feed', due: plant.nextFertilizationDue }
    ])
    .filter((task) => task.due && daysFromToday(task.due) <= 0)
    .sort((a, b) => new Date(a.due) - new Date(b.due));
}

/** Which of the coming days a job falls on. Anything overdue counts as today. */
export function comingDays(due, interval, length) {
  if (!due || !interval) return [];
  const days = [];
  for (let day = Math.max(0, daysFromToday(due)); day < length; day += interval) days.push(day);
  return days;
}

export const isAlive = (plant) => !plant.diedAt;

export const small = (url) => url && `${url}?size=small`;
