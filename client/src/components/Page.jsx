export default function Page({ title, eyebrow = "SPRING SPREE '27", children }) {
  return <main className="page" id="main-content"><div className="page-heading"><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div>{children}</main>;
}
export function LoadState({ loading, error, reload }) {
  if (loading) return <p className="panel feedback-panel" role="status">Loading…</p>;
  if (error) return <div className="panel feedback-panel" role="alert"><p>{error}</p>{reload && <button type="button" onClick={reload}>Try again</button>}</div>;
  return null;
}
export function Empty({ children }) { return <p className="panel muted empty-state">{children}</p>; }
