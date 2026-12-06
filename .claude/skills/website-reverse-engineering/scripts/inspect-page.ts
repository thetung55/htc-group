/**
 * inspect-page.ts — inspect ONE page read-only and write a structured browser observation.
 * Extracts title, meta, headings, landmarks, navigation, links, buttons, form metadata (never values),
 * interactive widgets, tables, computed-style samples, CSS variables and media queries.
 */
import { parseArgs } from 'node:util';
import path from 'node:path';
import {
  SCROLL_SCRIPT,
  TOOL_VERSION,
  UsageError,
  buildScope,
  inScope,
  intOption,
  isRiskyUrl,
  looksBlocked,
  normalizeUrl,
  openBrowser,
  parseViewport,
  redactDeep,
  redactText,
  redactUrl,
  requireTargetUrl,
  resolveUserPath,
  runCli,
  slugForUrl,
  writeJson,
} from './lib/common.ts';
import { EXTRACT_SCRIPT, type Extraction } from './lib/extract.ts';

const USAGE = `Usage: npm run inspect -- --url <https://target/page> --out <output-dir> [options]

Writes <out>/raw/browser-observations/<slug>.json and screenshots to
<out>/raw/screenshots/<public|authenticated>/.

Required:
  --url <url>              Page to inspect (absolute http/https)
  --out <dir>              Project output dir, e.g. reverse-engineering/acme-corp

Options:
  --page-id <id>           Page ID to embed, e.g. PAGE-003
  --evidence-id <id>       Evidence ID to embed, e.g. EV-0012
  --viewport <WxH>         Viewport (default 1440x900)
  --access <kind>          public | authenticated (default: authenticated if --storage-state, else public)
  --storage-state <file>   Playwright storage state of a session the USER created (see save-session)
  --allow-origin <url>     Extra allowed origin (repeatable)
  --network                Also record XHR/fetch method, redacted URL, status and content type
  --no-screenshot          Do not capture screenshots
  --no-scroll              Do not scroll to trigger lazy content before capture
  --mask <css>             Extra selector to mask in screenshots (repeatable)
  --timeout-ms <n>         Navigation timeout (default 30000)
  --headed                 Show the browser window
  -h, --help               Show this help`;

interface NetworkEntry {
  method: string;
  url: string;
  status: number;
  resourceType: string;
  contentType?: string;
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      url: { type: 'string' },
      out: { type: 'string' },
      'page-id': { type: 'string' },
      'evidence-id': { type: 'string' },
      viewport: { type: 'string' },
      access: { type: 'string' },
      'storage-state': { type: 'string' },
      'allow-origin': { type: 'string', multiple: true },
      network: { type: 'boolean' },
      'no-screenshot': { type: 'boolean' },
      'no-scroll': { type: 'boolean' },
      mask: { type: 'string', multiple: true },
      'timeout-ms': { type: 'string' },
      headed: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
    strict: true,
  });

  const url = requireTargetUrl(values.url);
  if (!values.out) throw new UsageError('Missing required --out');
  if (isRiskyUrl(url)) throw new UsageError(`Refusing to open a URL that may cause a side effect: ${redactUrl(url)}`);
  const outDir = resolveUserPath(values.out);
  const viewport = parseViewport(values.viewport ?? '1440x900');
  const timeoutMs = intOption(values['timeout-ms'], '--timeout-ms', 30000, 1000, 180000);
  const storageState = values['storage-state'] ? resolveUserPath(values['storage-state']) : undefined;
  const access = values.access ?? (storageState ? 'authenticated' : 'public');
  if (access !== 'public' && access !== 'authenticated') throw new UsageError('--access must be public or authenticated');
  const scope = buildScope(url, values['allow-origin'] ?? []);
  if (!inScope(url, scope)) throw new UsageError('URL is outside the allowed origins');

  const slug = slugForUrl(url);
  const shotDir = path.join(outDir, 'raw', 'screenshots', access);
  const obsFile = path.join(outDir, 'raw', 'browser-observations', `${slug}.json`);
  const maskSelectors = ['input[type=password]', ...(values.mask ?? [])];

  const { browser, context, guard } = await openBrowser({ scope, viewport, storageState, headless: !values.headed });
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const network: NetworkEntry[] = [];
  const started = Date.now();
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(timeoutMs);
    page.on('console', (msg) => {
      if (msg.type() === 'error' && consoleErrors.length < 50) consoleErrors.push(redactText(msg.text()).slice(0, 300));
    });
    page.on('pageerror', (err) => {
      if (pageErrors.length < 50) pageErrors.push(redactText(err.message).slice(0, 300));
    });
    if (values.network) {
      page.on('response', (res) => {
        const req = res.request();
        const type = req.resourceType();
        if ((type === 'xhr' || type === 'fetch') && network.length < 300) {
          network.push({ method: req.method(), url: redactUrl(res.url()), status: res.status(), resourceType: type, contentType: res.headers()['content-type']?.split(';')[0] });
        }
      });
    }

    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: timeoutMs }).catch((err: Error) => {
      if (guard.blockedNavigations.length) {
        throw new Error(
          `Navigation was redirected to ${guard.blockedNavigations.at(-1)}, which is out of scope or risky, so it was blocked. ` +
            `If this is the login/SSO page, classify the URL as PROTECTED; add --allow-origin only if that origin is authorised.`,
        );
      }
      throw err;
    });
    await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => undefined);
    const loadMs = Date.now() - started;
    if (!values['no-scroll']) await page.evaluate(SCROLL_SCRIPT).catch(() => undefined);

    const redirectChain: string[] = [];
    for (let r = response?.request().redirectedFrom(); r; r = r.redirectedFrom()) redirectChain.unshift(redactUrl(r.url()));

    const extraction = (await page.evaluate(EXTRACT_SCRIPT)) as Extraction;
    const title = extraction.meta.title ?? '';
    const blocked = looksBlocked(title, extraction.mainTextExcerpt);

    const screenshots: Record<string, string> = {};
    if (!values['no-screenshot']) {
      const mask = maskSelectors.map((s) => page.locator(s));
      const base = `${slug}__${viewport.width}x${viewport.height}`;
      const full = path.join(shotDir, `${base}__full.png`);
      const view = path.join(shotDir, `${base}__viewport.png`);
      await page.screenshot({ path: full, fullPage: true, mask });
      await page.screenshot({ path: view, fullPage: false, mask });
      screenshots.fullPage = path.relative(outDir, full).replace(/\\/g, '/');
      screenshots.viewport = path.relative(outDir, view).replace(/\\/g, '/');
    }

    const observation = {
      tool: 'website-reverse-engineering/inspect-page',
      version: TOOL_VERSION,
      pageId: values['page-id'] ?? null,
      evidenceId: values['evidence-id'] ?? null,
      inspectedAt: new Date().toISOString(),
      requestedUrl: redactUrl(url),
      finalUrl: redactUrl(normalizeUrl(page.url()) ?? page.url()),
      redirectChain,
      httpStatus: response?.status() ?? null,
      access,
      viewport,
      loadMs,
      blockedOrChallengePage: blocked,
      screenshots,
      safety: {
        blockedNonGetRequests: guard.blockedNonGet,
        blockedNavigations: guard.blockedNavigations,
        maskedSelectors: maskSelectors,
        note: 'Read-only inspection. No input values, cookies, storage or headers collected. Text redacted for e-mails, phones and tokens.',
      },
      consoleErrors,
      pageErrors,
      network: values.network ? network : 'not recorded (use --network)',
      extraction: redactDeep(extraction),
    };
    await writeJson(obsFile, observation);

    const e = extraction;
    console.log(`Inspected ${redactUrl(url)} → HTTP ${observation.httpStatus}, "${redactText(title).slice(0, 80)}"`);
    console.log(
      `  headings=${e.headings.length} links=${e.links.length} buttons=${e.buttons.length} forms=${e.forms.length} widgets=${e.widgets.length} tables=${e.tables.length} consoleErrors=${consoleErrors.length}`,
    );
    if (blocked) console.log('  WARNING: page looks like a CAPTCHA/block page. Stop and report; do not evade.');
    if (guard.blockedNavigations.length) console.log(`  Navigation blocked (out of scope/risky): ${guard.blockedNavigations.join(', ')}`);
    console.log(`  Observation: ${obsFile}`);
    for (const s of Object.values(screenshots)) console.log(`  Screenshot:  ${path.join(outDir, s)}`);
  } finally {
    await browser.close();
  }
}

await runCli(USAGE, main);
