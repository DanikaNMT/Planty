import { useEffect, useState } from 'react';

const routes = [
  [/^\/$/, 'plants'],
  [/^\/login$/, 'login'],
  [/^\/register$/, 'register'],
  [/^\/privacy$/, 'privacy'],
  [/^\/new$/, 'plant-new'],
  [/^\/plant\/([^/]+)$/, 'plant'],
  [/^\/(?:schedule|todos)$/, 'schedule'],
  [/^\/species$/, 'species-list'],
  [/^\/species\/new$/, 'species-new'],
  [/^\/species\/([^/]+)$/, 'species'],
  [/^\/locations$/, 'locations'],
  [/^\/locations\/new$/, 'location-new'],
  [/^\/locations\/([^/]+)$/, 'location'],
  [/^\/settings$/, 'settings'],
  [/^\/settings\/sharing$/, 'sharing']
];

export function parsePath(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
  for (const [pattern, name] of routes) {
    const match = path.match(pattern);
    if (match) return { name, id: match[1] };
  }
  return { name: 'not-found' };
}

export function navigate(to, { replace = false } = {}) {
  window.history[replace ? 'replaceState' : 'pushState']({}, '', to);
  window.dispatchEvent(new Event('planty:navigate'));
  if (!to.includes('#')) window.scrollTo(0, 0);
}

export function useRoute() {
  const [route, setRoute] = useState(() => parsePath(window.location.pathname));
  useEffect(() => {
    const update = () => setRoute(parsePath(window.location.pathname));
    window.addEventListener('popstate', update);
    window.addEventListener('planty:navigate', update);
    return () => {
      window.removeEventListener('popstate', update);
      window.removeEventListener('planty:navigate', update);
    };
  }, []);
  return route;
}
