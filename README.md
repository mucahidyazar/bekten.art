# Bekten Art

Bekten Art is a multilingual portfolio and content platform built with Next.js,
React, PostgreSQL with Drizzle ORM and postgres-js, Garage object storage, NextAuth and Resend. Public
English URLs are prefixless; Turkish, Russian and Kyrgyz use `tr`, `ru` and `ky`
prefixes.

## Architecture

The application is deployed as one Next.js service. Server-only domain modules
own validation and business rules, repositories encapsulate database access, and
route handlers/server actions enforce authentication and request-boundary
security. PostgreSQL is the source of truth for users, content, media metadata,
audit events, rate limits and the email outbox. Garage stores private media
objects; public delivery is mediated by the application. Resend sends
transactional mail from durable outbox jobs.

```text
Browser -> Next.js pages/API -> domain service -> repository -> PostgreSQL
                               |              -> Garage (private objects)
                               +--------------> Resend (outbox dispatcher)
```

The V2 cleanup removes public accounts, Credentials and Google OAuth. NextAuth
is retained only for the role-gated `/dashboard` email magic-link flow. The
public `/studio` route remains the artist's Studio story. GTM/GA are loaded only
after the visitor's consent decision. No legacy database or object-storage
runtime is used.

## Local development

Requirements:

- Node.js 24
- pnpm 11.21.0
- PostgreSQL 17-compatible database

Copy `.env.example` to an ignored local environment file and populate only the
values needed for the flow you are testing. Never commit credentials.

```bash
pnpm install
pnpm db:migrate
pnpm dev
```

The application is available at `http://localhost:3000`. For local development,
set `NEXT_PUBLIC_APP_URL` and `NEXTAUTH_URL` to that same origin.

## Quality gates

```bash
pnpm lint
pnpm type-check
pnpm test:coverage
pnpm build
pnpm e2e
pnpm audit --prod --audit-level=high
```

Run `pnpm install --frozen-lockfile` to activate Husky in a new clone. Before every commit the hook exports the staged tree and uses local Docker to run lint and the Chromium suite against a disposable database with synthetic fixtures. Run `git hook run pre-commit` to repeat it. A failed check stops the commit.

Coolify builds `Dockerfile.prod` after a push to `main`. The server runs migrations on a disposable database, lint, type checks, unit tests with coverage and a dependency audit. Browser tests stay on the developer workstation.

## Database and production

The Drizzle schema lives in `src/db/schema` and the database migrations live in
`drizzle/`. Run `pnpm db:generate` after changing the schema and review the SQL
before applying it. Set `MIGRATION_DATABASE_URL` for `pnpm db:migrate` and
`pnpm db:migrate:deploy`. Set `DATABASE_URL` to the dedicated runtime role.

For an existing installation, the initial migration verifies the PostgreSQL
schema and all 17 previous migration checksums, then records the Drizzle
baseline in place. A new database receives the complete schema and four default
locales. Keep the historical ledger for rollback and audit. The SQL history is
in `docs/migration-history/prisma`.

On Coolify, keep `RUN_MIGRATIONS_ON_START=false`. Apply schema changes with the
separate migration identity before deploying, using a verified backup. Local
self-hosted containers can opt into startup migrations with
`RUN_MIGRATIONS_ON_START=true` and their own `MIGRATION_DATABASE_URL`.

- `GET /api/health` is the dependency-free liveness probe.
- `GET /api/ready` verifies the production contract, PostgreSQL and Garage
  without exposing provider errors or secrets.
- `POST /api/email/outbox` and `POST /api/operations/retention` are
  scheduler-only, bearer-protected bounded jobs.
- `Dockerfile.prod` builds and runs as an unprivileged user.

The complete deployment, backup, rollback and incident procedure is in
[`docs/operations/production.md`](docs/operations/production.md).

## Environment contract

The authoritative key list is `.env.example`. Production requires:

- canonical application and NextAuth URLs;
- PostgreSQL connection URL;
- GTM/GA identifiers;
- NextAuth URL/secret for the role-gated Dashboard email session flow;
- a dedicated Garage bucket and scoped access key;
- Resend API key, verified sender and working support reply-to address;
- Resend webhook signing secret and an outbox scheduler secret;
- an explicit trusted-proxy flag for the Coolify boundary.

Production readiness fails closed when this contract is incomplete.

## License

See [`LICENSE`](LICENSE).
