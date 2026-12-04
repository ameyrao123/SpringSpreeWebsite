import { Router } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import { Account, publicProfile } from '../models/platform.js';
import { fail, text } from '../lib/errors.js';

export function profileRoutes({ csrf, config }) {
  const router = Router();
  router.get('/', (req, res) => res.json({ profile: publicProfile(req.account) }));
  router.put('/', csrf.verify, async (req, res) => {
    const body = req.body || {};
    if (Object.keys(body).some(key => !['name', 'rollNumber', 'phone', 'department', 'year'].includes(key))) fail(400, 'Identity and email cannot be edited here.');
    const values = { name: text(body.name, 'Full name', 120), rollNumber: text(body.rollNumber, 'Roll number', 40).toUpperCase(),
      phone: text(body.phone, 'Phone number', 20), department: text(body.department, 'Department', 100), year: Number(body.year) };
    if (!/^[A-Z0-9-]{1,40}$/.test(values.rollNumber) || !/^\+?[\d ()-]{7,20}$/.test(values.phone) || !Number.isInteger(values.year) || values.year < 1 || values.year > 8) fail(400, 'Please check your roll number, phone number and year of study.');
    const profile = await Account.findByIdAndUpdate(req.account._id, { $set: values }, { returnDocument: 'after', runValidators: true }).select('+photo');
    res.json({ profile: publicProfile(profile) });
  });
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 0 } });
  router.put('/photo', csrf.verify, upload.single('photo'), async (req, res) => {
    if (!req.file) fail(400, 'Choose a photograph.');
    let photo;
    try {
      const image = sharp(req.file.buffer, { limitInputPixels: 16000000, animated: false });
      const meta = await image.metadata();
      if (!['jpeg', 'png', 'webp'].includes(meta.format) || meta.pages > 1 || meta.width > 4096 || meta.height > 4096) fail(400, 'Use a still JPEG, PNG or WebP at most 4096 pixels per side.');
      photo = await image.rotate().resize(512, 640, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
    } catch { fail(400, 'Use a valid JPEG, PNG or WebP photo up to 2 MB and 4096 pixels per side.'); }
    await Account.updateOne({ _id: req.account._id }, { $set: { photo } }); res.json({ saved: true });
  });
  router.get('/photo', (req, res) => {
    if (!req.account.photo) return res.status(404).json({ message: 'No photograph uploaded.' });
    res.type('image/jpeg').send(req.account.photo);
  });
  router.delete('/photo', csrf.verify, async (req, res) => { await Account.updateOne({ _id: req.account._id }, { $unset: { photo: 1 } }); res.json({ removed: true }); });
  return router;
}
