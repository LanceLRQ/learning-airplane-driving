import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  use: {
    channel: 'chrome', baseURL: 'http://127.0.0.1:15861',
    viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce'
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 15861 --strictPort',
    url: 'http://127.0.0.1:15861'
  }
})
