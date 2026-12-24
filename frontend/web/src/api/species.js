import { apiFetch, del, post, put } from './client.js';

const body = (species) => ({
  name: species.name.trim(),
  description: species.description?.trim() || null,
  wateringIntervalDays: Number(species.wateringIntervalDays) || null,
  fertilizationIntervalDays: Number(species.fertilizationIntervalDays) || null
});

export const getSpecies = () => apiFetch('/api/species');
export const getSpeciesById = (id) => apiFetch(`/api/species/${id}`);
export const createSpecies = (species) => post('/api/species', body(species));
export const updateSpecies = (id, species) => put(`/api/species/${id}`, body(species));
export const deleteSpecies = (id) => del(`/api/species/${id}`);
