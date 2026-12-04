import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { rateLimit } from 'express-rate-limit';
import { RateBucket } from '../models/platform.js';
import { database } from '../services/database.js';
export function cookies(req) {
  return Object.fromEntries((req.headers.cookie || '').split(';').map(part => part.trim().split(/=(.*)/s).slice(0, 2)).filter(parts => parts.length === 2));
}
export const cookieOptions = c => ({ httpOnly: true, secure: c.production, sameSite: 'lax', path: '/' });
export const sessionName = c => c.production ? '__Host-spreeSession' : 'spreeSession';
const equal = (a, b) => typeof a === 'string' && typeof b === 'string' && Buffer.byteLength(a) === Buffer.byteLength(b) && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export function csrfProtection(config) {
  const name = config.production ? '__Host-spreeCsrf' : 'spreeCsrf';
  const sign = token => createHmac('sha256', config.csrfSecret).update(token).digest('hex');
  return {
    issue(req, res) {
      const [old, signature] = (cookies(req)[name] || '').split('.');
      const token = old?.length === 64 && equal(signature, sign(old)) ? old : randomBytes(32).toString('hex');
      res.cookie(name, `${token}.${sign(token)}`, { ...cookieOptions(config), maxAge: 5 * 86400000 }); res.json({ token });
    },
    verify(req, res, next) {
      const [token, signature] = (cookies(req)[name] || '').split('.');
      if (req.headers.origin !== config.origin || req.headers['sec-fetch-site'] === 'cross-site' || !token || !equal(signature, sign(token)) || !equal(token, req.headers['x-csrf-token'])) {
        return res.status(403).json({ message: 'Please refresh the page and try again.', code: 'CSRF_INVALID' });
      }
      next();
    },
  };
}
class MongoRateStore {
  constructor(prefix) { this.prefix = prefix; }
  init(options) { this.windowMs = options.windowMs; }
  bucket(key) { return `${this.prefix}:${Math.floor(Date.now() / this.windowMs)}:${key}`; }
  async increment(key) {
    const resetTime = new Date((Math.floor(Date.now() / this.windowMs) + 1) * this.windowMs); let row;
    try { row = await RateBucket.findOneAndUpdate({ _id: this.bucket(key) }, { $inc: { hits: 1 }, $setOnInsert: { expiresAt: resetTime } }, { upsert: true, returnDocument: 'after' }).lean(); }
    catch (error) { if (error.code !== 11000) throw error; row = await RateBucket.findOneAndUpdate({ _id: this.bucket(key) }, { $inc: { hits: 1 } }, { returnDocument: 'after' }).lean(); }
    return { totalHits: row.hits, resetTime };
  }
  async decrement(key) { await RateBucket.updateOne({ _id: this.bucket(key) }, { $inc: { hits: -1 } }); }
  async resetKey(key) { await RateBucket.deleteOne({ _id: this.bucket(key) }); }
}
export function limiter(prefix, limit = 120) {
  const options = { windowMs: 60000, limit, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Too many requests. Please wait a minute.' } };
  const memory = rateLimit(options); const shared = rateLimit({ ...options, store: new MongoRateStore(prefix) });
  return (req, res, next) => (database.ready ? shared : memory)(req, res, next);
}
