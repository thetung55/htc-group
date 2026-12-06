# Implementation Roadmap — Rebuild of <Website name>

Based on: 11-srs.md · Status: PROPOSED

## Phases

| Phase | Goal | Includes | Depends on | Exit criteria |
|---|---|---|---|---|
| 1 | Foundation: auth & authorization | AUTH-..., roles | — | Login/logout/session tests pass |
| 2 | Global layout & design system | UI-..., tokens, header/footer/nav | 1 | Components match 06/07 docs |
| 3 | Core business features | P0/P1 features | 1, 2 | FR acceptance criteria pass |
| 4 | Secondary features | P2/P3 | 3 | |
| 5 | Responsive & accessibility | NFR-... | 2–4 | WCAG checks, 3 viewports |
| 6 | Testing, SEO, performance, launch | | all | |

## Tasks

| Task ID | Title | Phase | FR / Feature | Estimate | Depends on | Acceptance test |
|---|---|---|---|---|---|---|
| TASK-001 | | 1 | FR-001 / AUTH-001 | | | AC-001 |

## Risks and open questions blocking implementation
| Risk / Q | Impact | Mitigation / owner |
|---|---|---|
