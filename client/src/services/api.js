let csrfToken;
let csrfRequest;
export async function api(path, options = {}) {
  const method = options.method || 'GET';
  const headers = new Headers(options.headers);
  if (!['GET', 'HEAD'].includes(method)) {
    if (!csrfToken) {
      csrfRequest ||= fetch('/api/auth/csrf', { credentials: 'same-origin' }).then(async response => {
        if (!response.ok) throw new Error('Unable to secure this request. Refresh and try again.');
        csrfToken = (await response.json()).token;
      }).finally(() => { csrfRequest = null; });
      await csrfRequest;
    }
    headers.set('X-CSRF-Token', csrfToken);
  }
  let body = options.body;
  if (body && !(body instanceof FormData)) { headers.set('Content-Type', 'application/json'); body = JSON.stringify(body); }
  let response;
  try { response = await fetch(`/api${path}`, { ...options, method, headers, body, credentials: 'same-origin', signal: options.signal || AbortSignal.timeout(20000) }); }
  catch { throw new Error('Unable to reach the server. Check your connection and try again.'); }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (result.code === 'CSRF_INVALID') csrfToken = null;
    if (response.status === 401) window.dispatchEvent(new Event('spree:session-expired'));
    throw Object.assign(new Error(result.message || 'The request could not be completed.'), { status: response.status, code: result.code });
  }
  return result;
}
