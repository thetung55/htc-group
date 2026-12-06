/**
 * save-session.ts — let the USER log in manually in a visible browser, then save the Playwright
 * storage state so other scripts can inspect authenticated pages.
 *
 * The script never sees, types or stores the password: the user types it into the real browser.
 * The saved file DOES contain session cookies: keep it out of Git and out of the documentation,
 * and delete it when the analysis is finished.
 */
import { parseArgs } from 'node:util';
import { createInterface } from 'node:readline/promises';
import { spawnSync } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { UsageError, redactUrl, requireTargetUrl, resolveUserPath, runCli } from './lib/common.ts';

const USAGE = `Usage: npm run session -- --url <https://target/login> [--state-out <file>]

Opens a visible browser at the login page. Log in yourself (including MFA), then press Enter
in this terminal. The session is saved as a Playwright storage state file.

Options:
  --url <url>              Login page (absolute http/https)
  --state-out <file>       Where to save the session (default: <scripts>/.auth/session.json)
  --wait-url <regex>       Save automatically once the page URL matches (e.g. "/wp-admin/") instead of
                           waiting for Enter — use when the terminal is not interactive
  --timeout-min <n>        Give up after n minutes in --wait-url mode (default 10)
  -h, --help               Show this help

Security:
  - The file contains session cookies. It is git-ignored by default under .auth/.
  - Never place it inside reverse-engineering/ output or commit it.
  - Delete it when finished: the session stays valid until it expires or you log out.`;

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      url: { type: 'string' },
      'state-out': { type: 'string' },
      'wait-url': { type: 'string' },
      'timeout-min': { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
    strict: true,
  });
  const url = requireTargetUrl(values.url);
  const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
  const stateOut = values['state-out'] ? resolveUserPath(values['state-out']) : path.join(scriptsDir, '.auth', 'session.json');
  const normalized = stateOut.replace(/\\/g, '/');
  if (/\/(reverse-engineering|documentation|raw)\//i.test(normalized)) {
    throw new UsageError('Refusing to store a session file inside documentation/evidence folders. Choose a path under .auth/.');
  }
  await mkdir(path.dirname(stateOut), { recursive: true });

  const ignored = spawnSync('git', ['check-ignore', '-q', stateOut], { cwd: path.dirname(stateOut) });
  if (ignored.status === 1) {
    console.warn(`WARNING: ${stateOut} is NOT git-ignored. Add it to .gitignore before continuing.`);
  }

  const browser = await chromium.launch({ headless: false });
  try {
    const context = await browser.newContext({ viewport: null });
    const page = await context.newPage();
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    console.log(`Browser opened at ${redactUrl(url)}.`);
    console.log('Log in manually in the browser window (this script does not read what you type).');
    if (values['wait-url']) {
      const re = new RegExp(values['wait-url']);
      const minutes = Number(values['timeout-min'] ?? '10');
      console.log(`Waiting up to ${minutes} min for a URL matching ${re} ...`);
      await page.waitForURL((u) => re.test(u.toString()), { timeout: minutes * 60_000, waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(2000);
    } else {
      const rl = createInterface({ input: process.stdin, output: process.stdout });
      await rl.question('When you see the logged-in page, press Enter here to save the session... ');
      rl.close();
    }
    await context.storageState({ path: stateOut });
    console.log(`Session saved to ${stateOut}`);
    console.log('Pass it with --storage-state to discover/inspect/screenshots. Delete it when finished.');
  } finally {
    await browser.close();
  }
}

await runCli(USAGE, main);
