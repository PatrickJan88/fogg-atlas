# Account preview and deployment boundaries

The private research app and the account preview use separate storage and different browser hosts. Start each from its own build directory. Never run a build in the directory serving an active session. Stopping the private app clears in-memory API connections.

| Mode | Command after a build | Access and storage |
| --- | --- | --- |
| Private Mac | `npm start` | [127.0.0.1:3440](http://127.0.0.1:3440/) uses .atlas. Anyone with local access can use the single-user workspace, even while signed out. Keep it private. |
| Account preview | `npm run preview:accounts` | [localhost:3446/login](http://localhost:3446/login) uses .atlas-preview. Use this hostname exactly. Email signup works without verification when mail is absent. Use fictional addresses and unique test passwords of at least 12 characters. |
| Shared server candidate | `npm run start:shared` | Requires a configured HTTPS origin and secret. Uses .atlas-shared and requires a verified session for workspace access. Keep behind a trusted reverse proxy in an isolated test environment. |

## Try a clean build

Install Node 24 and run `npm ci`, then `npm run check:ci` from the application directory. The checks use a disposable loopback server on port 3447 and simulated providers. Start the account preview only if port 3446 is available. Register a test account, save a draft, try Practice and sign out. A second account should have an empty library and no drafts. Selecting a field in Account sets a preference for this user in this browser.

The account workspace supports drafts, public literature searches, saved papers, a simulated practice exercise and profile settings. A public search sends the search terms to external indexes. Use public terms only. Signed-in workspaces cannot start agents, open Zotero, upload papers for processing or connect to the Mac’s providers. Account login and AI-provider authorization are separate.

## Server configuration

Supply variables through the server environment before launch. For the local account preview you can use an ignored .env.local in the directory running the preview. Restart only the account preview after changing the file. Keep credentials out of source, chat, logs, browser bundles and release archives. Use separate credentials for staging and production.

- Set `FOGG_PUBLIC_ORIGIN` to an exact HTTPS origin without a trailing slash in shared mode. Set `BETTER_AUTH_SECRET` to a persistent, private random value of at least 32 characters. Keep public settings out of local preview builds.
- Supply `FOGG_SMTP_URL` and `FOGG_MAIL_FROM` to enable email verification and password reset. Shared email signup stays disabled without mail.
- For [Google](https://better-auth.com/docs/authentication/google), supply `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Register the origin followed by `/api/auth/callback/google`.
- For [GitHub](https://better-auth.com/docs/authentication/github), supply `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`. Register the origin followed by `/api/auth/callback/github`. Allow access to the user’s email address.
- For local provider testing use the origin `http://localhost:3446`. Both buttons are visible. A provider without credentials shows an unavailable notice when selected. A provider login does not authorize AI usage.

## What was checked

Local tests used synthetic users and a disposable database. They checked simultaneous drafts, paper records with the same identifier, access to another user's records, profile changes, sign-out, revoked sessions, rejected origins, unauthorized actions and denial of personal provider access. A separate configuration test checked anonymous requests in shared mode. The shared HTTPS service, OAuth providers and mail delivery have not been tested end to end.

## Before any public release

1. Revoke exposed keys. Use a dedicated service identity and empty storage with no access to a personal home directory, CLI sessions, personal keys or local network tools. Never tunnel the private app.
2. Configure trusted host forwarding and TLS, verify the real OAuth and email flows, session expiry, logout and account recovery. Repeat isolation tests against staging. Review [authorization controls](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) independently.
3. Establish request limits for search and storage, redacted logs, backup and recovery tests, data retention, export and deletion. The current SQLite layout assumes one process and persistent disk. Review tenancy and migrate storage before scaling across replicas.
4. Keep model access disabled for public accounts until each user has independent authorization, isolated execution, revocation and an enforceable spending policy.
5. The included GitHub workflow expects this project at the repository root. It tests pushes and pull requests and packages selected files after successful pushes to main. It has not run on a hosted runner. There is no public deployment step.
