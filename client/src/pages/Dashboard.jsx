import { useState } from 'react';
import Page, { Empty, LoadState } from '../components/Page.jsx';
import { StudentGate, useAuth } from '../auth/AuthContext.jsx';
import { useData } from '../hooks/useData.js';
import { api } from '../services/api.js';
import { dateLabel } from '../components/EventCard.jsx';
function DashboardData() {
  const { user } = useAuth(); const { data, ...state } = useData('/dashboard'); const [error, setError] = useState(''); const [busy, setBusy] = useState('');
  async function respond(id, accept) { setBusy(id); setError(''); try { await api(`/teams/${id}/respond`, { method: 'POST', body: { accept } }); state.reload(); } catch (failure) { setError(failure.message); } finally { setBusy(''); } }
  return <>
    <section className="panel section-title"><div><h3>{user.profile.name || 'Your student profile'}</h3><p>{user.profile.email} · {user.profile.complete ? 'Profile complete' : 'Profile incomplete'}</p></div><div className="actions"><a className="button secondary" href="/profile">Edit profile</a><a className="button" href="/wrapped">Your Wrapped</a></div></section>
    {!user.profile.complete && <p className="draft-note">Complete your profile before registering for events.</p>}
    <LoadState {...state} />{error && <p className="form-message" role="alert">{error}</p>}
    {data && !data.registrations.length && <Empty>No registrations yet. <a href="/events">Find your first event.</a></Empty>}
    <div className="card-grid">{data?.registrations.map(reg => {
      const accepted = reg.accepted.includes(data.studentId); const pending = reg.status === 'pending';
      return <article key={reg._id} className="panel"><span className="tag">{reg.status}</span><h3><a href={`/events/${reg.event?.slug}`}>{reg.event?.title || 'Archived event'}</a></h3><p>Reference: <span className="reference">{reg._id}</span></p>
        {reg.teamName && <><h4>{reg.teamName}</h4><p>{reg.accepted.length}/{reg.members.length} accepted · {reg.invitedEmails.join(', ')}</p></>}
        <p>{dateLabel(reg.event?.startsAt)}</p><p>{reg.event?.venue || 'Venue to be announced'}</p>
        {reg.event?.rules && <details><summary>Event rules</summary><p className="preserve-lines">{reg.event.rules}</p></details>}
        {pending && <><p className="muted">Pending teams do not reserve a place. Confirmation requires every member's consent and available capacity at the time of final acceptance.</p>
          {!accepted && <button disabled={busy === reg._id} onClick={() => respond(reg._id, true)}>Accept invitation</button>}
          <button className="secondary" disabled={busy === reg._id} onClick={() => respond(reg._id, false)}>{reg.leader === data.studentId ? 'Cancel pending team' : 'Decline invitation'}</button></>}
        {reg.status === 'confirmed' && <p className="muted">Registration confirmed · Attendance is not recorded here.</p>}
      </article>;
    })}</div>
  </>;
}
export default function Dashboard() { return <Page title="Your Spree, in one place"><StudentGate><DashboardData /></StudentGate></Page>; }
