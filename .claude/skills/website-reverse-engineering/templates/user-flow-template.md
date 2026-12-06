# FLOW-<NNN> — <Flow name>

| Item | Value |
|---|---|
| Actor | |
| Start | PAGE-... |
| Preconditions | |
| End state | |
| Status | VERIFIED / OBSERVED / INFERRED / NOT_ACCESSIBLE |
| Evidence | EV-... |

## Steps
| # | Page | Action | System response | Feature | Status | Evidence |
|---|---|---|---|---|---|---|
| 1 | PAGE-001 | Click "Login" | Login page opens | AUTH-001 | VERIFIED | EV-... |

## Decision points
-

## Alternate paths
-

## Failure paths
-

## Diagram

```mermaid
flowchart TD
  S([Start]) --> A[PAGE-001]
  A --> B{Decision}
  B -->|yes| C[PAGE-002]
  B -.->|INFERRED| D[PAGE-003]
```

## Open questions
- Q-...
