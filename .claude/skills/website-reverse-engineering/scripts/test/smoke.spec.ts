/**
 * Smoke tests: run each CLI against the local fixture site (127.0.0.1 only) and assert the
 * safety properties: bounded, in scope, robots respected, no POST/form submission, no logout,
 * sensitive query parameters and input values never stored.
 */
import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(scriptsDir, 'test', '.output');
const BASE = 'http://127.0.0.1:4789';
const TSX = path.join(scriptsDir, 'node_modules', 'tsx', 'dist', 'cli.mjs');

function run(script: string, args: string[]): string {
  return execFileSync(process.execPath, [TSX, path.join(scriptsDir, script), ...args], {
    cwd: scriptsDir,
    encoding: 'utf8',
    timeout: 150_000,
    env: { ...process.env, INIT_CWD: scriptsDir },
  });
}

async function serverLog(): Promise<{ method: string; url: string }[]> {
  return (await fetch(`${BASE}/__requests`)).json() as Promise<{ method: string; url: string }[]>;
}

test.beforeAll(() => rmSync(OUT, { recursive: true, force: true }));
test.beforeEach(async () => {
  await fetch(`${BASE}/__reset`);
});

test('discover: bounded, in scope, robots-aware, never opens logout or submits forms', async () => {
  run('discover.ts', ['--url', `${BASE}/`, '--out', OUT, '--max-pages', '8', '--max-depth', '2', '--delay-ms', '0']);
  const result = JSON.parse(readFileSync(path.join(OUT, 'raw/crawl/discovery.json'), 'utf8'));
  const records: { url: string; inspection: string; classification: string; skipReason?: string; depth: number }[] = result.records;
  const byPath = (p: string) => records.find((r) => new URL(r.url).pathname === p);

  expect(records.filter((r) => r.inspection === 'INSPECTED').length).toBeLessThanOrEqual(8);
  expect(records.every((r) => r.url.startsWith(BASE))).toBe(true);
  expect(records.every((r) => r.depth <= 2)).toBe(true);
  expect(byPath('/logout')?.inspection).toBe('SKIPPED');
  expect(byPath('/private/secret.html')?.skipReason).toContain('robots');
  expect(byPath('/files/brochure.pdf')?.skipReason).toContain('non-HTML');
  expect(byPath('/login.html')?.classification).toBe('AUTHENTICATION');
  expect(byPath('/admin')?.classification).toBe('PROTECTED');
  expect(byPath('/about/deep/level3.html')).toBeUndefined(); // depth 3 > max-depth 2

  const raw = readFileSync(path.join(OUT, 'raw/crawl/discovery.json'), 'utf8') + readFileSync(path.join(OUT, 'raw/crawl/url-inventory.draft.md'), 'utf8');
  expect(raw).not.toContain('abc123');
  expect(raw).not.toContain('s3cr3t');
  expect(raw).not.toContain('utm_source');

  const log = await serverLog();
  expect(log.filter((r) => r.method !== 'GET' && r.method !== 'HEAD')).toEqual([]);
  expect(log.some((r) => r.url.startsWith('/logout'))).toBe(false);
  expect(log.some((r) => r.url.startsWith('/private/'))).toBe(false);
});

test('inspect-page: extracts structure, never stores input values or contact data, blocks auto-submit', async () => {
  run('inspect-page.ts', ['--url', `${BASE}/contact.html`, '--out', OUT, '--page-id', 'PAGE-004', '--network']);
  const obsDir = path.join(OUT, 'raw/browser-observations');
  const file = readFileSync(path.join(obsDir, readdirSync(obsDir).find((f) => f.includes('contact'))!), 'utf8');
  const obs = JSON.parse(file);

  expect(obs.pageId).toBe('PAGE-004');
  expect(obs.extraction.forms[0].method).toBe('post');
  const names = obs.extraction.forms[0].fields.map((f: { name?: string }) => f.name);
  expect(names).toEqual(expect.arrayContaining(['name', 'email', 'topic', 'message', 'csrf']));
  expect(obs.safety.blockedNonGetRequests).toBeGreaterThanOrEqual(1);
  expect(file).not.toContain('prefilled-secret-value');
  expect(file).not.toContain('hidden-csrf-token-value');
  expect(existsSync(path.join(OUT, obs.screenshots.fullPage))).toBe(true);

  run('inspect-page.ts', ['--url', `${BASE}/`, '--out', OUT, '--no-screenshot']);
  const home = readFileSync(path.join(obsDir, readdirSync(obsDir).find((f) => !f.includes('contact'))!), 'utf8');
  expect(home).not.toContain('sales@fixture.test');
  expect(home).not.toContain('912 345 678');
  expect(home).toContain('[REDACTED_EMAIL]');
  expect(JSON.parse(home).extraction.cssVariables['--brand']).toBe('#0a66c2');

  const log = await serverLog();
  expect(log.filter((r) => r.method !== 'GET' && r.method !== 'HEAD')).toEqual([]);
});

test('capture-screenshots: multiple viewports, out-of-scope and risky URLs skipped', async () => {
  run('capture-screenshots.ts', [
    '--urls', `${BASE}/,${BASE}/about.html,https://example.com/,${BASE}/logout`,
    '--out', OUT, '--viewports', '1280x800,390x844', '--delay-ms', '0',
  ]);
  const manifest = JSON.parse(readFileSync(path.join(OUT, 'raw/screenshots/public/manifest.json'), 'utf8'));
  const ok = manifest.entries.filter((e: { viewportShot?: string }) => e.viewportShot);
  expect(ok.length).toBe(4);
  for (const e of ok) expect(existsSync(path.join(OUT, e.viewportShot))).toBe(true);
  expect(manifest.entries.find((e: { url: string }) => e.url.startsWith('https://example.com'))?.skipped).toContain('outside');
  expect(manifest.entries.find((e: { url: string }) => e.url.endsWith('/logout'))?.skipped).toContain('risky');

  const log = await serverLog();
  expect(log.some((r) => r.url.startsWith('/logout'))).toBe(false);
});

test('CLI rejects missing or invalid target URL', () => {
  expect(() => run('discover.ts', ['--out', OUT])).toThrow();
  expect(() => run('inspect-page.ts', ['--url', 'ftp://x', '--out', OUT])).toThrow();
});
