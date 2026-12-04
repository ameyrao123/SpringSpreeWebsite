import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import sharp from 'sharp';

async function api(t, { enabled = true, repository } = {}) {
  const rows = new Map();
  let sequence = 0;
  repository ||= {
    async create(data) {
      if ([...rows.values()].some(row => row.email === data.email || row.rollNumber === data.rollNumber)) throw Object.assign(new Error(), { code: 11000 });
      const row = { ...data, _id: (++sequence).toString(16).padStart(24, '0') };
      rows.set(row._id, row); return row;
    },
    async findPhoto(id, hash) { const row = rows.get(id); return row?.previewTokenHash === hash ? row : null; },
  };
  const app = createApp({ repository, config: { allowDevRegistration: enabled, emailDomains: ['student.nitw.ac.in'] }, serveClient: false });
  const server = await new Promise(resolve => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}`;
  const csrfResponse = await fetch(`${url}/api/auth/csrf`); const cookie = csrfResponse.headers.get('set-cookie').split(';')[0];
  const token = (await csrfResponse.json()).token;
  return { request: (path, options = {}) => fetch(`${url}/api${path}`, { ...options, headers: { origin: 'http://127.0.0.1:5173', cookie, 'x-csrf-token': token, ...options.headers } }) };
}
function registration(email = 'student@student.nitw.ac.in', roll = '22abc001') {
  const body = new FormData(); body.set('name', 'Test Student'); body.set('email', email); body.set('rollNumber', roll); return body;
}
const png = await sharp({ create: { width: 1, height: 1, channels: 3, background: '#fff' } }).png().toBuffer();

test('prototype API is gated off by default; health and unknown API are separate', async t => {
  const { request } = await api(t, { enabled: false });
  assert.equal((await request('/health')).status, 200);
  assert.equal((await request('/students/register', { method: 'POST', body: registration() })).status, 503);
  assert.equal((await request('/missing')).status, 404);
});
test('production cannot enable unauthenticated registration', async t => {
  const { request } = await api(t);
  const original = process.env.NODE_ENV; process.env.NODE_ENV = 'production';
  try { assert.equal((await request('/students/register', { method: 'POST', body: registration() })).status, 503); }
  finally { if (original === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = original; }
});
test('normalises fields, returns the existing contract, and rejects duplicate email/roll', async t => {
  const { request } = await api(t);
  const response = await request('/students/register', { method: 'POST', body: registration('STUDENT@student.nitw.ac.in') });
  assert.equal(response.status, 201);
  const { student } = await response.json();
  assert.equal(student.rollNumber, '22ABC001'); assert.equal(student.email, 'student@student.nitw.ac.in'); assert.equal(student.hasPhoto, false);
  assert.equal(Object.hasOwn(student, 'previewTokenHash'), false);
  assert.match(response.headers.get('set-cookie'), /HttpOnly/);
  assert.equal((await request('/students/register', { method: 'POST', body: registration() })).status, 409);
  assert.equal((await request('/students/register', { method: 'POST', body: registration('other@student.nitw.ac.in') })).status, 409);
});
test('validates institutional domain, required fields and unexpected multipart fields', async t => {
  const { request } = await api(t);
  for (const email of ['student@gmail.com', 'student@student.nitw.ac.in.attacker.test', 'student@@student.nitw.ac.in']) {
    assert.equal((await request('/students/register', { method: 'POST', body: registration(email) })).status, 400);
  }
  const missing = registration(); missing.delete('name');
  assert.equal((await request('/students/register', { method: 'POST', body: missing })).status, 400);
  const extra = registration(); extra.set('admin', 'true');
  assert.equal((await request('/students/register', { method: 'POST', body: extra })).status, 400);
});
test('photo bytes are private to the creating session', async t => {
  const { request } = await api(t);
  const body = registration(); body.set('photo', new Blob([png], { type: 'image/png' }), 'photo.png');
  const response = await request('/students/register', { method: 'POST', body });
  assert.equal(response.status, 201);
  const { student } = await response.json(); assert.equal(student.hasPhoto, true);
  const path = `/students/${student.id}/photo`;
  assert.equal((await request(path)).status, 401);
  const cookie = response.headers.get('set-cookie').split(';')[0];
  const photo = await request(path, { headers: { cookie } });
  assert.equal(photo.status, 200); assert.match(photo.headers.get('content-type'), /image\/jpeg/);
  const metadata = await sharp(Buffer.from(await photo.arrayBuffer())).metadata();
  assert.equal(metadata.format, 'jpeg'); assert.equal(metadata.width, 1);
  assert.equal((await request(path, { headers: { cookie: `springSpreePreview=${'f'.repeat(64)}` } })).status, 404);
});
test('rejects spoofed image contents and oversized uploads', async t => {
  const { request } = await api(t);
  const fake = registration(); fake.set('photo', new Blob(['<script>bad</script>'], { type: 'image/png' }), 'fake.png');
  assert.equal((await request('/students/register', { method: 'POST', body: fake })).status, 400);
  const big = registration(); big.set('photo', new Blob([Buffer.alloc(2 * 1024 * 1024 + 1)], { type: 'image/png' }), 'big.png');
  const response = await request('/students/register', { method: 'POST', body: big });
  assert.equal(response.status, 400); assert.match((await response.json()).message, /2 MB/);
});
test('does not expose backend error details', async t => {
  const { request } = await api(t, { repository: { async create() { throw new Error('database secret'); } } });
  const response = await request('/students/register', { method: 'POST', body: registration() });
  assert.equal(response.status, 500); assert.equal((await response.text()).includes('database secret'), false);
});
