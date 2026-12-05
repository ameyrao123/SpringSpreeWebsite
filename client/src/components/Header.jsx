import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Header({ home }) {
  const { user, logout } = useAuth(); const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const button = useRef(null);
  const header = useRef(null);
  const currentPath = window.location.pathname;
  useEffect(() => {
    function close(event) {
      if (event.key === 'Escape' && open) { setOpen(false); button.current?.focus(); }
    }
    function outside(event) { if (!header.current?.contains(event.target)) setOpen(false); }
    document.addEventListener('keydown', close);
    document.addEventListener('click', outside);
    return () => { document.removeEventListener('keydown', close); document.removeEventListener('click', outside); };
  }, [open]);
  return <header className="site-header" ref={header}>
    <div className="brand"><img src="/assets/spring-spree-logo-256.webp" width="56" height="56" alt="" /><div><h1>SPRING SPREE '27</h1><p>NIT WARANGAL</p></div></div>
    <button ref={button} type="button" className={`menu-toggle${open ? ' active' : ''}`} id="menuToggle"
      aria-label={open ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={open}
      aria-controls="navigation" onClick={() => setOpen(!open)}><span /><span /><span /></button>
    <nav className={`navigation${open ? ' active' : ''}`} id="navigation" aria-label="Main navigation" onClick={() => setOpen(false)}>
      {!home && <a href="/">HOME</a>}
      <a href="/about" aria-current={currentPath === '/about' ? 'page' : undefined}>ABOUT US</a>
      <a href="/digital-id.html" aria-current={['/digital-id', '/digital-id.html', '/id-card', '/id-card.html'].includes(currentPath) ? 'page' : undefined}>DIGITAL ID CARD</a>
      <a href="/events" aria-current={currentPath.startsWith('/events') ? 'page' : undefined}>EVENT REGISTRATION</a>
      <a href="/shows" aria-current={currentPath === '/shows' ? 'page' : undefined}>PRO-SHOWS & TALKS</a>
      <a href="/sponsors" aria-current={currentPath === '/sponsors' ? 'page' : undefined}>SPONSORS</a>
      <a href="/about#organising-team">CORE TEAM</a>
      <a href="/contact" aria-current={currentPath === '/contact' ? 'page' : undefined}>CONTACT & FAQ</a>
      {user ? <><a href="/dashboard">MY DASHBOARD</a><a href="/profile">MY PROFILE</a>{user.isAdmin && <a href="/admin">ADMIN DASHBOARD</a>}<button className="nav-signout" onClick={async () => { try { await logout(); } catch (failure) { setError(failure.message); } }}>SIGN OUT</button></> : <a className="nav-action" href="/login">STUDENT SIGN-IN</a>}
    </nav>
    {error && <p role="alert">{error}</p>}
  </header>;
}
