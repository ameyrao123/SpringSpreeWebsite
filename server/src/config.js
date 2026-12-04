import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });
const production = process.env.NODE_ENV === 'production';
export const config = {
  production, host: process.env.HOST || '127.0.0.1',
  origin: process.env.APP_ORIGIN || (production ? '' : 'http://127.0.0.1:5173'),
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID || '',
  csrfSecret: process.env.CSRF_SECRET || (production ? '' : randomBytes(32).toString('hex')),
  adminUids: (process.env.ADMIN_FIREBASE_UIDS || '').split(',').map(x => x.trim()).filter(Boolean),
  domainsApproved: process.env.INSTITUTIONAL_DOMAINS_APPROVED === 'true',
  trustProxy: process.env.TRUST_PROXY_HOPS ? Number(process.env.TRUST_PROXY_HOPS) : false,
  port: Number(process.env.PORT || 8080),
  mongoUri: process.env.MONGODB_URI || '',
  allowDevRegistration: process.env.NODE_ENV !== 'production' && process.env.ALLOW_DEV_ID_REGISTRATION === 'true',
  emailDomains: (process.env.STUDENT_EMAIL_DOMAINS || 'student.nitw.ac.in').split(',').map(value => value.trim().toLowerCase()).filter(Boolean),
};
export function validateConfig(value = config) {
  try { if (new URL(value.origin).origin !== value.origin) throw new Error(); } catch { throw new Error('APP_ORIGIN must be an exact origin without a trailing slash or path.'); }
  if (!Number.isInteger(value.port) || value.port < 1 || value.port > 65535) throw new Error('Invalid PORT.');
  if (value.production && (!value.origin.startsWith('https://') || value.csrfSecret.length < 32)) throw new Error('Production requires HTTPS APP_ORIGIN and a CSRF_SECRET of at least 32 characters.');
  if (value.trustProxy !== false && (!Number.isInteger(value.trustProxy) || value.trustProxy < 0 || value.trustProxy > 5)) throw new Error('Invalid TRUST_PROXY_HOPS.');
  if (value.production && process.env.FIREBASE_AUTH_EMULATOR_HOST) throw new Error('Firebase emulators cannot be used in production.');
}
