/**
 * discover.ts — bounded, same-scope URL discovery (robots.txt + sitemap.xml + Playwright link crawl).
 * Read-only: it only performs GET navigations; it never clicks, types or submits forms.
 */
import { parseArgs } from 'node:util';
import path from 'node:path';
import type { BrowserContext, Page } from '@playwright/test';
import {
  TOOL_VERSION,
  UsageError,
  buildScope,
  inScope,
  intOption,
  isAuthLike,
  isNonHtml,
  isRiskyUrl,
  looksBlocked,
  mdEscape,
  normalizeUrl,
  openBrowser,
  readJsonIfExists,
  redactText,
  redactUrl,
  requireTargetUrl,
  resolveUserPath,
  runCli,
  sleep,
  writeJson,
  writeText,
  type NormalizeOptions,
  type Scope,
} from './lib/common.ts';
import { isAllowedByRobots, parseRobots, type RobotsRules } from './lib/robots.ts';

const USAGE = `Usage: npm run discover -- --url <https://target> --out <output-dir> [options]

Bounded URL discovery restricted to the target origin (plus --allow-origin).
Writes <out>/raw/crawl/{discovery.json, discovery-state.json, url-inventory.draft.md, robots.txt, sitemap-urls.txt}.

Required:
  --url <url>              Start URL (absolute http/https).
  --out <dir>              Project output dir, e.g. reverse-engineering/acme-corp

Options:
  --max-pages <n>          Max pages opened in the browser (default 50, max 2000)
  --max-depth <n>          Max link depth from the start URL (default 3, max 10)
  --delay-ms <n>           Delay after each page per worker (default 1000)
  --concurrency <n>        Parallel pages, 1-3 (default 1)
  --timeout-ms <n>         Navigation timeout (default 30000)
  --retries <n>            Retries on network error/timeout, 0-3 (default 1)
  --allow-origin <url>     Extra allowed origin (repeatable)
  --path-prefix <path>     Only crawl paths under this prefix (repeatable)
  --storage-state <file>   Playwright storage state of a session the USER created (see save-session)
  --strip-query            Drop all query strings when normalising URLs
  --keep-hash-routes       Keep SPA routes like #/page as distinct URLs
  --no-sitemap             Skip sitemap.xml discovery
  --no-browser             Sitemap/robots only; do not open pages
  --ignore-robots          Do not apply robots.txt rules (only with the site owner's permission)
  --resume                 Continue from <out>/raw/crawl/discovery-state.json
  --headed                 Show the browser window
  -h, --help               Show this help`;

type Classification = 'PUBLIC' | 'AUTHENTICATION' | 'PROTECTED' | 'ACCESSIBLE_WITH_SESSION' | 'UNKNOWN' | 'ERROR';
type Inspection = 'INSPECTED' | 'NOT_INSPECTED' | 'SKIPPED' | 'FAILED';

interface UrlRecord {
  url: string;
  sources: string[];
  depth: number;
  parent?: string;
  inspection: Inspection;
  classification: Classification;
  status?: number;
  finalUrl?: string;
  redirected?: boolean;
  title?: string;
  hasPasswordField?: boolean;
  linksFound?: number;
  skipReason?: string;
  error?: string;
  inspectedAt?: string;
}

interface QueueItem {
  url: string;
  depth: number;
  parent?: string;
}

interface CrawlState {
  tool: string;
  version: string;
  target: string;
  startedAt: string;
  updatedAt: string;
  config: Record<string, unknown>;
  queue: QueueItem[];
  records: Record<string, UrlRecord>;
  inspectedCount: number;
  stoppedReason?: string;
  blockedNonGetRequests: number;
  blockedNavigations: string[];
}

async function fetchText(url: string, timeoutMs: number): Promise<{ status: number; text: string } | undefined> {
  try {
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(timeoutMs) });
    const text = res.ok ? await res.text() : '';
    return { status: res.status, text };
  } catch {
    return undefined;
  }
}

function extractLocs(xml: string): { sitemaps: string[]; urls: string[] } {
  const decode = (s: string) =>
    s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").trim();
  const sitemaps = [...xml.matchAll(/<sitemap>[\s\S]*?<loc>([\s\S]*?)<\/loc>[\s\S]*?<\/sitemap>/gi)].map((m) => decode(m[1]));
  const urls = [...xml.matchAll(/<url>[\s\S]*?<loc>([\s\S]*?)<\/loc>[\s\S]*?<\/url>/gi)].map((m) => decode(m[1]));
  return { sitemaps, urls };
}

async function discoverSitemaps(
  origin: string,
  robots: RobotsRules,
  scope: Scope,
  norm: NormalizeOptions,
  timeoutMs: number,
  cap: number,
): Promise<{ urls: string[]; fetched: string[] }> {
  const queue = [...new Set([...robots.sitemaps, `${origin}/sitemap.xml`])].filter((s) => inScope(s, { origins: scope.origins, pathPrefixes: [] }));
  const fetched: string[] = [];
  const urls = new Set<string>();
  while (queue.length && fetched.length < 10 && urls.size < cap) {
    const sm = queue.shift()!;
    if (fetched.includes(sm) || sm.endsWith('.gz')) continue;
    fetched.push(sm);
    const res = await fetchText(sm, timeoutMs);
    if (!res || res.status >= 400) continue;
    const { sitemaps, urls: locs } = extractLocs(res.text);
    for (const s of sitemaps) if (!fetched.includes(s)) queue.push(s);
    for (const loc of locs) {
      const n = normalizeUrl(loc, undefined, norm);
      if (n && inScope(n, scope)) urls.add(n);
      if (urls.size >= cap) break;
    }
  }
  return { urls: [...urls], fetched };
}

function classify(rec: UrlRecord, usingSession: boolean, blockedRedirect: boolean): Classification {
  const s = rec.status ?? 0;
  if (s === 401 || s === 403) return 'PROTECTED';
  if (s >= 400) return 'ERROR';
  if (blockedRedirect) return isAuthLike(rec.url) ? 'AUTHENTICATION' : 'PROTECTED';
  if (rec.redirected && rec.finalUrl && isAuthLike(rec.finalUrl) && !isAuthLike(rec.url)) return 'PROTECTED';
  if (isAuthLike(rec.url) || rec.hasPasswordField) return 'AUTHENTICATION';
  if (s >= 200 && s < 400) return usingSession ? 'ACCESSIBLE_WITH_SESSION' : 'PUBLIC';
  return 'UNKNOWN';
}

function renderInventory(state: CrawlState): string {
  const rows = Object.values(state.records).sort((a, b) => a.depth - b.depth || a.url.localeCompare(b.url));
  const count = (pred: (r: UrlRecord) => boolean) => rows.filter(pred).length;
  const lines = [
    `# URL Inventory (draft, generated by discover.ts)`,
    ``,
    `- Target: ${redactUrl(state.target)}`,
    `- Generated: ${state.updatedAt}`,
    `- Discovered (in scope): ${rows.length}`,
    `- Inspected: ${count((r) => r.inspection === 'INSPECTED')} · Not inspected: ${count((r) => r.inspection === 'NOT_INSPECTED')} · Skipped: ${count((r) => r.inspection === 'SKIPPED')} · Failed: ${count((r) => r.inspection === 'FAILED')}`,
    `- Stopped reason: ${state.stoppedReason ?? 'completed within limits'}`,
    `- Blocked non-GET requests: ${state.blockedNonGetRequests} · Blocked navigations: ${state.blockedNavigations.length}`,
    ``,
    `> Classification is heuristic (status codes, redirects, auth-like paths, password fields). Confirm in analysis/url-inventory.md.`,
    ``,
    `| # | URL | Classification | Inspection | HTTP | Depth | Source | Title | Notes |`,
    `|---|---|---|---|---|---|---|---|---|`,
  ];
  rows.forEach((r, i) => {
    const notes = [r.redirected && r.finalUrl ? `→ ${redactUrl(r.finalUrl)}` : '', r.skipReason ?? '', r.error ?? ''].filter(Boolean).join('; ');
    lines.push(
      `| ${i + 1} | ${mdEscape(redactUrl(r.url))} | ${r.classification} | ${r.inspection} | ${r.status ?? ''} | ${r.depth} | ${r.sources.join(', ')} | ${mdEscape(r.title)} | ${mdEscape(notes)} |`,
    );
  });
  return lines.join('\n') + '\n';
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      url: { type: 'string' },
      out: { type: 'string' },
      'max-pages': { type: 'string' },
      'max-depth': { type: 'string' },
      'delay-ms': { type: 'string' },
      concurrency: { type: 'string' },
      'timeout-ms': { type: 'string' },
      retries: { type: 'string' },
      'allow-origin': { type: 'string', multiple: true },
      'path-prefix': { type: 'string', multiple: true },
      'storage-state': { type: 'string' },
      'strip-query': { type: 'boolean' },
      'keep-hash-routes': { type: 'boolean' },
      'no-sitemap': { type: 'boolean' },
      'no-browser': { type: 'boolean' },
      'ignore-robots': { type: 'boolean' },
      resume: { type: 'boolean' },
      headed: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
    strict: true,
  });

  const target = requireTargetUrl(values.url);
  if (!values.out) throw new UsageError('Missing required --out');
  const outDir = resolveUserPath(values.out);
  const crawlDir = path.join(outDir, 'raw', 'crawl');
  const stateFile = path.join(crawlDir, 'discovery-state.json');

  const maxPages = intOption(values['max-pages'], '--max-pages', 50, 1, 2000);
  const maxDepth = intOption(values['max-depth'], '--max-depth', 3, 0, 10);
  let delayMs = intOption(values['delay-ms'], '--delay-ms', 1000, 0, 60000);
  const concurrency = intOption(values.concurrency, '--concurrency', 1, 1, 3);
  const timeoutMs = intOption(values['timeout-ms'], '--timeout-ms', 30000, 1000, 180000);
  const retries = intOption(values.retries, '--retries', 1, 0, 3);
  const norm: NormalizeOptions = { stripQuery: !!values['strip-query'], keepHashRoutes: !!values['keep-hash-routes'] };
  const scope = buildScope(target, values['allow-origin'] ?? [], values['path-prefix'] ?? []);
  if (!inScope(target, scope)) throw new UsageError('The start URL is outside the configured --path-prefix scope');
  const storageState = values['storage-state'] ? resolveUserPath(values['storage-state']) : undefined;
  const usingSession = !!storageState;
  const respectRobots = !values['ignore-robots'];
  const origin = new URL(target).origin;

  // ---------- robots.txt ----------
  const robotsRes = await fetchText(`${origin}/robots.txt`, timeoutMs);
  const robotsText = robotsRes && robotsRes.status < 400 ? robotsRes.text : '';
  if (!robotsRes) {
    console.warn(
      `WARNING: robots.txt could not be fetched (network/TLS error). Crawling without robots rules. ` +
        `Check ${origin}/robots.txt manually (e.g. curl) and re-run with --path-prefix to exclude disallowed areas.`,
    );
  }
  await writeText(path.join(crawlDir, 'robots.txt'), robotsText || `# robots.txt not available (HTTP ${robotsRes?.status ?? 'error'})\n`);
  const robots = parseRobots(robotsText);
  if (robots.crawlDelaySeconds && robots.crawlDelaySeconds * 1000 > delayMs) {
    delayMs = Math.min(robots.crawlDelaySeconds * 1000, 60000);
    console.log(`robots.txt Crawl-delay applied: ${delayMs} ms`);
  }

  // ---------- state ----------
  const now = () => new Date().toISOString();
  let state: CrawlState | undefined = values.resume ? await readJsonIfExists<CrawlState>(stateFile) : undefined;
  if (state && state.target !== target) throw new UsageError(`--resume state belongs to ${state.target}, not ${target}`);
  if (state) {
    console.log(`Resuming: ${state.inspectedCount} inspected, ${state.queue.length} queued.`);
    state.stoppedReason = undefined;
  } else {
    state = {
      tool: 'website-reverse-engineering/discover',
      version: TOOL_VERSION,
      target,
      startedAt: now(),
      updatedAt: now(),
      config: { maxPages, maxDepth, delayMs, concurrency, timeoutMs, retries, norm, origins: [...scope.origins], pathPrefixes: scope.pathPrefixes, usingSession, respectRobots },
      queue: [{ url: target, depth: 0 }],
      records: { [target]: { url: target, sources: ['seed'], depth: 0, inspection: 'NOT_INSPECTED', classification: 'UNKNOWN' } },
      inspectedCount: 0,
      blockedNonGetRequests: 0,
      blockedNavigations: [],
    };
  }
  const st = state;

  // ---------- sitemap ----------
  if (!values['no-sitemap'] && !values.resume) {
    const { urls, fetched } = await discoverSitemaps(origin, robots, scope, norm, timeoutMs, maxPages * 20);
    await writeText(path.join(crawlDir, 'sitemap-urls.txt'), `# sitemaps fetched: ${fetched.join(', ') || 'none'}\n${urls.map(redactUrl).join('\n')}\n`);
    for (const u of urls) {
      const rec = st.records[u];
      if (rec) {
        if (!rec.sources.includes('sitemap')) rec.sources.push('sitemap');
      } else {
        st.records[u] = { url: u, sources: ['sitemap'], depth: 1, inspection: 'NOT_INSPECTED', classification: 'UNKNOWN' };
        st.queue.push({ url: u, depth: 1 });
      }
    }
    console.log(`Sitemap: ${urls.length} in-scope URL(s) from ${fetched.length} sitemap file(s).`);
  }

  const persist = async () => {
    st.updatedAt = now();
    await writeJson(stateFile, st);
  };

  if (values['no-browser']) {
    st.stoppedReason = 'browser disabled (--no-browser); URLs are discovered but not inspected';
    st.queue = [];
  } else {
    // ---------- browser crawl ----------
    const { browser, context, guard } = await openBrowser({ scope, storageState, headless: !values.headed });
    let stop = false;

    const visit = async (page: Page, item: QueueItem): Promise<void> => {
      const rec = st.records[item.url];
      if (respectRobots && !isAllowedByRobots(robots, item.url)) {
        Object.assign(rec, { inspection: 'SKIPPED', skipReason: 'robots.txt disallow' });
        return;
      }
      if (isRiskyUrl(item.url)) {
        Object.assign(rec, { inspection: 'SKIPPED', skipReason: 'risky path (possible side effect), not opened' });
        return;
      }
      if (isNonHtml(item.url)) {
        Object.assign(rec, { inspection: 'SKIPPED', skipReason: 'non-HTML resource' });
        return;
      }
      const blockedBefore = guard.blockedNavigations.length;
      let lastError: string | undefined;
      for (let attempt = 0; attempt <= retries; attempt++) {
        try {
          const response = await page.goto(item.url, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
          await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => undefined);
          const status = response?.status();
          const finalUrl = page.url();
          const title = redactText((await page.title().catch(() => '')).trim()).slice(0, 200);
          const bodyText = String(await page.evaluate('document.body ? document.body.innerText.slice(0, 3000) : ""').catch(() => ''));
          const hasPassword = Boolean(await page.evaluate('!!document.querySelector("input[type=password]")').catch(() => false));
          Object.assign(rec, {
            inspection: 'INSPECTED',
            status,
            finalUrl: normalizeUrl(finalUrl, undefined, norm) ?? redactUrl(finalUrl),
            redirected: normalizeUrl(finalUrl, undefined, norm) !== item.url,
            title,
            hasPasswordField: hasPassword,
            inspectedAt: now(),
            error: undefined,
          });
          rec.classification = classify(rec, usingSession, false);
          if (status === 429 || status === 503) {
            stop = true;
            st.stoppedReason = `HTTP ${status} received at ${redactUrl(item.url)}: rate limited or unavailable. Stopped; do not evade.`;
            return;
          }
          if (looksBlocked(title, bodyText)) {
            stop = true;
            rec.classification = 'UNKNOWN';
            rec.error = 'bot protection / CAPTCHA / block page detected';
            st.stoppedReason = `Block or CAPTCHA page detected at ${redactUrl(item.url)}. Stopped; do not evade.`;
            return;
          }
          const finalNorm = normalizeUrl(finalUrl, undefined, norm);
          if (item.depth < maxDepth && finalNorm && inScope(finalNorm, scope)) {
            const hrefs = (await page.evaluate('Array.from(document.querySelectorAll("a[href], area[href]")).map(a => a.href)')) as string[];
            let found = 0;
            for (const href of hrefs) {
              const n = normalizeUrl(href, finalUrl, norm);
              if (!n || !inScope(n, scope)) continue;
              found++;
              const existing = st.records[n];
              if (existing) {
                if (!existing.sources.includes('link')) existing.sources.push('link');
                continue;
              }
              st.records[n] = { url: n, sources: ['link'], depth: item.depth + 1, parent: item.url, inspection: 'NOT_INSPECTED', classification: 'UNKNOWN' };
              st.queue.push({ url: n, depth: item.depth + 1, parent: item.url });
            }
            rec.linksFound = found;
          }
          return;
        } catch (err) {
          lastError = redactText((err as Error).message.split('\n')[0]).slice(0, 300);
          if (guard.blockedNavigations.length > blockedBefore) {
            Object.assign(rec, { inspection: 'INSPECTED', inspectedAt: now(), redirected: true, finalUrl: guard.blockedNavigations.at(-1), error: 'redirected out of scope or to a risky URL; navigation blocked' });
            rec.classification = classify(rec, usingSession, true);
            return;
          }
          if (attempt < retries) await sleep(1500 * (attempt + 1));
        }
      }
      Object.assign(rec, { inspection: 'FAILED', classification: 'ERROR', error: lastError, inspectedAt: now() });
    };

    const worker = async (context: BrowserContext): Promise<void> => {
      const page = await context.newPage();
      page.setDefaultTimeout(timeoutMs);
      try {
        while (!stop && st.inspectedCount < maxPages) {
          const item = st.queue.shift();
          if (!item) break;
          const rec = st.records[item.url];
          if (!rec || rec.inspection !== 'NOT_INSPECTED') continue;
          const willOpen = !(respectRobots && !isAllowedByRobots(robots, item.url)) && !isRiskyUrl(item.url) && !isNonHtml(item.url);
          if (willOpen) st.inspectedCount++;
          await visit(page, item);
          st.blockedNonGetRequests = guard.blockedNonGet;
          st.blockedNavigations = guard.blockedNavigations;
          console.log(`[${st.inspectedCount}/${maxPages}] ${rec.inspection.padEnd(9)} ${rec.classification.padEnd(23)} ${rec.status ?? '-'} ${redactUrl(item.url)}`);
          await persist();
          if (willOpen && delayMs) await sleep(delayMs);
        }
      } finally {
        await page.close().catch(() => undefined);
      }
    };

    try {
      await Promise.all(Array.from({ length: concurrency }, () => worker(context)));
    } finally {
      await browser.close();
    }
    if (!st.stoppedReason && st.queue.length && st.inspectedCount >= maxPages) {
      st.stoppedReason = `max pages (${maxPages}) reached; ${st.queue.length} URL(s) still queued. Re-run with --resume and a higher --max-pages to continue.`;
    }
  }

  await persist();
  const records = Object.values(st.records).map((r) => ({ ...r, url: redactUrl(r.url), parent: r.parent ? redactUrl(r.parent) : undefined }));
  await writeJson(path.join(crawlDir, 'discovery.json'), {
    tool: st.tool,
    version: st.version,
    target: redactUrl(st.target),
    startedAt: st.startedAt,
    updatedAt: st.updatedAt,
    config: st.config,
    stoppedReason: st.stoppedReason ?? null,
    blockedNonGetRequests: st.blockedNonGetRequests,
    blockedNavigations: st.blockedNavigations,
    records,
  });
  await writeText(path.join(crawlDir, 'url-inventory.draft.md'), renderInventory(st));
  const capture = Object.values(st.records)
    .filter((r) => r.inspection === 'INSPECTED' && (r.status ?? 0) >= 200 && (r.status ?? 0) < 400 && r.classification !== 'PROTECTED')
    .map((r) => r.url);
  await writeText(
    path.join(crawlDir, 'urls-to-capture.txt'),
    `# Inspected, reachable URLs from discover.ts. Trim to one or a few URLs per template before capturing.\n${capture.join('\n')}\n`,
  );

  const all = Object.values(st.records);
  console.log(`\nDone. Discovered ${all.length} in-scope URL(s); inspected ${all.filter((r) => r.inspection === 'INSPECTED').length}.`);
  if (st.stoppedReason) console.log(`Stopped: ${st.stoppedReason}`);
  console.log(`Output: ${crawlDir}`);
}

await runCli(USAGE, main);
