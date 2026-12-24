import { apiFetch, put } from './client.js';

export const getProfile = () => apiFetch('/api/user/profile');
export const updateProfile = (data) => put('/api/user/profile', data);
export const updatePassword = (data) => put('/api/user/password', data);
