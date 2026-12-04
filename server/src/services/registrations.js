import mongoose from 'mongoose';
import { createHash } from 'node:crypto';
import { Account, Event, Registration, Participation, complete } from '../models/platform.js';
import { fail, id, text } from '../lib/errors.js';

export function availability(event, now = new Date()) {
  if (!event.published || event.archived || !event.registrationOpen) return 'closed';
  if (event.opensAt && new Date(event.opensAt) > now) return 'not-open';
  if (event.deadline && new Date(event.deadline) < now) return 'closed';
  if (event.capacity !== null && event.capacity !== undefined && event.occupied >= event.capacity) return 'full';
  return 'open';
}
export function answersFor(event, input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail(400, 'Event answers must be an object.');
  if (Object.keys(input).some(key => !event.fields.some(field => field.key === key))) fail(400, 'Unknown event-specific field.');
  const answers = {};
  for (const field of event.fields) answers[field.key] = text(input[field.key] || '', field.label, field.maxLength || 500, field.required);
  return answers;
}
const eventWindow = () => ({ published: true, archived: false, registrationOpen: true, $expr: { $and: [
  { $or: [{ $eq: [{ $ifNull: ['$opensAt', null] }, null] }, { $lte: ['$opensAt', '$$NOW'] }] },
  { $or: [{ $eq: [{ $ifNull: ['$deadline', null] }, null] }, { $gte: ['$deadline', '$$NOW'] }] },
] } });
async function lockEvent(eventId, session, occupy = false) {
  const filter = { _id: eventId, ...eventWindow() };
  filter.$expr.$and.push({ $or: [{ $eq: ['$capacity', null] }, { $lt: ['$occupied', '$capacity'] }] });
  const event = await Event.findOneAndUpdate(filter, { $inc: { revision: 1, ...(occupy ? { occupied: 1 } : {}) } }, { session, returnDocument: 'after' });
  if (!event) fail(409, 'Registrations are closed, not yet open, or full.');
  return event;
}
function eligible(account, domains) {
  if (!complete(account) || !domains.includes(account.email.split('@')[1])) fail(400, 'All team members need eligible accounts and complete profiles.');
}
async function confirm(registration, session, domains) {
  const event = await lockEvent(registration.event, session, true);
  const accounts = await Account.find({ _id: { $in: registration.members } }).session(session);
  if (accounts.length !== registration.members.length) fail(400, 'A team member account is unavailable.');
  accounts.forEach(account => eligible(account, domains));
  if (event.mode === 'team' && (accounts.length < event.minTeamSize || accounts.length > event.maxTeamSize)) fail(400, 'Team size does not meet the event rules.');
  answersFor(event, registration.answers);
  for (const member of registration.members) await Participation.create([{ event: event._id, student: member, registration: registration._id }], { session });
  registration.status = 'confirmed'; registration.confirmedAt = new Date(); await registration.save({ session });
  return registration;
}
function conflict(error) {
  if (error.code === 11000) fail(409, 'A member is already registered for this event. No extra capacity was consumed.');
  throw error;
}
export async function registerForEvent(account, eventId, body, requestKey, domains) {
  id(eventId); eligible(account, domains);
  if (typeof requestKey !== 'string' || !/^[a-z\d-]{16,80}$/i.test(requestKey)) fail(400, 'A valid Idempotency-Key is required.');
  const hash = createHash('sha256').update(JSON.stringify({ eventId, body })).digest('hex');
  const existing = await Registration.findOne({ leader: account._id, $or: [{ requestKey }, { requestHash: hash }] });
  if (existing) { if (existing.requestHash !== hash) fail(409, 'This retry key belongs to a different request.'); return existing; }
  let result;
  try {
    await mongoose.connection.transaction(async session => {
      // A driver's transaction retry gets a new snapshot. Recover a request that
      // another concurrent attempt committed before rechecking a now-full event.
      const retry = await Registration.findOne({ leader: account._id, $or: [{ requestKey }, { requestHash: hash }] }).session(session);
      if (retry) { if (retry.requestHash !== hash) fail(409, 'This retry key belongs to a different request.'); result = retry; return; }
      const event = await lockEvent(eventId, session);
      const answers = answersFor(event, body.answers);
      let members = [account._id]; let emails = [account.email]; let teamName = '';
      if (event.mode === 'team') {
        teamName = text(body.teamName, 'Team name', 80);
        if (!Array.isArray(body.memberEmails) || body.memberEmails.length > 29 || body.memberEmails.some(x => typeof x !== 'string' || x.length > 254)) fail(400, 'Provide the email addresses of your team members.');
        emails = [account.email, ...body.memberEmails.map(x => x.trim().toLowerCase())];
        if (new Set(emails).size !== emails.length || emails.length < event.minTeamSize || emails.length > event.maxTeamSize) fail(400, 'Team size is invalid or a member was repeated. Include each other member once.');
        const accounts = await Account.find({ email: { $in: emails } }).sort({ _id: 1 }).session(session);
        if (accounts.length !== emails.length) fail(400, 'Every invited member must sign in and complete their profile first.');
        accounts.forEach(member => eligible(member, domains)); members = accounts.map(member => member._id);
      }
      const [registration] = await Registration.create([{ event: eventId, leader: account._id, members, invitedEmails: emails,
        teamName, answers, status: 'pending', accepted: [account._id], requestKey, requestHash: hash }], { session });
      result = event.mode === 'individual' ? await confirm(registration, session, domains) : registration;
    });
  } catch (error) {
    if (error.code === 11000 || error.status === 409) {
      const retry = await Registration.findOne({ leader: account._id, $or: [{ requestKey }, { requestHash: hash }] });
      if (retry?.requestHash === hash) return retry;
    }
    conflict(error);
  }
  return result;
}
export async function respondToInvitation(account, registrationId, accept, domains) {
  id(registrationId); let result;
  try {
    await mongoose.connection.transaction(async session => {
      const registration = await Registration.findOne({ _id: registrationId, members: account._id }).session(session);
      if (!registration) fail(404, 'Invitation not found.');
      if (registration.status !== 'pending') { result = registration; return; }
      // Serialise all accept/decline operations on this document.
      if (!accept) { registration.status = 'declined'; await registration.save({ session }); result = registration; return; }
      eligible(account, domains);
      if (!registration.accepted.some(member => String(member) === String(account._id))) registration.accepted.push(account._id);
      if (registration.accepted.length === registration.members.length) result = await confirm(registration, session, domains);
      else { await lockEvent(registration.event, session); await registration.save({ session }); result = registration; }
    });
  } catch (error) { conflict(error); }
  return result;
}
