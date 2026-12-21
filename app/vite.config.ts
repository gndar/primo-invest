import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { budgetPlugin } from './tooling/budget';
import { cspPlugin } from './tooling/csp';
import { iconsPlugin } from './tooling/icons';
import { pwaPlugin } from './tooling/pwa';
import { tokensPlugin } from './tooling/tokens';

export default defineConfig({
  plugins: [react(), tokensPlugin(), cspPlugin(), iconsPlugin(), pwaPlugin(), budgetPlugin()],
  build: { manifest: true },
  server: { port: 5181 },
  preview: { port: 4183 },
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    setupFiles: ['test/setup.ts'],
    env: { TZ: 'Europe/Paris', LANG: 'fr_FR.UTF-8', LC_ALL: 'fr_FR.UTF-8' },
  },
});
