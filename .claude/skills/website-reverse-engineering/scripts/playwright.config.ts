import { defineConfig } from '@playwright/test';

/**
 * Used only for the local smoke test (npm run test:smoke). It starts a fixture website on
 * 127.0.0.1 so the scripts are verified without contacting any third-party site.
 */
export const FIXTURE_PORT = 4789;

export default defineConfig({
  testDir: './test',
  timeout: 180_000,
  workers: 1,
  fullyParallel: false,
  reporter: 'list',
  webServer: {
    command: 'node ./node_modules/tsx/dist/cli.mjs ./test/fixture-server.ts',
    url: `http://127.0.0.1:${FIXTURE_PORT}/__health`,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
