import { useEffect } from 'react';
import Header from './components/Header.jsx';
import Home from './pages/Home.jsx';
import DigitalId from './pages/DigitalId.jsx';
import IdCardPage from './pages/IdCardPage.jsx';

export default function App() {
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
    <div className="smoke smoke-red" aria-hidden="true" />
    <div className="smoke smoke-blue" aria-hidden="true" />
    {digital && <><div className="neon-edge neon-edge-left" aria-hidden="true" /><div className="neon-edge neon-edge-right" aria-hidden="true" /></>}
    <Header home={home} />
    {home ? <Home /> : digital ? <DigitalId /> : card ? <IdCardPage />
      : <main className="id-result-page"><h2>Page not found</h2><a href="/">Return home</a></main>}
  </>;
}
