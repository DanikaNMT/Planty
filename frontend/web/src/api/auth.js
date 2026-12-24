import { apiFetch, post } from './client.js';

export const login = (email, password) => post('/api/auth/login', { email, password });
export const register = (userName, email, password) => post('/api/auth/register', { userName, email, password });

let status;
/** Whether this site has Google login switched on. Asked once per visit. */
export const googleEnabled = () => (status ??= apiFetch('/api/auth/google').then((s) => s.enabled, () => false));
export const GOOGLE_START = '/api/auth/google/start';
export const finishGoogle = (password) => post('/api/auth/google/finish', { password });
export const connectGoogle = () => post('/api/auth/google/connect');
