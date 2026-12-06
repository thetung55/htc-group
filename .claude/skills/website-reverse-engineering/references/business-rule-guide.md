# Business Rule Guide (Phase 06)

## 1. What counts as a business rule

A constraint or policy the system enforces or communicates: validation (password ≥ 8 chars), eligibility
(only logged-in users can comment), workflow (draft → review → published), calculation (VAT 10%), limits
(max 5 files, 10 MB), visibility (prices shown only to members), ordering/sorting defaults, retention, notifications.

## 2. Classification

| Status | Meaning | Example evidence |
|---|---|---|
| VERIFIED | Tested and confirmed by interaction | Typed 7 chars, saw "min 8 characters" |
| OBSERVED | Directly visible in UI/content, not tested | Label "Max 10 MB" on upload field |
| INFERRED | Reasonable interpretation, not confirmed | "Edit" button only on own posts → owner-only edit |
| UNKNOWN | Insufficient evidence | Server-side validation of e-mail uniqueness |
| NOT_ACCESSIBLE | Blocked by access restrictions | Admin approval rules |
| NOT_APPLICABLE | Does not apply | — |

Never derive permission or backend rules from a single UI observation; at most INFERRED with an open question.
HTML attributes (`required`, `maxlength`, `pattern`) are OBSERVED client-side rules; the server-side rule stays UNKNOWN.

## 3. Record

`BR-001…` with: rule statement (testable wording), related feature/page, status, evidence IDs, confidence
(High/Medium/Low), impact on rebuild (High/Medium/Low), open question. Use `templates/business-rule-template.md`.

## 4. Output

`documentation/05-business-rules.md` grouped by module, plus a summary count by status. Every INFERRED/UNKNOWN rule
with High impact also goes to `reports/open-questions.md`.
