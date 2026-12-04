import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { connectDatabase, database } from '../src/services/database.js';
import { Account, Event, Registration, Participation } from '../src/models/platform.js';
import { Student } from '../src/models/Student.js';
import { registerForEvent, respondToInvitation } from '../src/services/registrations.js';
import { recoverAccount } from '../src/middleware/auth.js';
import { editEvent } from '../src/services/events.js';
import { csvCell } from '../src/lib/csv.js';
import sharp from 'sharp';

let replica, server, base; const identities = new Map();
const config = { production: false, origin: 'http://127.0.0.1:5173', csrfSecret: 'test-secret-of-at-least-32-characters',
  emailDomains: ['student.nitw.ac.in'], domainsApproved: true, adminUids: ['admin'], allowDevRegistration: false, trustProxy: false };
const identity = {
  async verifyIdToken(token) { if (!identities.has(token)) throw new Error(); return identities.get(token); },
  async createSessionCookie(token) { return token; },
  async verifySessionCookie(token) { if (!identities.has(token) || token === 'expired') throw new Error(); return identities.get(token); },
  async revokeRefreshTokens() {},
};
before(async () => {
  replica = await MongoMemoryReplSet.create({ binary: { downloadDir: fileURLToPath(new URL('../../.test-mongodb', import.meta.url)) }, replSet: { count: 1, storageEngine: 'wiredTiger' } });
  await connectDatabase(replica.getUri('spring_spree_test'), { test: true });
  const app = createApp({ config, identity, serveClient: false });
  server = await new Promise(resolve => { const current = app.listen(0, '127.0.0.1', () => resolve(current)); });
  base = `http://127.0.0.1:${server.address().port}`;
}, { timeout: 240000 });
after(async () => { if (server) await new Promise(resolve => server.close(resolve)); await mongoose.disconnect(); if (replica) await replica.stop(); });
let serial = 0;
async function account(prefix = 'student') {
  const key = `${prefix}${++serial}`;
  return Account.create({ firebaseUid: key, email: `${key}@student.nitw.ac.in`, name: `Test ${key}`, rollNumber: key.toUpperCase(), phone: '9999999999', department: 'Electrical', year: 3 });
}
async function event(mode = 'individual', values = {}) {
  return Event.create({ title: 'Integration test', slug: `integration-${randomUUID()}`, category: 'Test', mode, minTeamSize: 2, maxTeamSize: 3,
    published: true, registrationOpen: true, capacity: null, fields: [], ...values });
}
function claims(uid, values = {}) { const result = { uid, email: `${uid}@student.nitw.ac.in`, email_verified: true, name: 'Test student', firebase: { sign_in_provider: 'google.com' }, auth_time: Math.floor(Date.now() / 1000), ...values }; identities.set(uid, result); return result; }
async function browser() {
  const jar = new Map(); let csrf;
  const request = async (path, { method = 'GET', body, headers = {} } = {}) => {
    const multipart = body instanceof FormData;
    const response = await fetch(base + '/api' + path, { method, headers: { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '), origin: config.origin, ...(body && !multipart ? { 'content-type': 'application/json' } : {}), ...(csrf ? { 'x-csrf-token': csrf } : {}), ...headers }, body: body ? multipart ? body : JSON.stringify(body) : undefined });
    for (const cookie of response.headers.getSetCookie()) { const pair = cookie.split(';')[0]; jar.set(pair.slice(0, pair.indexOf('=')), pair.slice(pair.indexOf('=') + 1)); }
    return response;
  };
  csrf = (await (await request('/auth/csrf')).json()).token;
  return { request, jar };
}
test('process health is separate from replica-set readiness', async () => {
  assert.equal(database.transactions, true); assert.equal((await fetch(base + '/api/ready')).status, 200);
  database.ready = false;
  assert.equal((await fetch(base + '/api/health')).status, 200); assert.equal((await fetch(base + '/api/ready')).status, 503);
  database.ready = true;
});
test('auth rejects missing/invalid sessions, forged login, unverified/provider/domain and stale auth; CSRF covers login', async () => {
  const client = await browser();
  assert.equal((await client.request('/auth/me')).status, 401);
  assert.equal((await client.request('/auth/session', { method: 'POST', body: { idToken: 'bad' } })).status, 401);
  assert.equal((await client.request('/auth/session', { method: 'POST', headers: { 'x-csrf-token': 'bad' }, body: { idToken: 'bad' } })).status, 403);
  assert.equal((await client.request('/auth/session', { method: 'POST', headers: { origin: 'https://attacker.test' }, body: { idToken: 'bad' } })).status, 403);
  for (const [uid, values, status] of [['unverified', { email_verified: false }, 403], ['outside', { email: 'outside@gmail.com' }, 403], ['provider', { firebase: { sign_in_provider: 'password' } }, 403], ['old', { auth_time: 1 }, 401]]) {
    claims(uid, values); assert.equal((await client.request('/auth/session', { method: 'POST', body: { idToken: uid } })).status, status);
  }
  client.jar.set('spreeSession', 'expired'); assert.equal((await client.request('/auth/me')).status, 401);
});
test('verified UID recovery survives cleared storage and lost responses, with partial roll uniqueness', async () => {
  const identityA = claims('recover'); const [a, b] = await Promise.all([recoverAccount(identityA), recoverAccount(identityA)]);
  assert.equal(String(a._id), String(b._id));
  const first = await browser(); assert.equal((await first.request('/auth/session', { method: 'POST', body: { idToken: 'recover' } })).status, 200);
  const fresh = await browser(); const response = await fresh.request('/auth/session', { method: 'POST', body: { idToken: 'recover' } });
  assert.equal((await response.json()).profile.id, String(a._id));
  await recoverAccount(claims('another-incomplete'));
  assert.equal(await Account.countDocuments({ firebaseUid: 'recover' }), 1);
  assert.equal((await fresh.request('/admin/events')).status, 403);
  const forged = await fresh.request('/profile', { method: 'PUT', body: { name: 'Test', email: 'attacker@student.nitw.ac.in', role: 'admin' } }); assert.equal(forged.status, 400);
});
test('legacy prototype documents are never auto-attached to a verified identity', async () => {
  const old = await Student.create({ name: 'Unverified', email: 'legacy@student.nitw.ac.in', rollNumber: 'LEGACY', previewTokenHash: 'unverified', previewExpiresAt: new Date() });
  const verified = await recoverAccount(claims('legacy'));
  assert.notEqual(String(verified._id), String(old._id)); assert.equal(verified.rollNumber, undefined);
  await assert.rejects(() => recoverAccount(claims('different-uid', { email: 'legacy@student.nitw.ac.in' })), { status: 409 });
});
test('profile editing, roll uniqueness, ownership, admin authorization and CSV access are enforced', async () => {
  const a = await browser(); const b = await browser(); claims('profile-a'); claims('profile-b');
  await a.request('/auth/session', { method: 'POST', body: { idToken: 'profile-a' } }); await b.request('/auth/session', { method: 'POST', body: { idToken: 'profile-b' } });
  const fields = { name: 'A', rollNumber: 'UNIQUE-ROLL', phone: '9876543210', department: 'EE', year: 3 };
  assert.equal((await a.request('/profile', { method: 'PUT', body: fields })).status, 200);
  assert.equal((await b.request('/profile', { method: 'PUT', body: fields })).status, 409);
  assert.equal((await b.request('/profile/photo')).status, 404);
  const e = await event(); assert.equal((await a.request(`/admin/events/${e.id}/export`)).status, 403);
  claims('admin'); const admin = await browser(); await admin.request('/auth/session', { method: 'POST', body: { idToken: 'admin' } });
  assert.equal((await admin.request('/admin/stats')).status, 200);
  assert.equal((await admin.request(`/admin/events/${e.id}/export`)).status, 200);
  assert.equal((await admin.request('/admin/events', { method: 'POST', headers: { 'x-csrf-token': 'bad' }, body: {} })).status, 403);
});
test('individual registration requires profile, open window and valid event-specific fields', async () => {
  const a = await account(); const e = await event('individual', { fields: [{ key: 'song', label: 'Song', required: true, maxLength: 20 }] });
  const key = randomUUID();
  await assert.rejects(() => registerForEvent(a, e.id, {}, key, config.emailDomains), { status: 400 });
  const incomplete = await recoverAccount(claims('incomplete-register'));
  await assert.rejects(() => registerForEvent(incomplete, e.id, { answers: { song: 'Test' } }, key, config.emailDomains), { status: 400 });
  for (const patch of [{ registrationOpen: false }, { deadline: new Date(Date.now() - 10000) }, { opensAt: new Date(Date.now() + 100000) }]) {
    const closed = await event('individual', patch); await assert.rejects(() => registerForEvent(a, closed.id, {}, randomUUID(), config.emailDomains), { status: 409 });
  }
  assert.equal(await Registration.countDocuments({ event: e._id }), 0);
});
test('private photos and public admin images are bounded, re-encoded and owner-protected', async () => {
  const a = await browser(); const b = await browser(); claims('photo-a'); claims('photo-b');
  await a.request('/auth/session', { method: 'POST', body: { idToken: 'photo-a' } }); await b.request('/auth/session', { method: 'POST', body: { idToken: 'photo-b' } });
  const bytes = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#aa2244' } }).png().toBuffer();
  const form = new FormData(); form.set('photo', new Blob([bytes], { type: 'image/png' }), 'photo.png');
  assert.equal((await a.request('/profile/photo', { method: 'PUT', body: form })).status, 200);
  assert.equal((await a.request('/profile/photo')).status, 200); assert.equal((await b.request('/profile/photo')).status, 404);
  const oversized = await sharp({ create: { width: 4097, height: 1, channels: 3, background: '#fff' } }).png().toBuffer();
  const invalid = new FormData(); invalid.set('photo', new Blob([oversized], { type: 'image/png' }), 'large.png');
  assert.equal((await a.request('/profile/photo', { method: 'PUT', body: invalid })).status, 400);
  const admin = await browser(); claims('admin'); await admin.request('/auth/session', { method: 'POST', body: { idToken: 'admin' } });
  const asset = new FormData(); asset.set('image', new Blob([bytes], { type: 'image/png' }), 'logo.png');
  const uploaded = await admin.request('/admin/assets', { method: 'POST', body: asset }); assert.equal(uploaded.status, 201);
  const { url } = await uploaded.json(); const publicImage = await fetch(base + url); assert.equal(publicImage.status, 200);
  assert.equal((await sharp(Buffer.from(await publicImage.arrayBuffer())).metadata()).width, 8);
});
test('simultaneous identical requests and lost-response retry produce one confirmation and one capacity unit', async () => {
  const a = await account(); const e = await event('individual', { capacity: 1 }); const key = randomUUID(); const body = { answers: {} };
  const results = await Promise.all(Array.from({ length: 5 }, () => registerForEvent(a, e.id, body, key, config.emailDomains)));
  assert.equal(new Set(results.map(x => String(x._id))).size, 1);
  const retry = await registerForEvent(a, e.id, body, randomUUID(), config.emailDomains);
  assert.equal(String(retry._id), String(results[0]._id)); assert.equal((await Event.findById(e._id)).occupied, 1);
  assert.equal(await Participation.countDocuments({ event: e._id }), 1);
});
test('competing students cannot consume the final place twice', async () => {
  const students = []; for (let i = 0; i < 6; i++) students.push(await account()); const e = await event('individual', { capacity: 1 });
  const results = await Promise.allSettled(students.map(a => registerForEvent(a, e.id, {}, randomUUID(), config.emailDomains)));
  assert.equal(results.filter(x => x.status === 'fulfilled').length, 1); assert.equal((await Event.findById(e._id)).occupied, 1);
  assert.equal(await Registration.countDocuments({ event: e._id }), 1); assert.equal(await Participation.countDocuments({ event: e._id }), 1);
});
test('teams require verified existing complete members, consent, and safe retries; team capacity counts teams', async () => {
  const a = await account(); const b = await account(); const e = await event('team', { capacity: 1 });
  await assert.rejects(() => registerForEvent(a, e.id, { teamName: 'Test', memberEmails: ['missing@student.nitw.ac.in'] }, randomUUID(), config.emailDomains), { status: 400 });
  const body = { teamName: 'Test', memberEmails: [b.email] };
  const pending = await registerForEvent(a, e.id, body, randomUUID(), config.emailDomains); assert.equal(pending.status, 'pending'); assert.equal((await Event.findById(e._id)).occupied, 0);
  const repeat = await registerForEvent(a, e.id, body, randomUUID(), config.emailDomains); assert.equal(String(repeat._id), String(pending._id));
  const stranger = await account(); await assert.rejects(() => respondToInvitation(stranger, pending.id, true, config.emailDomains), { status: 404 });
  const results = await Promise.all([respondToInvitation(b, pending.id, true, config.emailDomains), respondToInvitation(b, pending.id, true, config.emailDomains)]);
  assert.ok(results.every(x => x.status === 'confirmed')); assert.equal((await Event.findById(e._id)).occupied, 1); assert.equal(await Participation.countDocuments({ event: e._id }), 2);
});
test('overlapping team members, failed final consent and expired deadlines roll back all capacity/membership writes', async () => {
  const a = await account(); const c = await account(); const b = await account(); const e = await event('team');
  const one = await registerForEvent(a, e.id, { teamName: 'One', memberEmails: [b.email] }, randomUUID(), config.emailDomains);
  const two = await registerForEvent(c, e.id, { teamName: 'Two', memberEmails: [b.email] }, randomUUID(), config.emailDomains);
  const result = await Promise.allSettled([respondToInvitation(b, one.id, true, config.emailDomains), respondToInvitation(b, two.id, true, config.emailDomains)]);
  assert.equal(result.filter(x => x.status === 'fulfilled').length, 1);
  assert.equal((await Event.findById(e._id)).occupied, 1); assert.equal(await Participation.countDocuments({ event: e._id }), 2);
  const failed = result[0].status === 'rejected' ? one : two; assert.equal((await Registration.findById(failed._id)).accepted.length, 1);
  const otherEvent = await event('team'); const pending = await registerForEvent(a, otherEvent.id, { teamName: 'Expired', memberEmails: [c.email] }, randomUUID(), config.emailDomains);
  await Event.updateOne({ _id: otherEvent._id }, { $set: { deadline: new Date(Date.now() - 1000) } });
  await assert.rejects(() => respondToInvitation(c, pending.id, true, config.emailDomains), { status: 409 });
  assert.equal((await Event.findById(otherEvent._id)).occupied, 0); assert.equal(await Participation.countDocuments({ event: otherEvent._id }), 0);
});
test('admin changes preserve history and reject incompatible schema/capacity reductions', async () => {
  const a = await account(); const e = await event(); await registerForEvent(a, e.id, {}, randomUUID(), config.emailDomains);
  const current = (await Event.findById(e._id)).toObject();
  await assert.rejects(() => editEvent(e.id, { ...current, mode: 'team' }), { status: 409 });
  await assert.rejects(() => editEvent(e.id, { ...current, revision: current.revision - 1 }), { status: 409 });
  const archived = await editEvent(e.id, { ...current, archived: true }); assert.equal(archived.archived, true); assert.equal(await Registration.countDocuments({ event: e._id }), 1);
  const b = await account(); const second = await event(); await registerForEvent(a, second.id, {}, randomUUID(), config.emailDomains); await registerForEvent(b, second.id, {}, randomUUID(), config.emailDomains);
  const twoPlaces = (await Event.findById(second._id)).toObject(); await assert.rejects(() => editEvent(second.id, { ...twoPlaces, capacity: 1 }), { status: 409 });
});
test('CSV neutralises formulas and quotes multiline values', () => {
  for (const input of ['=SUM(A1)', '+1', '-1', '@SUM', '  =bad', '\tbad']) assert.ok(csvCell(input).startsWith('"\''));
  assert.equal(csvCell('a,"b"\nc'), '"a,""b""\nc"');
});
test('full HTTP route flow persists a profile, event, confirmation, dashboard, Wrapped and safe admin export', async () => {
  const admin = await browser(); claims('admin'); await admin.request('/auth/session', { method: 'POST', body: { idToken: 'admin' } });
  const created = await admin.request('/admin/events', { method: 'POST', body: { title: 'Route flow test', slug: 'route-flow-test', category: 'Test', mode: 'individual', published: true, registrationOpen: true, capacity: 1, fields: [] } });
  assert.equal(created.status, 201); const { event: e } = await created.json();
  const student = await browser(); claims('route-student'); await student.request('/auth/session', { method: 'POST', body: { idToken: 'route-student' } });
  assert.equal((await student.request('/profile', { method: 'PUT', body: { name: '=TEST()', rollNumber: 'ROUTE-ROLL', phone: '9999999999', department: 'EE', year: 3 } })).status, 200);
  const confirmation = await student.request(`/events/${e._id}/register`, { method: 'POST', headers: { 'idempotency-key': randomUUID() }, body: { answers: {} } });
  assert.equal(confirmation.status, 200); assert.equal((await confirmation.json()).registration.status, 'confirmed');
  const dashboard = await (await student.request('/dashboard')).json(); assert.equal(dashboard.registrations.length, 1); assert.equal(dashboard.registrations[0].event.slug, e.slug);
  const wrapped = await (await student.request('/wrapped')).json(); assert.equal(wrapped.total, 1); assert.deepEqual(wrapped.events, [e.title]);
  const stranger = await browser(); claims('route-stranger'); await stranger.request('/auth/session', { method: 'POST', body: { idToken: 'route-stranger' } });
  assert.equal((await (await stranger.request('/dashboard')).json()).registrations.length, 0);
  const csv = await (await admin.request(`/admin/events/${e._id}/export`)).text(); assert.ok(csv.includes("'=TEST()"));
  assert.equal((await student.request('/auth/logout', { method: 'POST' })).status, 200);
  assert.equal((await student.request('/auth/me')).status, 401);
});
test('malformed JSON errors never echo request text', async () => {
  const response = await fetch(base + '/api/auth/session', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"private":"never-echo-this"' });
  assert.equal(response.status, 400); assert.equal((await response.text()).includes('never-echo-this'), false);
});
