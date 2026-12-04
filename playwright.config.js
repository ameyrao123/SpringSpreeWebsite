import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/ui',
  use: { baseURL: 'http://127.0.0.1:5173', browserName: 'chromium', channel: process.env.PLAYWRIGHT_CHANNEL || undefined },
  webServer: { command: 'node node_modules/vite/bin/vite.js --config client/vite.config.js --host 127.0.0.1 --port 5173 --strictPort client', url: 'http://127.0.0.1:5173', reuseExistingServer: false },
});
