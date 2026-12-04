import { Account, publicProfile } from '../models/platform.js';
import { fail } from '../lib/errors.js';
import { cookies, cookieOptions, sessionName } from './security.js';

export function checkIdentity(claims, config) {
  if (!claims?.uid || claims.email_verified !== true || claims.firebase?.sign_in_provider !== 'google.com') fail(403, 'Sign in with a verified Google institutional account.');
  const email = typeof claims.email === 'string' ? claims.email.toLowerCase() : '';
  if (!config.emailDomains.includes(email.split('@')[1]) || email.split('@').length !== 2) fail(403, 'Student features require an approved institutional email address.');
  if (config.production && !config.domainsApproved) fail(503, 'Institutional domain approval is not configured.');
  return { uid: claims.uid, email };
}
export function authMiddleware(identity, config) {
  return async (req, res, next) => {
    if (!identity) return res.status(503).json({ message: 'Google sign-in is not configured yet.', code: 'AUTH_NOT_CONFIGURED' });
    const token = cookies(req)[sessionName(config)];
    if (!token) return res.status(401).json({ message: 'Please sign in to continue.', code: 'SESSION_REQUIRED' });
    let claims;
    try { claims = await identity.verifySessionCookie(token, true); }
    catch { res.clearCookie(sessionName(config), cookieOptions(config)); return res.status(401).json({ message: 'Your session expired. Please sign in again.', code: 'SESSION_EXPIRED' }); }
    const verified = checkIdentity(claims, config);
    req.identity = verified;
    req.isAdmin = config.adminUids.includes(verified.uid);
    req.account = await Account.findOne({ firebaseUid: verified.uid }).select('+photo');
    if (!req.account || req.account.email !== verified.email) fail(409, 'Your verified account needs administrator review. No account was linked by email.');
    next();
  };
}
export function requireAdmin(req, _res, next) { if (!req.isAdmin) fail(403, 'Administrator access is required.'); next(); }
export async function recoverAccount(claims) {
  // Upsert only by verified UID. Different identities sharing an email cannot claim an account.
  try {
    return await Account.findOneAndUpdate({ firebaseUid: claims.uid }, { $setOnInsert: { firebaseUid: claims.uid, email: claims.email.toLowerCase(), name: String(claims.name || '').slice(0, 120) } }, { upsert: true, returnDocument: 'after', runValidators: true }).select('+photo');
  } catch (error) {
    if (error.code !== 11000) throw error;
    const existing = await Account.findOne({ firebaseUid: claims.uid }).select('+photo');
    if (existing && existing.email === claims.email.toLowerCase()) return existing;
    fail(409, 'This verified email belongs to another identity. Contact an administrator; records were not merged.');
  }
}
export const sessionView = req => ({ profile: publicProfile(req.account), isAdmin: req.isAdmin });
