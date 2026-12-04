import { useData } from '../hooks/useData.js';
export default function Footer() {
  const { data } = useData('/content');
  return <footer className="site-footer"><div><strong>SPRING SPREE '27</strong><p>NIT Warangal · Culture, creativity, community.</p></div>
    <nav aria-label="Footer"><a href="/about">About</a><a href="/contact">Contact & FAQ</a>{data?.content.socials.map(s => <a key={s.label} href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a>)}</nav>
    <small>Programme details will be published when confirmed by organisers.</small></footer>;
}
