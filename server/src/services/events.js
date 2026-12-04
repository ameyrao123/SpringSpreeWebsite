import mongoose from 'mongoose';
import { Event, Registration } from '../models/platform.js';
import { fail, text, id } from '../lib/errors.js';
export function validateEvent(body) {
  const value = {
    title: text(body.title, 'Title', 150), slug: text(body.slug, 'Slug', 100), category: text(body.category, 'Category', 60),
    description: text(body.description || '', 'Description', 5000, false), rules: text(body.rules || '', 'Rules', 5000, false),
    eligibility: text(body.eligibility || '', 'Eligibility', 2000, false), venue: text(body.venue || '', 'Venue', 200, false),
    mode: body.mode, minTeamSize: Number(body.minTeamSize ?? 2), maxTeamSize: Number(body.maxTeamSize ?? 5),
    capacity: body.capacity === null || body.capacity === '' || body.capacity === undefined ? null : Number(body.capacity),
    registrationOpen: body.registrationOpen === true, published: body.published === true, archived: body.archived === true, featured: body.featured === true,
  };
  if (!/^[a-z\d]+(?:-[a-z\d]+)*$/.test(value.slug) || !['individual', 'team'].includes(value.mode)) fail(400, 'Use a lowercase URL slug and a valid registration mode.');
  if (!Number.isInteger(value.minTeamSize) || !Number.isInteger(value.maxTeamSize) || value.minTeamSize < 2 || value.maxTeamSize < value.minTeamSize || value.maxTeamSize > 30) fail(400, 'Team sizes must be between 2 and 30.');
  if (value.capacity !== null && (!Number.isInteger(value.capacity) || value.capacity < 1)) fail(400, 'Capacity must be a positive integer or empty for unlimited.');
  for (const key of ['startsAt', 'opensAt', 'deadline']) {
    value[key] = body[key] ? new Date(body[key]) : null;
    if (value[key] && !Number.isFinite(value[key].getTime())) fail(400, 'Invalid event date.');
  }
  if (value.opensAt && value.deadline && value.opensAt > value.deadline) fail(400, 'Registration opening must precede the deadline.');
  if (value.startsAt && value.deadline && value.deadline > value.startsAt) fail(400, 'Registration deadline must not follow the event start.');
  if (!Array.isArray(body.fields || []) || (body.fields || []).length > 12) fail(400, 'An event can have at most 12 extra fields.');
  value.fields = (body.fields || []).map(field => {
    const key = text(field.key, 'Field key', 40); const label = text(field.label, 'Field label', 100); const maxLength = Number(field.maxLength || 500);
    if (!/^[a-z][a-z\d_]*$/.test(key) || ['constructor', 'prototype', '__proto__'].includes(key) || !Number.isInteger(maxLength) || maxLength < 1 || maxLength > 2000) fail(400, 'Invalid event field definition.');
    return { key, label, required: field.required === true, maxLength };
  });
  if (new Set(value.fields.map(x => x.key)).size !== value.fields.length) fail(400, 'Event field keys must be unique.');
  return value;
}
export async function editEvent(eventId, body) {
  id(eventId); const value = validateEvent(body); const revision = Number(body.revision); let result;
  if (!Number.isInteger(revision)) fail(400, 'Event revision is required. Refresh the event.');
  await mongoose.connection.transaction(async session => {
    const old = await Event.findById(eventId).session(session);
    if (!old) fail(404, 'Event not found.');
    if (old.revision !== revision) fail(409, 'This event changed. Refresh before saving.');
    if (value.capacity !== null && value.capacity < old.occupied) fail(409, 'Capacity cannot be smaller than confirmed registrations.');
    const hasHistory = await Registration.exists({ event: eventId }).session(session);
    if (hasHistory && (old.mode !== value.mode || old.minTeamSize !== value.minTeamSize || old.maxTeamSize !== value.maxTeamSize || JSON.stringify(old.fields.map(x => x.toObject())) !== JSON.stringify(value.fields))) fail(409, 'Registration mode, team sizes and extra fields cannot change after registration history exists. Archive this event and create another.');
    result = await Event.findOneAndUpdate({ _id: eventId, revision }, { $set: value, $inc: { revision: 1 } }, { session, returnDocument: 'after' });
    if (!result) fail(409, 'This event changed. Refresh before saving.');
  });
  return result;
}
