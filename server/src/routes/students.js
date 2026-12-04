import { Router } from 'express';
import multer from 'multer';
import { rateLimit } from 'express-rate-limit';
import { studentControllers } from '../controllers/students.js';

export function studentRoutes(repository, config) {
  const router = Router();
  router.use((_req, res, next) => {
    if (process.env.NODE_ENV === 'production' || !config.allowDevRegistration) {
      return res.status(503).json({ message: 'Digital ID registration is not available yet. Please try again later.' });
    }
    next();
  });
  router.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { message: 'Too many requests. Please try again later.' } }));
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 3, fieldSize: 512, parts: 4 } });
  const controller = studentControllers(repository, config.emailDomains);
  router.post('/register', upload.single('photo'), controller.register);
  router.get('/:id/photo', controller.photo);
  return router;
}
