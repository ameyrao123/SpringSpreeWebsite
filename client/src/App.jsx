import { useEffect } from 'react';
import Header from './components/Header.jsx';
import Home from './pages/Home.jsx';
import DigitalId from './pages/DigitalId.jsx';
import IdCardPage from './pages/IdCardPage.jsx';
import { AuthProvider } from './auth/AuthContext.jsx';
import Footer from './components/Footer.jsx';
import Login from './pages/Login.jsx';
import Profile from './pages/Profile.jsx';
import Events from './pages/Events.jsx';
import EventDetails from './pages/EventDetails.jsx';
import Information from './pages/Information.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Admin from './pages/Admin.jsx';
import Wrapped from './pages/Wrapped.jsx';

export default function App() {
  return <AuthProvider><AppContent /></AuthProvider>;
}
function AppContent() {
  const path = window.location.pathname.replace(/\/$/, '') || '/';
  const digital = ['/digital-id', '/digital-id.html'].includes(path);
  const card = ['/id-card', '/id-card.html'].includes(path);
  const home = ['/', '/index.html'].includes(path);
  useEffect(() => {
    document.body.classList.toggle('digital-id-page', digital || card);
    document.title = digital ? "Digital ID Card | Spring Spree '27" : card
      ? "Your Digital ID | Spring Spree '27" : "Spring Spree '27 | NIT Warangal";
  }, [digital, card]);

  return <>
    <a href="#main-content" className="skip-link">Skip to content</a>
    <div className="smoke smoke-red" aria-hidden="true" />
    <div className="smoke smoke-blue" aria-hidden="true" />
    {digital && <><div className="neon-edge neon-edge-left" aria-hidden="true" /><div className="neon-edge neon-edge-right" aria-hidden="true" /></>}
    <Header home={home} />
    {home ? <Home /> : digital ? <DigitalId /> : card ? <IdCardPage />
      : path === '/events' ? <Events /> : /^\/events\/[^/]+$/.test(path) ? <EventDetails slug={decodeURIComponent(path.split('/')[2])} />
      : ['/shows', '/sponsors', '/about', '/contact'].includes(path) ? <Information kind={path.slice(1)} />
      : path === '/login' ? <Login /> : path === '/profile' ? <Profile /> : path === '/dashboard' ? <Dashboard />
      : path === '/admin' ? <Admin /> : path === '/wrapped' ? <Wrapped />
      : <main className="id-result-page" id="main-content"><h2>Page not found</h2><a href="/">Return home</a></main>}
    <Footer />
  </>;
}
