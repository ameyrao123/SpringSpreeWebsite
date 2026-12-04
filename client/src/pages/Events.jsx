import { useState } from 'react';
import Page, { Empty, LoadState } from '../components/Page.jsx';
import EventCard from '../components/EventCard.jsx';
import { useData } from '../hooks/useData.js';
export default function Events() {
  const { data, ...state } = useData('/events'); const [search, setSearch] = useState(''); const [category, setCategory] = useState(''); const [availability, setAvailability] = useState('');
  const events = data?.events || []; const categories = [...new Set(events.map(x => x.category))];
  const visible = events.filter(x => (!category || x.category === category) && (!availability || x.availability === availability) && `${x.title} ${x.description} ${x.category}`.toLowerCase().includes(search.toLowerCase()));
  return <Page title="Find your moment"><p>Discover events, read the rules, and register using one student profile.</p>
    <div className="filters"><label>Search events<input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or interest" /></label>
      <label>Category<select value={category} onChange={e => setCategory(e.target.value)}><option value="">All categories</option>{categories.map(x => <option key={x}>{x}</option>)}</select></label>
      <label>Registration status<select value={availability} onChange={e => setAvailability(e.target.value)}><option value="">All statuses</option><option value="open">Open</option><option value="not-open">Opening soon</option><option value="closed">Closed</option><option value="full">Full</option></select></label></div>
    <LoadState {...state} />{data?.draft && <p className="draft-note">Draft examples — these are not confirmed festival events.</p>}
    <div className="card-grid">{visible.map(event => <EventCard key={event._id} event={event} />)}</div>{data && !visible.length && <Empty>No events match these filters. The programme may still be awaiting publication.</Empty>}
  </Page>;
}
