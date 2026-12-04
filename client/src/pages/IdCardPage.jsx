import { useEffect, useRef, useState } from 'react';
import IdCard from '../components/IdCard.jsx';
import { readStudent, studentPhotoUrl } from '../services/students.js';
import { useAuth } from '../auth/AuthContext.jsx';

export default function IdCardPage() {
  const [preview] = useState(readStudent);
  const { user, config, loading } = useAuth();
  const verified = Boolean(user);
  const student = user ? { ...user.profile, roll: user.profile.rollNumber } : config?.prototypeEnabled ? preview : null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const card = useRef(null);
  useEffect(() => { if (!loading && !student) window.location.replace('/digital-id.html'); }, [Boolean(student), loading]);
  if (!student || loading) return <main id="main-content" className="id-result-page"><p>Loading your profile…</p><a href="/digital-id.html">Open your profile</a></main>;
  async function download() {
    setBusy(true); setError('');
    try {
      const { default: html2canvas } = await import('html2canvas');
      await document.fonts.ready;
      await Promise.all(Array.from(card.current.querySelectorAll('img')).map(img => img.decode().catch(() => {})));
      const canvas = await html2canvas(card.current, {
        scale: 3, backgroundColor: null, useCORS: true, logging: false,
        onclone(doc) { const clone = doc.getElementById('generatedId'); clone.style.border = '1px solid rgba(70, 100, 170, 0.5)'; clone.style.outline = 'none'; },
      });
      const link = document.createElement('a');
      link.download = 'Spring-Spree-27-ID.png'; link.href = canvas.toDataURL('image/png'); link.click();
    } catch { setError('Unable to download your ID card. Please try again.'); }
    finally { setBusy(false); }
  }
  return <main id="main-content" className="id-result-page"><h2>YOUR SPRING SPREE ID</h2><p className="id-result-subtitle">{verified ? 'Student profile summary' : 'Unverified local preview'} · Not proof of registration or attendance</p>
    <IdCard student={student} verified={verified} photoUrl={verified ? student.hasPhoto ? '/api/profile/photo' : null : studentPhotoUrl(student)} ref={card} />
    {error && <p className="form-message" role="alert">{error}</p>}
    <button type="button" id="downloadId" disabled={busy} onClick={download}>{busy ? 'PREPARING DOWNLOAD…' : 'DOWNLOAD MY ID CARD'}</button>
  </main>;
}
