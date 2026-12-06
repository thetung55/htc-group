# Sitemap — <Website name>

- Source: raw/crawl/discovery.json (EV-....), sitemap.xml, navigation inspection
- Generated: YYYY-MM-DD · Status: COMPLETE / PARTIAL / BLOCKED (reason)

## Hierarchy

```mermaid
flowchart LR
  HOME[PAGE-001 Home] --> ABOUT[PAGE-002 About]
  HOME --> NEWS[PAGE-003 News list]
  NEWS --> NEWSD[PAGE-004 News detail /news/{slug}]
  HOME --> LOGIN[PAGE-005 Login]
  LOGIN -.-> DASH[PAGE-010 Dashboard · NOT_ACCESSIBLE]
```

## Page inventory

| Page ID | Page name | URL / pattern | Parent | Module | Access level | Template | Discovery source | Inspection status | Evidence | Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| PAGE-001 | Home | / | — | Home | PUBLIC | home | seed, sitemap | INSPECTED | EV-0001 | |

Access level: PUBLIC · AUTHENTICATION · PROTECTED · ACCESSIBLE_WITH_SESSION · UNKNOWN.
Inspection status: INSPECTED · NOT_INSPECTED · SKIPPED (reason) · FAILED.

## Main navigation

| Menu | Item | Target | Children | Visible to | Evidence |
|---|---|---|---|---|---|

## Footer navigation

| Group | Item | Target | Evidence |
|---|---|---|---|

## Not inspected / inaccessible

| URL / pattern | Reason | Status |
|---|---|---|
