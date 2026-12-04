import { useState } from 'react';
import Page, { LoadState } from '../components/Page.jsx';
import { StudentGate } from '../auth/AuthContext.jsx';
import { useData } from '../hooks/useData.js';
import { api } from '../services/api.js';
const blankEvent = { title: '', slug: '', category: '', description: '', rules: '', eligibility: '', venue: '', mode: 'individual', minTeamSize: 2, maxTeamSize: 5, capacity: null, startsAt: null, opensAt: null, deadline: null, registrationOpen: false, published: false, archived: false, featured: false, fields: [] };
function EventEditor({ initial, saved }) {
  const [value, setValue] = useState(initial); const [fields, setFields] = useState(JSON.stringify(initial.fields.map(({ key, label, required, maxLength }) => ({ key, label, required, maxLength })), null, 2)); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e) { e.preventDefault(); setBusy(true); setError('');
    try { const result = await api(initial._id ? `/admin/events/${initial._id}` : '/admin/events', { method: initial._id ? 'PUT' : 'POST', body: { ...value, fields: JSON.parse(fields) } }); setValue(result.event); saved(); }
    catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  return <form className="stack-form panel" onSubmit={submit}><h3>{initial._id ? 'Edit event' : 'Create event'}</h3>
    {['title', 'slug', 'category', 'venue'].map(key => <label key={key}>{key}<input value={value[key] || ''} required={key !== 'venue'} onChange={e => setValue({ ...value, [key]: e.target.value })} /></label>)}
    {['description', 'rules', 'eligibility'].map(key => <label key={key}>{key}<textarea rows={3} value={value[key] || ''} onChange={e => setValue({ ...value, [key]: e.target.value })} /></label>)}
    <label>Registration mode<select value={value.mode} onChange={e => setValue({ ...value, mode: e.target.value })}><option value="individual">Individual</option><option value="team">Team</option></select></label>
    <p className="muted">Capacity counts {value.mode === 'team' ? 'confirmed teams, regardless of member count' : 'confirmed students'}. Empty means unlimited. Pending teams reserve no places.</p>
    {['minTeamSize', 'maxTeamSize', 'capacity'].map(key => <label key={key}>{key}<input type="number" min={key === 'capacity' ? 1 : 2} value={value[key] ?? ''} onChange={e => setValue({ ...value, [key]: e.target.value === '' ? null : Number(e.target.value) })} /></label>)}
    {['startsAt', 'opensAt', 'deadline'].map(key => <label key={key}>{key} (include timezone, e.g. +05:30)<input placeholder="2027-01-01T18:00:00+05:30" value={value[key] || ''} onChange={e => setValue({ ...value, [key]: e.target.value || null })} /></label>)}
    {['registrationOpen', 'published', 'archived', 'featured'].map(key => <label className="checkbox" key={key}><input type="checkbox" checked={value[key]} onChange={e => setValue({ ...value, [key]: e.target.checked })} />{key}</label>)}
    <label>Event-specific fields (JSON array)<textarea rows={5} value={fields} onChange={e => setFields(e.target.value)} spellCheck="false" /></label><p className="muted">Example: [{'{"key":"experience","label":"Experience","required":false,"maxLength":300}'}]. Registration mode, team sizes and fields are locked once history exists. Archive an event to retire it without deleting history.</p>
    {error && <p className="form-message" role="alert">{error}</p>}<button disabled={busy}>{busy ? 'Saving…' : 'Save event'}</button>
  </form>;
}
function ContentEditor() {
  const state = useData('/admin/content'); const [draft, setDraft] = useState(null); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false);
  async function save(e) { e.preventDefault(); setBusy(true); setMessage(''); try { await api('/admin/content', { method: 'PUT', body: JSON.parse(draft ?? JSON.stringify(state.data.content)) }); setMessage('Festival content saved.'); } catch (error) { setMessage(error.message); } finally { setBusy(false); } }
  async function upload(e) { e.preventDefault(); setBusy(true); try { const form = new FormData(e.currentTarget); if (form.get('image').size > 2 * 1024 * 1024) throw new Error('Use an image up to 2 MB.'); const result = await api('/admin/assets', { method: 'POST', body: form }); setMessage(`Image uploaded. Use this logoUrl or imageUrl: ${result.url}`); } catch (error) { setMessage(error.message); } finally { setBusy(false); } }
  return <section className="panel"><h3>Sponsors, shows & announcements</h3><p>Manage approved public content here. Mark shows as past, announced or draft. Leave unconfirmed dates, contacts and sponsors empty.</p><LoadState {...state} />
    {state.data && <form className="stack-form" onSubmit={save}><label>Public festival content (JSON)<textarea className="code-input" rows={22} spellCheck="false" value={draft ?? JSON.stringify(state.data.content, null, 2)} onChange={e => setDraft(e.target.value)} /></label><button disabled={busy}>Save public content</button></form>}
    <details><summary>Content examples</summary><pre>{JSON.stringify({ sponsors: [{ name: 'Approved brand name', tier: 'Title sponsors', logoUrl: '/api/assets/IMAGE_ID', website: 'https://example.com', wrapped: true }], shows: [{ title: 'Approved past show', type: 'pro-show', status: 'past', year: '2026', description: 'Approved description', date: '', venue: '', imageUrl: '' }], team: [{ name: 'Approved name', role: 'Organiser' }], socials: [{ label: 'Instagram', url: 'https://instagram.com/APPROVED_ACCOUNT' }], announcements: [{ title: 'Announcement', body: 'Approved message' }] }, null, 2)}</pre></details>
    <form onSubmit={upload} className="stack-form"><label>Upload sponsor or show image<input type="file" name="image" accept="image/jpeg,image/png,image/webp" required /></label><button className="secondary" disabled={busy}>Upload image</button></form><p role="status">{message}</p>
  </section>;
}
function AdminData() {
  const events = useData('/admin/events'); const stats = useData('/admin/stats'); const [editing, setEditing] = useState(null); const [event, setEvent] = useState(''); const [status, setStatus] = useState(''); const [search, setSearch] = useState(''); const [page, setPage] = useState(1);
  const records = useData(`/admin/registrations?${new URLSearchParams({ event, status, search, page })}`);
  function saved() { setEditing(null); events.reload(); stats.reload(); records.reload(); }
  return <>
    <LoadState {...stats} />{stats.data && <div className="stats-grid">{Object.entries(stats.data).map(([key, value]) => <div className="panel" key={key}><strong>{value}</strong><p>{key}</p></div>)}</div>}
    <section><div className="section-title"><h3>Events</h3><button onClick={() => setEditing(blankEvent)}>Create event</button></div><LoadState {...events} />
      <div className="admin-event-list">{events.data?.events.map(x => <article className="panel" key={x._id}><h4>{x.title}</h4><p>{x.archived ? 'Archived' : x.published ? 'Published' : 'Draft'} · {x.occupied} confirmed {x.mode === 'team' ? 'teams' : 'students'}</p><div className="actions"><button className="secondary" onClick={() => setEditing(x)}>Edit / archive</button><a href={`/api/admin/events/${x._id}/export`}>Export CSV</a></div></article>)}</div>
    </section>{editing && <EventEditor key={editing._id || 'new'} initial={editing} saved={saved} />}
    <section><h3>Registration records</h3><div className="filters"><label>Event<select value={event} onChange={e => { setEvent(e.target.value); setPage(1); }}><option value="">All events</option>{events.data?.events.map(x => <option key={x._id} value={x._id}>{x.title}</option>)}</select></label><label>Status<select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{['pending', 'confirmed', 'declined'].map(x => <option key={x}>{x}</option>)}</select></label><label>Search records<input type="search" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} /></label></div><LoadState {...records} />
      <div className="table-scroll"><table><caption>Registration records · {records.data?.total || 0} results</caption><thead><tr><th>Event</th><th>Team / reference</th><th>Status</th><th>Students</th></tr></thead><tbody>{records.data?.registrations.map(x => <tr key={x._id}><td>{x.event?.title}</td><td>{x.teamName || x._id}</td><td>{x.status}</td><td>{x.members.map(m => `${m.name} (${m.rollNumber}) · ${m.email}`).join('; ')}</td></tr>)}</tbody></table></div><div className="actions"><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous page</button><span>Page {page}</span><button disabled={!records.data || page * 100 >= records.data.total} onClick={() => setPage(page + 1)}>Next page</button></div>
    </section><ContentEditor />
  </>;
}
export default function Admin() { return <Page title="Festival management"><StudentGate admin><AdminData /></StudentGate></Page>; }
