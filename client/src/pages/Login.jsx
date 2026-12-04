import { useState } from 'react';
import Page from '../components/Page.jsx';
import { useAuth } from '../auth/AuthContext.jsx';
export default function Login() {
  const { config, user, login, notice } = useAuth(); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  async function signIn() { setBusy(true); setError(''); try { const result = await login(); window.location.assign(result.profile.complete ? '/dashboard' : '/profile'); } catch (failure) { setError(failure.message); } finally { setBusy(false); } }
  return <Page title="Your festival starts here"><section className="panel narrow"><h3>Student sign-in</h3><p>Browse freely. Sign in with your institutional Google account for profiles, event registrations, teams and your festival Wrapped.</p>
    <p className="muted">Student domain: {config?.studentDomains?.join(', ') || 'student.nitw.ac.in'}. Email ownership is verified by Google.</p>
    {notice && <p role="status">{notice}</p>}{error && <p className="form-message" role="alert">{error}</p>}
    {user ? <a className="button" href="/dashboard">Open your dashboard</a> : <button disabled={busy || !config?.authConfigured || !config?.databaseReady} onClick={signIn}>{busy ? 'Signing in…' : 'Continue with Google'}</button>}
    {(!config?.authConfigured || !config?.databaseReady) && <p className="muted">Student sign-in is awaiting Firebase and database configuration. Public pages remain available.</p>}
  </section></Page>;
}
