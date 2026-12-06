/** Minimal robots.txt parser: groups for `*` (or a named agent), Allow/Disallow with `*` and `$`. */

export interface RobotsRules {
  allow: string[];
  disallow: string[];
  sitemaps: string[];
  crawlDelaySeconds?: number;
}

export function parseRobots(text: string, agent = '*'): RobotsRules {
  const groups: { agents: string[]; allow: string[]; disallow: string[]; crawlDelay?: number }[] = [];
  const sitemaps: string[] = [];
  let current: (typeof groups)[number] | undefined;
  let lastWasAgent = false;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const field = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();
    if (field === 'sitemap') {
      sitemaps.push(value);
      continue;
    }
    if (field === 'user-agent') {
      if (!current || !lastWasAgent) {
        current = { agents: [], allow: [], disallow: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (!current) continue;
    if (field === 'allow' && value) current.allow.push(value);
    else if (field === 'disallow' && value) current.disallow.push(value);
    else if (field === 'crawl-delay' && !Number.isNaN(Number(value))) current.crawlDelay = Number(value);
  }

  const wanted = agent.toLowerCase();
  const group = groups.find((g) => g.agents.includes(wanted)) ?? groups.find((g) => g.agents.includes('*'));
  return {
    allow: group?.allow ?? [],
    disallow: group?.disallow ?? [],
    sitemaps,
    crawlDelaySeconds: group?.crawlDelay,
  };
}

function patternToRegex(pattern: string): RegExp {
  const anchored = pattern.endsWith('$');
  const body = (anchored ? pattern.slice(0, -1) : pattern)
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp(`^${body}${anchored ? '$' : ''}`);
}

/** Longest-match semantics; Allow wins ties. */
export function isAllowedByRobots(rules: RobotsRules, url: string): boolean {
  let pathAndQuery: string;
  try {
    const u = new URL(url);
    pathAndQuery = u.pathname + u.search;
  } catch {
    return false;
  }
  let best: { len: number; allow: boolean } | undefined;
  const consider = (patterns: string[], allow: boolean) => {
    for (const p of patterns) {
      if (patternToRegex(p).test(pathAndQuery)) {
        const len = p.length;
        if (!best || len > best.len || (len === best.len && allow)) best = { len, allow };
      }
    }
  };
  consider(rules.disallow, false);
  consider(rules.allow, true);
  return best ? best.allow : true;
}
