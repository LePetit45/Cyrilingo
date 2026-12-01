# Cyrilingo

A web app that teaches French and English speakers to read the Bulgarian Cyrillic alphabet: 10 short lessons, 30 letters, and a final exam with a diploma.

- [SPEC.md](SPEC.md): what the app does and why, its acceptance criteria and decisions (the source of truth).
- [AGENTS.md](AGENTS.md): the working rules for anyone, human or AI agent, who changes the code.

## What it does

- **The course**: a path of 10 lessons, each introducing 3 letters with discovery cards, then three kinds of questions (letter → sound, sound → letter, reading a word), an in-app keyboard on touch devices, free review, and the final exam, « The Preslav Trial » / « L'Épreuve de Preslav », passed at 90 %.
- **Guests welcome**: the whole course is playable without an account; progress then stays in the browser.
- **Accounts**: e-mail and password (argon2id hash) or Google sign-in, one account per person; a guest's progress is merged into the account at sign-in and follows the learner across devices.
- **Personal word lists**: a signed-in learner saves words from the lessons into their own lists and reviews them.
- **Read aloud**: signed in, lessons also ask to read words aloud, checked by Azure speech to text (bg-BG). Only the audio and the language are sent; nothing is stored.
- **MCP server**: an AI agent can use the app as one learner, with that learner's agent key, at `<PUBLIC_URL>/mcp` (Streamable HTTP) or on stdio. 6 tools, each calling the same service as its HTTP route (SPEC.md › MCP tools).
- **French or English interface**, chosen in the settings (default: the browser's language).
- **Accessible**: works at 380, 768 and 1280 px, with the keyboard alone, and with at least 4.5:1 text contrast, all checked by tests.

## Stack

| Part      | Technology                                                                                       |
| --------- | ------------------------------------------------------------------------------------------------ |
| Front end | SvelteKit + Svelte 5 + TypeScript, built as a static site                                        |
| Back end  | Hono REST API on Node.js                                                                         |
| Database  | PostgreSQL 17 through Kysely, numbered SQL migrations                                            |
| Auth      | own hashed session tokens (HttpOnly cookie), argon2id, Google OAuth with PKCE                    |
| Speech    | Azure AI Speech (speech to text), behind a `SpeechClient` interface                              |
| MCP       | official `@modelcontextprotocol/sdk`                                                             |
| Tests     | Vitest (unit, services against a throwaway PostgreSQL, components in a browser), Playwright, axe |
| Delivery  | Docker Compose (PostgreSQL, API, Nginx), GitHub Actions CI                                       |

An npm workspaces monorepo:

```
packages/core/   # pure TypeScript shared by both sides: alphabet, content, lesson engine, answer checking
apps/web/        # SvelteKit front end (static), talks to the API through /api only
apps/api/        # Hono API: http/ and mcp/ → services/ → db/, auth/, speech/; migrations/
e2e/             # Playwright end-to-end tests
scripts/         # ac:check, icons, recordings
```

The layers and what each may do are described in [AGENTS.md](AGENTS.md) › Layers and enforced by ESLint where they can be.

## Getting started

Requirements: Node.js (version in [`.nvmrc`](.nvmrc)) and a PostgreSQL 17 server of your own.

```bash
npm install
cp .env.dev.example .env   # then set DATABASE_URL
npm run db:migrate         # migrations, then the seed
npm run dev
```

The app is at http://localhost:5173 and the API at http://localhost:3000; Vite forwards `/api` and `/mcp` to it.

Optional features turn themselves off when their settings are missing:

- **Google sign-in**: create an OAuth client of type "Web application" in the Google Cloud console, add `<PUBLIC_URL>/api/auth/google/callback` (in development `http://localhost:5173/api/auth/google/callback`) as a redirect URI, and set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
- **Read aloud**: set `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION` (the free F0 tier is enough; `SPEECH_DAILY_LIMIT` caps the tries of all learners together).

## Commands

Run from the repository root.

| Command                | What it does                                                              |
| ---------------------- | ------------------------------------------------------------------------- |
| `npm run dev`          | front end and API with hot reload                                         |
| `npm run db:migrate`   | apply pending migrations, then the seed                                   |
| `npm run lint`         | Prettier check + ESLint (including the layer boundaries)                  |
| `npm run check`        | type check every workspace                                                |
| `npm run test:unit`    | Vitest, all projects (add `-- --run` for a single run)                    |
| `npm run coverage`     | all Vitest projects with coverage; fails under 80 % lines or branches     |
| `npm run ac:check`     | fails if an acceptance criterion of SPEC.md has no test containing its id |
| `npm run test:e2e`     | build, then Playwright end-to-end tests                                   |
| `npm run --silent mcp` | MCP server on stdio (needs `DATABASE_URL`, `CYRILINGO_SESSION_TOKEN`)     |
| `npm run audio`        | regenerate recordings with Azure TTS (needs `AZURE_SPEECH_*` in `.env`)   |
| `npm run icons`        | regenerate the app icons from the favicon                                 |

## Tests

- **Unit and service tests** sit next to the code (`*.test.ts`). The API tests create a throwaway database (`cyrilingo_test_…`) on the server of `TEST_DATABASE_URL`, else `DATABASE_URL`, run the real migrations, and drop it. No test calls a real provider: speech uses `FakeSpeechClient`, Google a fake OAuth client.
- **Component tests** (`*.svelte.test.ts`) render Svelte components and pages in headless Chromium with Vitest browser mode.
- **End-to-end tests** (`e2e/*.e2e.ts`) run against the production build and an API on a fresh database, on desktop Chrome, Firefox and Safari and mobile Chrome and Safari. They mute every sound. Install the browsers once with `npx playwright install chromium firefox webkit`.
- **Acceptance criteria**: every `[AC-n]` of SPEC.md has a test whose title contains its id, checked by `npm run ac:check`.

CI runs lint, type check, coverage, `ac:check`, the end-to-end tests and a smoke test of the Docker stack on every pull request.

## Deployment

The app runs as a Docker Compose stack ([`compose.yaml`](compose.yaml)), built from the repository on any host that can run Docker Compose.

| Service | What it does                                                                                                          |
| ------- | --------------------------------------------------------------------------------------------------------------------- |
| `db`    | PostgreSQL 17, data in the `db-data` volume; no published port                                                        |
| `api`   | at each start, applies the pending migrations and the seed, then starts the Hono server                               |
| `web`   | Nginx: the static front end, `/api` and `/mcp` forwarded to `api`; the only published port, `WEB_PORT` (default 8080) |

1. Put an HTTPS reverse proxy in front of `WEB_PORT`: the app does not handle TLS.
2. Set the stack's environment variables (see [`.env.example`](.env.example)): `PUBLIC_URL` (the `https://` origin learners open), `POSTGRES_PASSWORD` (letters and digits only), `TRUST_PROXY=true`, and optionally `WEB_PORT`, `GOOGLE_*`, `AZURE_SPEECH_*`, `SPEECH_DAILY_LIMIT`.
3. `docker compose up --build --detach`.

A merge into `main` is a release, and is what gets deployed.

## Contributing

One branch and one pull request into `dev` per change; a release is a pull request from `dev` into `main` that bumps the version, followed by a GitHub release. Everything committed is in English, except the learner-facing text of the locale files. Details in [AGENTS.md](AGENTS.md).
