import { createPlant } from '../api/plants.js';
import { getLocations } from '../api/locations.js';
import { createSpecies, getSpecies } from '../api/species.js';

// The plants someone picked on the front page, kept until they have an account
const KEY = 'planty-draft';

export function saveDraft(plants) {
  try { localStorage.setItem(KEY, JSON.stringify(plants.map(({ name, days }) => ({ name, days })))); } catch { /* private mode */ }
}

export function readDraft() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
}

export const clearDraft = () => { try { localStorage.removeItem(KEY); } catch { /* private mode */ } };

export async function importDraft(draft) {
  const [species, locations] = await Promise.all([getSpecies(), getLocations()]);
  const home = locations.find((l) => l.isDefault && !l.isShared);
  let left = [...draft];
  for (const { name, days } of draft) {
    const known = species.find((s) => !s.isShared && s.name === name && s.wateringIntervalDays === days)
      ?? await createSpecies({ name, wateringIntervalDays: days });
    await createPlant({ name, speciesId: known.id, locationId: home?.id });
    // One at a time, so trying again after an error doesn't add a plant twice
    left = left.slice(1);
    saveDraft(left);
  }
  clearDraft();
}
