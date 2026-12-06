# Software Requirements Specification — Rebuild of <Website name>

Version: 0.1 · Date: YYYY-MM-DD · Source: reverse-engineering/<project-slug>/ · Status: DRAFT

> Requirements are derived from observed behavior of the existing website. Items marked INFERRED/UNKNOWN need
> confirmation from stakeholders before implementation.

## 1. Purpose and scope
## 2. Stakeholders and actors
| Actor | Description | Access | Evidence |
|---|---|---|---|

## 3. System context
```mermaid
flowchart LR
  Visitor --> Web[Rebuilt website]
  User --> Web
  Admin --> Web
  Web --> Ext[Observed third parties: maps, analytics, ...]
```

## 4. Functional requirements
| FR ID | Requirement | Feature | Priority | Status | Acceptance criteria | Evidence |
|---|---|---|---|---|---|---|
| FR-001 | The system shall allow a visitor to log in with username and password. | AUTH-001 | P0 | OBSERVED | AC-001 | EV-0010 |

## 5. Non-functional requirements
| NFR ID | Category | Requirement | Basis (observed / recommended) |
|---|---|---|---|
| NFR-001 | Responsiveness | Layout supports 390–1440 px | Observed breakpoints |
| NFR-002 | Performance | | |
| NFR-003 | Accessibility | WCAG 2.2 AA | Recommended |
| NFR-004 | Security | | |
| NFR-005 | SEO | | |

## 6. External interface requirements
- UI (see 06-design-system, 07-ui-components, pages/)
- Integrations (observed third parties only)

## 7. Security and authorization (evidence-based)
| Rule | Status | Evidence |
|---|---|---|

## 8. Data requirements
See 08-database-proposal.md (PROPOSED).

## 9. Assumptions and constraints
## 10. Acceptance criteria
| AC ID | Given / When / Then | FR |
|---|---|---|

## 11. Traceability matrix
| Evidence | Feature | FR | API (PROPOSED) | Entity (PROPOSED) | Task | Acceptance test |
|---|---|---|---|---|---|---|

## 12. Open issues
- Q-...
