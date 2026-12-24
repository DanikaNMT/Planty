import { apiFetch, del, post, put } from './client.js';

export const ShareType = { Plant: 0, Location: 1, Collection: 2 };

/** Ordered by how much someone may do. */
export const roles = [
  { value: 0, name: 'Viewer', can: 'Look at the plants and their history' },
  { value: 1, name: 'Carer', can: 'Also water, feed and add pictures' },
  { value: 2, name: 'Editor', can: 'Also change names, notes and locations' },
  { value: 3, name: 'Owner', can: 'Also share them with other people' }
];

export const createShare = (share) => post('/api/shares', share);
export const getSharesCreated = () => apiFetch('/api/shares/created');
export const getSharesReceived = () => apiFetch('/api/shares/received');
export const updateShare = (id, role) => put(`/api/shares/${id}`, { role });
export const deleteShare = (id) => del(`/api/shares/${id}`);
