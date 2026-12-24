import { useEffect, useState } from 'react';
import { CalendarDays, Flower2, Leaf, MapPin, UserRound } from 'lucide-react';
import { clearToken, getToken, saveToken } from './api/client.js';
import { navigate, useRoute } from './router.js';
import { Brand, Empty, Link, ToastProvider } from './components/ui.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { LandingPage } from './pages/LandingPage.jsx';
import { PrivacyPage } from './pages/PrivacyPage.jsx';
import { PlantsPage } from './pages/PlantsPage.jsx';
import { NewPlantPage, PlantPage } from './pages/PlantPage.jsx';
import { SchedulePage } from './pages/SchedulePage.jsx';
import { NewSpeciesPage, SpeciesListPage, SpeciesPage } from './pages/SpeciesPages.jsx';
import { LocationPage, LocationsPage, NewLocationPage } from './pages/LocationPages.jsx';
import { SettingsPage, SharingPage } from './pages/SettingsPages.jsx';

const pages = {
  plants: PlantsPage, 'plant-new': NewPlantPage, plant: PlantPage, schedule: SchedulePage,
  'species-list': SpeciesListPage, 'species-new': NewSpeciesPage, species: SpeciesPage,
  locations: LocationsPage, 'location-new': NewLocationPage, location: LocationPage,
  settings: SettingsPage, sharing: SharingPage
};

const menu = [
  { to: '/', label: 'Plants', icon: Leaf, names: ['plants', 'plant', 'plant-new'] },
  { to: '/schedule', label: 'Schedule', icon: CalendarDays, names: ['schedule'] },
  { to: '/species', label: 'Species', icon: Flower2, names: ['species-list', 'species', 'species-new'] },
  { to: '/locations', label: 'Locations', icon: MapPin, names: ['locations', 'location', 'location-new'] },
  { to: '/settings', label: 'Account', icon: UserRound, names: ['settings', 'sharing'] }
];

const NotFound = () => (
  <Empty title="There's nothing at this address" action={<Link to="/" className="button">Go to the start page</Link>}>
    The link may be old or mistyped.
  </Empty>
);

export default function App() {
  const route = useRoute();
  const [loggedIn, setLoggedIn] = useState(() => !!getToken());
  // Where to go after logging in, for someone who opened a link to a plant
  const [after, setAfter] = useState('/');
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    const onEnd = () => { setEnded(true); setLoggedIn(false); };
    window.addEventListener('planty:session-ended', onEnd);
    return () => window.removeEventListener('planty:session-ended', onEnd);
  }, []);

  const authPage = route.name === 'login' || route.name === 'register';
  const known = authPage || route.name in pages;

  useEffect(() => {
    if (!loggedIn && !authPage && known && (route.name !== 'plants' || ended)) {
      setAfter(window.location.pathname);
      navigate('/login', { replace: true });
    }
    if (loggedIn && authPage) navigate('/', { replace: true });
  }, [loggedIn, authPage, known, ended, route.name]);

  function login(token) {
    saveToken(token);
    setEnded(false);
    setLoggedIn(true);
    navigate(after, { replace: true });
    setAfter('/');
  }

  function logout() {
    clearToken();
    setLoggedIn(false);
    navigate('/');
  }

  if (route.name === 'privacy') return <PrivacyPage />;

  if (!loggedIn) {
    if (authPage) return <AuthPage key={route.name} mode={route.name} ended={ended} onLogin={login} />;
    if (route.name === 'plants' && !ended) return <LandingPage />;
    return known ? null : <main className="page"><NotFound /></main>;
  }

  const Page = pages[route.name] ?? NotFound;
  return (
    <ToastProvider>
      <header className="bar">
        <Brand />
        <nav aria-label="Main">
          {menu.map(({ to, label, icon: Icon, names }) => (
            <Link key={to} to={to} aria-current={names.includes(route.name) ? 'page' : undefined}>
              <Icon aria-hidden="true" />{label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="page"><Page key={route.id ?? route.name} id={route.id} logout={logout} /></main>
    </ToastProvider>
  );
}
