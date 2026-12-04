import express from 'express';
import helmet from 'helmet';
import multer from 'multer';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { studentRoutes } from './routes/students.js';

export function createApp({ repository, config, serveClient = true }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/students', studentRoutes(repository, config));
  app.use('/api', (_req, res) => res.status(404).json({ message: 'API endpoint not found.' }));
  const dist = fileURLToPath(new URL('../../client/dist/', import.meta.url));
  if (serveClient && existsSync(dist)) {
    app.use(express.static(dist));
    // Keep old bookmarks and new clean URLs functional without a router dependency.
    app.get(['/', '/index.html', '/digital-id', '/digital-id.html', '/id-card', '/id-card.html'], (_req, res) => res.sendFile(`${dist}/index.html`));
  }
  app.use((_req, res) => res.status(404).json({ message: 'Page not found.' }));
  app.use((error, _req, res, _next) => {
    if (error.code === 11000) return res.status(409).json({ message: 'An ID already exists for this email or roll number.' });
    if (error instanceof multer.MulterError) return res.status(400).json({ message: error.code === 'LIMIT_FILE_SIZE' ? 'Photograph must be 2 MB or smaller.' : 'Invalid registration upload.' });
    const status = error.status === 400 || error.name === 'ValidationError' ? 400 : 500;
    res.status(status).json({ message: status === 400 ? error.message : 'Unable to complete your request. Please try again.' });
  });
  return app;
}
