import { defineConfig } from '@playwright/test';

const port = 2148;

export default defineConfig({
  testDir: './browser-tests',
  timeout: 75_000,
  workers: 1,
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined
  },
  webServer: {
    command: 'node browser-tests/start-server.js',
    url: `http://127.0.0.1:${port}`,
    env: { PORT: String(port) }
  }
});
