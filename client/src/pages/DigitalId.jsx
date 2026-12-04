import { useRef, useState } from 'react';
import { registerStudent, STUDENT_STORAGE_KEY } from '../services/students.js';
import { useAuth } from '../auth/AuthContext.jsx';
import Profile from './Profile.jsx';
import Login from './Login.jsx';

export default function DigitalId() {
  const { config, user, loading } = useAuth();
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return;
    setError('');
    const data = new FormData(event.currentTarget);
    for (const key of ['name', 'rollNumber', 'email']) data.set(key, data.get(key).trim());
    const photo = data.get('photo');
    if (photo?.size && (!['image/jpeg', 'image/png', 'image/webp'].includes(photo.type) || photo.size > 2 * 1024 * 1024)) {
      setError('Please choose a JPEG, PNG or WebP photograph up to 2 MB.'); return;
    }
    if (!photo?.size) data.delete('photo');
    submitting.current = true; setBusy(true);
    try {
      const student = await registerStudent(data);
      try { sessionStorage.setItem(STUDENT_STORAGE_KEY, JSON.stringify(student)); }
      catch { throw new Error('Your ID was created, but this browser could not save the preview. Enable session storage before trying again.'); }
      window.location.assign('/id-card.html');
    } catch (failure) { setError(failure.message); }
    finally { submitting.current = false; setBusy(false); }
  }
  if (loading) return <main id="main-content" className="page"><p role="status">Checking sign-in…</p></main>;
  if (user) return <Profile />;
  if (!config?.prototypeEnabled) return <Login />;
  return <main id="main-content"><section className="digital-id"><div className="id-registration">
    <h3>Get Your Digital ID Card</h3><p>Local prototype · unverified preview only. This does not create an authenticated profile or register you for any event.</p>
    <form id="idRegistrationForm" onSubmit={submit} aria-busy={busy}>
      <div className="form-group"><label htmlFor="studentName">Full Name</label><input name="name" type="text" id="studentName" placeholder="Enter your full name" autoComplete="name" maxLength={120} required /></div>
      <div className="form-group"><label htmlFor="rollNumber">Roll Number</label><input name="rollNumber" type="text" id="rollNumber" placeholder="Enter your roll number" maxLength={40} required /></div>
      <div className="form-group"><label htmlFor="studentEmail">Email Address</label><input name="email" type="email" id="studentEmail" placeholder="Enter your NITW student email" autoComplete="email" maxLength={254} required /></div>
      <div className="form-group"><label htmlFor="studentPhoto">Upload Your Photograph</label><input name="photo" type="file" id="studentPhoto" accept="image/jpeg,image/png,image/webp" aria-describedby="photoHint" /><small id="photoHint">Optional · JPEG, PNG or WebP · Up to 2 MB</small></div>
      {error && <p className="form-message" role="alert">{error}</p>}
      <button type="submit" disabled={busy}>{busy ? 'GENERATING YOUR ID…' : 'GENERATE MY ID CARD'}</button>
    </form>
  </div></section></main>;
}
