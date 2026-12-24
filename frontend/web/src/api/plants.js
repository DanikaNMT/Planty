import { apiFetch, del, post, put } from './client.js';

const body = (plant) => ({
  name: plant.name.trim(),
  speciesId: plant.speciesId || null,
  description: plant.description?.trim() || null,
  locationId: plant.locationId || null
});

export const getPlants = () => apiFetch('/api/plants');
export const getPlant = (id) => apiFetch(`/api/plants/${id}`);
export const createPlant = (plant) => post('/api/plants', body(plant));
export const updatePlant = (id, plant) => put(`/api/plants/${id}`, body(plant));
export const waterPlant = (id) => post(`/api/plants/${id}/water`);
export const feedPlant = (id) => post(`/api/plants/${id}/fertilize`);
export const markDead = (id, diedAt) => put(`/api/plants/${id}/died`, { diedAt });
export const markAlive = (id) => del(`/api/plants/${id}/died`);
export const getCareHistory = (id) => apiFetch(`/api/plants/${id}/care-history`);

export function uploadPicture(id, file) {
  const form = new FormData();
  form.append('file', file);
  return apiFetch(`/api/plants/${id}/pictures`, { method: 'POST', body: form });
}
