import { useRef, useState } from 'react';
import Page, { LoadState } from '../components/Page.jsx';
import { dateLabel } from '../components/EventCard.jsx';
import { useData } from '../hooks/useData.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { api } from '../services/api.js';
function RegistrationForm({ event }) {
  const { user } = useAuth(); const lock = useRef(false); const request = useRef(null); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [registration, setRegistration] = useState(null);
  async function submit(e) {
    e.preventDefault(); if (lock.current) return; lock.current = true; setBusy(true); setError('');
    const form = new FormData(e.currentTarget); const answers = Object.fromEntries(event.fields.map(field => [field.key, form.get(field.key) || '']));
    const body = { answers, ...(event.mode === 'team' ? { teamName: form.get('teamName'), memberEmails: String(form.get('memberEmails')).split(/[\s,;]+/).filter(Boolean) } : {}) };
    const fingerprint = JSON.stringify(body); if (request.current?.fingerprint !== fingerprint) request.current = { fingerprint, key: crypto.randomUUID() };
    try { const result = await api(`/events/${event._id}/register`, { method: 'POST', body, headers: { 'Idempotency-Key': request.current.key } }); setRegistration(result.registration); }
    catch (failure) { setError(failure.message); } finally { lock.current = false; setBusy(false); }
  }
  if (!user) return <section className="panel"><h3>Ready to join?</h3><p>Use your institutional Google account to register.</p><a className="button" href="/login">Sign in to register</a></section>;
  if (!user.profile.complete) return <section className="panel"><h3>Complete your student profile</h3><p>Save your details once to use them for every event.</p><a className="button" href="/profile">Complete profile</a></section>;
  if (registration) return <section className="panel" role="status"><h3>{registration.status === 'confirmed' ? 'Registration confirmed' : 'Team invitations created'}</h3><p>Reference: {registration._id}</p><p>{registration.status === 'pending' ? 'Every member must accept from their dashboard. A pending team does not reserve a place.' : 'This confirms registration, not attendance.'}</p><a className="button" href="/dashboard">Open dashboard</a></section>;
  if (event.availability !== 'open') return <section className="panel"><h3>Registration {event.availability.replace('-', ' ')}</h3><p>Check back for updates from the organisers.</p></section>;
  return <section className="panel"><h3>{event.mode === 'team' ? 'Register your team' : 'Register for this event'}</h3><p>Using {user.profile.name}'s saved profile.</p>
    <form className="stack-form" onSubmit={submit}>
      {event.mode === 'team' && <><label>Team name<input name="teamName" maxLength={80} required /></label><label>Other members' institutional emails<textarea name="memberEmails" required rows={4} maxLength={8000} /></label><p className="muted">{event.minTeamSize}–{event.maxTeamSize} students including you. Separate other members with commas or new lines. Each must have an account and complete profile, and must accept the invitation.</p></>}
      {event.fields.map(field => <label key={field.key}>{field.label}{field.required ? ' *' : ' (optional)'}<input name={field.key} required={field.required} maxLength={field.maxLength} /></label>)}
      {error && <p className="form-message" role="alert">{error}</p>}<button disabled={busy}>{busy ? 'Submitting…' : event.mode === 'team' ? 'Invite team members' : 'Confirm registration'}</button>
    </form>
  </section>;
}
export default function EventDetails({ slug }) {
  const { data, ...state } = useData(`/events/${encodeURIComponent(slug)}`); const event = data?.event;
  return <Page title={event?.title || 'Event details'}><a href="/events">All events</a><LoadState {...state} />{event && <>
    {event.draft && <p className="draft-note">Draft example only — not an announced event.</p>}
    <div className="two-column"><article className="panel event-detail"><span className="tag">{event.category}</span><h3>About the event</h3><p>{event.description}</p><h3>Rules</h3><p>{event.rules || 'To be published.'}</p><h3>Eligibility</h3><p>{event.eligibility || 'To be published.'}</p>
      <dl><dt>Venue</dt><dd>{event.venue || 'To be announced'}</dd><dt>Schedule</dt><dd>{dateLabel(event.startsAt)}</dd><dt>Registration deadline</dt><dd>{dateLabel(event.deadline)}</dd><dt>Registration type</dt><dd>{event.mode === 'team' ? `Team · ${event.minTeamSize}–${event.maxTeamSize} members` : 'Individual'}</dd><dt>Capacity</dt><dd>{event.capacity === null ? 'Unlimited' : `${event.capacity} ${event.capacityUnit}`}</dd><dt>Fee</dt><dd>Free</dd></dl>
    </article><RegistrationForm event={event} /></div>
  </>}</Page>;
}
