import { useEffect, useRef, useState } from 'react';
import Page, { LoadState } from '../components/Page.jsx';
import { StudentGate } from '../auth/AuthContext.jsx';
import { useData } from '../hooks/useData.js';
import { renderWrapped, downloadCanvas } from '../services/wrapped.js';
function WrappedData() {
  const { data, ...state } = useData('/wrapped'); const [page, setPage] = useState(0); const [rendering, setRendering] = useState(true); const [error, setError] = useState(''); const preview = useRef(null); const canvas = useRef(null);
  const pages = Math.max(1, Math.ceil((data?.events.length || 0) / 4));
  useEffect(() => { if (!data) return; let active = true; setRendering(true); setError('');
    renderWrapped(data, page).then(result => { if (active) { canvas.current = result; preview.current?.replaceChildren(result); result.setAttribute('role', 'img'); result.setAttribute('aria-label', `${data.name}: ${data.total} event registrations, summary page ${page + 1} of ${pages}. Not an attendance record.`); } }).catch(() => { if (active) setError('Unable to render your summary. Try refreshing this page.'); }).finally(() => { if (active) setRendering(false); });
    return () => { active = false; };
  }, [data, page, pages]);
  return <><p>Built from your confirmed registrations. This summary does not imply attendance.</p><LoadState {...state} />{error && <p role="alert">{error}</p>}
    {data && <div className="wrapped-layout"><div className="wrapped-preview" ref={preview} /><section className="panel"><h3>{data.total} registered events</h3><p>Each PNG is exactly 1080 × 1920 pixels. Large collections continue across pages so every event remains readable.</p><label>Summary page<select value={page} onChange={e => setPage(Number(e.target.value))}>{Array.from({ length: pages }, (_, i) => <option key={i} value={i}>Page {i + 1} of {pages}</option>)}</select></label>
      <button disabled={rendering || Boolean(error)} onClick={async () => { try { await downloadCanvas(canvas.current, `Spring-Spree-27-Wrapped-${page + 1}.png`); } catch (failure) { setError(failure.message); } }}>{rendering ? 'Preparing your Wrapped…' : 'Download PNG'}</button>
      <h4>Included on this page</h4><ul>{data.events.slice(page * 4, page * 4 + 4).map((event, i) => <li key={i}>{event}</li>)}</ul>{!data.events.length && <p>Your first registration will start your festival story.</p>}
    </section></div>}
  </>;
}
export default function Wrapped() { return <Page title="Your festival, wrapped"><StudentGate><WrappedData /></StudentGate></Page>; }
