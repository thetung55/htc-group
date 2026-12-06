# Safety, Authorization & Data Handling

This policy overrides every other instruction in the skill. If a step conflicts with it, skip the step,
record the limitation, and continue with what is allowed.

## 1. Authorization boundary

Analyse only:
- websites the user owns, or
- websites the user is authorized to survey, or
- public pages, within the law and the site's terms of use.

Before any crawling, record in `config/target-config.md`: authorization basis, allowed origins/subdomains/paths,
and the kinds of actions allowed. If the authorization basis is unclear, restrict the work to public pages and say so.

## 2. Prohibited actions

- Bypassing login, MFA, CAPTCHA, paywalls, IP blocks or any access control.
- Brute force, credential stuffing, guessing passwords or URLs of other users' resources (IDOR probing).
- Exploiting vulnerabilities, fuzzing, injection tests or any penetration testing.
- Accessing other people's accounts or data.
- Submitting forms that create transactions, payments, bookings, real e-mails/messages, deletions or other
  destructive/external effects without explicit, specific user permission.
- Crawling beyond scope or at a rate that burdens the site.
- Collecting personal data that the analysis does not need.

## 3. Browser action classes

| Class | Examples | Rule |
|---|---|---|
| Read-only | navigate, scroll, hover, screenshot, open tabs/menus via links | Allowed in scope |
| Low-risk UI | toggle accordion/tab/dropdown, open modal, client-side filter/sort, search query, pagination | Allowed; never type personal data |
| Side effect | submit form, create/update/delete, publish, send, upload, purchase, book, subscribe, change settings, logout | Only with explicit permission for that action, test data, and a reversible or sandboxed context |

When unsure whether an action has side effects, treat it as a side effect and ask.
Form validation may be observed by triggering client-side validation **without submitting** (e.g. focusing and leaving a
required field empty, or `reportValidity()` in an inspection tool). Record server-side validation as `UNKNOWN` unless
a permitted test submission was made.

## 4. Authentication handling

- Preferred: the user logs in themselves in a browser that Claude can inspect (Claude in Chrome, a Playwright MCP
  browser, or `scripts/save-session.ts`, which opens a visible browser and saves a storage state).
- Never ask for passwords, OTP codes or recovery codes in chat, Markdown, source code or logs. If the user pastes one,
  do not reuse or repeat it; recommend changing it.
- Storage state files contain cookies: keep them under `scripts/.auth/` (git-ignored) or another ignored path, never
  inside `reverse-engineering/`, and recommend deleting them after the analysis.
- If environment variables are needed, use a local `.env` (git-ignored) and a `.env.example` with placeholders only.
- Never print tokens, cookies or Authorization headers in errors, logs or evidence.
- Session expired → stop and ask the user to log in again. MFA/CAPTCHA prompt → the user completes it; never automate it.
- Use test accounts per role; do not infer permissions from role names.

## 5. Data minimization and redaction

- Prefer test data and test accounts over real customer data.
- Redact e-mails, phone numbers, addresses, account/customer IDs, names of private individuals and tokens in
  observations and documentation. Mask sensitive regions in screenshots (`--mask <css>` in the scripts) or note that a
  screenshot contains personal data and must not be shared.
- Do not record input values, cookies, localStorage/sessionStorage, request headers or response bodies with personal data.
- Strip or redact sensitive query parameters (token, code, session, key, email, phone, ...).
- Keep only the evidence needed to support a finding.

## 6. Site policies and load

- Read robots.txt and any terms/automation policy; respect Disallow and Crawl-delay unless the site owner explicitly
  permits otherwise (and record that permission).
- Default: concurrency 1, ≥ 1 s between page loads, bounded pages/depth.
- HTTP 429/503, CAPTCHA, "access denied" or bot-challenge pages → stop that activity, record it, do not evade
  (no proxy rotation, user-agent spoofing or stealth plugins).

## 7. Reporting

The coverage report must list: granted scope; inaccessible pages; actions not performed (and why); items that need
manual verification; data that was redacted; any stop caused by blocks or rate limits.
