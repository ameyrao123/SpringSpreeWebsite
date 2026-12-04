import { test, expect } from '@playwright/test';
import { defaultContent, draftEvents } from '../../server/src/content/defaults.js';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/config', route => route.fulfill({ json: { prototypeEnabled: true, authConfigured: false, databaseReady: false, studentDomains: ['student.nitw.ac.in'] } }));
  await page.route('**/api/content', route => route.fulfill({ json: { content: defaultContent } }));
  await page.route('**/api/events', route => route.fulfill({ json: { events: draftEvents.map(event => ({ ...event, availability: 'closed' })), draft: true } }));
  await page.route('**/api/auth/csrf', route => route.fulfill({ json: { token: 'mock-csrf' } }));
});

const student = { id: '000000000000000000000001', name: 'Test Student', rollNumber: '22ABC001', email: 'test@student.nitw.ac.in', hasPhoto: false };
async function fill(page) {
  await page.getByLabel('Full Name').fill(student.name);
  await page.getByLabel('Roll Number').fill(student.rollNumber);
  await page.getByLabel('Email Address').fill(student.email);
}

test('preserves home, menu interaction, old URLs and mobile layout', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/index.html');
  await expect(page.getByRole('heading', { name: 'A Celebration Beyond Boundaries' })).toBeVisible();
  const menu = page.getByRole('button', { name: /navigation menu/ });
  const brandBounds = await page.locator('.brand').boundingBox();
  const menuBounds = await menu.boundingBox();
  expect(brandBounds.x + brandBounds.width).toBeLessThanOrEqual(menuBounds.x);
  await menu.click(); await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape'); await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await menu.click(); await page.getByRole('link', { name: 'DIGITAL ID CARD' }).click();
  await expect(page).toHaveURL(/digital-id.html$/);
  await expect(page.getByLabel('Full Name')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/mobile-registration.png', fullPage: true });
});
test('registration success redirects, survives reload, and downloads a PNG', async ({ page }) => {
  await page.route('**/api/students/register', route => route.fulfill({ status: 201, json: { student: { ...student, hasPhoto: true } } }));
  await page.route('**/api/students/*/photo', route => route.fulfill({ path: 'client/public/assets/red-smoke-texture.jpg', contentType: 'image/jpeg' }));
  await page.goto('/digital-id.html'); await fill(page);
  await page.getByLabel('Upload Your Photograph').setInputFiles('client/public/assets/red-smoke-texture.jpg');
  await page.getByRole('button', { name: 'GENERATE MY ID CARD' }).click();
  await expect(page).toHaveURL(/id-card.html$/);
  await expect(page.locator('#previewName')).toHaveText(student.name);
  await page.reload(); await expect(page.locator('#previewRoll')).toHaveText(student.rollNumber);
  await expect(page.locator('#previewPhoto')).toBeVisible();
  await expect.poll(() => page.locator('#previewPhoto').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'DOWNLOAD MY ID CARD' }).click();
  const download = await downloadEvent; expect(download.suggestedFilename()).toBe('Spring-Spree-27-ID.png');
  await download.saveAs('test-results/registration-id.png');
  await page.screenshot({ path: 'test-results/id-preview.png', fullPage: true });
});
test('empty and malformed stored student records return to registration', async ({ page }) => {
  await page.goto('/id-card.html'); await expect(page).toHaveURL(/digital-id.html$/);
  await page.evaluate(() => sessionStorage.setItem('springSpreeStudent', '{broken'));
  await page.goto('/id-card'); await expect(page).toHaveURL(/digital-id.html$/);
});
test('failure states allow retry; pending requests cannot be resubmitted', async ({ page }) => {
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  await page.route('**/api/students/register', async route => { await pending; await route.fulfill({ status: 503, json: { message: 'Please try again later.' } }); });
  await page.goto('/digital-id'); await fill(page);
  await page.getByRole('button', { name: 'GENERATE MY ID CARD' }).click();
  await expect(page.getByRole('button', { name: 'GENERATING YOUR ID' })).toBeDisabled();
  release(); await expect(page.getByRole('alert')).toContainText('Please try again later.');
  await expect(page.getByRole('button', { name: 'GENERATE MY ID CARD' })).toBeEnabled();
  await page.unroute('**/api/students/register');
  await page.route('**/api/students/register', route => route.fulfill({ status: 200, body: 'not JSON' }));
  await page.getByRole('button', { name: 'GENERATE MY ID CARD' }).click();
  await expect(page.getByRole('alert')).toContainText('incomplete registration');
  await page.unroute('**/api/students/register');
  await page.route('**/api/students/register', route => route.abort());
  await page.getByRole('button', { name: 'GENERATE MY ID CARD' }).click();
  await expect(page.getByRole('alert')).toContainText('Unable to connect');
});
test('reduced motion disables the original continuous animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/');
  expect(await page.locator('.hero-logo').evaluate(element => getComputedStyle(element).animationName)).toBe('none');
});
