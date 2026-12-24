import { apiFetch, del, post, put } from './client.js';

export const getLocations = () => apiFetch('/api/locations');
export const getLocation = (id) => apiFetch(`/api/locations/${id}`);
export const createLocation = (data) => post('/api/locations', data);
export const updateLocation = (id, data) => put(`/api/locations/${id}`, data);
export const deleteLocation = (id) => del(`/api/locations/${id}`);
