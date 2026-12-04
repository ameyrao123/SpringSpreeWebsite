import { Content } from '../models/platform.js';
import { database } from './database.js';
import { defaultContent } from '../content/defaults.js';
import { text, fail, safeUrl } from '../lib/errors.js';
export async function festivalContent() {
  if (!database.ready) return defaultContent;
  const stored = await Content.findById('festival').lean();
  return { ...defaultContent, ...stored?.value };
}
const imageUrl = value => {
  if (typeof value === 'string' && /^\/api\/assets\/[a-f\d]{24}$/.test(value)) return value;
  return safeUrl(value || '');
};
export function validateContent(body) {
  const value = {
    introduction: text(body.introduction, 'Introduction', 3000),
    dateConfirmed: body.dateConfirmed === true, festivalDate: body.festivalDate || null,
    contactEmail: text(body.contactEmail || '', 'Contact email', 254, false), contactPhone: text(body.contactPhone || '', 'Contact phone', 40, false),
  };
  if (value.contactEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value.contactEmail)) fail(400, 'Invalid public contact email.');
  if (value.festivalDate && !Number.isFinite(Date.parse(value.festivalDate))) fail(400, 'Invalid festival date.');
  if (value.dateConfirmed && !value.festivalDate) fail(400, 'A confirmed date requires a festival date.');
  function list(key, max, convert) {
    if (!Array.isArray(body[key]) || body[key].length > max) fail(400, `Invalid ${key} list (maximum ${max}).`);
    value[key] = body[key].map(convert);
  }
  list('sponsors', 60, x => ({ name: text(x.name, 'Sponsor name', 100), tier: text(x.tier, 'Sponsor tier', 60), logoUrl: imageUrl(x.logoUrl), website: safeUrl(x.website), wrapped: x.wrapped === true }));
  list('shows', 60, x => ({ title: text(x.title, 'Show title', 150), type: ['pro-show', 'talk-show'].includes(x.type) ? x.type : 'pro-show',
    description: text(x.description || '', 'Show description', 2000, false), imageUrl: imageUrl(x.imageUrl), venue: text(x.venue || '', 'Show venue', 150, false),
    date: text(x.date || '', 'Show date', 80, false), status: ['past', 'announced', 'draft'].includes(x.status) ? x.status : 'draft', year: text(String(x.year || ''), 'Show year', 10, false) }));
  list('team', 80, x => ({ name: text(x.name, 'Team member name', 100), role: text(x.role, 'Team role', 100) }));
  list('socials', 10, x => ({ label: text(x.label, 'Social label', 60), url: safeUrl(x.url) }));
  list('announcements', 30, x => ({ title: text(x.title, 'Announcement title', 150), body: text(x.body, 'Announcement', 2000) }));
  list('faqs', 40, x => ({ question: text(x.question, 'FAQ question', 300), answer: text(x.answer, 'FAQ answer', 2000) }));
  if (value.sponsors.filter(x => x.wrapped).length > 6) fail(400, 'Choose at most six sponsors for Wrapped branding.');
  return value;
}
