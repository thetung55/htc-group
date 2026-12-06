/**
 * capture-screenshots.ts — capture full-page and viewport screenshots for an EXPLICIT list of URLs
 * at one or more viewports. Read-only: GET navigation and scrolling only.
 */
import { parseArgs } from 'node:util';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import {
  SCROLL_SCRIPT,
  TOOL_VERSION,
  UsageError,
  buildScope,
  inScope,
  intOption,
  isNonHtml,
  isRiskyUrl,
  normalizeUrl,
  openBrowser,
  parseViewport,
  redactText,
  redactUrl,
  resolveUserPath,
  runCli,
  sleep,
  slugForUrl,
  writeJson,
} from './lib/common.ts';

const USAGE = `Usage: npm run screenshots -- (--urls <u1,u2> | --url-file <file>) --out <output-dir> [options]

Writes PNGs and manifest.json to <out>/raw/screenshots/<public|authenticated>/.
Only origins of the listed URLs are allowed unless --allow-origin restricts/extends it.

Required (one of):
  --urls <list>            Comma-separated absolute URLs
  --url-file <file>        Text file, one URL per line (# comments allowed)
  --out <dir>              Project output dir, e.g. reverse-engineering/acme-corp

Options:
  --viewports <list>       Comma-separated WxH (default 1440x900,768x1024,390x844)
  --allow-origin <url>     Allowed origin (repeatable). Default: origin of the first URL only
  --access <kind>          public | authenticated (default: authenticated if --storage-state, else public)
  --storage-state <file>   Playwright storage state of a session the USER created (see save-session)
  --max-pages <n>          Max URLs to capture (default 50, max 500)
  --delay-ms <n>           Delay between navigations (default 1000)
  --timeout-ms <n>         Navigation timeout (default 30000)
  --mask <css>             Extra selector to mask (repeatable); password inputs are always masked
  --viewport-only          Skip full-page screenshots
  --no-scroll              Do not scroll to trigger lazy content
  --headed                 Show the browser window
  -h, --help               Show this help`;

interface ManifestEntry {
  url: string;
  viewport: string;
  status: number | null;
  fullPage?: string;
  viewportShot?: string;
  capturedAt: string;
  skipped?: string;
  error?: string;
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      urls: { type: 'string' },
      'url-file': { type: 'string' },
      out: { type: 'string' },
      viewports: { type: 'string' },
      'allow-origin': { type: 'string', multiple: true },
      access: { type: 'string' },
      'storage-state': { type: 'string' },
      'max-pages': { type: 'string' },
      'delay-ms': { type: 'string' },
      'timeout-ms': { type: 'string' },
      mask: { type: 'string', multiple: true },
      'viewport-only': { type: 'boolean' },
      'no-scroll': { type: 'boolean' },
      headed: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
    strict: true,
  });

  if (!values.out) throw new UsageError('Missing required --out');
  let rawUrls: string[] = [];
  if (values.urls) rawUrls.push(...values.urls.split(','));
  if (values['url-file']) {
    const text = await readFile(resolveUserPath(values['url-file']), 'utf8');
    rawUrls.push(...text.split(/\r?\n/).map((l) => l.replace(/#.*$/, '')));
  }
  rawUrls = rawUrls.map((u) => u.trim()).filter(Boolean);
  if (!rawUrls.length) throw new UsageError('Provide --urls or --url-file with at least one URL');

  const maxPages = intOption(values['max-pages'], '--max-pages', 50, 1, 500);
  const delayMs = intOption(values['delay-ms'], '--delay-ms', 1000, 0, 60000);
  const timeoutMs = intOption(values['timeout-ms'], '--timeout-ms', 30000, 1000, 180000);
  const viewports = (values.viewports ?? '1440x900,768x1024,390x844').split(',').map(parseViewport);
  const storageState = values['storage-state'] ? resolveUserPath(values['storage-state']) : undefined;
  const access = values.access ?? (storageState ? 'authenticated' : 'public');
  if (access !== 'public' && access !== 'authenticated') throw new UsageError('--access must be public or authenticated');

  const first = normalizeUrl(rawUrls[0]);
  if (!first) throw new UsageError(`Invalid URL: ${rawUrls[0]}`);
  const allow = values['allow-origin'] ?? [];
  const scope = buildScope(allow.length ? allow[0] : first, allow.slice(1));

  const outDir = resolveUserPath(values.out);
  const shotDir = path.join(outDir, 'raw', 'screenshots', access);
  const manifest: ManifestEntry[] = [];
  const now = () => new Date().toISOString();

  const urls: string[] = [];
  for (const raw of rawUrls) {
    const n = normalizeUrl(raw);
    const reason = !n ? 'invalid URL' : !inScope(n, scope) ? 'outside allowed origins' : isRiskyUrl(n) ? 'risky path (possible side effect)' : isNonHtml(n) ? 'non-HTML resource' : undefined;
    if (reason || !n) {
      manifest.push({ url: redactUrl(raw), viewport: '-', status: null, capturedAt: now(), skipped: reason });
      console.log(`SKIP ${reason}: ${redactUrl(raw)}`);
      continue;
    }
    if (!urls.includes(n)) urls.push(n);
  }
  if (urls.length > maxPages) {
    console.log(`Limiting to --max-pages ${maxPages} of ${urls.length} URL(s).`);
    for (const u of urls.splice(maxPages)) manifest.push({ url: redactUrl(u), viewport: '-', status: null, capturedAt: now(), skipped: 'over --max-pages' });
  }

  const { browser, context, guard } = await openBrowser({ scope, viewport: viewports[0], storageState, headless: !values.headed });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(timeoutMs);
    const mask = ['input[type=password]', ...(values.mask ?? [])].map((s) => page.locator(s));
    let stopped = false;
    for (const url of urls) {
      if (stopped) break;
      const slug = slugForUrl(url);
      for (const vp of viewports) {
        const label = `${vp.width}x${vp.height}`;
        const entry: ManifestEntry = { url: redactUrl(url), viewport: label, status: null, capturedAt: now() };
        try {
          await page.setViewportSize(vp);
          const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
          await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => undefined);
          entry.status = res?.status() ?? null;
          if (entry.status === 429 || entry.status === 503) {
            entry.error = `HTTP ${entry.status}: rate limited/unavailable; stopping`;
            stopped = true;
            manifest.push(entry);
            break;
          }
          if (!values['no-scroll']) await page.evaluate(SCROLL_SCRIPT).catch(() => undefined);
          if (!values['viewport-only']) {
            const file = path.join(shotDir, `${slug}__${label}__full.png`);
            await page.screenshot({ path: file, fullPage: true, mask });
            entry.fullPage = path.relative(outDir, file).replace(/\\/g, '/');
          }
          const vfile = path.join(shotDir, `${slug}__${label}__viewport.png`);
          await page.screenshot({ path: vfile, fullPage: false, mask });
          entry.viewportShot = path.relative(outDir, vfile).replace(/\\/g, '/');
          console.log(`OK   ${label.padEnd(9)} ${entry.status ?? '-'} ${redactUrl(url)}`);
        } catch (err) {
          entry.error = guard.blockedNavigations.length
            ? `navigation blocked (out of scope/risky redirect): ${guard.blockedNavigations.at(-1)}`
            : redactText((err as Error).message.split('\n')[0]).slice(0, 300);
          console.log(`FAIL ${label.padEnd(9)} ${redactUrl(url)} — ${entry.error}`);
        }
        manifest.push(entry);
        if (delayMs) await sleep(delayMs);
      }
    }
  } finally {
    await browser.close();
  }

  const manifestFile = path.join(shotDir, 'manifest.json');
  await writeJson(manifestFile, {
    tool: 'website-reverse-engineering/capture-screenshots',
    version: TOOL_VERSION,
    generatedAt: now(),
    access,
    viewports: viewports.map((v) => `${v.width}x${v.height}`),
    blockedNonGetRequests: guard.blockedNonGet,
    entries: manifest,
  });
  console.log(`\nManifest: ${manifestFile}`);
}

await runCli(USAGE, main);
