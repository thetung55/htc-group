# Target Configuration — <Website name>

| Item | Value |
|---|---|
| Project slug | <project-slug> |
| Target URL (normalized) | https://... |
| Website type | Corporate / Portal / CMS / Admin / Other |
| Survey date | YYYY-MM-DD |
| Analyst | Claude Code (website-reverse-engineering) on behalf of <user> |
| Authorization basis | Owner / Written permission / Public pages only |
| Output folder | reverse-engineering/<project-slug>/ |

## Scope

| Item | Value |
|---|---|
| Allowed origins | https://www.example.com |
| Allowed subdomains | |
| Path prefixes (if limited) | |
| Excluded areas | |
| Languages | |
| Viewports | 1440x900, 768x1024, 390x844 |
| Max pages / depth | 50 / 3 |
| Delay / concurrency | 1000 ms / 1 |
| robots.txt respected | Yes / No (owner permission recorded below) |

## Authentication

| Item | Value |
|---|---|
| Protected area exists | Yes / No / Unknown |
| Access method | None / User-logged-in browser / Storage state from save-session (path git-ignored, not in this folder) |
| Roles available for testing | e.g. Customer (test account), Admin (not provided) |
| MFA / CAPTCHA | Completed by user / Not present |
| Credentials stored | **Never** — not in docs, code, logs or Git |

## Allowed actions

| Class | Allowed? | Notes |
|---|---|---|
| Read-only navigation & screenshots | Yes | |
| Low-risk UI interaction | Yes | |
| Side-effect actions (submit/create/update/delete/send/pay/upload) | No / Only: ... | Permission given by user on YYYY-MM-DD for: ... |

## Tooling detected

| Tool | Status | Notes |
|---|---|---|
| Playwright MCP / browser tools | Available / Not available | |
| Bundled scripts (Node + Playwright) | Installed / Not installed | version |
| Firecrawl | Configured / Not configured | |
| Fallback used | | |

## Restrictions and notes
- 
