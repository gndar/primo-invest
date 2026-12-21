import { defineConfig } from '@playwright/test';

const widths = [768, 1440] as const;
const port = Number(process.env.E2E_PORT ?? 4183);

export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.spec.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${port}`, deviceScaleFactor: 2, locale: 'fr-FR', timezoneId: 'Europe/Paris' },
  webServer: { command: `npx vite preview --host 127.0.0.1 --port ${port} --strictPort`, port, reuseExistingServer: false },
  snapshotPathTemplate: '{testDir}/__screenshots__/{testFilePath}/{projectName}/{arg}{ext}',
  updateSnapshots: 'none',
  expect: { toHaveScreenshot: { animations: 'disabled', caret: 'hide' } },
  projects: [
    { name: 'w390', use: { viewport: { width: 390, height: 844 } }, grepInvert: /@reduce/ },
    ...widths.map((w) => ({ name: `w${w}`, use: { viewport: { width: w, height: 844 } }, grep: /@largeurs/ })),
    { name: 'reduce', use: { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' as const }, grep: /@reduce/ },
  ],
});
