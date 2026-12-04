import express from 'express';
import helmet from 'helmet';
import multer from 'multer';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { studentRoutes } from './routes/students.js';
import { config as defaults } from './config.js';
import { csrfProtection, limiter } from './middleware/security.js';
import { authMiddleware } from './middleware/auth.js';
import { authRoutes } from './routes/auth.js';
import { profileRoutes } from './routes/profile.js';
import { platformRoutes } from './routes/platform.js';
import { requireDatabase, database } from './services/database.js';

export function createApp({ repository, config: overrides, identity = null, serveClient = true }) {
  const config = { ...defaults, ...overrides };
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  app.use(helmet({ crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' }, contentSecurityPolicy: { directives: {
    'script-src': ["'self'", 'https://apis.google.com'],
    'connect-src': ["'self'", 'https://*.googleapis.com', 'https://*.firebaseapp.com'],
    'frame-src': ['https://*.firebaseapp.com', 'https://*.web.app'],
    'img-src': ["'self'", 'data:', 'blob:', 'https:'],
    'upgrade-insecure-requests': config.production ? [] : null,
  } } }));
  app.use(express.json({ limit: '128kb' }));
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.get('/api/ready', (_req, res) => res.status(database.ready ? 200 : 503).json({ database: database.ready, transactions: database.transactions }));
  app.get('/api/config', (_req, res) => res.json({ authConfigured: Boolean(identity), databaseReady: database.ready,
    domainsApproved: config.domainsApproved, studentDomains: config.emailDomains, prototypeEnabled: !identity && config.allowDevRegistration && !config.production }));
  const csrf = csrfProtection(config); const authenticate = authMiddleware(identity, config);
  const writeLimit = limiter('write', 60);
  app.use('/api/auth', authRoutes({ identity, config, csrf, authenticate, ready: requireDatabase, loginLimit: limiter('login', 20) }));
  app.use('/api/profile', requireDatabase, authenticate, writeLimit, profileRoutes({ csrf, config }));
  app.use('/api', limiter('api', 300), platformRoutes({ config, csrf, ready: requireDatabase, authenticate, writeLimit }));
  if (repository) app.use('/api/students', (req, res, next) => req.method === 'GET' ? next() : csrf.verify(req, res, next), studentRoutes(repository, { ...config, allowDevRegistration: !identity && config.allowDevRegistration }));
  app.use('/api', (_req, res) => res.status(404).json({ message: 'API endpoint not found.' }));
  const dist = fileURLToPath(new URL('../../client/dist/', import.meta.url));
  if (serveClient && existsSync(dist)) {
    app.use(express.static(dist));
    // Keep old bookmarks and new clean URLs functional without a router dependency.
    app.get(['/', '/index.html', '/digital-id', '/digital-id.html', '/id-card', '/id-card.html', '/events', '/events/:slug', '/shows', '/sponsors', '/about', '/contact', '/login', '/profile', '/dashboard', '/admin', '/wrapped'], (_req, res) => res.sendFile(`${dist}/index.html`));
  }
  app.use((_req, res) => res.status(404).json({ message: 'Page not found.' }));
  app.use((error, _req, res, _next) => {
    if (res.headersSent) { res.end(); return; }
    if (error.code === 11000) return res.status(409).json({ message: 'An email, roll number, event slug or event participation is already in use. No records were overwritten.' });
    if (error instanceof multer.MulterError) return res.status(400).json({ message: error.code === 'LIMIT_FILE_SIZE' ? 'Photograph must be 2 MB or smaller.' : 'Invalid registration upload.' });
    const status = error.safeMessage && [400, 401, 403, 404, 409, 503].includes(error.status) ? error.status : error.status === 400 || error.name === 'ValidationError' || error.name === 'CastError' ? 400 : error.status === 413 ? 413 : 500;
    res.status(status).json({ message: error.safeMessage ? error.message : status === 400 || status === 413 ? 'Please check the supplied details and request size.' : 'Unable to complete your request. Please try again.', code: error.safeMessage ? error.code : 'REQUEST_FAILED' });
  });
  return app;
}
