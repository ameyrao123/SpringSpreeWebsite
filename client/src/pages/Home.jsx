import { useEffect, useState } from 'react';
import { useData } from '../hooks/useData.js';
import EventCard from '../components/EventCard.jsx';
import { LoadState, Empty } from '../components/Page.jsx';
export default function Home() {
  const events = useData('/events'); const content = useData('/content'); const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(timer); }, []);
  const festival = content.data?.content;
  const remaining = festival?.dateConfirmed && festival.festivalDate ? Math.ceil((new Date(festival.festivalDate) - now) / 86400000) : null;
  return <main id="main-content"><section className="hero">
    <div className="hero-copy"><p className="eyebrow">NIT WARANGAL · CULTURAL FESTIVAL</p>
    <h2>A Celebration <span>Beyond Boundaries</span></h2><p>Find your stage. Find your people.<br />Make it a Spree to remember.</p>
    <div className="actions"><a className="button" href="/events">Explore events</a><a className="button secondary" href="/login">Student registration</a></div>
    {remaining !== null && remaining > 0 && <p className="countdown">{remaining} days until Spring Spree</p>}
    </div><div className="logo-container"><img src="/assets/spring-spree-logo-640.webp" width="540" height="540" alt="Spring Spree 2027 Logo" className="hero-logo" /></div>
  </section>
  <div className="page home-sections">
    <section id="about" className="panel introduction"><p className="eyebrow">THE SPREE SPIRIT</p><h2>A campus alive with culture.</h2><p>{festival?.introduction || 'Welcome to Spring Spree, the cultural festival of NIT Warangal.'}</p><a className="text-link" href="/about">Meet Spring Spree</a></section>
    {festival?.announcements.length > 0 && <section><h2>From the organisers</h2><div className="card-grid">{festival.announcements.map((x, i) => <article className="panel" key={i}><h3>{x.title}</h3><p>{x.body}</p></article>)}</div></section>}
    <section id="events"><div className="section-title"><div><p className="eyebrow">FIND YOUR STAGE</p><h2>Featured events</h2></div><a href="/events">All events</a></div>
      <LoadState {...events} />{events.data?.draft && <p className="draft-note">Draft examples only. The official programme has not been published.</p>}
      <div className="card-grid">{events.data?.events.filter(x => x.featured).slice(0, 3).map(event => <EventCard key={event._id} event={event} />)}</div>
      {events.data && !events.data.events.some(x => x.featured) && <Empty>Featured events will appear when the programme is announced.</Empty>}
    </section>
    <section className="shows-highlight"><p className="eyebrow">LIGHTS. CONVERSATIONS. MEMORIES.</p><h2>Pro-shows & talk shows</h2><p>Explore announced shows and the archive of past editions.</p><a className="button secondary" href="/shows">Explore shows</a></section>
    <section id="sponsors"><h2>Our partners</h2><p>Sponsor announcements and brand partners will appear here when approved.</p><div className="sponsor-grid">{festival?.sponsors.slice(0, 6).map(x => <a key={x.name} href={x.website || '/sponsors'}>{x.logoUrl && <img src={x.logoUrl} alt={`${x.name} logo`} loading="lazy" onError={e => { e.currentTarget.hidden = true; }} />}<strong>{x.name}</strong><small>{x.tier}</small></a>)}</div><a href="/sponsors">View sponsors</a></section>
    <section id="team" className="panel"><h2>Made by the campus, <span className="team-phrase">for the campus.</span></h2><p>Meet the organising team behind Spring Spree.</p><a href="/about#organising-team">Organising team</a></section>
  </div></main>;
}
