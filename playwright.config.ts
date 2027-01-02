import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const executablePath = process.env.CHROMIUM_PATH || (existsSync(macChrome) ? macChrome : undefined);
const baseURL = 'http://127.0.0.1:4397';
export default defineConfig({
  testDir: 'tests',
  timeout: 20000,
  expect: { timeout: 4000 },
  use: {
    baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true,
    reducedMotion: 'reduce', launchOptions: { executablePath },
  },
  webServer: { command: 'pnpm preview --host 127.0.0.1 --port 4397', url: baseURL },
});
