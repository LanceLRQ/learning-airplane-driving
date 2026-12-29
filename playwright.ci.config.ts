import { defineConfig } from '@playwright/test'
import base from './playwright.config'

export default defineConfig({
  ...base,
  testMatch: [
    'homeResume.spec.ts', 'cockpit-loading.spec.ts', 'offline-packs.spec.ts',
    'backup.spec.ts', 'graphics-regression.spec.ts'
  ],
  timeout: 120_000,
  expect: {timeout:30_000},
  use: {...base.use, viewport:{width:1280, height:800}}
})
