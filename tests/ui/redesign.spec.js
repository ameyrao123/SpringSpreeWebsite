import { test, expect } from '@playwright/test';
import { defaultContent, draftEvents } from '../../server/src/content/defaults.js';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/auth/me') return route.fulfill({ status: 401, json: { message: 'Please sign in.' } });
    const data = {
      '/api/config': { authConfigured: false, databaseReady: false, prototypeEnabled: false, studentDomains: ['student.nitw.ac.in'] },
      '/api/content': { content: defaultContent },
      '/api/events': { events: draftEvents.map(x => ({ ...x, availability: 'closed' })), draft: true },
    };
    return route.fulfill({ json: data[path] || {} });
  });
});

test('festival layout fits mobile, tablet and desktop with the original logo rotating', async ({ page }) => {
  for (const width of [320, 375, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 }); await page.goto('/');
    await expect(page.getByText('Draft examples only.', { exact: false })).toBeVisible();
    await expect(page.locator('.hero-logo')).toBeVisible();
    await expect(page.locator('.event-card').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const copy = await page.locator('.hero-copy').boundingBox();
    // Measure the non-rotating container: rotated image bounds vary during the animation.
    const logo = await page.locator('.logo-container').boundingBox();
    if (width > 760) expect(copy.x + copy.width).toBeLessThanOrEqual(logo.x);
    else expect(copy.y + copy.height).toBeLessThanOrEqual(logo.y);
    if ([375, 768, 1440].includes(width)) await page.screenshot({ path: `test-results/redesign-home-${width}.png`, fullPage: true });
  }
  const logo = page.locator('.hero-logo');
  const first = await logo.evaluate(el => getComputedStyle(el).transform);
  await expect.poll(() => logo.evaluate(el => getComputedStyle(el).transform)).not.toBe(first);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await logo.evaluate(el => getComputedStyle(el).animationName)).toBe('none');
});

test('desktop navigation remains keyboard accessible and every guest destination opens', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await page.goto('/');
  await expect(page.getByRole('heading', { name: 'A Celebration Beyond Boundaries' })).toBeVisible();
  await page.keyboard.press('Tab'); await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter'); await expect(page).toHaveURL(/#main-content$/);
  const destinations = await page.locator('#navigation a').evaluateAll(links => links.map(a => ({ label: a.textContent, href: a.getAttribute('href') })));
  for (const destination of destinations) {
    await page.locator('#navigation').getByRole('link', { name: destination.label, exact: true }).click();
    await expect(page.locator('main')).toBeVisible();
    expect(new URL(page.url()).pathname).toBe(new URL(destination.href, page.url()).pathname);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  for (const width of [320, 768]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/about', '/events', '/shows', '/sponsors', '/contact', '/login', '/digital-id.html']) {
      await page.goto(path); await expect(page.locator('main')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
});

test('decorative outlines stay behind opaque homepage cards', async ({ page }) => {
  // Keep all sampled cards inside the viewport so clipping is deterministic.
  await page.setViewportSize({ width: 1440, height: 3000 }); await page.goto('/');
  await expect(page.locator('.event-card').first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  const cards = await page.locator('.home-sections .event-card, .home-sections .shows-highlight, .home-sections #sponsors').all();
  const snapshots = [];
  for (const card of cards) {
    const box = await card.boundingBox();
    // Ignore rounded corners/borders: only compare each opaque card interior.
    const clip = { x: box.x + 8, y: box.y + 8, width: box.width - 16, height: box.height - 16 };
    snapshots.push({ clip, image: await page.screenshot({ clip }) });
  }
  await page.addStyleTag({ content: `
    .home-sections .introduction::before, .home-sections .introduction::after,
    .home-sections #events::before, .home-sections #events::after,
    .home-sections .shows-highlight::before, .home-sections .team-phrase::before,
    .home-sections #team::after { visibility: hidden !important; }
  ` });
  for (const snapshot of snapshots) {
    expect((await page.screenshot({ clip: snapshot.clip })).equals(snapshot.image)).toBe(true);
  }
});
