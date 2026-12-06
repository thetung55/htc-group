# Discovery & Page Exploration Guide (Phases 01–02)

## 1. Discovery sources (in order)

1. `robots.txt` — Disallow rules, Crawl-delay, Sitemap lines. Save to `raw/crawl/robots.txt`.
2. `sitemap.xml` and sitemap indexes. A URL in a sitemap is a **candidate**, not proof the page exists.
3. Link crawl from the start URL with a real browser (handles JS-rendered navigation).
4. Navigation menus, footers, breadcrumbs, pagination, in-page links found during inspection.
5. Firecrawl `map`/`crawl` — only if actually configured; record its use in target-config.
6. URLs the user provides.

Bundled tool: `npm --prefix <scripts> run discover -- --url <url> --out <out> [--max-pages 50 --max-depth 3]`.
Outputs `raw/crawl/discovery.json` (all records), `discovery-state.json` (checkpoint for `--resume`),
`url-inventory.draft.md`, `robots.txt`, `sitemap-urls.txt`.

## 2. URL normalization rules

- Lowercase host, drop default port, fragment and credentials; drop trailing slash (except root).
- Remove tracking params (`utm_*`, `fbclid`, `gclid`, ...) and sensitive params (`token`, `code`, `session*`, `key`, `email`, ...).
- Sort remaining query params. Use `--strip-query` when the query never changes the page template.
- Keep SPA hash routes (`#/path`) only when the site uses hash routing (`--keep-hash-routes`).
- Collapse instances of the same template: `/news/123`, `/news/456` → pattern `/news/{id}`; inspect 1–3 samples.

## 3. Classification

| Class | Signal |
|---|---|
| PUBLIC | 2xx without a session |
| AUTHENTICATION | login/register/forgot/reset/SSO pages, password field present |
| PROTECTED | 401/403, or redirect to a login/SSO page |
| ACCESSIBLE_WITH_SESSION | 2xx with a user session (compare with an anonymous run to tell public from protected) |
| UNKNOWN | not inspected, blocked, ambiguous |
| ERROR | 4xx/5xx, network failure |

Also mark `SKIPPED` reasons: robots disallow, risky path (logout/delete/checkout...), non-HTML resource, out of scope, over limit.
For authenticated sites, run discovery twice (anonymous and with `--storage-state`) into separate output folders,
then compare.

## 4. `analysis/url-inventory.md`

Turn the draft into the final inventory: one row per URL or URL pattern with Page ID, name, pattern, parent, module,
access level, template, discovery source, inspection status, evidence and notes. Assign `PAGE-001…` to distinct
pages/templates. Produce `documentation/01-sitemap.md` (hierarchy + Mermaid tree) from it.

## 5. Page exploration checklist (per page/template)

1. Navigate and wait for meaningful content (not just `load`).
2. Full-page + viewport screenshot at each viewport (`npm run screenshots`), and `npm run inspect` for structure.
3. Record title, URL, HTTP status, redirects, language.
4. Inspect header, navigation (including mobile menu), main sections, sidebar, footer.
5. Inventory links, buttons, dropdowns, tabs, accordions, modals, carousels, tables, search, filters, sorting, pagination.
6. Exercise low-risk interactions and record the result for each (destination URL, what opened, state change).
7. Forms: fields, types, labels, required, patterns, lengths, client-side validation messages — **do not submit**
   unless permitted (see safety guide).
8. States: default, loading, empty, error, success, 404 page — only if observable.
9. Responsive changes between viewports (menu collapse, column changes, hidden elements).
10. Console errors and, if useful, XHR/fetch endpoints seen (`--network`) as OBSERVED evidence only.
11. Create evidence entries (`EV-xxxx`) and update the inventory and `reports/progress.md`.

## 6. Interaction evidence format

```markdown
| Evidence | Page | Element | Action | Result | Status |
|---|---|---|---|---|---|
| EV-0012 | PAGE-001 | Header "Products" menu | hover | Mega menu with 4 columns opens | VERIFIED |
```

## 7. Large sites

- Group pages by module; inspect each template once plus representative variants.
- Keep shared inventories; merge findings before writing the SRS.
- Parallelize only independent modules and never with multiple sessions on the same account.
- Always respect the page/depth limits; extend them only with the user's agreement.
