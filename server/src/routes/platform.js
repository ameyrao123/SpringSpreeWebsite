import { Router } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import mongoose from 'mongoose';
import { Account, Event, Registration, Content } from '../models/platform.js';
import { database } from '../services/database.js';
import { draftEvents } from '../content/defaults.js';
import { festivalContent, validateContent } from '../services/content.js';
import { availability, registerForEvent, respondToInvitation } from '../services/registrations.js';
import { validateEvent, editEvent } from '../services/events.js';
import { fail, id } from '../lib/errors.js';
import { requireAdmin } from '../middleware/auth.js';
import { csvRows } from '../lib/csv.js';
const assetSchema = new mongoose.Schema({ data: Buffer }, { bufferCommands: false });
export const Asset = mongoose.model('Asset', assetSchema);
const exposeEvent = event => ({ ...event, availability: availability(event), capacityUnit: event.mode === 'team' ? 'teams' : 'students' });
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function platformRoutes({ config, csrf, ready, authenticate, writeLimit }) {
  const router = Router();
  router.get('/content', async (_req, res) => res.json({ content: await festivalContent() }));
  router.get('/assets/:id', ready, async (req, res) => {
    const asset = await Asset.findById(id(req.params.id)).lean(); if (!asset) fail(404, 'Image not found.');
    res.type('image/jpeg').set('Cache-Control', 'public, max-age=3600').send(asset.data.buffer ? Buffer.from(asset.data.buffer) : asset.data);
  });
  router.get('/events', async (req, res) => {
    const search = String(req.query.search || '').slice(0, 100); const category = String(req.query.category || '').slice(0, 60);
    if (!database.ready) return res.json({ events: draftEvents.filter(x => (!category || x.category === category) && `${x.title} ${x.description}`.toLowerCase().includes(search.toLowerCase())).map(exposeEvent), draft: true });
    const query = { published: true, archived: false };
    if (search) query.title = { $regex: escapeRegex(search), $options: 'i' };
    if (category) query.category = category;
    const events = await Event.find(query).sort({ startsAt: 1, title: 1 }).limit(200).lean();
    res.json({ events: events.map(exposeEvent), draft: false });
  });
  router.get('/events/:slug', async (req, res) => {
    const event = database.ready ? await Event.findOne({ slug: req.params.slug, published: true }).lean() : draftEvents.find(x => x.slug === req.params.slug);
    if (!event) fail(404, 'Event not found.'); res.json({ event: exposeEvent(event) });
  });
  router.post('/events/:id/register', writeLimit, ready, authenticate, csrf.verify, async (req, res) => {
    const registration = await registerForEvent(req.account, req.params.id, req.body || {}, req.headers['idempotency-key'], config.emailDomains);
    res.status(200).json({ registration });
  });
  router.get('/dashboard', ready, authenticate, async (req, res) => {
    const registrations = await Registration.find({ members: req.account._id }).populate('event').sort({ createdAt: -1 }).limit(500).lean();
    // Account data is never populated for teammates: consent records expose IDs, not personal profiles.
    res.json({ registrations, studentId: String(req.account._id) });
  });
  router.post('/teams/:id/respond', writeLimit, ready, authenticate, csrf.verify, async (req, res) => {
    if (typeof req.body?.accept !== 'boolean') fail(400, 'Accept or decline the invitation.');
    res.json({ registration: await respondToInvitation(req.account, req.params.id, req.body.accept, config.emailDomains) });
  });
  router.get('/wrapped', ready, authenticate, async (req, res) => {
    const registrations = await Registration.find({ members: req.account._id, status: 'confirmed' }).populate('event', 'title').sort({ confirmedAt: 1 }).lean();
    const content = await festivalContent();
    res.json({ name: req.account.name, events: registrations.map(x => x.event?.title || 'Archived event'), total: registrations.length,
      sponsors: content.sponsors.filter(x => x.wrapped), label: 'Event registrations · Not an attendance record' });
  });
  router.use('/admin', ready, authenticate, requireAdmin);
  router.get('/admin/events', async (_req, res) => res.json({ events: await Event.find().sort({ createdAt: -1 }).limit(500).lean() }));
  router.post('/admin/events', writeLimit, csrf.verify, async (req, res) => res.status(201).json({ event: await Event.create(validateEvent(req.body || {})) }));
  router.put('/admin/events/:id', writeLimit, csrf.verify, async (req, res) => res.json({ event: await editEvent(req.params.id, req.body || {}) }));
  // Archiving is a normal revision-checked update. Never hard-delete history.
  router.get('/admin/stats', async (_req, res) => res.json({ students: await Account.countDocuments(), events: await Event.countDocuments(), confirmed: await Registration.countDocuments({ status: 'confirmed' }), pendingTeams: await Registration.countDocuments({ status: 'pending' }) }));
  async function records(req) {
    const query = {};
    if (req.query.event) query.event = id(String(req.query.event));
    if (['pending', 'confirmed', 'declined'].includes(req.query.status)) query.status = req.query.status;
    if (req.query.search) {
      const search = { $regex: escapeRegex(String(req.query.search).slice(0, 100)), $options: 'i' };
      const accounts = await Account.find({ $or: [{ name: search }, { email: search }, { rollNumber: search }] }).select('_id').limit(500).lean();
      query.$or = [{ teamName: search }, { members: { $in: accounts.map(x => x._id) } }];
    }
    const page = Math.max(1, Math.min(10000, Number(req.query.page) || 1));
    const rows = await Registration.find(query).populate('event', 'title').populate('members', 'name email rollNumber').sort({ createdAt: -1 }).skip((page - 1) * 100).limit(100).lean();
    return { registrations: rows, page, total: await Registration.countDocuments(query) };
  }
  router.get('/admin/registrations', async (req, res) => res.json(await records(req)));
  router.get('/admin/events/:id/export', writeLimit, async (req, res) => {
    const event = await Event.findById(id(req.params.id)).lean(); if (!event) fail(404, 'Event not found.');
    res.attachment(`spring-spree-${event.slug}.csv`).type('text/csv');
    res.write(csvRows([['Confirmation', 'Status', 'Event', 'Team', 'Name', 'Roll number', 'Institutional email', 'Confirmed at']]) + '\r\n');
    // Stream a cursor; don't accumulate a whole event export in application memory.
    for await (const registration of Registration.find({ event: event._id }).populate('members', 'name email rollNumber').sort({ createdAt: 1 }).cursor()) {
      if (res.destroyed) break;
      for (const member of registration.members) {
        const line = csvRows([[registration.id, registration.status, event.title, registration.teamName || '', member.name, member.rollNumber, member.email, registration.confirmedAt?.toISOString() || '']]).slice(1) + '\r\n';
        if (!res.write(line)) await new Promise(resolve => {
          const done = () => { res.off('drain', done); res.off('close', done); resolve(); };
          res.once('drain', done); res.once('close', done);
        });
      }
    }
    res.end();
  });
  router.get('/admin/content', async (_req, res) => res.json({ content: await festivalContent() }));
  router.put('/admin/content', writeLimit, csrf.verify, async (req, res) => {
    const value = validateContent(req.body || {}); await Content.updateOne({ _id: 'festival' }, { $set: { value } }, { upsert: true }); res.json({ content: value });
  });
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 0 } });
  router.post('/admin/assets', writeLimit, csrf.verify, upload.single('image'), async (req, res) => {
    if (!req.file) fail(400, 'Choose an image.'); let data;
    try {
      const image = sharp(req.file.buffer, { limitInputPixels: 16000000, animated: false }); const info = await image.metadata();
      if (!['png', 'jpeg', 'webp'].includes(info.format) || info.pages > 1 || info.width > 4096 || info.height > 4096) throw new Error();
      data = await image.rotate().resize(1200, 1200, { fit: 'inside', withoutEnlargement: true }).flatten({ background: '#ffffff' }).jpeg({ quality: 85 }).toBuffer();
    } catch { fail(400, 'Use a still JPEG, PNG or WebP up to 2 MB and 4096 pixels per side.'); }
    const asset = await Asset.create({ data }); res.status(201).json({ url: `/api/assets/${asset.id}` });
  });
  return router;
}
