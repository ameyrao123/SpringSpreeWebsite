import { useState } from 'react';
import Page from '../components/Page.jsx';
import { StudentGate, useAuth } from '../auth/AuthContext.jsx';
import { api } from '../services/api.js';
function ProfileForm() {
  const { user, setUser } = useAuth(); const [values, setValues] = useState(user.profile); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault(); setBusy(true); setMessage('');
    try { const { profile } = await api('/profile', { method: 'PUT', body: Object.fromEntries(['name', 'rollNumber', 'phone', 'department', 'year'].map(key => [key, values[key]])) }); setUser({ ...user, profile }); setMessage('Profile saved. You can use it for every event.'); }
    catch (error) { setMessage(error.message); } finally { setBusy(false); }
  }
  async function photo(event) {
    event.preventDefault(); setBusy(true); setMessage('');
    try { const form = new FormData(event.currentTarget); const file = form.get('photo'); if (!file.size || file.size > 2 * 1024 * 1024) throw new Error('Choose a photo up to 2 MB.'); await api('/profile/photo', { method: 'PUT', body: form }); setUser({ ...user, profile: { ...user.profile, hasPhoto: true } }); setMessage('Photograph saved.'); }
    catch (error) { setMessage(error.message); } finally { setBusy(false); }
  }
  return <div className="two-column"><section className="panel"><h3>{user.profile.complete ? 'Edit your profile' : 'Complete your profile'}</h3><p>Your verified email stays tied to your Google account.</p>
    <form onSubmit={save} className="stack-form">
      <label>Institutional email<input value={user.profile.email} readOnly type="email" /></label>
      {[['name', 'Full name', 'text', 120], ['rollNumber', 'Roll number', 'text', 40], ['phone', 'Phone number', 'tel', 20], ['department', 'Department', 'text', 100]].map(([key, label, type, maxLength]) => <label key={key}>{label}<input required type={type} maxLength={maxLength} value={values[key] || ''} onChange={e => setValues({ ...values, [key]: e.target.value })} /></label>)}
      <label>Year of study<select required value={values.year || ''} onChange={e => setValues({ ...values, year: Number(e.target.value) })}><option value="">Choose year</option>{Array.from({ length: 8 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label>
      <button disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
    </form>
  </section><section className="panel"><h3>Your profile card</h3><p>Optional photograph. Your card is a personal summary and does not prove registration or attendance.</p><form onSubmit={photo} className="stack-form"><label>Photograph<input required name="photo" type="file" accept="image/jpeg,image/png,image/webp" /></label><p className="muted">JPEG, PNG or WebP · Up to 2 MB · Maximum 4096 pixels per side</p><button disabled={busy}>Save photograph</button></form>
    {user.profile.hasPhoto && <button className="secondary" disabled={busy} onClick={async () => { setBusy(true); try { await api('/profile/photo', { method: 'DELETE' }); setUser({ ...user, profile: { ...user.profile, hasPhoto: false } }); } catch (error) { setMessage(error.message); } finally { setBusy(false); } }}>Remove photograph</button>}
    <a className="button secondary" href="/id-card.html">Preview and download card</a>
  </section>{message && <p className="panel" role="status">{message}</p>}</div>;
}
export default function Profile() { return <Page title="One profile. Every event."><StudentGate><ProfileForm /></StudentGate></Page>; }
