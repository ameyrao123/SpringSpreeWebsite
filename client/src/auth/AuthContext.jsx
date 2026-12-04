import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api.js';
const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);
export function AuthProvider({ children }) {
  const [config, setConfig] = useState(null); const [user, setUser] = useState(null); const [loading, setLoading] = useState(true); const [notice, setNotice] = useState('');
  async function refresh() {
    try {
      const settings = await api('/config'); setConfig(settings);
      if (settings.authConfigured && settings.databaseReady) setUser(await api('/auth/me'));
    } catch (error) { if (error.status !== 401) setNotice(error.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { refresh(); const expire = () => { setUser(null); setNotice('Your session expired. Sign in again to continue.'); };
    window.addEventListener('spree:session-expired', expire); return () => window.removeEventListener('spree:session-expired', expire);
  }, []);
  async function login() {
    setNotice('');
    const { googleSignIn } = await import('./firebase.js');
    const idToken = await googleSignIn();
    const result = await api('/auth/session', { method: 'POST', body: { idToken } }); setUser(result); return result;
  }
  async function logout() { await api('/auth/logout', { method: 'POST' }); setUser(null); setNotice(''); window.location.assign('/'); }
  return <AuthContext.Provider value={{ config, user, setUser, loading, notice, login, logout, refresh }}>{children}</AuthContext.Provider>;
}
export function StudentGate({ children, admin = false }) {
  const { user, loading, config } = useAuth();
  if (loading) return <section className="panel" role="status">Checking your session…</section>;
  if (!user) return <section className="panel"><h2>Sign in to continue</h2><p>{config?.authConfigured ? 'Student features require your institutional Google account.' : 'Google sign-in is awaiting configuration. Public festival pages are available.'}</p><a className="button" href="/login">Student sign-in</a></section>;
  if (admin && !user.isAdmin) return <section className="panel"><h2>Administrator access required</h2><p>Your account has no management permissions.</p></section>;
  return children;
}
