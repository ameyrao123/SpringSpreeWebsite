export const dateLabel = value => value ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(value)) + ' IST' : 'To be announced';
export default function EventCard({ event }) {
  return <article className="event-card"><div className="tag-row"><span className="tag">{event.category}</span><span className="tag">{event.draft ? 'DRAFT EXAMPLE' : event.availability.replace('-', ' ')}</span></div>
    <h3><a href={`/events/${event.slug}`}>{event.title}</a></h3><p>{event.description?.slice(0, 180)}</p>
    <p className="muted">{event.mode === 'team' ? 'Team event' : 'Individual event'} · {dateLabel(event.startsAt)}</p>
    <a className="text-link" href={`/events/${event.slug}`}>View event</a></article>;
}
