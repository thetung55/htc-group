# Feature Analysis Guide (Phase 04)

## 1. What is an atomic feature

One user-visible capability with a single goal and outcome, e.g. "Filter news by category", "Submit contact form",
"Change password". Not atomic: "News module", "User management". Split a feature when it has a different actor,
trigger, result or permission. Merge duplicates that appear on several pages (shared header search = one feature).

## 2. IDs

`<MODULE>-<NNN>`, stable once assigned, never reused: `AUTH-001`, `NAV-001`, `HOME-001`, `NEWS-001`, `PROD-001`,
`CONTACT-001`, `PROFILE-001`, `ADMIN-001`, `SEARCH-001`. Keep the module list in `02-feature-list.md`.

## 3. Discovery heuristics

For each page, look at: navigation entries; every button and link with an action verb; forms; search/filter/sort/
pagination; tables with row actions; modals; downloads; language switch; account menu; notifications; empty states
that mention an action ("No orders yet — create one").

## 4. Required fields (see `templates/feature-spec-template.md`)

Module, actor, priority, access, status, confidence, description, preconditions, trigger, main flow, alternative and
exception flows, inputs (field, type, required, validation, evidence), outputs/visible result, business rules (BR IDs),
permissions (only if verified, else UNKNOWN), UI states, related pages, evidence, open questions.

## 5. Status and confidence

- Status of the feature as a whole: VERIFIED (exercised end to end), OBSERVED (UI seen, not exercised),
  INFERRED (implied, e.g. an "Edit" button that was not clicked), UNKNOWN, NOT_ACCESSIBLE.
- Confidence: High / Medium / Low with one-line reason.
- A feature behind a side-effect action that was not permitted stays OBSERVED; its outcome is UNKNOWN.

## 6. Priority (for the rebuild)

- P0 — needed for the site to function (auth, navigation, core business entity).
- P1 — main business features.
- P2 — secondary/convenience features.
- P3 — nice-to-have, rarely used.

## 7. Output

- `documentation/02-feature-list.md` — table using `templates/feature-list-template.md`.
- `documentation/03-feature-specifications/<FEATURE-ID>-<slug>.md` — one file per feature (P0/P1 at minimum);
  small P2/P3 features may be grouped in one file per module.
