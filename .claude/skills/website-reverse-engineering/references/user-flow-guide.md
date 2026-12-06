# User Flow Guide (Phase 05)

## 1. Identify flows

Look for journeys that cross pages and end in a meaningful state:
- Visitor → content discovery → contact / quote request
- Visitor → register → verify → login
- User → login → dashboard → update profile
- User → search/filter → detail → action
- Admin → login → manage content → publish
- Error journeys: wrong password, session expired, access denied, 404, validation failure

## 2. Per flow

Use `templates/user-flow-template.md`: ID (`FLOW-001`), name, actor, start, preconditions, end state, status,
steps (each with page ID and feature ID), decision points, alternate paths, failure paths, evidence, Mermaid diagram.

## 3. Rules

- Only steps that were performed or observed are VERIFIED/OBSERVED; steps behind unpermitted actions are INFERRED
  or UNKNOWN and must be labeled.
- Each step references a `PAGE-xxx` and, where applicable, a feature ID, so flows trace to specs.
- Prefer `flowchart TD` Mermaid diagrams; mark unverified edges with dotted lines (`-.->`).

```mermaid
flowchart TD
  A[PAGE-001 Home] --> B[PAGE-005 Login]
  B -->|valid credentials| C[PAGE-010 Dashboard]
  B -->|invalid| B
  C -.->|INFERRED| D[PAGE-011 Settings]
```

## 4. Output

`documentation/04-user-flows.md` with an index table (ID, name, actor, status, pages) followed by each flow.
