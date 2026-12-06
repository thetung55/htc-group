# Documentation Standard

## 1. Output layout

```text
reverse-engineering/<project-slug>/
├── config/target-config.md
├── raw/
│   ├── crawl/                       # discovery.json, discovery-state.json, robots.txt, sitemap-urls.txt
│   ├── screenshots/{public,authenticated}/
│   ├── browser-observations/        # inspect-page JSON
│   └── evidence-index.md            # EV-xxxx entries
├── analysis/
│   ├── url-inventory.md
│   ├── public-page-inventory.md
│   ├── protected-page-inventory.md
│   └── authentication-analysis.md
├── documentation/
│   ├── 01-sitemap.md
│   ├── 02-feature-list.md
│   ├── 03-feature-specifications/<FEATURE-ID>-<slug>.md
│   ├── 04-user-flows.md
│   ├── 05-business-rules.md
│   ├── 06-design-system.md
│   ├── 07-ui-components.md
│   ├── 08-database-proposal.md
│   ├── 09-api-proposal.md
│   ├── 10-architecture-proposal.md
│   ├── 11-srs.md
│   ├── 12-implementation-roadmap.md
│   └── pages/PAGE-xxx-<slug>.md
└── reports/
    ├── progress.md
    ├── coverage-report.md
    └── open-questions.md
```

Never put session files, cookies, tokens or `.env` inside this folder. Screenshots of authenticated areas may contain
personal data; keep them out of public repositories.

## 2. IDs

| Kind | Format | Example |
|---|---|---|
| Evidence | EV-NNNN | EV-0042 |
| Page / template | PAGE-NNN | PAGE-007 |
| Feature | MODULE-NNN | NEWS-003 |
| User flow | FLOW-NNN | FLOW-002 |
| Business rule | BR-NNN | BR-015 |
| UI component | UI-NNN | UI-004 |
| Functional requirement | FR-NNN | FR-021 |
| Non-functional requirement | NFR-NNN | NFR-005 |
| Proposed API | API-NNN | API-010 |
| Proposed entity | ENT-NNN | ENT-003 |
| Open question | Q-NNN | Q-008 |
| Roadmap task | TASK-NNN | TASK-030 |

IDs are stable: never renumber; mark removed items as deprecated.

## 3. Status taxonomy

Findings: `VERIFIED`, `OBSERVED`, `INFERRED`, `UNKNOWN`, `NOT_ACCESSIBLE`, `NOT_APPLICABLE`.
Technical designs: `PROPOSED` (rebuild design) — or `OBSERVED` only for endpoints actually seen in network traffic.
Inspection: `INSPECTED`, `NOT_INSPECTED`, `SKIPPED (<reason>)`, `FAILED`.
Run outcome: `COMPLETE`, `PARTIAL`, `BLOCKED` — always with reasons.

## 4. Templates

| Document | Template |
|---|---|
| config/target-config.md | templates/target-config-template.md |
| 01-sitemap.md, analysis/*-inventory.md | templates/sitemap-template.md |
| 02-feature-list.md | templates/feature-list-template.md |
| 03-feature-specifications/* | templates/feature-spec-template.md |
| pages/* | templates/page-spec-template.md |
| 04-user-flows.md | templates/user-flow-template.md |
| 05-business-rules.md | templates/business-rule-template.md |
| 07-ui-components.md | templates/ui-component-template.md |
| 11-srs.md (+ 08/09/10 proposals sections) | templates/srs-template.md |
| reports/coverage-report.md | templates/coverage-report-template.md |
| 12-implementation-roadmap.md | templates/implementation-roadmap-template.md |

## 5. Technical proposals (Phase 09)

All three documents start with:

> **PROPOSED design for the rebuild.** Not a description of the original website's internal implementation.

- **Database** (`08`): entities (`ENT-xxx`), attributes and types, relationships (Mermaid `erDiagram`), constraints,
  source features/requirements, assumptions, confidence. Never infer the original schema from HTML.
- **API** (`09`): table `API ID | Method | Proposed path | Purpose | Related feature | Request/response notes | Auth | Confidence`.
  Endpoints observed in network traffic go in a separate "Observed endpoints" table (method + path pattern only,
  no tokens/bodies with personal data), labeled OBSERVED.
- **Architecture** (`10`): context diagram, components, auth/authorization approach, content management, integrations
  observed (maps, analytics, chat widgets — as OBSERVED third parties), hosting/deployment options, NFR mapping.
  Technology choices are recommendations with reasons; do not claim the original stack unless evidenced
  (e.g. `meta generator`), and then label it OBSERVED.

## 6. Traceability

Evidence → Observation → Feature → Requirement → API/Entity proposal → Implementation task → Acceptance test.
Use relative Markdown links between documents (e.g. `[NEWS-003](../documentation/03-feature-specifications/NEWS-003-filter-news.md)`).
The SRS contains the traceability matrix.

## 7. Coverage

Report counts separately (discovered / in scope / inspected / inaccessible / skipped; features observed / verified /
inferred / unknown; interactions discovered / tested; flows; protected pages accessible / inaccessible; evidence count;
open questions). Never summarize coverage as a single percentage that hides gaps.

## 8. Writing style

Factual and concise; tables for inventories; one idea per bullet; mark every uncertain statement with its status.
Write in the language the user asked for (default: the user's language), keep IDs and status values in English.
