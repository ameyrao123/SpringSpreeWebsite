import { useEffect, useRef, useState } from 'react';
import IdCard from '../components/IdCard.jsx';
import { readStudent, studentPhotoUrl } from '../services/students.js';

export default function IdCardPage() {
  const [student] = useState(readStudent);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const card = useRef(null);
  useEffect(() => { if (!student) window.location.replace('/digital-id.html'); }, [student]);
  if (!student) return <main className="id-result-page"><p>No registration details found. Returning to registration…</p><a href="/digital-id.html">Register for your ID</a></main>;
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
  return <main className="id-result-page"><h2>YOUR SPRING SPREE ID</h2><p className="id-result-subtitle">Welcome to Spring Spree '27</p>
    <IdCard student={student} photoUrl={studentPhotoUrl(student)} ref={card} />
    {error && <p className="form-message" role="alert">{error}</p>}
    <button type="button" id="downloadId" disabled={busy} onClick={download}>{busy ? 'PREPARING DOWNLOAD…' : 'DOWNLOAD MY ID CARD'}</button>
  </main>;
}
