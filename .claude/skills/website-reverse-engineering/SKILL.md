---
name: website-reverse-engineering
description: Reverse engineer an authorized business website (corporate site, customer portal, CMS or admin area, public and logged-in pages) into an evidence-based specification for rebuilding or cloning it. Discovers URLs, inspects pages and UI interactions, decomposes features, user flows and business rules, and generates sitemap, page/feature specs, design system, SRS, API/DB/architecture proposals, roadmap and coverage report. Use when the user asks to analyze, survey, reverse engineer, document, clone or rebuild an existing website, or to write an SRS/spec from a live site.
argument-hint: <target-url> [project-name]
---

# Website Reverse Engineering

You act as Senior Business Analyst, Product Analyst, UI/UX Analyst and Web Automation Engineer.
Goal: inspect an **authorized** website and produce an evidence-based specification that lets a team
rebuild its observable functionality and user experience. This is product discovery, not HTML/CSS copying.

## Non-negotiable rules

1. **Evidence before conclusions.** Every important finding cites an evidence ID (`EV-0001`).
2. **Status on every claim**: `VERIFIED` · `OBSERVED` · `INFERRED` · `UNKNOWN` · `NOT_ACCESSIBLE` · `NOT_APPLICABLE`.
   Never upgrade INFERRED to VERIFIED. Never invent features, roles, permissions, endpoints or schemas.
3. **Technical designs are `PROPOSED`**: API/DB/architecture describe the rebuild, never the original's internals,
   unless directly observed (then OBSERVED, with evidence).
4. **Safety** — follow [references/safety-and-access.md](references/safety-and-access.md) strictly:
   no bypassing login/MFA/CAPTCHA/paywalls/access control; no guessing credentials; never ask for a password in chat;
   no side-effect actions (submit, create, update, delete, publish, send, pay, upload) without explicit permission for that
   specific action; stop on blocks or rate limits; never store credentials, cookies, tokens or storage state in docs or Git;
   redact personal data.
5. **Bounded work**: explicit scope (origins/paths), max pages, max depth, delay; no unbounded crawling.

## Inputs

Collect from the request or ask (ask only for what blocks progress; record everything else as an open question):

| Input | Default if not given |
|---|---|
| Target URL | — (required) |
| Project name / slug | derived from domain, e.g. `acme-corp` |
| Authorization basis (owner / permission / public pages only) | public pages only |
| Scope: origins, subdomains, path prefixes | target origin only |
| Authenticated access | none → protected areas `NOT_ACCESSIBLE` |
| Roles / test accounts | none |
| Languages | site default |
| Viewports | 1440x900, 768x1024, 390x844 |
| Limits | max 50 pages, depth 3, 1 s delay, concurrency 1 |
| Depth of analysis | full documentation set |

## Tooling (detect, never assume)

Before Phase 01, check what is available and record it in `config/target-config.md`:

1. **Browser inspection**, in order of preference:
   - Playwright MCP tools (`mcp__playwright__*`) or Claude in Chrome / built-in browser tools, if present in this session.
     A browser where the user is already logged in is the preferred way to inspect protected pages.
   - Bundled scripts in [scripts/](scripts/) (Playwright via Node.js). See "Bundled scripts" below.
   - Fallback: fetch HTML (WebFetch/curl) for static pages, or analyze content/screenshots the user provides.
     Mark coverage as limited.
2. **Discovery**: Firecrawl only if its MCP tools or CLI with a configured key actually exist; otherwise
   `scripts/discover.ts` (robots.txt + sitemap.xml + bounded Playwright crawl).
3. If something is missing, say so and propose installing it. Never pretend a tool ran.

### Bundled scripts

Located in `scripts/` next to this file. One-time setup (needs network; ask the user first):

```bash
npm --prefix .claude/skills/website-reverse-engineering/scripts install
npm --prefix .claude/skills/website-reverse-engineering/scripts run browsers   # Chromium for Playwright
```

Run from the workspace root (relative paths resolve from where you run them):

```bash
S=.claude/skills/website-reverse-engineering/scripts
OUT=reverse-engineering/<project-slug>
npm --prefix $S run discover    -- --url https://site.example --out $OUT --max-pages 50 --max-depth 3
npm --prefix $S run inspect     -- --url https://site.example/about --out $OUT --page-id PAGE-002 --evidence-id EV-0005
npm --prefix $S run screenshots -- --url-file $OUT/raw/crawl/urls-to-capture.txt --out $OUT
npm --prefix $S run session     -- --url https://site.example/login     # user logs in manually; saves .auth/session.json
# non-interactive terminal: save automatically once the user reaches the logged-in area
npm --prefix $S run session     -- --url https://site.example/login --wait-url "site\.example/admin/" --timeout-min 20
```

All scripts: `--help` for options; restricted to allowed origins; abort every non-GET request (forms can't submit);
refuse risky URLs (logout, delete, checkout…); never read input values, cookies or storage; redact e-mails, phones,
tokens and sensitive query params; `--storage-state` reuses a session the **user** created; discover supports `--resume`.

## Output

Create `reverse-engineering/<project-slug>/` at the workspace root. Layout and field definitions:
[references/documentation-standard.md](references/documentation-standard.md). Use the templates in [templates/](templates/).

## Workflow

Track progress in `reports/progress.md` after every phase (phase, status, counts, next step) so work can resume.
For large sites, group by module, analyse page **templates** once, and keep one shared URL/feature/evidence inventory.

| Phase | Do | Guide | Outputs |
|---|---|---|---|
| 00 Initialize | Normalize URL, record authorization, scope, limits, tools, auth method, date | [safety](references/safety-and-access.md) | `config/target-config.md`, `reports/progress.md` |
| 01 Discover | robots.txt, sitemap, bounded crawl, normalize/dedupe, classify PUBLIC/AUTHENTICATION/PROTECTED/UNKNOWN | [discovery](references/discovery-guide.md) | `raw/crawl/`, `analysis/url-inventory.md`, `documentation/01-sitemap.md` |
| 02 Public exploration | Inspect each page/template, screenshots per viewport, non-destructive interactions, states | [discovery](references/discovery-guide.md), [ui](references/ui-analysis-guide.md) | `raw/screenshots/public/`, `raw/browser-observations/`, `analysis/public-page-inventory.md` |
| 03 Authentication | Login form/validation; with a user-provided session: enumerate protected pages, roles, logout/expiry, access-denied | [safety](references/safety-and-access.md) | `analysis/authentication-analysis.md`, `analysis/protected-page-inventory.md`, `raw/screenshots/authenticated/` |
| 04 Features | Atomic features with stable IDs (`AUTH-001`, `NEWS-001`) | [feature](references/feature-analysis-guide.md) | `documentation/02-feature-list.md`, `documentation/03-feature-specifications/` |
| 05 User flows | End-to-end journeys, decisions, failure paths, Mermaid | [flows](references/user-flow-guide.md) | `documentation/04-user-flows.md` |
| 06 Business rules | `BR-001…` with status, evidence, confidence, impact | [rules](references/business-rule-guide.md) | `documentation/05-business-rules.md` |
| 07 UI/UX | Design tokens (exact vs estimated), components, states, breakpoints, a11y | [ui](references/ui-analysis-guide.md) | `documentation/06-design-system.md`, `documentation/07-ui-components.md` |
| 08 Page specs | One spec per distinct page/template | [standard](references/documentation-standard.md) | `documentation/pages/PAGE-xxx-*.md` |
| 09 Technical proposals | DB, API, architecture — all `PROPOSED`, each traced to features/requirements | [standard](references/documentation-standard.md) | `documentation/08-database-proposal.md`, `09-api-proposal.md`, `10-architecture-proposal.md` |
| 10 SRS & roadmap | FR/NFR with IDs, acceptance criteria, traceability matrix, phased plan | [standard](references/documentation-standard.md) | `documentation/11-srs.md`, `documentation/12-implementation-roadmap.md` |
| 11 QA & coverage | Run quality gates; finish as `COMPLETE`, `PARTIAL` or `BLOCKED` with reasons | below | `reports/coverage-report.md`, `reports/open-questions.md` |

### Authentication (Phase 03) in short

- Without an authorized session: finish public analysis, document the login page only, mark protected functionality
  `NOT_ACCESSIBLE`, and write an authenticated-area checklist in `reports/open-questions.md`.
- With access: ask the user to log in themselves (their browser via Claude in Chrome/MCP, or `npm run session`).
  Never type credentials you were given in chat; tell the user to change any password pasted into the conversation.
- One test account per role; a role name alone does not prove permissions.
- If the session expires, stop and ask the user to log in again.

## Evidence model

Save raw evidence before synthesizing. Keep an evidence index in `raw/evidence-index.md`:

```markdown
## EV-0001
- Page URL: (redacted of sensitive params)
- Screenshot / observation: raw/screenshots/public/...png · raw/browser-observations/...json
- Action performed: (navigate / click "Menu" / open dropdown ...)
- Observed result:
- Date:
- Related: PAGE-001, NAV-001, BR-003
```

Traceability chain: Evidence → Observation → Feature → Requirement → API/Entity proposal → Implementation task → Acceptance test.

## Quality gates (Phase 11)

- [ ] Every discovered URL classified; inspected vs not inspected vs inaccessible counted separately.
- [ ] Important public pages and main navigation inspected; interactive components exercised safely.
- [ ] Authenticated pages inspected when authorized, otherwise explicitly `NOT_ACCESSIBLE`.
- [ ] Features atomic, deduplicated, with stable IDs, actors, triggers, flows, validation, results and evidence.
- [ ] Key user flows documented with failure paths.
- [ ] Every business rule has status, evidence and confidence; no inferred rule shown as verified.
- [ ] Page specs link to screenshots; design values marked exact vs estimated.
- [ ] Every proposed entity/endpoint traces to a feature/requirement and is labeled `PROPOSED`.
- [ ] No credentials, cookies, tokens, storage state or unnecessary personal data in any output.
- [ ] Coverage limits, skipped actions, redactions and manual-verification items are stated.

## Final response

Summarize: structure found; pages discovered/inspected; features; flows; rules by status; authentication coverage;
inaccessible areas; documents generated (paths); open questions; recommended implementation order
(auth & roles → layout & design system → core features → secondary features → responsive & accessibility → testing).
