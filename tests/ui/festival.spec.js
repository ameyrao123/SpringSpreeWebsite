import { test, expect } from '@playwright/test';
import sharp from 'sharp';
import { defaultContent } from '../../server/src/content/defaults.js';
const profile = { id: '000000000000000000000011', name: 'Test Student', rollNumber: 'MN23TEST', email: 'test@student.nitw.ac.in', phone: '9999999999', department: 'Electrical', year: 3, complete: true, hasPhoto: false };
const event = { _id: '000000000000000000000021', slug: 'test-solo', title: 'Test solo event', category: 'Music', mode: 'individual', description: 'Test programme fixture', rules: 'Follow the published rules.', eligibility: 'Institutional students', venue: 'Test venue', fields: [{ key: 'song', label: 'Song title', required: true, maxLength: 80 }], availability: 'open', capacity: null, occupied: 0, published: true, registrationOpen: true, minTeamSize: 2, maxTeamSize: 3 };
const content = { ...defaultContent, shows: [{ title: 'Test past show', status: 'past', year: '2026', type: 'pro-show', description: 'Test archive fixture' }], sponsors: [{ name: 'Test partner', tier: 'Title sponsors', logoUrl: '', website: 'https://example.com', wrapped: true }] };
async function mocks(page, { user = { profile, isAdmin: false }, configured = true, events = [event] } = {}) {
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname.replace('/api', '');
    const responses = {
      '/config': { authConfigured: configured, databaseReady: configured, prototypeEnabled: false, studentDomains: ['student.nitw.ac.in'] },
      '/content': { content }, '/events': { events }, '/auth/csrf': { token: 'test-token' }, '/auth/me': user || { message: 'Please sign in.', code: 'SESSION_REQUIRED' },
      '/dashboard': { registrations: [], studentId: profile.id }, '/wrapped': { name: profile.name, events: [], total: 0, sponsors: [] },
      '/admin/events': { events: [] }, '/admin/stats': { students: 1, events: 0, confirmed: 0, pendingTeams: 0 }, '/admin/registrations': { registrations: [], total: 0, page: 1 }, '/admin/content': { content },
    };
    if (path === '/auth/me' && !user) return route.fulfill({ status: 401, json: responses[path] });
    const detail = events.find(x => path === `/events/${x.slug}`);
    return route.fulfill({ json: detail ? { event: detail } : responses[path] || {} });
  });
}
test('all public pages work without login, including the past-show archive and sponsor tiers', async ({ page }) => {
  await mocks(page, { user: null }); await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/'); await expect(page.getByRole('heading', { name: 'A Celebration Beyond Boundaries' })).toBeVisible();
  await expect(page.locator('.countdown')).toHaveCount(0);
  await page.screenshot({ path: 'test-results/festival-home-mobile.png', fullPage: true });
  await page.goto('/events'); await page.getByLabel('Search events').fill('not-found'); await expect(page.getByText(/No events match/)).toBeVisible();
  await page.getByLabel('Search events').fill('solo'); await expect(page.getByRole('link', { name: event.title })).toBeVisible();
  await page.goto('/shows'); await page.getByLabel('Show archive').selectOption('past'); await expect(page.getByRole('heading', { name: 'Test past show' })).toBeVisible();
  await page.goto('/sponsors'); await expect(page.getByRole('heading', { name: 'Title sponsors' })).toBeVisible();
  await page.goto('/about'); await expect(page.getByRole('heading', { name: 'About NIT Warangal' })).toBeVisible();
  await page.goto('/contact'); await page.getByText('Can I browse without signing in?').click(); await expect(page.getByText(/Yes. Festival information/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('unconfigured/guest student pages stay gated and browser storage cannot impersonate an account', async ({ page }) => {
  await mocks(page, { user: null, configured: false }); await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Sign in to continue' })).toBeVisible();
  await page.evaluate(value => sessionStorage.setItem('springSpreeStudent', JSON.stringify(value)), { ...profile, roll: profile.rollNumber });
  await page.goto('/id-card.html'); await expect(page).toHaveURL(/digital-id.html$/);
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeDisabled();
  await expect(page.getByText(/awaiting Firebase and database/)).toBeVisible();
  await page.goto('/admin'); await expect(page.getByRole('heading', { name: 'Sign in to continue' })).toBeVisible();
});
test('profile edits use server identity and the card ignores legacy storage', async ({ page }) => {
  await mocks(page); let submitted;
  await page.route('**/api/profile', route => { submitted = route.request().postDataJSON(); return route.fulfill({ json: { profile: { ...profile, ...submitted } } }); });
  await page.goto('/profile'); await expect(page.getByLabel('Institutional email')).toHaveAttribute('readonly');
  await page.getByLabel('Full name').fill('Updated student'); await page.getByRole('button', { name: 'Save profile', exact: true }).click();
  await expect(page.getByText('Profile saved. You can use it for every event.')).toBeVisible(); expect(submitted.email).toBeUndefined(); expect(submitted.firebaseUid).toBeUndefined();
  await page.evaluate(() => sessionStorage.setItem('springSpreeStudent', JSON.stringify({ id: 'fake', name: 'Impersonator', roll: 'fake', email: 'fake@gmail.com' })));
  await page.goto('/id-card.html'); await expect(page.locator('#previewName')).toHaveText(profile.name);
  await expect(page.locator('#generatedId')).toContainText('STUDENT PROFILE CARD'); await expect(page.locator('#generatedId')).not.toContainText('OFFICIAL PARTICIPANT');
});
test('event-specific registration and team consent flow connect to the dashboard', async ({ page }) => {
  const teamEvent = { ...event, _id: '000000000000000000000022', slug: 'test-team', title: 'Test team event', mode: 'team', fields: [] };
  await mocks(page, { events: [event, teamEvent] }); let submitted;
  const pending = { _id: '000000000000000000000031', event: teamEvent, teamName: 'Test team', leader: 'other-leader', members: [profile.id, 'other-leader'], accepted: ['other-leader'], invitedEmails: [profile.email, 'other@student.nitw.ac.in'], status: 'pending' };
  await page.route('**/api/events/*/register', route => { submitted = route.request().postDataJSON(); expect(route.request().headers()['idempotency-key']).toBeTruthy(); return route.fulfill({ json: { registration: { ...pending, status: 'confirmed' } } }); });
  await page.goto('/events/test-solo'); await page.getByLabel('Song title *').fill('Test song'); await page.getByRole('button', { name: 'Confirm registration' }).click();
  await expect(page.getByRole('heading', { name: 'Registration confirmed' })).toBeVisible(); expect(submitted.answers.song).toBe('Test song');
  await page.goto('/events/test-team'); await page.getByLabel('Team name').fill('Test team'); await page.getByLabel("Other members' institutional emails").fill('other@student.nitw.ac.in');
  await page.getByRole('button', { name: 'Invite team members' }).click(); await expect.poll(() => submitted.memberEmails).toEqual(['other@student.nitw.ac.in']);
  await page.route('**/api/dashboard', route => route.fulfill({ json: { registrations: [pending], studentId: profile.id } }));
  await page.route('**/api/teams/*/respond', route => { expect(route.request().postDataJSON()).toEqual({ accept: true }); pending.status = 'confirmed'; pending.accepted.push(profile.id); return route.fulfill({ json: { registration: pending } }); });
  await page.goto('/dashboard'); await page.getByRole('button', { name: 'Accept invitation' }).click(); await expect(page.getByText('Registration confirmed · Attendance is not recorded here.')).toBeVisible();
});
test('Wrapped handles long text, many events, image failures, empty states and exact PNG dimensions', async ({ page }) => {
  await mocks(page);
  const summary = { name: 'A very long student name '.repeat(5), total: 17, events: Array.from({ length: 17 }, (_, i) => `${i + 1}. ${'An unusually long event title '.repeat(5)}`), sponsors: [{ name: 'Test partner', logoUrl: '/missing-logo.jpg' }] };
  await page.route('**/api/wrapped', route => route.fulfill({ json: summary }));
  await page.goto('/wrapped'); await expect(page.getByRole('button', { name: 'Download PNG' })).toBeEnabled();
  await page.getByRole('combobox', { name: /Summary page/ }).selectOption('4'); await expect(page.locator('.wrapped-preview canvas')).toHaveAttribute('aria-label', /page 5 of 5/); await expect(page.getByRole('button', { name: 'Download PNG' })).toBeEnabled();
  const waiting = page.waitForEvent('download'); await page.getByRole('button', { name: 'Download PNG' }).click(); const download = await waiting;
  await download.saveAs('test-results/wrapped-last-page.png'); const meta = await sharp(await download.path()).metadata(); expect([meta.width, meta.height]).toEqual([1080, 1920]);
  await page.setViewportSize({ width: 375, height: 812 }); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/wrapped-mobile.png', fullPage: true });
  await page.route('**/api/wrapped', route => route.fulfill({ json: { name: profile.name, total: 0, events: [], sponsors: [] } }));
  await page.reload(); await expect(page.getByText('Your first registration will start your festival story.')).toBeVisible();
});
test('session expiry while saving returns student pages to sign-in', async ({ page }) => {
  await mocks(page); await page.route('**/api/profile', route => route.fulfill({ status: 401, json: { message: 'Session expired.', code: 'SESSION_EXPIRED' } }));
  await page.goto('/profile'); await page.getByRole('button', { name: 'Save profile', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Sign in to continue' })).toBeVisible();
});
test('admin UI manages events/content while regular students cannot open it', async ({ page }) => {
  await mocks(page); await page.goto('/admin'); await expect(page.getByRole('heading', { name: 'Administrator access required' })).toBeVisible();
  await page.route('**/api/auth/me', route => route.fulfill({ json: { profile, isAdmin: true } }));
  let created; await page.route('**/api/admin/events', route => {
    if (route.request().method() === 'POST') { created = route.request().postDataJSON(); return route.fulfill({ json: { event: { ...created, _id: event._id, revision: 0 } } }); }
    return route.fulfill({ json: { events: created ? [{ ...created, _id: event._id, occupied: 0 }] : [] } });
  });
  await page.goto('/admin'); await page.getByRole('button', { name: 'Create event' }).click();
  await page.getByLabel('title', { exact: true }).fill('Test admin event'); await page.getByLabel('slug', { exact: true }).fill('test-admin'); await page.getByLabel('category', { exact: true }).fill('Music');
  await page.getByRole('button', { name: 'Save event', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Test admin event' })).toBeVisible(); expect(created.registrationOpen).toBe(false);
  await page.route('**/api/admin/content', route => route.fulfill({ json: { content } })); await page.getByRole('button', { name: 'Save public content' }).click(); await expect(page.getByText('Festival content saved.')).toBeVisible();
});
