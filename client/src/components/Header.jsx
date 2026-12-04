import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Header({ home }) {
  const { user, logout } = useAuth(); const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const button = useRef(null);
  const header = useRef(null);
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
    <div className="brand"><h1>SPRING SPREE '27</h1><p>NIT WARANGAL</p></div>
    <button ref={button} type="button" className={`menu-toggle${open ? ' active' : ''}`} id="menuToggle"
      aria-label={open ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={open}
      aria-controls="navigation" onClick={() => setOpen(!open)}><span /><span /><span /></button>
    <nav className={`navigation${open ? ' active' : ''}`} id="navigation" aria-label="Main navigation" onClick={() => setOpen(false)}>
      {!home && <a href="/">HOME</a>}
      <a href="/about">ABOUT US</a>
      <a href="/digital-id.html">DIGITAL ID CARD</a>
      <a href="/events">EVENT REGISTRATION</a>
      <a href="/shows">PRO-SHOWS & TALKS</a>
      <a href="/sponsors">SPONSORS</a>
      <a href="/about#organising-team">CORE TEAM</a>
      <a href="/contact">CONTACT & FAQ</a>
      {user ? <><a href="/dashboard">MY DASHBOARD</a><a href="/profile">MY PROFILE</a>{user.isAdmin && <a href="/admin">ADMIN DASHBOARD</a>}<button className="nav-signout" onClick={async () => { try { await logout(); } catch (failure) { setError(failure.message); } }}>SIGN OUT</button></> : <a href="/login">STUDENT SIGN-IN</a>}
    </nav>
    {error && <p role="alert">{error}</p>}
  </header>;
}
