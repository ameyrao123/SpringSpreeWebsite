import { Router } from 'express';
import { checkIdentity, recoverAccount, sessionView } from '../middleware/auth.js';
import { cookies, cookieOptions, sessionName } from '../middleware/security.js';
import { fail } from '../lib/errors.js';

export function authRoutes({ identity, config, csrf, authenticate, ready, loginLimit }) {
  const router = Router();
  router.get('/csrf', csrf.issue);
  router.post('/session', loginLimit, csrf.verify, ready, async (req, res) => {
    if (!identity) fail(503, 'Google sign-in is not configured yet.', 'AUTH_NOT_CONFIGURED');
    if (typeof req.body?.idToken !== 'string' || req.body.idToken.length > 10000) fail(400, 'A Google sign-in token is required.');
    let claims;
    try { claims = await identity.verifyIdToken(req.body.idToken, true); } catch { fail(401, 'Google sign-in could not be verified. Please sign in again.'); }
    const verified = checkIdentity(claims, config);
    const age = Date.now() / 1000 - claims.auth_time;
    if (!Number.isFinite(age) || age < -30 || age > 300) fail(401, 'Please sign in again to create a fresh session.');
    const account = await recoverAccount(claims);
    if (account.email !== verified.email) fail(409, 'Account email changed. Administrator review is required.');
    const expiresIn = 5 * 86400000;
    const cookie = await identity.createSessionCookie(req.body.idToken, { expiresIn });
    res.cookie(sessionName(config), cookie, { ...cookieOptions(config), maxAge: expiresIn });
    req.account = account; req.isAdmin = config.adminUids.includes(verified.uid);
    res.json(sessionView(req));
  });
  router.get('/me', ready, authenticate, (req, res) => res.json(sessionView(req)));
  router.post('/logout', csrf.verify, async (req, res) => {
    const token = cookies(req)[sessionName(config)];
    res.clearCookie(sessionName(config), cookieOptions(config));
    if (identity && token) {
      try { const claims = await identity.verifySessionCookie(token, true); await identity.revokeRefreshTokens(claims.uid); } catch { /* Expired/invalid cookies are still cleared. */ }
    }
    res.json({ signedOut: true });
  });
  return router;
}
