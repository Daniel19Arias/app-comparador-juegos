import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

// Pruebas en navegador sobre la exportación web (npm run build:web:e2e). Todo el tráfico externo
// (Supabase, proxy de tiendas, imágenes) se simula en e2e/helpers.ts: no hay red real.
export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : undefined,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices['Desktop Chrome'],
    trace: 'off',
    serviceWorkers: 'block',
    screenshot: 'only-on-failure',
    // En local se puede apuntar a otro Chromium (PW_CHROMIUM_PATH); en CI se usa el que instala Playwright.
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  webServer: {
    command: `node e2e/serve.mjs dist-e2e ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
});
