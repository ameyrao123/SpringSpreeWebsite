export const WRAPPED_WIDTH = 1080;
export const WRAPPED_HEIGHT = 1920;
export function wrapText(ctx, text, width) {
  const lines = []; let line = '';
  for (const word of String(text).trim().split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= width) { line = next; continue; }
    if (line) { lines.push(line); line = ''; }
    for (const character of word) {
      if (ctx.measureText(line + character).width > width && line) { lines.push(line); line = character; }
      else line += character;
    }
  }
  if (line) lines.push(line); return lines.length ? lines : [''];
}
function fitText(ctx, value, x, y, width, height, size = 64, color = '#fff') {
  let lines;
  do { ctx.font = `700 ${size}px Arial`; lines = wrapText(ctx, value, width); if (lines.length * size * 1.2 <= height) break; size -= 2; } while (size > 16);
  ctx.fillStyle = color; lines.forEach((line, i) => ctx.fillText(line, x, y + i * size * 1.2));
}
async function loadImage(url) {
  if (!url) return null;
  return new Promise(resolve => { const img = new Image(); const timeout = setTimeout(() => resolve(null), 4000); img.crossOrigin = 'anonymous'; img.onload = () => { clearTimeout(timeout); resolve(img); }; img.onerror = () => { clearTimeout(timeout); resolve(null); }; img.src = url; });
}
export async function renderWrapped(summary, page = 0) {
  const canvas = document.createElement('canvas'); canvas.width = WRAPPED_WIDTH; canvas.height = WRAPPED_HEIGHT;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 1080, 1920); gradient.addColorStop(0, '#500d2b'); gradient.addColorStop(0.4, '#121426'); gradient.addColorStop(1, '#101d48'); ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1080, 1920);
  ctx.strokeStyle = '#af546d'; ctx.lineWidth = 2; ctx.strokeRect(38, 38, 1004, 1844);
  const logo = await loadImage('/assets/spring-spree-logo-256.webp'); if (logo) ctx.drawImage(logo, 74, 76, 110, 110);
  ctx.fillStyle = '#ffc7d2'; ctx.font = '700 28px Arial'; ctx.fillText("SPRING SPREE '27", 212, 125); ctx.font = '24px Arial'; ctx.fillText('NIT WARANGAL', 212, 166);
  ctx.font = '700 34px Arial'; ctx.fillStyle = '#ff809e'; ctx.fillText('YOUR SPREE WRAPPED', 80, 266);
  fitText(ctx, summary.name || 'Your Spring Spree', 80, 354, 920, 270);
  ctx.fillStyle = '#fff'; ctx.font = '700 108px Arial'; ctx.fillText(String(summary.total), 80, 744); ctx.font = '32px Arial'; ctx.fillText('EVENT REGISTRATIONS', 80, 804);
  const events = summary.events.slice(page * 4, page * 4 + 4);
  if (!events.length) fitText(ctx, 'Your festival story is waiting. Discover an event and make it yours.', 80, 974, 900, 330, 48, '#d0d6ed');
  events.forEach((event, index) => { ctx.fillStyle = '#ff809e'; ctx.font = '24px Arial'; ctx.fillText(String(page * 4 + index + 1).padStart(2, '0'), 80, 938 + index * 176); fitText(ctx, event, 150, 938 + index * 176, 830, 148, 38); });
  const sponsors = summary.sponsors.slice(0, 6); const images = await Promise.all(sponsors.map(x => loadImage(x.logoUrl)));
  if (sponsors.length) {
    ctx.fillStyle = '#c8cee0'; ctx.font = '22px Arial'; ctx.fillText('WITH OUR PARTNERS', 80, 1666);
    sponsors.forEach((sponsor, index) => {
      const x = 80 + index * 152; const image = images[index];
      if (image) { const scale = Math.min(132 / image.width, 64 / image.height); ctx.drawImage(image, x, 1690, image.width * scale, image.height * scale); }
      else fitText(ctx, sponsor.name.length > 35 ? sponsor.name.slice(0, 32) + '…' : sponsor.name, x, 1710, 132, 64, 20, '#e4e7f3');
    });
  }
  ctx.fillStyle = '#c8cee0'; ctx.font = '22px Arial'; ctx.fillText('REGISTRATIONS ONLY · NOT AN ATTENDANCE RECORD', 80, 1815);
  const pages = Math.max(1, Math.ceil(summary.events.length / 4)); ctx.font = '20px Arial'; ctx.fillText(`SPRING SPREE 2027 · ${page + 1} / ${pages}`, 80, 1854);
  return canvas;
}
export function downloadCanvas(canvas, filename) {
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (!blob) { reject(new Error('Unable to create your PNG. Please try again.')); return; }
    const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = filename; link.click(); setTimeout(() => URL.revokeObjectURL(url), 30000); resolve();
  }, 'image/png'));
}
