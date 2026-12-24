const TOKEN = 'jwt';

export const getToken = () => localStorage.getItem(TOKEN);
export const saveToken = (token) => localStorage.setItem(TOKEN, token);
export const clearToken = () => localStorage.removeItem(TOKEN);

const messages = {
  413: 'That file is too big. Pictures can be up to 10 MB.',
  429: 'Too many tries. Wait a minute and try again.'
};

export async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = { ...options.headers };
  // For a file upload the browser sets the content type itself
  if (options.body && !(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(path, { ...options, headers });
  } catch {
    throw new Error("Can't reach Planty. Check your connection and try again.");
  }

  const isJson = (response.headers.get('content-type') || '').includes('json');
  const body = isJson ? await response.json().catch(() => null) : null;

  if (response.ok) return body;

  if (response.status === 401 && token && !path.startsWith('/api/auth/')) {
    clearToken();
    window.dispatchEvent(new Event('planty:session-ended'));
  }
  const error = new Error(messages[response.status] || body?.message || body?.title
    || (response.status === 404 ? "We couldn't find that." : 'Something went wrong. Try again in a moment.'));
  error.status = response.status;
  throw error;
}

export const post = (path, data) => apiFetch(path, { method: 'POST', body: data && JSON.stringify(data) });
export const put = (path, data) => apiFetch(path, { method: 'PUT', body: JSON.stringify(data) });
export const del = (path) => apiFetch(path, { method: 'DELETE' });
