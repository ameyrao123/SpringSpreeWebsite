export function fail(status, message, code = 'REQUEST_FAILED') {
  throw Object.assign(new Error(message), { status, code, safeMessage: true });
}
export function text(value, label, max = 200, required = true) {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) fail(400, `${label} is required and must be at most ${max} characters.`);
  return value.trim();
}
export const id = value => { if (!/^[a-f\d]{24}$/i.test(value || '')) fail(400, 'Invalid record identifier.'); return value; };
export const safeUrl = value => {
  const url = text(value || '', 'URL', 500, false);
  if (!url) return '';
  try { if (new URL(url).protocol === 'https:') return url; } catch {}
  fail(400, 'Use an HTTPS URL.');
};
