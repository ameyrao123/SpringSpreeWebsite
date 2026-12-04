import { useEffect, useRef, useState } from 'react';

export default function Header({ home }) {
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
      <a href="/index.html#about">ABOUT US</a>
      <a href="/digital-id.html">DIGITAL ID CARD</a>
      <a href="/index.html#events">EVENT REGISTRATION</a>
      <a href="/index.html#sponsors">SPONSORS</a>
      <a href="/index.html#team">CORE TEAM</a>
    </nav>
  </header>;
}
