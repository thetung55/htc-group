/**
 * Shared helpers for the website-reverse-engineering scripts.
 *
 * Safety model (applies to every script):
 * - Navigation is restricted to explicitly allowed origins (and optional path prefixes).
 * - Every non-GET/HEAD/OPTIONS request is aborted, so forms can never be submitted
 *   and no create/update/delete/publish/payment call can leave the browser.
 * - Navigations to risky paths (logout, delete, checkout, ...) are refused.
 * - Sensitive query parameters are removed (normalisation) or redacted (reporting).
 * - Input values, cookies, storage and request headers are never collected.
 */
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { chromium, type Browser, type BrowserContext } from '@playwright/test';

export const TOOL_VERSION = '1.0.0';

/** Query parameter names whose values must never be stored. */
export const SENSITIVE_PARAM =
  /^(access_?token|id_?token|refresh_?token|token|jwt|auth|authorization|code|state|nonce|session|session_?id|sid|jsessionid|phpsessid|aspsessionid\w*|key|api_?key|apikey|secret|client_?secret|password|passwd|pwd|pass|otp|signature|sig|ticket|hash|email|e-mail|mail|phone|mobile|tel|x-amz-[\w-]+)$/i;

/** Marketing/tracking parameters that only create duplicate URLs. */
export const TRACKING_PARAM = /^(utm_\w+|fbclid|gclid|dclid|msclkid|mc_cid|mc_eid|_ga|_gl|yclid|igshid)$/i;

/** Paths/queries whose GET request may itself cause a side effect. Never navigated. */
export const RISKY_URL =
  /(^|[/_\-.=&?])(log-?out|sign-?out|log-?off|delete|remove|destroy|unsubscribe|deactivate|revoke|approve|reject|publish|unpublish|cancel|checkout|payment|pay|purchase)([/_\-.?&=]|$)/i;

/** Resources that are not HTML pages; recorded but not opened in the browser. */
export const NON_HTML_EXT =
  /\.(pdf|zip|rar|7z|gz|tgz|tar|docx?|xlsx?|pptx?|csv|jpe?g|png|gif|webp|avif|svg|ico|bmp|mp4|mp3|wav|webm|avi|mov|woff2?|ttf|otf|eot|css|js|mjs|map|json|xml|txt|exe|msi|dmg|apk)$/i;

/** Paths that usually belong to authentication screens. */
export const AUTH_LIKE =
  /(^|[/_\-.])(login|log-in|signin|sign-in|sign_in|auth|oauth|sso|cas|saml|register|registration|signup|sign-up|forgot|reset-password|password-reset|otp|2fa|mfa|verify)([/_\-.]|$)/i;

export interface NormalizeOptions {
  stripQuery?: boolean;
  /** Keep SPA hash routes such as `#/products` or `#!/products`. */
  keepHashRoutes?: boolean;
}

export interface Scope {
  origins: Set<string>;
  pathPrefixes: string[];
}

export interface Viewport {
  width: number;
  height: number;
}

/** Normalise a URL for deduplication. Returns null for non-http(s) or invalid URLs. */
export function normalizeUrl(raw: string, base?: string, opts: NormalizeOptions = {}): string | null {
  let u: URL;
  try {
    u = new URL(raw.trim(), base);
  } catch {
    return null;
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  const keepHash = opts.keepHashRoutes && /^#!?\//.test(u.hash);
  if (!keepHash) u.hash = '';
  u.username = '';
  u.password = '';
  u.hostname = u.hostname.toLowerCase();
  if ((u.protocol === 'http:' && u.port === '80') || (u.protocol === 'https:' && u.port === '443')) u.port = '';
  if (opts.stripQuery) {
    u.search = '';
  } else {
    const kept = [...u.searchParams.entries()]
      .filter(([k]) => !SENSITIVE_PARAM.test(k) && !TRACKING_PARAM.test(k))
      .sort(([a, av], [b, bv]) => (a === b ? av.localeCompare(bv) : a.localeCompare(b)));
    u.search = '';
    for (const [k, v] of kept) u.searchParams.append(k, v);
  }
  if (u.pathname.length > 1 && u.pathname.endsWith('/')) u.pathname = u.pathname.replace(/\/+$/, '') || '/';
  return u.toString();
}

/** Make a URL safe to store in reports: credentials removed, sensitive values replaced. */
export function redactUrl(raw: string): string {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return redactText(raw);
  }
  u.username = '';
  u.password = '';
  for (const key of [...new Set(u.searchParams.keys())]) {
    if (SENSITIVE_PARAM.test(key)) u.searchParams.set(key, 'REDACTED');
  }
  if (u.hash && /(access_token|id_token|token|code)=/i.test(u.hash)) u.hash = '#REDACTED';
  // Phone numbers embedded in path segments (e.g. zalo.me/0912345678, wa.me/84912345678).
  u.pathname = u.pathname.replace(/(^|\/)\+?\d{9,15}(?=\/|$)/g, '$1REDACTED_PHONE');
  return u.toString();
}

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_CANDIDATE = /\+?\d[\d\s\-()]{7,}\d/g;
const LONG_TOKEN = /\b(?:eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]{5,}|[A-Za-z0-9_-]{40,})\b/g;

/** Redact e-mail addresses, phone-number-like sequences and token-like strings. */
export function redactText(text: string): string {
  return text
    .replace(EMAIL, '[REDACTED_EMAIL]')
    .replace(LONG_TOKEN, '[REDACTED_TOKEN]')
    .replace(PHONE_CANDIDATE, (m) => {
      const digits = m.replace(/\D/g, '').length;
      return digits >= 9 && digits <= 15 ? '[REDACTED_PHONE]' : m;
    });
}

/** Recursively redact every string in a JSON-like value. */
export function redactDeep<T>(value: T): T {
  if (typeof value === 'string') {
    return (/^https?:\/\//i.test(value) ? redactUrl(value) : redactText(value)) as T;
  }
  if (Array.isArray(value)) return value.map((v) => redactDeep(v)) as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = redactDeep(v);
    return out as T;
  }
  return value;
}

export function buildScope(targetUrl: string, extraOrigins: string[] = [], pathPrefixes: string[] = []): Scope {
  const origins = new Set<string>([new URL(targetUrl).origin]);
  for (const o of extraOrigins) {
    try {
      origins.add(new URL(o).origin);
    } catch {
      throw new Error(`Invalid --allow-origin value: ${o}`);
    }
  }
  const prefixes = pathPrefixes.map((p) => (p.startsWith('/') ? p : `/${p}`));
  return { origins, pathPrefixes: prefixes };
}

export function inScope(url: string, scope: Scope): boolean {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (!scope.origins.has(u.origin)) return false;
  if (scope.pathPrefixes.length === 0) return true;
  return scope.pathPrefixes.some((p) => {
    const prefix = p.replace(/\/+$/, '');
    return prefix === '' || u.pathname === prefix || u.pathname.startsWith(`${prefix}/`);
  });
}

export function isRiskyUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return RISKY_URL.test(u.pathname) || RISKY_URL.test(u.search);
  } catch {
    return true;
  }
}

export function isNonHtml(url: string): boolean {
  try {
    return NON_HTML_EXT.test(new URL(url).pathname);
  } catch {
    return false;
  }
}

export function isAuthLike(url: string): boolean {
  try {
    return AUTH_LIKE.test(new URL(url).pathname);
  } catch {
    return false;
  }
}

/** Resolve a user-supplied path against the directory the user ran the command from. */
export function resolveUserPath(p: string): string {
  const base = process.env.INIT_CWD || process.cwd();
  return path.resolve(base, p);
}

export function requireTargetUrl(raw: string | undefined, flag = '--url'): string {
  if (!raw) throw new UsageError(`Missing required ${flag}`);
  const n = normalizeUrl(raw, undefined, {});
  if (!n) throw new UsageError(`${flag} must be an absolute http(s) URL, got: ${raw}`);
  return n;
}

export function parseViewport(v: string): Viewport {
  const m = /^(\d{3,5})x(\d{3,5})$/i.exec(v.trim());
  if (!m) throw new UsageError(`Invalid viewport "${v}". Use WIDTHxHEIGHT, e.g. 1440x900`);
  return { width: Number(m[1]), height: Number(m[2]) };
}

export function intOption(value: string | undefined, name: string, def: number, min: number, max: number): number {
  if (value === undefined) return def;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw new UsageError(`${name} must be an integer between ${min} and ${max}`);
  return n;
}

export class UsageError extends Error {}

/** Run a CLI entry point with consistent usage/error handling. */
export async function runCli(usage: string, main: () => Promise<void>): Promise<void> {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    console.log(usage);
    return;
  }
  try {
    await main();
  } catch (err) {
    if (err instanceof UsageError || (err as { code?: string }).code?.startsWith('ERR_PARSE_ARGS')) {
      console.error(`Error: ${(err as Error).message}\n\n${usage}`);
      process.exitCode = 2;
    } else {
      console.error(`Error: ${redactText((err as Error).message ?? String(err))}`);
      process.exitCode = 1;
    }
  }
}

export function slugForUrl(url: string): string {
  const u = new URL(url);
  const base = `${u.hostname}${u.pathname}${u.search ? '-' + u.search : ''}${u.hash ? '-' + u.hash : ''}`
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 80);
  const hash = createHash('sha1').update(url).digest('hex').slice(0, 8);
  return `${base || 'page'}-${hash}`;
}

export async function writeJson(file: string, data: unknown): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

export async function writeText(file: string, text: string): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, text, 'utf8');
}

export async function readJsonIfExists<T>(file: string): Promise<T | undefined> {
  if (!existsSync(file)) return undefined;
  return JSON.parse(await readFile(file, 'utf8')) as T;
}

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function mdEscape(s: string | undefined): string {
  return (s ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

export interface GuardStats {
  blockedNonGet: number;
  blockedNavigations: string[];
}

export interface OpenBrowserOptions {
  scope: Scope;
  viewport?: Viewport;
  storageState?: string;
  headless?: boolean;
}

/**
 * Launch Chromium with a context that enforces the read-only safety model.
 * The optional storage state is only read, never written back by these scripts.
 */
export async function openBrowser(o: OpenBrowserOptions): Promise<{ browser: Browser; context: BrowserContext; guard: GuardStats }> {
  if (o.storageState && !existsSync(o.storageState)) throw new UsageError(`--storage-state file not found: ${o.storageState}`);
  const browser = await chromium.launch({ headless: o.headless ?? true });
  const context = await browser.newContext({
    viewport: o.viewport ?? { width: 1440, height: 900 },
    storageState: o.storageState,
    acceptDownloads: false,
    serviceWorkers: 'block',
  });
  const guard: GuardStats = { blockedNonGet: 0, blockedNavigations: [] };
  await context.route('**/*', async (route) => {
    const req = route.request();
    const method = req.method().toUpperCase();
    if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
      guard.blockedNonGet++;
      return route.abort('blockedbyclient');
    }
    if (req.isNavigationRequest()) {
      let isMainFrame = false;
      try {
        isMainFrame = req.frame().parentFrame() === null;
      } catch {
        isMainFrame = false;
      }
      if (isMainFrame) {
        const url = req.url();
        if (!inScope(url, o.scope) || isRiskyUrl(url)) {
          if (guard.blockedNavigations.length < 100) guard.blockedNavigations.push(redactUrl(url));
          return route.abort('blockedbyclient');
        }
      }
    }
    return route.continue();
  });
  return { browser, context, guard };
}

/** Best-effort detection of CAPTCHA / bot-protection / block pages. */
export function looksBlocked(title: string, bodyText: string): boolean {
  const s = `${title}\n${bodyText.slice(0, 3000)}`.toLowerCase();
  return /captcha|cf-challenge|just a moment|attention required|access denied|request blocked|are you a robot|unusual traffic|bot detection/.test(s);
}

/** In-page script that scrolls gradually to trigger lazy-loaded content, then returns to top. */
export const SCROLL_SCRIPT = `(async () => {
  const step = Math.max(200, Math.floor(window.innerHeight * 0.8));
  const max = Math.min(document.documentElement.scrollHeight, 30000);
  for (let y = 0; y < max; y += step) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); }
  window.scrollTo(0, 0);
  await new Promise(r => setTimeout(r, 200));
})()`;
