# Trip Bazar BD — Explore: Complete Build Guide

> A teaching guide. Every file path, every line of code, and **why** it exists.
> Written against the **actual** state of `alamin72b/Trip_Bazar_Bd` as inspected on **2026-12-31**.

---

## How to use this document

This is not a spec. It is a **build log written in advance**. Work top to bottom. Each stage:

1. States a **goal** in one sentence.
2. Lists **exactly which files** change (new / edit / delete).
3. Gives the **full code**, not fragments.
4. Explains the **why** behind each decision.
5. Ends with a **Verify** block you can run, and a **commit message**.

### Legend

| Marker | Meaning |
|---|---|
| 🆕 | New file — create it |
| ✏️ | Existing file — edit it |
| 🗑️ | Delete it |
| ⚠️ | Something currently broken in your repo |
| 💡 | Teaching note — the "why" |
| 🧪 | Verification step |

### Conventions used throughout

- Code blocks are **complete files** unless the heading says `(partial)`.
- Paths are always **relative to the repository root** (`Trip_Bazar_Bd/`).
- Run every `npm` command from the **repository root** unless told otherwise.
- `<details>` sections collapse long reference material. Click to expand.

---

## Progress tracker

Copy this into an issue or tick it here as you go.

- [ ] **Stage 0** — Repair the broken monorepo (Prisma cannot run right now)
- [ ] **Stage 1** — `@trip-bazar/database` shared package
- [ ] **Stage 2** — `@trip-bazar/auth` shared package
- [ ] **Stage 3** — Migrate permissions to the `editorial.*` namespace
- [ ] **Stage 4** — New editorial database models
- [ ] **Stage 5** — `@trip-bazar/editorial-core` (templates, blocks, validation)
- [ ] **Stage 6** — Editorial app foundation (Next.js, basePath, design system)
- [ ] **Stage 7** — Data access layer + public Explore homepage
- [ ] **Stage 8** — Block renderer, publication page, category page
- [ ] **Stage 9** — Studio shell, dashboard, publication table
- [ ] **Stage 10** — Publication API + the structured visual editor
- [ ] **Stage 11** — Media library (storage adapter + Vercel Blob)
- [ ] **Stage 12** — Category + homepage management
- [ ] **Stage 13** — Search
- [ ] **Stage 14** — SEO, sitemap, reverse proxy, deployment
- [ ] **Stage 15** — Tests

---

## Table of contents

- [Part A — Foundations](#part-a--foundations)
  - [Stage 0 — Repair the broken monorepo](#stage-0--repair-the-broken-monorepo)
  - [Stage 1 — The database package](#stage-1--the-database-package)
  - [Stage 2 — The auth package](#stage-2--the-auth-package)
  - [Stage 3 — Permission migration](#stage-3--permission-migration)
  - [Stage 4 — Editorial database models](#stage-4--editorial-database-models)
  - [Stage 5 — The editorial-core package](#stage-5--the-editorial-core-package)
- [Part B — The Explore application](#part-b--the-explore-application)
  - [Stage 6 — Editorial app foundation](#stage-6--editorial-app-foundation)
  - [Stage 7 — Data access + public homepage](#stage-7--data-access--public-homepage)
  - [Stage 8 — Renderer, publication page, category page](#stage-8--renderer-publication-page-category-page)
- [Part C — The Studio](#part-c--the-studio)
  - [Stage 9 — Studio shell and dashboard](#stage-9--studio-shell-and-dashboard)
  - [Stage 10 — Publication API and the visual editor](#stage-10--publication-api-and-the-visual-editor)
  - [Stage 11 — Media library](#stage-11--media-library)
  - [Stage 12 — Category and homepage management](#stage-12--category-and-homepage-management)
- [Part D — Production](#part-d--production)
  - [Stage 13 — Search](#stage-13--search)
  - [Stage 14 — SEO, proxy, deployment](#stage-14--seo-proxy-deployment)
  - [Stage 15 — Tests](#stage-15--tests)
- [Appendices](#appendices)

---

# Part A — Foundations

## What I actually found in your repository

Before anything else, here is the honest state of the repo. Your plan document (§39) says more
is done than really is.

### ✅ Already true

```text
apps/main/                          moved, working, 20+ pages
apps/main/package.json              @trip-bazar/main
package.json                        workspaces: apps/*, packages/*
packages/database/prisma/schema.prisma   schema lives here now
packages/database/prisma/migrations/     9 migrations, incl. editorial
packages/database/package.json      @trip-bazar/database  (declared)
tests/                              6 test files, OTP + RBAC
```

### ⚠️ Actually broken or missing

| Problem | Evidence | Fixed in |
|---|---|---|
| Two `generator client` blocks with the same name | `packages/database/prisma/schema.prisma` lines 5–14 | Stage 0 |
| `prisma.config.ts` points at `prisma/schema.prisma` which no longer exists | `npx prisma validate` → `Could not load schema` | Stage 0 |
| `prisma.test.config.ts` has the same stale path | same file | Stage 0 |
| `prisma/seed.ts` imports `../apps/main/lib/prisma` | fragile cross-app import | Stage 1 |
| `packages/database/src/` | **empty directory** | Stage 1 |
| `packages/auth/src/` | **empty directory** | Stage 2 |
| `packages/editorial-core/src/` | **empty directory** | Stage 5 |
| `apps/editorial/` | three **empty** folders, no `package.json`, no `next.config.ts` | Stage 6 |
| No `HomepageSection`, `EditorialPlacement`, `EditorialAuditLog`, `MediaAsset` models | schema inspection | Stage 4 |
| Seed uses `publications.*`, not `editorial.*` | `prisma/seed.ts` lines 47–55 | Stage 3 |
| `.env.example` says "no backend environment variables" | stale from MVP | Stage 14 |

### 🔍 Schema facts you must not "fix"

These look like mistakes. They are **load-bearing**. Changing them breaks working code.

| Fact | Why it matters |
|---|---|
| The permission model is **lowercase**: `model permission` | You must write `prisma.permission`, not `prisma.Permission` |
| `Role.id` uses `@unique`, not `@id` | Prisma accepts it; do not "correct" it in a migration |
| `Staff.emailVerficationAt` / `phoneVerficationAt` are misspelled | Renaming means a migration + code sweep. Out of scope. Leave them. |
| `Publication.authorId` is **required** (`onDelete: Restrict`) | Every publication needs a real `Staff` row. No system/anonymous author. |
| `Publication.categoryId` is **optional** (`onDelete: SetNull`) | A publication can exist without a category. Your UI must handle `null`. |
| Session cookie is literally named `session` | Both apps must read the same name. |
| `Session` has nullable `customerId` **and** `staffId` | One table, two account types. |

💡 **Rule for this whole project:** inspect before you invent. The plan document guessed at
relation names. The schema is the truth.

---

## Stage 0 — Repair the broken monorepo

> **Goal:** make `npx prisma validate` and `npx prisma generate` succeed again.

Nothing else can be built until Prisma works. Right now it does not.

### Files touched

| | Path |
|---|---|
| ✏️ | `packages/database/prisma/schema.prisma` |
| ✏️ | `prisma.config.ts` |
| ✏️ | `prisma.test.config.ts` |
| ✏️ | `.gitignore` |

### 0.1 — Remove the duplicate generator

⚠️ Your schema currently opens with **two generators with the same name**:

```prisma
generator client {
  provider = "prisma-client"
  output   = "../apps/main/lib/generated/prisma"
}

generator client {
  provider = "prisma-client"
  output   = "../generated/prisma"
}
```

Prisma requires generator names to be unique. Even if it did not, generating the client into
two places means two copies of your types that can silently drift apart.

✏️ **`packages/database/prisma/schema.prisma`** — replace both blocks with one:

```prisma
// This is your Prisma schema file,
// learn more about it in the docs: https://pris.ly/d/prisma-schema

generator client {
  provider = "prisma-client"
  output   = "../generated/prisma"
}
```

💡 **Why `../generated/prisma`?** That path is relative to the schema file, so it resolves to
`packages/database/generated/prisma`. The generated client now lives **inside the package that
owns the schema**. One schema owner, one client, one source of truth — exactly what §6 of your
plan asks for. `apps/main` will import it through the package instead of owning a copy.

You will delete `apps/main/lib/generated/` in Stage 1, once the import is rewired.

### 0.2 — Point the Prisma config at the real schema

⚠️ `prisma.config.ts` still points at the pre-monorepo location.

✏️ **`prisma.config.ts`**

```ts
// Loaded by every `prisma` CLI command.
// `dotenv/config` is required because Prisma does not read .env automatically in v7.
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  // The schema now lives inside the shared database package.
  schema: "packages/database/prisma/schema.prisma",

  migrations: {
    path: "packages/database/prisma/migrations",
    seed: "tsx packages/database/prisma/seed.ts",
  },

  // Migrations need a direct (non-pooled) Neon connection.
  datasource: {
    url: process.env["DIRECT_URL"],
  },
});
```

💡 **`DATABASE_URL` vs `DIRECT_URL`.** Neon gives you a *pooled* connection string and a *direct*
one. The pooled one goes through PgBouncer, which cannot run the `CREATE TYPE` / `ALTER TABLE`
statements a migration needs inside a transaction. So: **runtime queries use `DATABASE_URL`,
schema changes use `DIRECT_URL`.** Your existing config already got this right.

💡 **Why `seed` moves too.** In Stage 1 the seed becomes part of the database package. One package
owns the schema, the migrations, the client, *and* the reference data. Keeping the seed at the
repository root while the schema sits in a package splits ownership for no benefit.

> You will physically move `prisma/seed.ts` in Stage 1. Setting the path now means you only edit
> this config once.

✏️ **`prisma.test.config.ts`**

```ts
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "packages/database/prisma/schema.prisma",
  migrations: {
    path: "packages/database/prisma/migrations",
  },
  // Deliberately NO seed entry: tests seed what they need themselves.
  datasource: {
    url: env("TEST_DIRECT_URL"),
  },
});
```

💡 **Why a second config file at all?** It is a guard rail. `prisma migrate reset` is destructive.
With two configs, resetting the test database is an explicit `--config prisma.test.config.ts`,
and it is physically impossible to reset production by forgetting a flag. This is §36 of your
plan, enforced by file layout instead of discipline.

### 0.3 — Keep generated code out of git

✏️ **`.gitignore`** — your current file has a stale entry (`lib/generated/prisma`) that will no
longer match anything. Replace the bottom section:

```gitignore
node_modules/
.next/
**/.next/
out/
build/
.DS_Store
*.log
.env
.env.*
!.env.example

*.tsbuildinfo

# Prisma generated client (regenerated by `npm run prisma:generate`)
packages/database/generated/

# Locally uploaded editorial media (development storage adapter, Stage 11)
apps/editorial/public/uploads/
```

💡 **Why ignore generated code?** It is a build artifact derived from `schema.prisma`. Committing
it causes enormous, unreadable diffs and merge conflicts on every schema change. Anyone cloning
the repo runs `npm run prisma:generate` once.

### 🧪 Verify Stage 0

```bash
cd /home/al-amin72b/Desktop/Trip_Bazar_Bd

# 1. The schema is now valid and findable.
npx prisma validate --config prisma.config.ts

# 2. The client generates into the package.
npx prisma generate --config prisma.config.ts
ls packages/database/generated/prisma

# 3. Your migration history matches the database.
npx prisma migrate status --config prisma.config.ts
```

Expected:

```text
The schema at packages/database/prisma/schema.prisma is valid 🚀
...
Database schema is up to date!
```

<details>
<summary><b>Troubleshooting Stage 0</b></summary>

| Error | Cause | Fix |
|---|---|---|
| `A generator with the name "client" already exists` | You left both generator blocks | Delete the first one (§0.1) |
| `Could not load schema from .../prisma/schema.prisma` | `prisma.config.ts` not updated | §0.2 |
| `Environment variable not found: DIRECT_URL` | `.env` missing the key, or `dotenv/config` import removed | Check `.env` has `DIRECT_URL=` |
| `Drift detected` | Someone changed the DB by hand | Do **not** run `migrate reset` on production. Run `prisma migrate diff` to see what drifted. |
| `prisma: command not found` | Dependencies not installed | `npm install` at the root |

</details>

### Commit

```bash
git add packages/database/prisma/schema.prisma prisma.config.ts prisma.test.config.ts .gitignore
git commit -m "fix(prisma): repair schema path and remove duplicate generator"
```

---

## Stage 1 — The database package

> **Goal:** `@trip-bazar/database` becomes the only thing in the repository that knows how to
> talk to Postgres. Both apps import from it.

### The problem we are solving

Right now `apps/main/lib/prisma.ts` creates the Prisma client, and `prisma/seed.ts` reaches
*across* applications to import it:

```ts
import { prisma } from "../apps/main/lib/prisma";   // ⚠️ seed depends on an app
```

When `apps/editorial` arrives it would need its own client, and you would have two connection
pools, two singletons, two places to configure Neon. The fix is a package in the middle:

```text
                     Neon PostgreSQL
                            ▲
                            │  one adapter, one pool per process
                            │
                  @trip-bazar/database
                   ▲        ▲        ▲
                   │        │        │
              apps/main  apps/     seed + tests
                        editorial
```

### Files touched

| | Path |
|---|---|
| ✏️ | `packages/database/package.json` |
| 🆕 | `packages/database/src/client.ts` |
| 🆕 | `packages/database/src/index.ts` |
| 🆕 | `packages/database/tsconfig.json` |
| 🆕 | `packages/database/prisma/seed.ts` (moved) |
| 🗑️ | `prisma/seed.ts` |
| 🗑️ | `prisma/` (now empty) |
| 🗑️ | `apps/main/lib/generated/` |
| ✏️ | `apps/main/lib/prisma.ts` |
| ✏️ | `apps/main/package.json` |
| ✏️ | `apps/main/next.config.ts` |
| ✏️ | `package.json` (root) |
| ✏️ | `vitest.config.ts` |

### 1.1 — Declare the package properly

✏️ **`packages/database/package.json`**

```json
{
  "name": "@trip-bazar/database",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "exports": {
    ".": "./src/index.ts",
    "./client": "./generated/prisma/client.ts",
    "./enums": "./generated/prisma/enums.ts"
  },
  "scripts": {
    "generate": "prisma generate --config ../../prisma.config.ts",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@prisma/adapter-neon": "^7.10.1",
    "@prisma/client": "^7.10.1"
  },
  "devDependencies": {
    "typescript": "^5.8.3"
  }
}
```

💡 **Why does `exports` point at `.ts` files, not compiled `.js`?**
This is an **internal workspace package**, never published to npm. Next.js and Vitest both compile
TypeScript from source. Shipping raw `.ts` means:

- no build step, no `dist/`, no stale output
- "go to definition" in your editor jumps to real source
- one less thing to break in CI

The price: every consumer must be told to transpile it. For Next.js that is `transpilePackages`
(§1.5). For Vitest it is an alias (§1.7). We pay that price once.

💡 **Why the extra `./client` and `./enums` subpath exports?** Some files only need a type or an
enum (`PublicationStatus`) and must **not** pull in the live database connection — a React client
component, for example. Those import `@trip-bazar/database/enums`, which has zero runtime cost.

### 1.2 — The Prisma singleton

🆕 **`packages/database/src/client.ts`**

```ts
import { PrismaNeon } from "@prisma/adapter-neon";

import { PrismaClient } from "../generated/prisma/client";

/**
 * In development Next.js hot-reloads modules on every edit. Without a global cache
 * each reload would construct a new PrismaClient and open a new connection pool,
 * and Neon would start rejecting connections after a few dozen saves.
 *
 * In production the module is evaluated once, so the cache is never used.
 */
const globalForPrisma = globalThis as unknown as {
  __tripBazarPrisma?: PrismaClient;
};

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not defined. " +
        "Check your .env file, or tests/setup.ts if this happened during a test run.",
    );
  }

  // The Neon adapter speaks Neon's serverless protocol over HTTP/WebSocket,
  // which is what lets Prisma 7 run without a native query engine binary.
  const adapter = new PrismaNeon({ connectionString });

  return new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === "development"
        ? ["warn", "error"]
        : ["error"],
  });
}

export const prisma: PrismaClient =
  globalForPrisma.__tripBazarPrisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.__tripBazarPrisma = prisma;
}
```

💡 **Three deliberate differences from your current `apps/main/lib/prisma.ts`:**

1. The global key is `__tripBazarPrisma`, not `prisma`. Two Next.js apps in one monorepo can
   share a `globalThis` during local development; a generic key invites collisions.
2. The error message names the likely cause. When an integration test fails at 2 a.m., "check
   `tests/setup.ts`" saves ten minutes.
3. `log` is explicit. Prisma defaults to silence; surfacing warnings in development catches
   things like missing indexes early.

💡 **Why read `process.env.DATABASE_URL` lazily inside a function instead of at module top level?**
Because `tests/setup.ts` overwrites `process.env.DATABASE_URL` with `TEST_DATABASE_URL`. If the
value were captured at import time, module evaluation order would decide which database your
tests hit — the exact hazard §36 of your plan warns about. Reading it inside `createPrismaClient()`
means the value is read when the client is first *used*, after setup has run.

### 1.3 — The public surface of the package

🆕 **`packages/database/src/index.ts`**

```ts
// ---------------------------------------------------------------------------
// The single entry point for database access across the monorepo.
// Nothing outside this package should import from `generated/prisma` directly.
// ---------------------------------------------------------------------------

export { prisma } from "./client";

// Re-export the generated namespace so callers can type raw inputs,
// e.g. `Prisma.InputJsonValue` when writing a Publication's `content` column.
export { Prisma, PrismaClient } from "../generated/prisma/client";

// Model row types.
export type {
  Customer,
  Staff,
  Role,
  permission,
  RolePermission,
  StaffRole,
  Session,
  VerificationChallenge,
  Publication,
  PublicationCategory,
} from "../generated/prisma/client";

// Enums are values at runtime, so they are exported, not `export type`.
export {
  CustomerStatus,
  StaffStatus,
  VerificationPurpose,
  VerificationChannel,
  PublicationStatus,
  PublicationTemplate,
} from "../generated/prisma/enums";
```

> ⚠️ Note the lowercase `permission` in the type list. That is not a typo — see the schema facts
> table above. Your model really is `model permission`.

> After Stage 4 you will come back and add `MediaAsset`, `HomepageSection`, `EditorialPlacement`,
> `EditorialAuditLog` and their enums to these lists. A `TODO` comment is worth adding now.

🆕 **`packages/database/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022"],
    "module": "esnext",
    "moduleResolution": "bundler",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "isolatedModules": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*.ts", "prisma/seed.ts"],
  "exclude": ["node_modules", "generated"]
}
```

💡 `generated` is excluded because Prisma's output is already type-correct and checking ~10,000
generated lines on every `tsc --noEmit` is slow for zero benefit. `skipLibCheck: true` covers it.

### 1.4 — Move the seed into the package

```bash
git mv prisma/seed.ts packages/database/prisma/seed.ts
rmdir prisma
```

Then fix the one broken import at the top of the moved file.

✏️ **`packages/database/prisma/seed.ts`** (first line only, for now)

```ts
import { prisma } from "../src/client";
```

💡 **Why `../src/client` rather than `@trip-bazar/database`?** A package importing itself by name
works only if the package manager has linked it into its own `node_modules`. npm workspaces does
link it, but relying on that is fragile across npm versions. Inside a package, use relative paths;
outside it, use the package name.

> You will rewrite the permission list in this file in Stage 3 and add homepage seed data in
> Stage 4. Leave the rest alone for now — the goal of this stage is only to make it *run*.

### 1.5 — Rewire `apps/main`

The main app has ~15 files importing `@/lib/prisma`. We are **not** touching any of them. Instead,
`lib/prisma.ts` becomes a one-line forwarder.

✏️ **`apps/main/lib/prisma.ts`**

```ts
/**
 * Compatibility re-export.
 *
 * The Prisma client now lives in @trip-bazar/database so that the main app and
 * the editorial app share one schema, one generated client and one connection pool.
 *
 * Existing imports of `@/lib/prisma` keep working unchanged. New code in this app
 * may import from "@trip-bazar/database" directly.
 */
export { prisma, Prisma } from "@trip-bazar/database";
```

💡 **This is the single most valuable technique in a monorepo migration.** A *shim* turns a
20-file refactor into a 1-file refactor. Your 15 existing imports, your 6 test files, and your
seed all keep compiling. If the move turns out to be wrong you revert one file.

Now delete the stale client copy:

```bash
rm -rf apps/main/lib/generated
```

✏️ **`apps/main/package.json`** — add the workspace dependency and drop the now-unused Prisma
runtime deps (the package owns them):

```json
{
  "name": "@trip-bazar/main",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint .",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@trip-bazar/database": "*",
    "argon2": "^0.45.3",
    "dotenv": "^18.0.10",
    "next": "16.4.5",
    "nodemailer": "^11.1.0",
    "react": "19.3.1",
    "react-dom": "19.3.1",
    "resend": "^6.50.0",
    "zod": "^4.6.7"
  },
  "devDependencies": {
    "@types/node": "^22.10.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "eslint": "^9.0.0",
    "eslint-config-next": "16.4.5",
    "typescript": "^5.8.3"
  }
}
```

💡 **`"@trip-bazar/database": "*"`** tells npm "any version — resolve it from the workspace".
npm creates `node_modules/@trip-bazar/database` as a **symlink** to `packages/database/`. That is
why source-only packages work: the symlinked files are inside your project, so bundlers treat
them as first-party code.

✏️ **`apps/main/next.config.ts`**

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  allowedDevOrigins: ["172.18.0.1", "10.22.71.184"],

  // Workspace packages ship raw TypeScript, so Next must compile them.
  transpilePackages: ["@trip-bazar/database"],
};

export default nextConfig;
```

⚠️ **Forget `transpilePackages` and you get** `SyntaxError: Unexpected token 'export'` **or**
`Module parse failed: Unexpected token` **at build time.** It is the number-one monorepo mistake.
You will add `@trip-bazar/auth` and `@trip-bazar/editorial-core` to this array in later stages.

### 1.6 — Root scripts

✏️ **`package.json`** (root) — update the Prisma scripts; everything else stays.

```json
{
  "name": "trip-bazar-bd",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "workspaces": [
    "apps/*",
    "packages/*"
  ],
  "scripts": {
    "dev:main": "npm run dev --workspace=@trip-bazar/main",
    "dev:editorial": "npm run dev --workspace=@trip-bazar/editorial",

    "build:main": "npm run build --workspace=@trip-bazar/main",
    "build:editorial": "npm run build --workspace=@trip-bazar/editorial",

    "start:main": "npm run start --workspace=@trip-bazar/main",
    "start:editorial": "npm run start --workspace=@trip-bazar/editorial",

    "lint:main": "npm run lint --workspace=@trip-bazar/main",
    "lint:editorial": "npm run lint --workspace=@trip-bazar/editorial",

    "typecheck:main": "npm run typecheck --workspace=@trip-bazar/main",
    "typecheck:editorial": "npm run typecheck --workspace=@trip-bazar/editorial",
    "typecheck:packages": "npm run typecheck --workspace=@trip-bazar/database --workspace=@trip-bazar/auth --workspace=@trip-bazar/editorial-core",

    "test": "vitest",

    "prisma:generate": "prisma generate --config prisma.config.ts",
    "prisma:migrate:dev": "prisma migrate dev --config prisma.config.ts",
    "prisma:migrate:deploy": "prisma migrate deploy --config prisma.config.ts",
    "prisma:migrate:status": "prisma migrate status --config prisma.config.ts",
    "prisma:seed": "tsx packages/database/prisma/seed.ts",
    "prisma:studio": "prisma studio --config prisma.config.ts",

    "test:db:migrate": "prisma migrate deploy --config prisma.test.config.ts",
    "test:db:reset": "prisma migrate reset --force --config prisma.test.config.ts",

    "postinstall": "npm run prisma:generate"
  },
  "devDependencies": {
    "prisma": "^7.10.1",
    "tsx": "^4.23.15",
    "vitest": "^5.1.2"
  },
  "allowScripts": {
    "@prisma/engines@7.10.1": true,
    "argon2@0.45.3": true,
    "esbuild@0.28.2": true,
    "prisma@7.10.1": true
  }
}
```

💡 **Three additions worth understanding:**

- **`postinstall`** — the generated client is gitignored, so a fresh `git clone && npm install`
  would otherwise produce a repo that does not type-check. `postinstall` closes that gap. This is
  also what makes Vercel builds work, because Vercel runs `npm install` before `next build`.
- **`test:db:reset` with `--config prisma.test.config.ts`** — the destructive command is wired to
  the test config and nothing else. There is no root script that can reset production.
- **`typecheck:packages`** — packages have no Next.js build to catch type errors, so they need
  their own check.

### 1.7 — Teach Vitest about the packages

✏️ **`vitest.config.ts`**

```ts
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const resolvePath = (relative: string) =>
  fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      // Existing alias used by apps/main and the current test files.
      '@': resolvePath('./apps/main/'),

      // Workspace packages, resolved straight to source.
      // Longest specifier first: Vite matches aliases in order.
      '@trip-bazar/database/enums': resolvePath(
        './packages/database/generated/prisma/enums.ts',
      ),
      '@trip-bazar/database/client': resolvePath(
        './packages/database/generated/prisma/client.ts',
      ),
      '@trip-bazar/database': resolvePath('./packages/database/src/index.ts'),
      '@trip-bazar/auth': resolvePath('./packages/auth/src/index.ts'),
      '@trip-bazar/editorial-core': resolvePath(
        './packages/editorial-core/src/index.ts',
      ),
    },
  },

  test: {
    environment: 'node',
    globals: false,
    clearMocks: true,
    setupFiles: ['./tests/setup.ts'],

    // Integration tests share one Neon database. Running files in parallel
    // causes them to delete each other's fixtures. Keep it serial.
    fileParallelism: false,

    // Neon cold starts can exceed Vitest's 5s default.
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
```

💡 **Alias order matters.** Vite matches string aliases by prefix, in declaration order. If
`'@trip-bazar/database'` came first it would also swallow `'@trip-bazar/database/enums'`, and the
subpath would resolve to the wrong file. Always list the most specific key first.

💡 **`fileParallelism: false`** — your existing `permissions.integration.test.ts` creates staff
rows and deletes them in `afterEach`. Two test files doing that at once against one Neon database
will produce flaky failures that look like bugs in your code. Serial execution costs seconds and
saves hours.

### 1.8 — Install and regenerate

```bash
npm install          # relinks workspaces; runs postinstall → prisma generate
```

### 🧪 Verify Stage 1

```bash
npm run prisma:generate          # must write packages/database/generated/prisma
npm run typecheck:main           # must pass with zero errors
npm run typecheck:packages
npm test -- --run                # all existing OTP + RBAC tests still green
npm run prisma:seed              # must connect and print "seeding completed"
npm run dev:main                 # open http://localhost:3000
```

<details>
<summary><b>Troubleshooting Stage 1</b></summary>

| Symptom | Cause | Fix |
|---|---|---|
| `Cannot find module '@trip-bazar/database'` | Workspace not linked | `rm -rf node_modules package-lock.json && npm install` |
| `Unexpected token 'export'` during `next build` | Missing `transpilePackages` | §1.5 |
| `Cannot find module '../generated/prisma/client'` | Client not generated | `npm run prisma:generate` |
| Tests hit the **production** database | `tests/setup.ts` not loaded, or client constructed at import time | Confirm `setupFiles` in `vitest.config.ts`; confirm `createPrismaClient()` reads env lazily (§1.2) |
| `Too many connections` from Neon | Dev hot-reload leak | Confirm the `globalForPrisma` cache is present |
| `prisma generate` writes to `apps/main/lib/generated` | Duplicate generator still in schema | Stage 0.1 |

</details>

### Commit

```bash
git add -A
git commit -m "refactor(database): extract @trip-bazar/database as the single schema owner"
```

---

## Stage 2 — The auth package

> **Goal:** one implementation of sessions and permissions, usable from both apps, with the
> existing behaviour preserved exactly.

### Why this must be shared, not copied

The Explore Studio has to answer "is this request from an active staff member who may publish?"
on every single protected route. There are only two ways to do that:

| Option | Consequence |
|---|---|
| Copy the session code into `apps/editorial` | Two implementations of token hashing. The day you change the session lifetime you must remember both. A missed change is a security bug. |
| **Share one package** | One implementation. One place to audit. Both apps read the same `session` cookie against the same `Session` table. |

Your plan (§7) already chose the second. This stage does it.

💡 **What stays in `apps/main`:** anything that *creates* credentials — `login-customer.ts`,
`login-staff.ts`, `register-customer.ts`, `password.ts`, `otp*.ts`, `send-email-otp.ts`. The
editorial app never logs anyone in; it only *reads and validates* an existing session. Keeping
credential handling in one app keeps the attack surface small.

### Files touched

| | Path |
|---|---|
| 🆕 | `packages/auth/package.json` |
| 🆕 | `packages/auth/tsconfig.json` |
| 🆕 | `packages/auth/src/constants.ts` |
| 🆕 | `packages/auth/src/token.ts` |
| 🆕 | `packages/auth/src/session.ts` |
| 🆕 | `packages/auth/src/verify-session.ts` |
| 🆕 | `packages/auth/src/verify-staff-session.ts` |
| 🆕 | `packages/auth/src/permissions.ts` |
| 🆕 | `packages/auth/src/index.ts` |
| ✏️ | `apps/main/lib/auth/session.ts` → shim |
| ✏️ | `apps/main/lib/auth/verify-session.ts` → shim |
| ✏️ | `apps/main/lib/auth/verify-staff-session.ts` → shim |
| ✏️ | `apps/main/lib/auth/require-permission.ts` → shim |
| ✏️ | `apps/main/lib/auth/delete-session.ts` → shim |
| ✏️ | `apps/main/package.json`, `apps/main/next.config.ts` |

### 2.1 — Package manifest

🆕 **`packages/auth/package.json`**

```json
{
  "name": "@trip-bazar/auth",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "exports": {
    ".": "./src/index.ts"
  },
  "scripts": {
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@trip-bazar/database": "*"
  },
  "devDependencies": {
    "@types/node": "^22.10.0",
    "typescript": "^5.8.3"
  }
}
```

🆕 **`packages/auth/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022"],
    "module": "esnext",
    "moduleResolution": "bundler",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "isolatedModules": true,
    "types": ["node"]
  },
  "include": ["src/**/*.ts"],
  "exclude": ["node_modules"]
}
```

💡 **No `next` dependency.** This package uses only `node:crypto` and Prisma. It never touches
`next/headers` or `next/server`. That keeps it testable with plain Vitest and reusable from a
script, a cron job, or a future mobile API.

### 2.2 — Constants

🆕 **`packages/auth/src/constants.ts`**

```ts
/**
 * The name of the HTTP-only cookie that carries the raw session token.
 *
 * Both tripbazarbd.com and tripbazarbd.com/explore read this same cookie.
 * Because /explore is reverse-proxied through the main domain (see Stage 14),
 * the browser treats it as first-party and sends it automatically.
 */
export const SESSION_COOKIE_NAME = "session";

/** Session lifetime, in days. Matches the existing production behaviour. */
export const SESSION_DURATION_DAYS = 7;

export const SESSION_DURATION_MS =
  SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000;

/**
 * Cookie options shared by every route that sets the session cookie.
 *
 * - httpOnly  : JavaScript cannot read the token, so XSS cannot steal it.
 * - secure    : HTTPS only in production (localhost is http, hence the check).
 * - sameSite  : "lax" still sends the cookie on top-level navigations,
 *               which is what makes "click a link into /explore/studio" work,
 *               while blocking it on cross-site POSTs (CSRF defence).
 * - path "/"  : so /explore/* receives it too.
 */
export function sessionCookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    expires: expiresAt,
  };
}
```

💡 **Why does the cookie name deserve a constant?** Because a typo in a string literal is a
silent logout. With a constant, `SESSION_COKIE_NAME` is a compile error.

### 2.3 — Token hashing

🆕 **`packages/auth/src/token.ts`**

```ts
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Generates a 256-bit session token, hex-encoded (64 characters).
 * This raw value goes to the browser and is NEVER stored.
 */
export function generateSessionToken(): string {
  return randomBytes(32).toString("hex");
}

/**
 * SHA-256 of the raw token. This is what lives in Session.tokenHash.
 *
 * Why hash a session token at all, when it is already random?
 * If someone obtains a read-only copy of the database (a leaked backup,
 * a misconfigured replica, an SQL-injection read), raw tokens would let them
 * impersonate every logged-in user immediately. Hashes do not.
 *
 * Why SHA-256 and not Argon2id like passwords?
 * Argon2id is deliberately slow to defeat brute force against low-entropy
 * human passwords. A 256-bit random token has no brute-force surface, and
 * session validation happens on every request, so slowness would be a
 * denial-of-service. Fast hash + high entropy is the correct trade here.
 */
export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Constant-time comparison of two hex-encoded hashes. */
export function compareTokenHashes(a: string, b: string): boolean {
  const bufferA = Buffer.from(a, "hex");
  const bufferB = Buffer.from(b, "hex");

  if (bufferA.length !== bufferB.length) {
    return false;
  }

  return timingSafeEqual(bufferA, bufferB);
}
```

💡 You will not call `compareTokenHashes` in the normal flow — `findUnique({ where: { tokenHash } })`
lets Postgres do the lookup on a unique index, which is both faster and not timing-sensitive in a
useful way. It is here for completeness and for future features (API keys, one-time preview links).

### 2.4 — Creating and destroying sessions

🆕 **`packages/auth/src/session.ts`**

```ts
import { prisma } from "@trip-bazar/database";

import { SESSION_DURATION_MS } from "./constants";
import { generateSessionToken, hashSessionToken } from "./token";

export type AccountType = "CUSTOMER" | "STAFF";

export type CreateSessionInput = {
  accountType: AccountType;
  accountId: string;
};

export type CreateSessionResult = {
  token: string;
  expiresAt: Date;
};

/**
 * Creates a database-backed session and returns the RAW token.
 * The caller is responsible for putting that token into the session cookie.
 */
export async function createSession(
  input: CreateSessionInput,
): Promise<CreateSessionResult> {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await prisma.session.create({
    data: {
      tokenHash,
      expiresAt,
      customerId: input.accountType === "CUSTOMER" ? input.accountId : null,
      staffId: input.accountType === "STAFF" ? input.accountId : null,
    },
  });

  return { token, expiresAt };
}

/** Deletes the session matching this raw token. Safe to call with an empty string. */
export async function deleteSession(token: string): Promise<void> {
  if (!token) {
    return;
  }

  await prisma.session.deleteMany({
    where: { tokenHash: hashSessionToken(token) },
  });
}

/** Logs an account out of every device. Useful on suspension or password change. */
export async function deleteAllSessionsForAccount(
  input: CreateSessionInput,
): Promise<number> {
  const result = await prisma.session.deleteMany({
    where:
      input.accountType === "CUSTOMER"
        ? { customerId: input.accountId }
        : { staffId: input.accountId },
  });

  return result.count;
}

/** Housekeeping: remove expired rows. Call from a cron or a rare admin action. */
export async function pruneExpiredSessions(): Promise<number> {
  const result = await prisma.session.deleteMany({
    where: { expiresAt: { lte: new Date() } },
  });

  return result.count;
}
```

💡 **The original code had an `if/else` that duplicated the whole `prisma.session.create` call.**
Collapsing it to a ternary on two fields is not merely shorter — it makes it structurally
impossible for the two branches to drift (one gaining a field the other lacks).

### 2.5 — Validating a session

🆕 **`packages/auth/src/verify-session.ts`**

```ts
import { prisma } from "@trip-bazar/database";

import { hashSessionToken } from "./token";

export type SessionAccount = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
};

export type VerifySessionResult =
  | { status: "INVALID_SESSION" }
  | { status: "SESSION_EXPIRED" }
  | { status: "ACCOUNT_NOT_ACTIVE" }
  | {
      status: "VALID";
      accountType: "CUSTOMER";
      sessionId: string;
      account: SessionAccount;
    }
  | {
      status: "VALID";
      accountType: "STAFF";
      sessionId: string;
      account: SessionAccount;
    };

/**
 * Resolves a raw session token to an account.
 *
 * Returns a discriminated union rather than throwing, so callers must handle
 * every outcome explicitly. TypeScript will refuse to let you read
 * `result.account` until you have narrowed `result.status === "VALID"`.
 */
export async function verifySession(
  token: string,
): Promise<VerifySessionResult> {
  if (!token) {
    return { status: "INVALID_SESSION" };
  }

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    select: {
      id: true,
      expiresAt: true,
      customer: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          status: true,
        },
      },
      staff: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          status: true,
        },
      },
    },
  });

  if (!session) {
    return { status: "INVALID_SESSION" };
  }

  if (session.expiresAt <= new Date()) {
    // Clean up as we go, so expired rows do not accumulate forever.
    await prisma.session.delete({ where: { id: session.id } });
    return { status: "SESSION_EXPIRED" };
  }

  if (session.customer) {
    if (session.customer.status !== "ACTIVE") {
      return { status: "ACCOUNT_NOT_ACTIVE" };
    }

    return {
      status: "VALID",
      accountType: "CUSTOMER",
      sessionId: session.id,
      account: {
        id: session.customer.id,
        fullName: session.customer.fullName,
        email: session.customer.email,
        phone: session.customer.phone,
      },
    };
  }

  if (session.staff) {
    if (session.staff.status !== "ACTIVE") {
      return { status: "ACCOUNT_NOT_ACTIVE" };
    }

    return {
      status: "VALID",
      accountType: "STAFF",
      sessionId: session.id,
      account: {
        id: session.staff.id,
        fullName: session.staff.fullName,
        email: session.staff.email,
        phone: session.staff.phone,
      },
    };
  }

  // Orphan row: a session attached to neither account type.
  return { status: "INVALID_SESSION" };
}
```

💡 **Two upgrades over your current version.**

1. `include: { customer: true, staff: true }` became an explicit `select`. `include: true` pulls
   `passwordHash`, `suspendedReason`, and every other column into application memory on *every
   request*. Selecting only what you return is both faster and removes the chance of accidentally
   serialising a password hash into a JSON response.
2. `sessionId` is now returned. The Studio needs it for "log out of this device" and for audit
   trails.

💡 **Why check `status !== "ACTIVE"` on every request instead of only at login?** Because a staff
member suspended at 10:00 must lose access at 10:00, not when their 7-day session expires. The
session table stores *who*; the account table stores *whether they may still act*.

🆕 **`packages/auth/src/verify-staff-session.ts`**

```ts
import type { SessionAccount } from "./verify-session";
import { verifySession } from "./verify-session";

export type VerifyStaffSessionResult =
  | { status: "INVALID_SESSION" }
  | { status: "SESSION_EXPIRED" }
  | { status: "ACCOUNT_NOT_ACTIVE" }
  | {
      status: "VALID";
      accountType: "STAFF";
      sessionId: string;
      account: SessionAccount;
    };

/**
 * Like verifySession, but a customer session is reported as INVALID_SESSION.
 *
 * Deliberately NOT "FORBIDDEN": a logged-in customer poking at /explore/studio
 * should learn nothing about whether the endpoint exists for other roles.
 */
export async function verifyStaffSession(
  token: string,
): Promise<VerifyStaffSessionResult> {
  const result = await verifySession(token);

  if (result.status !== "VALID") {
    return result;
  }

  if (result.accountType !== "STAFF") {
    return { status: "INVALID_SESSION" };
  }

  return result;
}
```

### 2.6 — Permissions

🆕 **`packages/auth/src/permissions.ts`**

```ts
import { prisma } from "@trip-bazar/database";

import { verifyStaffSession } from "./verify-staff-session";
import type { SessionAccount } from "./verify-session";

export type AuthorizedStaff = {
  status: "AUTHORIZED";
  staffId: string;
  account: SessionAccount;
  /** Every permission code this staff member holds, from all assigned roles. */
  permissions: string[];
  /** Kept for backwards compatibility with existing call sites. */
  permissionCode: string;
};

export type AuthorizationResult =
  | AuthorizedStaff
  | { status: "INVALID_SESSION" }
  | { status: "SESSION_EXPIRED" }
  | { status: "ACCOUNT_NOT_ACTIVE" }
  | { status: "FORBIDDEN" };

/**
 * Loads every permission code granted to a staff member through their roles.
 *
 * One query, two joins. The alternative — one query per permission check —
 * would mean the Studio sidebar firing a dozen round trips per page render.
 */
export async function getStaffPermissionCodes(
  staffId: string,
): Promise<string[] | null> {
  const staff = await prisma.staff.findUnique({
    where: { id: staffId },
    select: {
      status: true,
      roles: {
        select: {
          role: {
            select: {
              permissions: {
                select: { permission: { select: { code: true } } },
              },
            },
          },
        },
      },
    },
  });

  if (!staff || staff.status !== "ACTIVE") {
    return null;
  }

  const codes = new Set<string>();

  for (const staffRole of staff.roles) {
    for (const rolePermission of staffRole.role.permissions) {
      codes.add(rolePermission.permission.code);
    }
  }

  return [...codes];
}

type AuthorizeOptions = {
  /** Staff must hold EVERY code in this list. */
  allOf?: readonly string[];
  /** Staff must hold AT LEAST ONE code in this list. */
  anyOf?: readonly string[];
};

/**
 * The general authorization primitive. Everything else wraps this.
 */
export async function authorizeStaff(
  token: string,
  options: AuthorizeOptions = {},
): Promise<AuthorizationResult> {
  const session = await verifyStaffSession(token);

  if (session.status !== "VALID") {
    return session;
  }

  const permissions = await getStaffPermissionCodes(session.account.id);

  if (permissions === null) {
    // The account was suspended or deleted between session lookup and now.
    return { status: "ACCOUNT_NOT_ACTIVE" };
  }

  const held = new Set(permissions);

  if (options.allOf && !options.allOf.every((code) => held.has(code))) {
    return { status: "FORBIDDEN" };
  }

  if (options.anyOf && !options.anyOf.some((code) => held.has(code))) {
    return { status: "FORBIDDEN" };
  }

  return {
    status: "AUTHORIZED",
    staffId: session.account.id,
    account: session.account,
    permissions,
    permissionCode: options.allOf?.[0] ?? options.anyOf?.[0] ?? "",
  };
}

/**
 * Checks exactly one permission code.
 *
 * Signature and status values are unchanged from the original
 * apps/main/lib/auth/require-permission.ts, so existing call sites and
 * tests/permissions.integration.test.ts keep passing.
 */
export async function requirePermission(
  token: string,
  permissionCode: string,
): Promise<AuthorizationResult> {
  return authorizeStaff(token, { allOf: [permissionCode] });
}

/** Checks that the staff member holds at least one of the given codes. */
export async function requireAnyPermission(
  token: string,
  permissionCodes: readonly string[],
): Promise<AuthorizationResult> {
  return authorizeStaff(token, { anyOf: permissionCodes });
}

/** Resolves the session and its permissions without demanding any specific code. */
export async function resolveStaffContext(
  token: string,
): Promise<AuthorizationResult> {
  return authorizeStaff(token);
}
```

💡 **Why return the full `permissions` array?** The Studio sidebar (Stage 9) must hide the
"Homepage" link from staff who cannot manage the homepage, hide "Audit" from those who cannot read
it, and so on — about eight checks on one page render. With `requirePermission` alone that is
eight database round trips per page. With `permissions` returned once, it is **one**. This is the
difference between a Studio that feels instant and one that feels sluggish, and it is why the plan
asks for a scalable design.

⚠️ **Security note:** `permissions` is returned to *server* code. When you pass it into a client
component for sidebar rendering you are only hiding UI. **Every API route re-checks on the server.**
Hidden buttons are convenience; server checks are security.

### 2.7 — Package entry point

🆕 **`packages/auth/src/index.ts`**

```ts
export {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_DAYS,
  SESSION_DURATION_MS,
  sessionCookieOptions,
} from "./constants";

export {
  generateSessionToken,
  hashSessionToken,
  compareTokenHashes,
} from "./token";

export {
  createSession,
  deleteSession,
  deleteAllSessionsForAccount,
  pruneExpiredSessions,
} from "./session";
export type {
  AccountType,
  CreateSessionInput,
  CreateSessionResult,
} from "./session";

export { verifySession } from "./verify-session";
export type { SessionAccount, VerifySessionResult } from "./verify-session";

export { verifyStaffSession } from "./verify-staff-session";
export type { VerifyStaffSessionResult } from "./verify-staff-session";

export {
  authorizeStaff,
  requirePermission,
  requireAnyPermission,
  resolveStaffContext,
  getStaffPermissionCodes,
} from "./permissions";
export type { AuthorizationResult, AuthorizedStaff } from "./permissions";
```

### 2.8 — Turn the old files into shims

Replace the **body** of each file in `apps/main/lib/auth/` with a re-export. Do not delete them —
deleting would break 10+ imports across your routes for no gain.

✏️ **`apps/main/lib/auth/session.ts`**

```ts
export { createSession } from "@trip-bazar/auth";
export type { CreateSessionInput, CreateSessionResult } from "@trip-bazar/auth";
```

✏️ **`apps/main/lib/auth/verify-session.ts`**

```ts
export { verifySession } from "@trip-bazar/auth";
export type { SessionAccount, VerifySessionResult } from "@trip-bazar/auth";
```

✏️ **`apps/main/lib/auth/verify-staff-session.ts`**

```ts
export { verifyStaffSession } from "@trip-bazar/auth";
export type { VerifyStaffSessionResult } from "@trip-bazar/auth";
```

✏️ **`apps/main/lib/auth/require-permission.ts`**

```ts
export { requirePermission, requireAnyPermission } from "@trip-bazar/auth";
export type { AuthorizationResult } from "@trip-bazar/auth";
```

✏️ **`apps/main/lib/auth/delete-session.ts`**

```ts
export { deleteSession } from "@trip-bazar/auth";
```

✏️ **`apps/main/package.json`** — add the dependency:

```json
"dependencies": {
  "@trip-bazar/auth": "*",
  "@trip-bazar/database": "*",
  "argon2": "^0.45.3",
  ...
}
```

✏️ **`apps/main/next.config.ts`**

```ts
transpilePackages: ["@trip-bazar/database", "@trip-bazar/auth"],
```

### 2.9 — Optional cleanup: use the cookie constant

Your staff login route hardcodes `'session'`. Tidy it while you are here.

✏️ **`apps/main/app/api/staff/auth/login/route.ts`** (two lines)

```ts
import { createSession, SESSION_COOKIE_NAME, sessionCookieOptions } from '@trip-bazar/auth';

// ...later, replacing the existing cookieStore.set(...) call:
cookieStore.set(
  SESSION_COOKIE_NAME,
  session.token,
  sessionCookieOptions(session.expiresAt),
);
```

Apply the same change to `app/api/auth/login/route.ts`, `logout/route.ts`, `verify-otp/route.ts`,
and anywhere else `cookies()` touches `'session'`.

```bash
# Find them all:
grep -rn "'session'" apps/main/app apps/main/lib
```

### 🧪 Verify Stage 2

```bash
npm install
npm run typecheck:main
npm run typecheck:packages
npm test -- --run          # permissions.integration.test.ts must still pass
npm run dev:main
```

Then manually: log in as staff at `/admin/login`, confirm `/admin` loads, log out, confirm you are
redirected. The shims mean nothing should have visibly changed — **that is the success criterion.**

### Commit

```bash
git add -A
git commit -m "refactor(auth): extract @trip-bazar/auth with shared session and permission logic"
```

---

## Stage 3 — Permission migration

> **Goal:** move the editorial permissions into the `editorial.*` namespace without losing a
> single role assignment.

### What exists today

Your seed (`packages/database/prisma/seed.ts`) currently defines these editorial permissions:

```text
publications.read
publications.create
publications.update
publications.publish
publications.archive
publication_categories.manage
```

`Super Admin` holds all of them (it is seeded with every code). `Content Manager` holds all six
explicitly. They are already in your production database as `permission` rows, and
`RolePermission` rows point at their **ids**.

### What we are moving to

The eighteen codes from §8 of your plan:

| Code | Guards |
|---|---|
| `editorial.dashboard.read` | Access to `/explore/studio` at all |
| `editorial.publications.read` | Publication list, editor, preview |
| `editorial.publications.create` | New publication |
| `editorial.publications.update` | Save draft, edit published |
| `editorial.publications.publish` | DRAFT → PUBLISHED |
| `editorial.publications.archive` | PUBLISHED → ARCHIVED, and restore |
| `editorial.publications.delete` | Hard delete |
| `editorial.categories.read` | Category list |
| `editorial.categories.create` | New category |
| `editorial.categories.update` | Edit, enable/disable, reorder |
| `editorial.categories.delete` | Remove a category |
| `editorial.media.read` | Media library, image picker |
| `editorial.media.upload` | Upload |
| `editorial.media.delete` | Delete an asset |
| `editorial.homepage.read` | View homepage configuration |
| `editorial.homepage.update` | Toggle/reorder sections, set Featured and Picks |
| `editorial.analytics.read` | Editorial analytics (Stage 13+) |
| `editorial.audit.read` | Audit log |

### The migration strategy

⚠️ **Do not delete and re-create the permission rows.** `RolePermission` has
`onDelete: Cascade` on both sides, so deleting a `permission` row silently removes every role
assignment pointing at it. `Content Manager` would quietly lose the ability to publish and nobody
would notice until a staff member complained.

✅ **`UPDATE` the `code` column in place.** The `id` never changes, so every `RolePermission` row
keeps pointing at the right permission. The rename is invisible to the join table.

Mapping:

| Old code | New code |
|---|---|
| `publications.read` | `editorial.publications.read` |
| `publications.create` | `editorial.publications.create` |
| `publications.update` | `editorial.publications.update` |
| `publications.publish` | `editorial.publications.publish` |
| `publications.archive` | `editorial.publications.archive` |
| `publication_categories.manage` | `editorial.categories.update` |

The remaining twelve codes are new; the **seed creates them** and assigns them to roles. The seed
is already idempotent (it upserts permissions and rebuilds `RolePermission` from
`roleDefinitions`), so a re-run reconciles everything.

### Files touched

| | Path |
|---|---|
| 🆕 | `packages/database/prisma/migrations/<timestamp>_migrate_editorial_permissions/migration.sql` |
| ✏️ | `packages/database/prisma/seed.ts` |
| 🆕 | `packages/editorial-core/src/permissions.ts` (written in Stage 5, listed here for context) |

### 3.1 — Create an empty migration

```bash
npx prisma migrate dev \
  --config prisma.config.ts \
  --create-only \
  --name migrate_editorial_permissions
```

💡 **`--create-only` is the important flag.** It creates the migration folder and SQL file but does
**not** apply it. Prisma generates SQL from schema *structure* differences; a pure data change like
renaming values produces an empty file, which you then fill in by hand. Without `--create-only`
Prisma would apply the empty migration and you would have nothing to edit.

### 3.2 — Write the SQL

🆕 **`packages/database/prisma/migrations/<timestamp>_migrate_editorial_permissions/migration.sql`**

```sql
-- Migrate editorial permission codes into the `editorial.*` namespace.
--
-- Renames in place so that RolePermission rows (which reference permission.id)
-- keep their assignments. Guarded with NOT EXISTS so the migration is safe to
-- run against a database where the new codes already exist.

UPDATE "permission"
SET "code" = 'editorial.publications.read', "updatedAt" = NOW()
WHERE "code" = 'publications.read'
  AND NOT EXISTS (
    SELECT 1 FROM "permission" WHERE "code" = 'editorial.publications.read'
  );

UPDATE "permission"
SET "code" = 'editorial.publications.create', "updatedAt" = NOW()
WHERE "code" = 'publications.create'
  AND NOT EXISTS (
    SELECT 1 FROM "permission" WHERE "code" = 'editorial.publications.create'
  );

UPDATE "permission"
SET "code" = 'editorial.publications.update', "updatedAt" = NOW()
WHERE "code" = 'publications.update'
  AND NOT EXISTS (
    SELECT 1 FROM "permission" WHERE "code" = 'editorial.publications.update'
  );

UPDATE "permission"
SET "code" = 'editorial.publications.publish', "updatedAt" = NOW()
WHERE "code" = 'publications.publish'
  AND NOT EXISTS (
    SELECT 1 FROM "permission" WHERE "code" = 'editorial.publications.publish'
  );

UPDATE "permission"
SET "code" = 'editorial.publications.archive', "updatedAt" = NOW()
WHERE "code" = 'publications.archive'
  AND NOT EXISTS (
    SELECT 1 FROM "permission" WHERE "code" = 'editorial.publications.archive'
  );

UPDATE "permission"
SET "code" = 'editorial.categories.update',
    "name" = 'Update Publication Categories',
    "updatedAt" = NOW()
WHERE "code" = 'publication_categories.manage'
  AND NOT EXISTS (
    SELECT 1 FROM "permission" WHERE "code" = 'editorial.categories.update'
  );
```

💡 **Why the `NOT EXISTS` guard?** `permission.code` is `@unique`. If the new code already exists
— because you ran the seed before the migration, or you are re-applying on a partially migrated
database — a bare `UPDATE` would fail with a unique-constraint violation and abort the whole
migration. The guard makes each statement a no-op instead. This is what "idempotent migration"
means in practice, and it is the difference between a deployment you can retry and one that leaves
your database half-changed.

💡 **Why `"updatedAt" = NOW()`?** The column is `@updatedAt` in Prisma, which means *Prisma* sets
it. Raw SQL bypasses Prisma, so without this the timestamp would lie.

### 3.3 — Apply it

```bash
# Test database first, always.
npx prisma migrate deploy --config prisma.test.config.ts

# Then development/production.
npm run prisma:migrate:deploy
```

### 3.4 — Rewrite the seed's permission list

✏️ **`packages/database/prisma/seed.ts`** — replace the `permissions` array's editorial section
and the two role definitions. Here is the complete, final file for this stage.

<details>
<summary><b>Full <code>packages/database/prisma/seed.ts</code> (click to expand)</b></summary>

```ts
import { prisma } from "../src/client";

// ---------------------------------------------------------------------------
// Permissions
//
// Naming convention: <domain>.<resource>.<action> for editorial,
// <resource>.<action> for the pre-existing business domains.
// ---------------------------------------------------------------------------

const permissions = [
  // Customer management
  { code: "customers.read", name: "View Customers" },
  { code: "customers.update", name: "Update Customers" },
  { code: "customers.suspend", name: "Suspend Customers" },

  // Staff management
  { code: "staff.read", name: "View Staff" },
  { code: "staff.create", name: "Create Staff" },
  { code: "staff.update", name: "Update Staff" },
  { code: "staff.deactivate", name: "Deactivate Staff" },

  // Inquiry management
  { code: "inquiries.read", name: "View Inquiries" },
  { code: "inquiries.update", name: "Update Inquiries" },
  { code: "inquiries.assign", name: "Assign Inquiries" },

  // Quotation management
  { code: "quotations.read", name: "View Quotations" },
  { code: "quotations.create", name: "Create Quotations" },
  { code: "quotations.update", name: "Update Quotations" },
  { code: "quotations.send", name: "Send Quotations" },

  // Booking management
  { code: "bookings.read", name: "View Bookings" },
  { code: "bookings.create", name: "Create Bookings" },
  { code: "bookings.update", name: "Update Bookings" },
  { code: "bookings.cancel", name: "Cancel Bookings" },

  // Payment records
  { code: "payments.read", name: "View Payment Records" },
  { code: "payments.create", name: "Create Payment Records" },
  { code: "payments.update", name: "Update Payment Records" },
  { code: "payments.verify", name: "Verify Payments" },

  // Review management
  { code: "reviews.read", name: "View Reviews" },
  { code: "reviews.hide", name: "Hide Reviews" },
  { code: "reviews.restore", name: "Restore Reviews" },

  // Offer management
  { code: "offers.read", name: "View Offers" },
  { code: "offers.create", name: "Create Offers" },
  { code: "offers.update", name: "Update Offers" },
  { code: "offers.publish", name: "Publish Offers" },
  { code: "offers.archive", name: "Archive Offers" },

  // Promotional banner management
  { code: "banners.read", name: "View Banners" },
  { code: "banners.create", name: "Create Banners" },
  { code: "banners.update", name: "Update Banners" },
  { code: "banners.publish", name: "Publish Banners" },
  { code: "banners.archive", name: "Archive Banners" },

  // ---- Editorial platform (Explore) --------------------------------------
  { code: "editorial.dashboard.read", name: "View Editorial Studio" },

  { code: "editorial.publications.read", name: "View Publications" },
  { code: "editorial.publications.create", name: "Create Publications" },
  { code: "editorial.publications.update", name: "Update Publications" },
  { code: "editorial.publications.publish", name: "Publish Publications" },
  { code: "editorial.publications.archive", name: "Archive Publications" },
  { code: "editorial.publications.delete", name: "Delete Publications" },

  { code: "editorial.categories.read", name: "View Publication Categories" },
  { code: "editorial.categories.create", name: "Create Publication Categories" },
  { code: "editorial.categories.update", name: "Update Publication Categories" },
  { code: "editorial.categories.delete", name: "Delete Publication Categories" },

  { code: "editorial.media.read", name: "View Editorial Media" },
  { code: "editorial.media.upload", name: "Upload Editorial Media" },
  { code: "editorial.media.delete", name: "Delete Editorial Media" },

  { code: "editorial.homepage.read", name: "View Explore Homepage Settings" },
  { code: "editorial.homepage.update", name: "Manage Explore Homepage" },

  { code: "editorial.analytics.read", name: "View Editorial Analytics" },
  { code: "editorial.audit.read", name: "View Editorial Audit Log" },
  // ------------------------------------------------------------------------

  // Role management
  { code: "roles.read", name: "View Roles" },
  { code: "roles.create", name: "Create Roles" },
  { code: "roles.update", name: "Update Roles" },
  { code: "roles.delete", name: "Delete Roles" },
  { code: "roles.assign", name: "Assign Roles" },

  // Reports and analytics
  { code: "reports.read", name: "View Reports" },
  { code: "reports.export", name: "Export Reports" },
];

// A reusable slice, so the two roles below cannot drift apart.
const EDITORIAL_AUTHOR_PERMISSIONS = [
  "editorial.dashboard.read",
  "editorial.publications.read",
  "editorial.publications.create",
  "editorial.publications.update",
  "editorial.categories.read",
  "editorial.media.read",
  "editorial.media.upload",
];

const EDITORIAL_MANAGER_PERMISSIONS = [
  ...EDITORIAL_AUTHOR_PERMISSIONS,
  "editorial.publications.publish",
  "editorial.publications.archive",
  "editorial.categories.create",
  "editorial.categories.update",
  "editorial.categories.delete",
  "editorial.media.delete",
  "editorial.homepage.read",
  "editorial.homepage.update",
  "editorial.analytics.read",
  "editorial.audit.read",
];

const roleDefinitions = [
  {
    name: "Super Admin",
    code: "SUPER_ADMIN",
    description: "Has full access to the entire administration system.",
    isSystem: true,
    permissionCodes: permissions.map((permission) => permission.code),
  },

  {
    name: "Staff",
    code: "STAFF",
    description: "Handles daily customer and travel operations.",
    isSystem: true,
    permissionCodes: [
      "customers.read",
      "customers.update",

      "inquiries.read",
      "inquiries.update",
      "inquiries.assign",

      "quotations.read",
      "quotations.create",
      "quotations.update",
      "quotations.send",

      "bookings.read",
      "bookings.create",
      "bookings.update",
      "bookings.cancel",

      "payments.read",
      "payments.create",
      "payments.update",
      "payments.verify",

      "reviews.read",
      "reviews.hide",
      "reviews.restore",
    ],
  },

  {
    name: "Content Manager",
    code: "CONTENT_MANAGER",
    description:
      "Manages public offers, promotional banners and the Explore editorial platform.",
    isSystem: true,
    permissionCodes: [
      "offers.read",
      "offers.create",
      "offers.update",
      "offers.publish",
      "offers.archive",

      "banners.read",
      "banners.create",
      "banners.update",
      "banners.publish",
      "banners.archive",

      ...EDITORIAL_MANAGER_PERMISSIONS,
    ],
  },

  {
    name: "Editorial Author",
    code: "EDITORIAL_AUTHOR",
    description:
      "Writes and edits Explore publications but cannot publish or archive them.",
    isSystem: true,
    permissionCodes: [...EDITORIAL_AUTHOR_PERMISSIONS],
  },
];

const publicationCategories = [
  {
    name: "Visa",
    slug: "visa",
    description: "Visa information, requirements, and application guides.",
    sortOrder: 1,
  },
  {
    name: "Air Travel",
    slug: "air-travel",
    description: "Air tickets, airline information, and air travel guides.",
    sortOrder: 2,
  },
  {
    name: "Train Travel",
    slug: "train-travel",
    description: "Train tickets, railway information, and travel guides.",
    sortOrder: 3,
  },
  {
    name: "Destinations",
    slug: "destinations",
    description: "Destination guides, attractions, and travel inspiration.",
    sortOrder: 4,
  },
];

// Added in Stage 4. Keeping it here so one `npm run prisma:seed` sets up
// a complete, renderable Explore homepage.
const homepageSections = [
  { key: "FEATURED", heading: "Featured", sortOrder: 1, itemLimit: 1 },
  { key: "CATEGORIES", heading: "Explore by topic", sortOrder: 2, itemLimit: 8 },
  { key: "LATEST", heading: "Latest publications", sortOrder: 3, itemLimit: 6 },
  { key: "EDITOR_PICKS", heading: "Editor's Picks", sortOrder: 4, itemLimit: 4 },
  { key: "SERVICES", heading: "Travel services", sortOrder: 5, itemLimit: 6 },
] as const;

async function main() {
  console.log("Starting database seeding...");

  // 1. Insert or update permissions.
  const permissionIds = new Map<string, string>();

  for (const permission of permissions) {
    const savedPermission = await prisma.permission.upsert({
      where: { code: permission.code },
      update: { name: permission.name },
      create: { code: permission.code, name: permission.name },
    });

    permissionIds.set(permission.code, savedPermission.id);
  }

  console.log(`Processed ${permissions.length} permissions.`);

  // 2. Insert or update roles and reconcile their permission assignments.
  for (const roleDefinition of roleDefinitions) {
    const savedRole = await prisma.role.upsert({
      where: { code: roleDefinition.code },
      update: {
        name: roleDefinition.name,
        description: roleDefinition.description,
        isSystem: roleDefinition.isSystem,
      },
      create: {
        name: roleDefinition.name,
        code: roleDefinition.code,
        description: roleDefinition.description,
        isSystem: roleDefinition.isSystem,
      },
    });

    const assignedPermissionIds = roleDefinition.permissionCodes.map((code) => {
      const permissionId = permissionIds.get(code);

      if (!permissionId) {
        throw new Error(`Unknown permission code: ${code}`);
      }

      return permissionId;
    });

    // Remove assignments this role should no longer have...
    await prisma.rolePermission.deleteMany({
      where: {
        roleId: savedRole.id,
        permissionId: { notIn: assignedPermissionIds },
      },
    });

    // ...and add the ones it is missing.
    await prisma.rolePermission.createMany({
      data: assignedPermissionIds.map((permissionId) => ({
        roleId: savedRole.id,
        permissionId,
      })),
      skipDuplicates: true,
    });

    console.log(
      `Processed role: ${roleDefinition.name} ` +
        `(${assignedPermissionIds.length} permissions)`,
    );
  }

  // 3. Insert or update publication categories.
  for (const category of publicationCategories) {
    await prisma.publicationCategory.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        description: category.description,
        sortOrder: category.sortOrder,
      },
      create: { ...category, isActive: true },
    });

    console.log(`Processed publication category: ${category.name}`);
  }

  // 4. Insert homepage sections (Stage 4 models).
  //    `update` deliberately omits isEnabled, heading and itemLimit so that
  //    re-seeding never overwrites choices staff made in the Studio.
  for (const section of homepageSections) {
    await prisma.homepageSection.upsert({
      where: { key: section.key },
      update: {},
      create: {
        key: section.key,
        heading: section.heading,
        sortOrder: section.sortOrder,
        itemLimit: section.itemLimit,
        isEnabled: true,
      },
    });

    console.log(`Processed homepage section: ${section.key}`);
  }

  console.log("Database seeding completed successfully!");
}

main()
  .catch((error) => {
    console.error("Database seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

</details>

💡 **Three design decisions in that file worth copying elsewhere:**

1. **`EDITORIAL_AUTHOR_PERMISSIONS` is spread into `EDITORIAL_MANAGER_PERMISSIONS`.** A manager is
   by definition an author plus more. Expressing that as a spread means you can never grant an
   author something a manager lacks.
2. **A new `Editorial Author` role.** Your plan's §8 table has a "Staff — if permitted" column that
   can never be satisfied cleanly, because `Staff` is a business-operations role. A dedicated
   authoring role is the honest encoding of "can write, cannot publish", which is the whole point
   of an editorial workflow.
3. **`update: {}` on `homepageSection`.** Seeds run on every deploy. If the seed overwrote
   `isEnabled` and `heading`, every deployment would silently undo whatever staff configured in
   the Studio. Seeds should create defaults, never reassert them.

> ⚠️ Step 4 of that seed references `prisma.homepageSection`, which does not exist until **Stage 4**.
> Either do Stage 4 first, or comment out step 4 and uncomment it after.

### 🧪 Verify Stage 3

```bash
npm run prisma:seed

# Confirm the rename kept Content Manager's assignments intact:
npx prisma studio --config prisma.config.ts
```

Or from a script:

```bash
npx tsx -e "
import { prisma } from './packages/database/src/client';
const role = await prisma.role.findUnique({
  where: { code: 'CONTENT_MANAGER' },
  select: { permissions: { select: { permission: { select: { code: true } } } } },
});
console.log(role?.permissions.map(p => p.permission.code).sort().join('\n'));
await prisma.\$disconnect();
"
```

You should see every `editorial.*` manager code listed, and **no** bare `publications.*` codes.

### Commit

```bash
git add -A
git commit -m "feat(rbac): migrate editorial permissions to the editorial.* namespace"
```

---

## Stage 4 — Editorial database models

> **Goal:** add the four models the platform needs and that your schema does not yet have:
> `MediaAsset`, `HomepageSection`, `EditorialPlacement`, `EditorialAuditLog`.

### What we are adding and why

```text
Staff ───────┬──< Publication >────── PublicationCategory
             │         │
             │         ├──< EditorialPlacement      (featured / editor's pick)
             │         └──< EditorialAuditLog       (who did what, when)
             │
             ├──< MediaAsset                        (uploader)
             └──< EditorialAuditLog                 (actor)

HomepageSection   (standalone: which sections render, in what order)
```

| Model | Answers the question |
|---|---|
| `MediaAsset` | "Which images exist, who uploaded them, what is their alt text?" |
| `HomepageSection` | "Which homepage sections are on, in what order, with what heading?" |
| `EditorialPlacement` | "Which publication is Featured? Which are Editor's Picks, in what order?" |
| `EditorialAuditLog` | "Who published this, and when?" |

💡 **Why `HomepageSection` and `EditorialPlacement` are two models, not one.**
A *section* is a container that exists whether or not it has content (`Latest publications` fills
itself from a query). A *placement* is a hand-picked publication in a slot. Merging them would
force the `Latest` section to carry meaningless `publicationId` columns, and would force every
Editor's Pick row to carry a duplicate `heading`. Separate concerns, separate tables.

### Files touched

| | Path |
|---|---|
| ✏️ | `packages/database/prisma/schema.prisma` |
| 🆕 | `packages/database/prisma/migrations/<timestamp>_add_editorial_platform_models/migration.sql` (generated) |
| ✏️ | `packages/database/src/index.ts` |

### 4.1 — Extend `Staff`

✏️ **`packages/database/prisma/schema.prisma`** — in the existing `Staff` model, next to
`publications Publication[]`, add two relation fields:

```prisma
model Staff {
  // ... every existing field unchanged ...

  publications      Publication[]
  mediaAssets       MediaAsset[]
  editorialAuditLog EditorialAuditLog[]

  // ... rest unchanged ...
}
```

💡 **No relation names needed.** Prisma only requires `@relation("name")` when two models are
linked by *more than one* relation and it cannot tell which back-reference belongs to which. Here
`Staff ↔ MediaAsset` and `Staff ↔ EditorialAuditLog` are each a single relation, so the inferred
names are unambiguous. Adding names you do not need just creates noise in the generated SQL.

### 4.2 — Extend `Publication`

✏️ In the existing `Publication` model, add four fields and one relation:

```prisma
model Publication {
  // ... every existing field unchanged ...

  /// Estimated minutes to read, computed from the content document on save.
  readingTime Int? @db.SmallInt

  /// The very first time this went public. publishedAt may be edited by staff;
  /// this one is written once and never changed, so analytics stay honest.
  firstPublishedAt DateTime? @db.Timestamptz(3)

  /// Set when the publication moves to ARCHIVED, cleared on restore.
  archivedAt DateTime? @db.Timestamptz(3)

  placements EditorialPlacement[]
  auditLog   EditorialAuditLog[]

  // ... existing createdAt / updatedAt / @@index lines unchanged ...

  /// Supports the Studio publication table's "search by title" filter.
  @@index([status, updatedAt(sort: Desc)])
}
```

💡 **Why `readingTime` is stored rather than computed at render time.**
Computing it means walking the whole JSON content document. On a homepage listing six
publications that is six JSON walks per request, on every request. Computing it **once at save
time** turns a repeated cost into a one-off. This is the standard trade: writes are rare, reads
are constant.

💡 **Why `firstPublishedAt` as well as `publishedAt`.**
Your plan (§23) says "preserve or deliberately manage the original publication date". Staff
legitimately want to backdate or bump `publishedAt` for ordering. But "when did this first go
live" is a factual record that should not be editable. Two columns, two meanings.

💡 **Why the extra `@@index([status, updatedAt])`.** The Studio table sorts drafts by "recently
edited". Without this index that query becomes a sequential scan plus an in-memory sort on every
Studio page load. With it, Postgres reads the index in order and stops.

### 4.3 — New enums

✏️ Append to `schema.prisma`:

```prisma
enum HomepageSectionKey {
  FEATURED
  CATEGORIES
  LATEST
  EDITOR_PICKS
  SERVICES
}

enum EditorialPlacementSlot {
  FEATURED
  EDITOR_PICK
}

enum EditorialAuditAction {
  PUBLICATION_CREATED
  PUBLICATION_UPDATED
  PUBLICATION_PUBLISHED
  PUBLICATION_ARCHIVED
  PUBLICATION_RESTORED
  PUBLICATION_DUPLICATED
  PUBLICATION_DELETED
  CATEGORY_CREATED
  CATEGORY_UPDATED
  CATEGORY_DELETED
  MEDIA_UPLOADED
  MEDIA_DELETED
  HOMEPAGE_UPDATED
  PLACEMENT_UPDATED
}
```

💡 **Why enums and not `String`?** Three reasons, all of which matter at scale:

1. Postgres rejects an invalid value at write time. A typo in `'PUBLICATON_PUBLISHED'` becomes an
   error instead of a row nobody will ever find again.
2. Prisma generates a TypeScript union, so your `switch` statements are exhaustively checked.
3. An enum is 4 bytes on disk versus a variable-length string, and index comparisons are integer
   comparisons.

The cost: adding a value requires a migration. For a controlled vocabulary like this, that is the
*point*.

### 4.4 — The four new models

✏️ Append to `schema.prisma`:

```prisma
/// Uploaded editorial images and documents.
/// The binary lives in blob storage; this table stores the URL and metadata.
model MediaAsset {
  id String @id @default(cuid()) @db.Text

  /// Public URL the browser loads.
  url String @db.Text

  /// Storage key, e.g. "editorial/2026/12/visa-guide-a1b2c3.webp".
  /// Unique so the same object can never be registered twice.
  pathname String @unique @db.Text

  filename String @db.VarChar(255)
  mimeType String @db.VarChar(100)

  /// Bytes. Int is fine: the 5 MB limit is far under 2^31.
  size Int

  /// Intrinsic dimensions, when the uploader could determine them.
  /// Used to render <Image width height> and avoid layout shift.
  width  Int? @db.SmallInt
  height Int? @db.SmallInt

  /// Default alt text. A block may override it for a specific placement.
  altText String? @db.VarChar(200)

  /// SetNull, not Cascade: deleting a staff account must not delete
  /// images that published publications still reference.
  uploadedById String? @db.Text
  uploadedBy   Staff?  @relation(fields: [uploadedById], references: [id], onDelete: SetNull)

  createdAt DateTime @default(now()) @db.Timestamptz(3)
  updatedAt DateTime @updatedAt @db.Timestamptz(3)

  @@index([createdAt(sort: Desc)])
  @@index([uploadedById, createdAt(sort: Desc)])
  @@index([mimeType])
}

/// Configuration for one section of the public Explore homepage.
/// Exactly one row per HomepageSectionKey.
model HomepageSection {
  id  String             @id @default(cuid()) @db.Text
  key HomepageSectionKey @unique

  /// Staff-editable heading. Null means "use the code default".
  heading    String? @db.VarChar(120)
  subheading String? @db.VarChar(200)

  /// Ascending render order on the public homepage.
  sortOrder Int @default(0)

  /// False removes the section from the public homepage entirely.
  isEnabled Boolean @default(true)

  /// How many items this section renders. Ignored by SERVICES.
  itemLimit Int @default(6)

  createdAt DateTime @default(now()) @db.Timestamptz(3)
  updatedAt DateTime @updatedAt @db.Timestamptz(3)

  @@index([isEnabled, sortOrder])
}

/// A hand-picked publication in a homepage slot.
model EditorialPlacement {
  id   String                 @id @default(cuid()) @db.Text
  slot EditorialPlacementSlot

  publicationId String      @db.Text
  publication   Publication @relation(fields: [publicationId], references: [id], onDelete: Cascade)

  /// Order within the slot. Meaningless for FEATURED (single item).
  sortOrder Int @default(0)

  createdAt DateTime @default(now()) @db.Timestamptz(3)
  updatedAt DateTime @updatedAt @db.Timestamptz(3)

  /// A publication cannot occupy the same slot twice.
  @@unique([slot, publicationId])
  @@index([slot, sortOrder])
}

/// Append-only record of significant editorial actions.
model EditorialAuditLog {
  id String @id @default(cuid()) @db.Text

  /// SetNull so the history survives staff offboarding.
  staffId String? @db.Text
  staff   Staff?  @relation(fields: [staffId], references: [id], onDelete: SetNull)

  action EditorialAuditAction

  /// Set when the action concerns a publication. SetNull keeps the
  /// PUBLICATION_DELETED record readable after the row is gone.
  publicationId String?      @db.Text
  publication   Publication? @relation(fields: [publicationId], references: [id], onDelete: SetNull)

  /// For non-publication entities: "category", "media", "homepage", "placement".
  entityType String? @db.VarChar(40)
  entityId   String? @db.Text

  /// Human-readable summary, always safe to show in the UI.
  summary String? @db.VarChar(300)

  /// Structured extras: { "from": "DRAFT", "to": "PUBLISHED" }.
  /// MUST NOT contain passwords, tokens, or secrets.
  details Json? @db.JsonB

  createdAt DateTime @default(now()) @db.Timestamptz(3)

  @@index([createdAt(sort: Desc)])
  @@index([staffId, createdAt(sort: Desc)])
  @@index([publicationId, createdAt(sort: Desc)])
  @@index([action, createdAt(sort: Desc)])
}
```

<details>
<summary><b>Why each <code>onDelete</code> is what it is — read this before changing one</b></summary>

| Relation | Rule | Reasoning |
|---|---|---|
| `EditorialPlacement → Publication` | **Cascade** | A placement is meaningless without its publication. Deleting a publication must remove it from the homepage, not leave a dangling featured slot. |
| `MediaAsset → Staff` | **SetNull** | Images outlive employees. Cascading would delete a published guide's cover photo because an intern left. |
| `EditorialAuditLog → Staff` | **SetNull** | An audit trail that deletes itself when the actor is removed is not an audit trail. |
| `EditorialAuditLog → Publication` | **SetNull** | The `PUBLICATION_DELETED` entry must survive the deletion it records. |
| `Publication → Staff` (existing) | **Restrict** | Already in your schema. It forces you to reassign authorship before removing a staff account — which is the right prompt. |
| `Publication → PublicationCategory` (existing) | **SetNull** | Already in your schema. Deleting a category orphans publications rather than destroying them. §24 of your plan asks for a *safe* behaviour; this is it, and Stage 12 adds a confirmation step on top. |

</details>

💡 **`@db.SmallInt` on `width`, `height`, `readingTime`.** A 2-byte integer covers 0–32767. No
editorial image is 40,000 pixels wide and no article takes 40,000 minutes to read. Choosing the
narrowest correct type is free performance: more rows per page, smaller indexes.

### 4.5 — Generate and apply the migration

Structural changes, unlike Stage 3's data change, **should** be generated by Prisma:

```bash
npx prisma migrate dev \
  --config prisma.config.ts \
  --name add_editorial_platform_models
```

Prisma diffs your edited schema against the migration history and writes the SQL. **Read the
generated file before trusting it.**

<details>
<summary><b>What the generated SQL should look like (verify yours matches)</b></summary>

```sql
-- CreateEnum
CREATE TYPE "HomepageSectionKey" AS ENUM ('FEATURED', 'CATEGORIES', 'LATEST', 'EDITOR_PICKS', 'SERVICES');

-- CreateEnum
CREATE TYPE "EditorialPlacementSlot" AS ENUM ('FEATURED', 'EDITOR_PICK');

-- CreateEnum
CREATE TYPE "EditorialAuditAction" AS ENUM ('PUBLICATION_CREATED', 'PUBLICATION_UPDATED', 'PUBLICATION_PUBLISHED', 'PUBLICATION_ARCHIVED', 'PUBLICATION_RESTORED', 'PUBLICATION_DUPLICATED', 'PUBLICATION_DELETED', 'CATEGORY_CREATED', 'CATEGORY_UPDATED', 'CATEGORY_DELETED', 'MEDIA_UPLOADED', 'MEDIA_DELETED', 'HOMEPAGE_UPDATED', 'PLACEMENT_UPDATED');

-- AlterTable
ALTER TABLE "Publication"
  ADD COLUMN "readingTime" SMALLINT,
  ADD COLUMN "firstPublishedAt" TIMESTAMPTZ(3),
  ADD COLUMN "archivedAt" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "MediaAsset" (
    "id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "pathname" TEXT NOT NULL,
    "filename" VARCHAR(255) NOT NULL,
    "mimeType" VARCHAR(100) NOT NULL,
    "size" INTEGER NOT NULL,
    "width" SMALLINT,
    "height" SMALLINT,
    "altText" VARCHAR(200),
    "uploadedById" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HomepageSection" (
    "id" TEXT NOT NULL,
    "key" "HomepageSectionKey" NOT NULL,
    "heading" VARCHAR(120),
    "subheading" VARCHAR(200),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "itemLimit" INTEGER NOT NULL DEFAULT 6,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "HomepageSection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EditorialPlacement" (
    "id" TEXT NOT NULL,
    "slot" "EditorialPlacementSlot" NOT NULL,
    "publicationId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "EditorialPlacement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EditorialAuditLog" (
    "id" TEXT NOT NULL,
    "staffId" TEXT,
    "action" "EditorialAuditAction" NOT NULL,
    "publicationId" TEXT,
    "entityType" VARCHAR(40),
    "entityId" TEXT,
    "summary" VARCHAR(300),
    "details" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EditorialAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MediaAsset_pathname_key" ON "MediaAsset"("pathname");
CREATE INDEX "MediaAsset_createdAt_idx" ON "MediaAsset"("createdAt" DESC);
CREATE INDEX "MediaAsset_uploadedById_createdAt_idx" ON "MediaAsset"("uploadedById", "createdAt" DESC);
CREATE INDEX "MediaAsset_mimeType_idx" ON "MediaAsset"("mimeType");

CREATE UNIQUE INDEX "HomepageSection_key_key" ON "HomepageSection"("key");
CREATE INDEX "HomepageSection_isEnabled_sortOrder_idx" ON "HomepageSection"("isEnabled", "sortOrder");

CREATE UNIQUE INDEX "EditorialPlacement_slot_publicationId_key" ON "EditorialPlacement"("slot", "publicationId");
CREATE INDEX "EditorialPlacement_slot_sortOrder_idx" ON "EditorialPlacement"("slot", "sortOrder");

CREATE INDEX "EditorialAuditLog_createdAt_idx" ON "EditorialAuditLog"("createdAt" DESC);
CREATE INDEX "EditorialAuditLog_staffId_createdAt_idx" ON "EditorialAuditLog"("staffId", "createdAt" DESC);
CREATE INDEX "EditorialAuditLog_publicationId_createdAt_idx" ON "EditorialAuditLog"("publicationId", "createdAt" DESC);
CREATE INDEX "EditorialAuditLog_action_createdAt_idx" ON "EditorialAuditLog"("action", "createdAt" DESC);

CREATE INDEX "Publication_status_updatedAt_idx" ON "Publication"("status", "updatedAt" DESC);

-- AddForeignKey
ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "Staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "EditorialPlacement" ADD CONSTRAINT "EditorialPlacement_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "Publication"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EditorialAuditLog" ADD CONSTRAINT "EditorialAuditLog_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "EditorialAuditLog" ADD CONSTRAINT "EditorialAuditLog_publicationId_fkey" FOREIGN KEY ("publicationId") REFERENCES "Publication"("id") ON DELETE SET NULL ON UPDATE CASCADE;
```

**Backfill note:** add this at the end of the generated file so existing published rows get a
sensible `firstPublishedAt` instead of `NULL`:

```sql
-- Backfill: treat the current publishedAt as the first publication date.
UPDATE "Publication"
SET "firstPublishedAt" = "publishedAt"
WHERE "publishedAt" IS NOT NULL
  AND "firstPublishedAt" IS NULL;
```

</details>

### 4.6 — Export the new types

✏️ **`packages/database/src/index.ts`** — extend the two export blocks:

```ts
export type {
  Customer,
  Staff,
  Role,
  permission,
  RolePermission,
  StaffRole,
  Session,
  VerificationChallenge,
  Publication,
  PublicationCategory,
  MediaAsset,
  HomepageSection,
  EditorialPlacement,
  EditorialAuditLog,
} from "../generated/prisma/client";

export {
  CustomerStatus,
  StaffStatus,
  VerificationPurpose,
  VerificationChannel,
  PublicationStatus,
  PublicationTemplate,
  HomepageSectionKey,
  EditorialPlacementSlot,
  EditorialAuditAction,
} from "../generated/prisma/enums";
```

### 🧪 Verify Stage 4

```bash
npx prisma migrate deploy --config prisma.test.config.ts   # test DB first
npm run prisma:migrate:deploy
npm run prisma:generate
npm run prisma:seed            # now creates the 5 HomepageSection rows
npm run typecheck:packages
```

```bash
# Confirm the homepage sections exist in the right order:
npx tsx -e "
import { prisma } from './packages/database/src/client';
console.table(await prisma.homepageSection.findMany({ orderBy: { sortOrder: 'asc' } }));
await prisma.\$disconnect();
"
```

### Commit

```bash
git add -A
git commit -m "feat(editorial): add media, homepage, placement and audit log models"
```

---

## Stage 5 — The editorial-core package

> **Goal:** one definition of what editorial content *is*, shared by the editor that writes it and
> the renderer that displays it.

### Why this package is the keystone

The editor produces JSON. The renderer consumes JSON. If they disagree about the shape by even one
field, you get a page that crashes in production and is fine in the Studio. The only robust fix is
for both to import the *same* schema:

```text
             @trip-bazar/editorial-core
             (Zod schemas = the contract)
                   ▲             ▲
        validates  │             │  narrows
                   │             │
        Studio editor        Public renderer
       (writes content)     (reads content)
                   │             │
                   └──── JSONB ──┘
                     Publication.content
```

💡 **Why Zod rather than hand-written TypeScript types.** TypeScript types vanish at runtime.
Your `Publication.content` column is `Json?` — Prisma types it as `Prisma.JsonValue`, which is
effectively `any`. Something must check, *at runtime*, that a 2024 row still matches the 2026
shape. Zod is that something, and it generates the TypeScript types for free via `z.infer`.

### Files touched

| | Path |
|---|---|
| 🆕 | `packages/editorial-core/package.json` |
| 🆕 | `packages/editorial-core/tsconfig.json` |
| 🆕 | `packages/editorial-core/src/permissions.ts` |
| 🆕 | `packages/editorial-core/src/templates.ts` |
| 🆕 | `packages/editorial-core/src/primitives.ts` |
| 🆕 | `packages/editorial-core/src/blocks.ts` |
| 🆕 | `packages/editorial-core/src/document.ts` |
| 🆕 | `packages/editorial-core/src/slug.ts` |
| 🆕 | `packages/editorial-core/src/reading-time.ts` |
| 🆕 | `packages/editorial-core/src/publication.ts` |
| 🆕 | `packages/editorial-core/src/publishable.ts` |
| 🆕 | `packages/editorial-core/src/storage.ts` |
| 🆕 | `packages/editorial-core/src/index.ts` |

### 5.1 — Package manifest

🆕 **`packages/editorial-core/package.json`**

```json
{
  "name": "@trip-bazar/editorial-core",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "exports": {
    ".": "./src/index.ts"
  },
  "scripts": {
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "zod": "^4.6.7"
  },
  "devDependencies": {
    "typescript": "^5.8.3"
  }
}
```

⚠️ **No `@trip-bazar/database` dependency, no `next` dependency.** This package must be importable
from a **client component** (`"use client"`). If it imported the Prisma client, Next.js would try
to bundle the database driver into the browser. Keeping it dependency-light is a hard rule, not a
preference.

🆕 **`packages/editorial-core/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022"],
    "module": "esnext",
    "moduleResolution": "bundler",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noEmit": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "isolatedModules": true
  },
  "include": ["src/**/*.ts"],
  "exclude": ["node_modules"]
}
```

💡 **`noUncheckedIndexedAccess: true`** makes `array[0]` typed as `T | undefined`. In a package full
of `rows[i].columns[j].blocks[k]` access, that flag is the difference between a crash and a
compile error.

### 5.2 — Permission codes as constants

🆕 **`packages/editorial-core/src/permissions.ts`**

```ts
/**
 * Every editorial permission code, as constants.
 *
 * Why constants instead of string literals at the call site:
 * a typo in `requirePermission(token, "editorial.publicatons.publish")`
 * is not a syntax error — it is a route that silently denies everyone,
 * or worse, a check that never matches and is assumed to pass.
 * With constants, the typo does not compile.
 */
export const EDITORIAL_PERMISSIONS = {
  DASHBOARD_READ: "editorial.dashboard.read",

  PUBLICATIONS_READ: "editorial.publications.read",
  PUBLICATIONS_CREATE: "editorial.publications.create",
  PUBLICATIONS_UPDATE: "editorial.publications.update",
  PUBLICATIONS_PUBLISH: "editorial.publications.publish",
  PUBLICATIONS_ARCHIVE: "editorial.publications.archive",
  PUBLICATIONS_DELETE: "editorial.publications.delete",

  CATEGORIES_READ: "editorial.categories.read",
  CATEGORIES_CREATE: "editorial.categories.create",
  CATEGORIES_UPDATE: "editorial.categories.update",
  CATEGORIES_DELETE: "editorial.categories.delete",

  MEDIA_READ: "editorial.media.read",
  MEDIA_UPLOAD: "editorial.media.upload",
  MEDIA_DELETE: "editorial.media.delete",

  HOMEPAGE_READ: "editorial.homepage.read",
  HOMEPAGE_UPDATE: "editorial.homepage.update",

  ANALYTICS_READ: "editorial.analytics.read",
  AUDIT_READ: "editorial.audit.read",
} as const;

export type EditorialPermission =
  (typeof EDITORIAL_PERMISSIONS)[keyof typeof EDITORIAL_PERMISSIONS];

/** Every code, for seeds and tests. */
export const ALL_EDITORIAL_PERMISSIONS: readonly EditorialPermission[] =
  Object.values(EDITORIAL_PERMISSIONS);
```

### 5.3 — Templates

🆕 **`packages/editorial-core/src/templates.ts`**

```ts
import { z } from "zod";

/**
 * Must stay in sync with the PublicationTemplate enum in schema.prisma.
 * Duplicated deliberately: this package must not import the database package
 * (see the manifest note), and a drift here is caught by a unit test (Stage 15).
 */
export const PUBLICATION_TEMPLATES = [
  "TRAVEL_BRIEF",
  "TRAVEL_GUIDE",
  "DESTINATION_SPOTLIGHT",
  "STEP_BY_STEP_GUIDE",
  "COMPARISON",
  "TRAVEL_CHECKLIST",
  "TRAVEL_UPDATE",
] as const;

export type PublicationTemplateKey = (typeof PUBLICATION_TEMPLATES)[number];

export const publicationTemplateSchema = z.enum(PUBLICATION_TEMPLATES);

/** How wide the reading column is. Maps to a CSS class in Stage 8. */
export type ReadingWidth = "narrow" | "standard" | "wide" | "extra-wide";

export type TemplateDefinition = {
  key: PublicationTemplateKey;
  /** Shown in the Studio template picker. */
  label: string;
  /** One line explaining when to pick it. */
  description: string;
  /** Example from the Trip Bazar BD domain, so staff recognise the fit. */
  example: string;
  readingWidth: ReadingWidth;
  /** Blocks the Studio pre-inserts when a staff member picks this template. */
  recommendedBlocks: readonly string[];
  /** Renders the "Updated 2 January 2027" banner prominently. */
  emphasiseDate: boolean;
  /** Renders a large cover image above the content. */
  showCoverImage: boolean;
};

export const TEMPLATE_DEFINITIONS: Record<
  PublicationTemplateKey,
  TemplateDefinition
> = {
  TRAVEL_BRIEF: {
    key: "TRAVEL_BRIEF",
    label: "Travel Brief",
    description: "Short, practical information. A few facts, no long reading.",
    example: "Documents required for Indian train travel",
    readingWidth: "narrow",
    recommendedBlocks: ["paragraph", "checklist", "callout"],
    emphasiseDate: false,
    showCoverImage: false,
  },
  TRAVEL_GUIDE: {
    key: "TRAVEL_GUIDE",
    label: "Travel Guide",
    description: "A complete, well-organised guide with headings and sections.",
    example: "Indian Medical Visa: everything you need to prepare",
    readingWidth: "standard",
    recommendedBlocks: ["heading", "paragraph", "checklist", "image", "faq", "service-cta"],
    emphasiseDate: false,
    showCoverImage: true,
  },
  DESTINATION_SPOTLIGHT: {
    key: "DESTINATION_SPOTLIGHT",
    label: "Destination Spotlight",
    description: "Image-led storytelling about a place.",
    example: "Three days in Kolkata",
    readingWidth: "wide",
    recommendedBlocks: ["paragraph", "gallery", "image", "heading"],
    emphasiseDate: false,
    showCoverImage: true,
  },
  STEP_BY_STEP_GUIDE: {
    key: "STEP_BY_STEP_GUIDE",
    label: "Step-by-step Guide",
    description: "A numbered procedure the reader follows in order.",
    example: "How to apply for an Indian visa from Dhaka",
    readingWidth: "standard",
    recommendedBlocks: ["paragraph", "steps", "callout", "service-cta"],
    emphasiseDate: false,
    showCoverImage: true,
  },
  COMPARISON: {
    key: "COMPARISON",
    label: "Comparison",
    description: "Side-by-side options to help the reader decide.",
    example: "Train versus flight: Dhaka to Kolkata",
    readingWidth: "extra-wide",
    recommendedBlocks: ["paragraph", "comparison", "callout", "service-cta"],
    emphasiseDate: false,
    showCoverImage: false,
  },
  TRAVEL_CHECKLIST: {
    key: "TRAVEL_CHECKLIST",
    label: "Travel Checklist",
    description: "Grouped lists of things to prepare or carry.",
    example: "Medical travel to India: document checklist",
    readingWidth: "narrow",
    recommendedBlocks: ["checklist", "callout", "pdf"],
    emphasiseDate: false,
    showCoverImage: false,
  },
  TRAVEL_UPDATE: {
    key: "TRAVEL_UPDATE",
    label: "Travel Update",
    description: "A dated notice about something that has changed.",
    example: "Maitree Express schedule change, January 2027",
    readingWidth: "narrow",
    recommendedBlocks: ["callout", "paragraph", "link"],
    emphasiseDate: true,
    showCoverImage: false,
  },
};

export const templateOptions = PUBLICATION_TEMPLATES.map((key) => ({
  value: key,
  label: TEMPLATE_DEFINITIONS[key].label,
  description: TEMPLATE_DEFINITIONS[key].description,
}));

export function getTemplate(key: PublicationTemplateKey): TemplateDefinition {
  return TEMPLATE_DEFINITIONS[key];
}
```

💡 **This is how you get seven templates without seven publication systems** (§14 of your plan).
A template is *data*: a width, a flag, a list of suggested blocks. The renderer reads
`readingWidth` and picks a CSS class. Adding an eighth template later is one object literal and one
enum value — no new components, no new routes.

### 5.4 — Shared field primitives

🆕 **`packages/editorial-core/src/primitives.ts`**

```ts
import { z } from "zod";

/** Block and row identifiers. Generated client-side, so keep them loose but bounded. */
export const idSchema = z
  .string()
  .min(1, "An id is required")
  .max(64, "Id is too long")
  .regex(/^[A-Za-z0-9_-]+$/, "Id may contain letters, numbers, - and _ only");

/**
 * An image or file URL that is safe to put in src/href.
 *
 * Accepted:
 *   - site-relative paths: "/uploads/editorial/visa.webp"
 *   - absolute http(s) URLs
 *
 * Rejected:
 *   - protocol-relative "//evil.example" (inherits the page scheme, easy to miss)
 *   - "javascript:", "data:", "vbscript:" and everything else
 *
 * Why this matters: block data comes from the database, which came from a form.
 * A staff account that is compromised, or simply careless, must not be able to
 * put `javascript:` into an href and have React render it as a working link.
 */
export const assetUrlSchema = z
  .string()
  .min(1, "A URL is required")
  .max(2048, "URL is too long")
  .refine((value) => {
    if (value.startsWith("//")) return false;
    if (value.startsWith("/")) return true;

    try {
      const parsed = new URL(value);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  }, "Must be an https:// URL or a path beginning with /");

/**
 * A link target. Wider than assetUrlSchema: editorial content legitimately
 * links to phone numbers and WhatsApp.
 */
export const linkHrefSchema = z
  .string()
  .min(1, "A link target is required")
  .max(2048, "Link is too long")
  .refine((value) => {
    if (value.startsWith("//")) return false;
    if (value.startsWith("/")) return true;
    if (value.startsWith("#")) return true;

    try {
      const parsed = new URL(value);
      return (
        parsed.protocol === "https:" ||
        parsed.protocol === "http:" ||
        parsed.protocol === "mailto:" ||
        parsed.protocol === "tel:"
      );
    } catch {
      return false;
    }
  }, "Must be an https://, mailto:, tel: link or a path beginning with /");

/** Short single-line text, e.g. a heading or a button label. */
export const shortTextSchema = (max: number, label = "Text") =>
  z.string().trim().min(1, `${label} is required`).max(max, `${label} is too long`);

/** Optional short text: an empty string is normalised to undefined. */
export const optionalShortTextSchema = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value.length === 0 ? undefined : value))
    .optional();

/** Multi-line body text. */
export const bodyTextSchema = z
  .string()
  .trim()
  .min(1, "Text is required")
  .max(4000, "This paragraph is too long — split it into two");

/** Image alternative text. Required on every image: accessibility is not optional. */
export const altTextSchema = z
  .string()
  .trim()
  .min(1, "Alt text is required so screen readers can describe the image")
  .max(200, "Alt text is too long");
```

💡 **Why `alt` is required and not optional.** Your plan calls the product "accessible contrast"
and "approachable". A publication platform that ships images without alt text is neither, and in
Bangladesh a meaningful share of readers are on slow connections where images fail to load and the
alt text *is* the content. Making the schema enforce it means the Studio literally cannot save a
nameless image.

### 5.5 — The twelve block types

🆕 **`packages/editorial-core/src/blocks.ts`**

```ts
import { z } from "zod";

import {
  altTextSchema,
  assetUrlSchema,
  bodyTextSchema,
  idSchema,
  linkHrefSchema,
  optionalShortTextSchema,
  shortTextSchema,
} from "./primitives";

// --- 1. Heading -----------------------------------------------------------
export const headingBlockSchema = z.object({
  id: idSchema,
  type: z.literal("heading"),
  /** h1 is the publication title, so content headings start at h2. */
  level: z.union([z.literal(2), z.literal(3), z.literal(4)]),
  text: shortTextSchema(160, "Heading"),
});

// --- 2. Paragraph ---------------------------------------------------------
export const paragraphBlockSchema = z.object({
  id: idSchema,
  type: z.literal("paragraph"),
  text: bodyTextSchema,
});

// --- 3. Image -------------------------------------------------------------
export const imageBlockSchema = z.object({
  id: idSchema,
  type: z.literal("image"),
  url: assetUrlSchema,
  alt: altTextSchema,
  caption: optionalShortTextSchema(240),
  width: z.number().int().positive().max(10_000).optional(),
  height: z.number().int().positive().max(10_000).optional(),
});

// --- 4. Gallery -----------------------------------------------------------
export const galleryItemSchema = z.object({
  url: assetUrlSchema,
  alt: altTextSchema,
  caption: optionalShortTextSchema(240),
});

export const galleryBlockSchema = z.object({
  id: idSchema,
  type: z.literal("gallery"),
  title: optionalShortTextSchema(160),
  items: z
    .array(galleryItemSchema)
    .min(2, "A gallery needs at least two images — use an Image block for one")
    .max(12, "Twelve images is the maximum; split into two galleries"),
});

// --- 5. Steps -------------------------------------------------------------
export const stepItemSchema = z.object({
  title: shortTextSchema(160, "Step title"),
  text: z.string().trim().max(1200).optional(),
});

export const stepsBlockSchema = z.object({
  id: idSchema,
  type: z.literal("steps"),
  title: optionalShortTextSchema(160),
  items: z
    .array(stepItemSchema)
    .min(2, "A sequence needs at least two steps")
    .max(25, "Twenty-five steps is the maximum"),
});

// --- 6. Checklist ---------------------------------------------------------
export const checklistBlockSchema = z.object({
  id: idSchema,
  type: z.literal("checklist"),
  title: optionalShortTextSchema(160),
  items: z
    .array(shortTextSchema(300, "Checklist item"))
    .min(1, "Add at least one item")
    .max(40, "Forty items is the maximum; group them into two checklists"),
});

// --- 7. Callout -----------------------------------------------------------
export const CALLOUT_TONES = ["info", "warning", "success"] as const;
export type CalloutTone = (typeof CALLOUT_TONES)[number];

export const calloutBlockSchema = z.object({
  id: idSchema,
  type: z.literal("callout"),
  tone: z.enum(CALLOUT_TONES),
  title: optionalShortTextSchema(160),
  text: z.string().trim().min(1, "Callout text is required").max(1200),
});

// --- 8. Comparison --------------------------------------------------------
export const comparisonBlockSchema = z
  .object({
    id: idSchema,
    type: z.literal("comparison"),
    title: optionalShortTextSchema(160),
    headers: z
      .array(shortTextSchema(80, "Column heading"))
      .min(2, "A comparison needs at least two columns")
      .max(5, "Five columns is the maximum for a readable table on mobile"),
    rows: z
      .array(z.array(z.string().trim().max(400)))
      .min(1, "Add at least one row")
      .max(30, "Thirty rows is the maximum"),
  })
  .refine(
    (block) => block.rows.every((row) => row.length === block.headers.length),
    {
      message: "Every row must have exactly as many cells as there are columns",
      path: ["rows"],
    },
  );

// --- 9. FAQ ---------------------------------------------------------------
export const faqItemSchema = z.object({
  question: shortTextSchema(240, "Question"),
  answer: z.string().trim().min(1, "An answer is required").max(2000),
});

export const faqBlockSchema = z.object({
  id: idSchema,
  type: z.literal("faq"),
  title: optionalShortTextSchema(160),
  items: z
    .array(faqItemSchema)
    .min(1, "Add at least one question")
    .max(20, "Twenty questions is the maximum"),
});

// --- 10. Service CTA ------------------------------------------------------
export const serviceCtaBlockSchema = z.object({
  id: idSchema,
  type: z.literal("service-cta"),
  title: shortTextSchema(160, "Title"),
  text: z.string().trim().max(600).optional(),
  label: shortTextSchema(60, "Button label"),
  href: linkHrefSchema,
});

// --- 11. Link -------------------------------------------------------------
export const linkBlockSchema = z.object({
  id: idSchema,
  type: z.literal("link"),
  label: shortTextSchema(200, "Link label"),
  href: linkHrefSchema,
  description: optionalShortTextSchema(300),
});

// --- 12. PDF link ---------------------------------------------------------
export const pdfBlockSchema = z.object({
  id: idSchema,
  type: z.literal("pdf"),
  label: shortTextSchema(200, "Document name"),
  href: linkHrefSchema,
  /** Shown next to the label, e.g. "PDF · 420 KB". */
  sizeLabel: optionalShortTextSchema(40),
});

// --- The union ------------------------------------------------------------

/**
 * A discriminated union on `type`.
 *
 * Why discriminated and not a plain z.union: with a plain union, a bad `alt`
 * on an image produces twelve errors ("not a heading, not a paragraph, ...").
 * With a discriminated union Zod reads `type: "image"`, picks the one schema,
 * and reports exactly "alt: Alt text is required" — which is what the Studio
 * shows the staff member.
 */
export const contentBlockSchema = z.discriminatedUnion("type", [
  headingBlockSchema,
  paragraphBlockSchema,
  imageBlockSchema,
  galleryBlockSchema,
  stepsBlockSchema,
  checklistBlockSchema,
  calloutBlockSchema,
  comparisonBlockSchema,
  faqBlockSchema,
  serviceCtaBlockSchema,
  linkBlockSchema,
  pdfBlockSchema,
]);

export type ContentBlock = z.infer<typeof contentBlockSchema>;
export type ContentBlockType = ContentBlock["type"];

export type HeadingBlock = z.infer<typeof headingBlockSchema>;
export type ParagraphBlock = z.infer<typeof paragraphBlockSchema>;
export type ImageBlock = z.infer<typeof imageBlockSchema>;
export type GalleryBlock = z.infer<typeof galleryBlockSchema>;
export type StepsBlock = z.infer<typeof stepsBlockSchema>;
export type ChecklistBlock = z.infer<typeof checklistBlockSchema>;
export type CalloutBlock = z.infer<typeof calloutBlockSchema>;
export type ComparisonBlock = z.infer<typeof comparisonBlockSchema>;
export type FaqBlock = z.infer<typeof faqBlockSchema>;
export type ServiceCtaBlock = z.infer<typeof serviceCtaBlockSchema>;
export type LinkBlock = z.infer<typeof linkBlockSchema>;
export type PdfBlock = z.infer<typeof pdfBlockSchema>;

/** Studio "Add block" menu metadata. */
export const BLOCK_CATALOGUE: ReadonlyArray<{
  type: ContentBlockType;
  label: string;
  hint: string;
  group: "text" | "media" | "structure" | "action";
}> = [
  { type: "heading", label: "Heading", hint: "Section title", group: "text" },
  { type: "paragraph", label: "Paragraph", hint: "A short explanation", group: "text" },
  { type: "callout", label: "Callout", hint: "Highlight something important", group: "text" },

  { type: "image", label: "Image", hint: "One editorial image", group: "media" },
  { type: "gallery", label: "Gallery", hint: "Two to twelve related images", group: "media" },

  { type: "steps", label: "Steps", hint: "A numbered procedure", group: "structure" },
  { type: "checklist", label: "Checklist", hint: "Documents or things to prepare", group: "structure" },
  { type: "comparison", label: "Comparison table", hint: "Options side by side", group: "structure" },
  { type: "faq", label: "FAQ", hint: "Expandable questions and answers", group: "structure" },

  { type: "service-cta", label: "Service CTA", hint: "Link to a Trip Bazar BD service", group: "action" },
  { type: "link", label: "Link", hint: "An official or related page", group: "action" },
  { type: "pdf", label: "PDF document", hint: "A downloadable form", group: "action" },
];
```

<details>
<summary><b>Why every array has a <code>.max()</code></b></summary>

Three independent reasons, and any one of them would be enough:

1. **Denial of service.** `Publication.content` is `JSONB`. Without a cap, one POST can store a
   50 MB document. Rendering it blocks the Node event loop; fetching it saturates your Neon egress.
2. **Design integrity.** Your plan explicitly rejects "a page containing twelve identical image
   cards" and "walls of text". A `max(12)` on galleries is that product rule, enforced where it
   cannot be forgotten.
3. **Honest error messages.** `"Twelve images is the maximum; split into two galleries"` tells the
   staff member what to do. A page that silently truncates does not.

</details>

### 5.6 — The content document

🆕 **`packages/editorial-core/src/document.ts`**

```ts
import { z } from "zod";

import { contentBlockSchema, type ContentBlock } from "./blocks";
import { idSchema } from "./primitives";

export const CONTENT_DOCUMENT_VERSION = 1 as const;

export const contentColumnSchema = z.object({
  id: idSchema,
  blocks: z
    .array(contentBlockSchema)
    .max(40, "A column holds at most forty blocks"),
});

export const contentRowSchema = z.object({
  id: idSchema,
  columns: z
    .array(contentColumnSchema)
    .min(1, "A row needs at least one column")
    .max(3, "A row holds at most three columns"),
});

export const contentDocumentSchema = z.object({
  /**
   * Schema version. Written on every save, checked on every read.
   * When the structure changes you bump this and add a migration function —
   * publications written in 2026 keep rendering.
   */
  version: z.literal(CONTENT_DOCUMENT_VERSION),
  rows: z
    .array(contentRowSchema)
    .max(80, "Eighty rows is the maximum for one publication"),
});

export type ContentColumn = z.infer<typeof contentColumnSchema>;
export type ContentRow = z.infer<typeof contentRowSchema>;
export type ContentDocument = z.infer<typeof contentDocumentSchema>;

/** A valid, empty document. Used when creating a new publication. */
export function createEmptyDocument(): ContentDocument {
  return { version: CONTENT_DOCUMENT_VERSION, rows: [] };
}

/**
 * Safely turn an unknown JSONB value into a ContentDocument.
 *
 * Never throws. A malformed or legacy row renders as empty rather than
 * crashing the public page — a missing section is a bad day; a 500 on a
 * Google-indexed URL is a bad month.
 */
export function parseContentDocument(value: unknown): ContentDocument {
  const result = contentDocumentSchema.safeParse(value);
  return result.success ? result.data : createEmptyDocument();
}

/** Like parseContentDocument but tells you what was wrong. For the Studio. */
export function parseContentDocumentStrict(value: unknown) {
  return contentDocumentSchema.safeParse(value);
}

/** Every block in reading order, flattened across rows and columns. */
export function flattenBlocks(document: ContentDocument): ContentBlock[] {
  const blocks: ContentBlock[] = [];

  for (const row of document.rows) {
    for (const column of row.columns) {
      blocks.push(...column.blocks);
    }
  }

  return blocks;
}

export function countBlocks(document: ContentDocument): number {
  return flattenBlocks(document).length;
}

/**
 * Does this document actually say anything?
 *
 * A row with three empty columns passes schema validation but is not content.
 * Publishing it would put a blank page on a public URL, so the publish check
 * (publishable.ts) uses this.
 */
export function hasMeaningfulContent(document: ContentDocument): boolean {
  return flattenBlocks(document).some((block) => {
    switch (block.type) {
      case "heading":
        return block.text.trim().length > 0;
      case "paragraph":
        return block.text.trim().length > 0;
      case "callout":
        return block.text.trim().length > 0;
      case "image":
        return block.url.trim().length > 0;
      case "gallery":
        return block.items.length > 0;
      case "steps":
        return block.items.length > 0;
      case "checklist":
        return block.items.some((item) => item.trim().length > 0);
      case "comparison":
        return block.rows.length > 0;
      case "faq":
        return block.items.length > 0;
      case "service-cta":
      case "link":
      case "pdf":
        // A publication that is only a button is an advertisement, not content.
        return false;
      default: {
        // Exhaustiveness guard: if a thirteenth block type is added and this
        // switch is not updated, TypeScript fails the build here.
        const unreachable: never = block;
        return Boolean(unreachable);
      }
    }
  });
}

/** Plain text of the whole document. Feeds reading time and search. */
export function extractPlainText(document: ContentDocument): string {
  const parts: string[] = [];

  for (const block of flattenBlocks(document)) {
    switch (block.type) {
      case "heading":
        parts.push(block.text);
        break;
      case "paragraph":
        parts.push(block.text);
        break;
      case "callout":
        if (block.title) parts.push(block.title);
        parts.push(block.text);
        break;
      case "image":
        if (block.caption) parts.push(block.caption);
        break;
      case "gallery":
        if (block.title) parts.push(block.title);
        for (const item of block.items) {
          if (item.caption) parts.push(item.caption);
        }
        break;
      case "steps":
        if (block.title) parts.push(block.title);
        for (const item of block.items) {
          parts.push(item.title);
          if (item.text) parts.push(item.text);
        }
        break;
      case "checklist":
        if (block.title) parts.push(block.title);
        parts.push(...block.items);
        break;
      case "comparison":
        if (block.title) parts.push(block.title);
        parts.push(...block.headers);
        for (const row of block.rows) parts.push(...row);
        break;
      case "faq":
        if (block.title) parts.push(block.title);
        for (const item of block.items) {
          parts.push(item.question, item.answer);
        }
        break;
      case "service-cta":
        parts.push(block.title);
        if (block.text) parts.push(block.text);
        break;
      case "link":
      case "pdf":
        parts.push(block.label);
        break;
    }
  }

  return parts.join(" ").replace(/\s+/g, " ").trim();
}
```

💡 **The `const unreachable: never = block` trick.** When you add a thirteenth block type to the
union, TypeScript reports *this exact line* as an error because `block` is no longer `never`. It
turns "I forgot to update `hasMeaningfulContent`" from a runtime bug found by a customer into a
compile error found in five seconds. Use this pattern in every `switch` over a union.

### 5.7 — Slugs

🆕 **`packages/editorial-core/src/slug.ts`**

```ts
/**
 * Converts a title into a URL-safe slug.
 *
 *   "Indian Medical Visa Guide"  -> "indian-medical-visa-guide"
 *   "Dhaka → Kolkata by Train!"  -> "dhaka-kolkata-by-train"
 *   "ভারতীয় ভিসা"                -> "" (see the Bengali note below)
 */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    // Strip combining marks left behind by NFKD, so "é" becomes "e".
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    // Anything that is not a-z, 0-9 or a hyphen becomes a hyphen.
    .replace(/[^a-z0-9]+/g, "-")
    // Collapse runs of hyphens and trim them from both ends.
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    // Publication.slug is VARCHAR(200). Leave headroom for "-2" suffixes.
    .slice(0, 180)
    .replace(/-+$/g, "");
}

/**
 * Bengali titles produce an empty slug, because Bengali characters are not
 * in a-z. That is deliberate: Bengali in a URL becomes percent-encoded
 * (%E0%A6%AD%E0%A6%BE...), which is unreadable, hard to share over WhatsApp,
 * and awkward in analytics. Staff writing a Bengali publication should type a
 * transliterated slug by hand, which the Studio prompts for when this returns "".
 */
export function isSlugEmpty(slug: string): boolean {
  return slug.trim().length === 0;
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidSlug(slug: string): boolean {
  return (
    slug.length >= 3 && slug.length <= 200 && SLUG_PATTERN.test(slug)
  );
}

/**
 * Reserved first path segments. A publication slugged "studio" would be
 * shadowed by /explore/studio and become unreachable.
 */
export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  "studio",
  "api",
  "search",
  "category",
  "publication",
  "tag",
  "author",
  "archive",
  "sitemap",
  "robots",
  "login",
  "logout",
  "forbidden",
  "new",
  "edit",
  "preview",
]);

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.has(slug);
}

/**
 * Appends -2, -3, ... until the slug is not in `taken`.
 * The caller supplies `taken` from a database query.
 */
export function makeUniqueSlug(
  base: string,
  taken: ReadonlySet<string>,
): string {
  if (!taken.has(base)) {
    return base;
  }

  for (let suffix = 2; suffix < 1000; suffix += 1) {
    const candidate = `${base}-${suffix}`;
    if (!taken.has(candidate)) {
      return candidate;
    }
  }

  // Practically unreachable; a timestamp beats throwing.
  return `${base}-${Date.now()}`;
}
```

### 5.8 — Reading time

🆕 **`packages/editorial-core/src/reading-time.ts`**

```ts
import type { ContentDocument } from "./document";
import { extractPlainText, flattenBlocks } from "./document";

/** Words per minute. 200 is the usual figure for general-audience prose. */
const WORDS_PER_MINUTE = 200;

/** Seconds a reader spends looking at one image. */
const SECONDS_PER_IMAGE = 8;

/**
 * Estimated minutes to read, minimum 1.
 *
 * Images count because a Destination Spotlight is mostly pictures; a pure
 * word count would claim a twelve-image gallery takes "1 min".
 */
export function estimateReadingTime(document: ContentDocument): number {
  const words = extractPlainText(document)
    .split(/\s+/)
    .filter(Boolean).length;

  let imageCount = 0;

  for (const block of flattenBlocks(document)) {
    if (block.type === "image") imageCount += 1;
    if (block.type === "gallery") imageCount += block.items.length;
  }

  const minutes =
    words / WORDS_PER_MINUTE + (imageCount * SECONDS_PER_IMAGE) / 60;

  return Math.max(1, Math.round(minutes));
}
```

### 5.9 — Publication payload schemas

🆕 **`packages/editorial-core/src/publication.ts`**

```ts
import { z } from "zod";

import { contentDocumentSchema } from "./document";
import { assetUrlSchema, optionalShortTextSchema } from "./primitives";
import { publicationTemplateSchema } from "./templates";
import { isReservedSlug, isValidSlug } from "./slug";

export const PUBLICATION_STATUSES = [
  "DRAFT",
  "PUBLISHED",
  "ARCHIVED",
] as const;

export type PublicationStatusKey = (typeof PUBLICATION_STATUSES)[number];
export const publicationStatusSchema = z.enum(PUBLICATION_STATUSES);

const slugField = z
  .string()
  .trim()
  .toLowerCase()
  .refine(isValidSlug, "Use lowercase letters, numbers and hyphens, 3-200 characters")
  .refine((slug) => !isReservedSlug(slug), "This slug is reserved by the platform");

/**
 * Column limits mirrored from schema.prisma so the form rejects
 * over-long values before Postgres does. Keep them in sync.
 */
export const publicationInputSchema = z.object({
  title: z.string().trim().min(3, "Title is required").max(180),
  slug: slugField,
  excerpt: optionalShortTextSchema(300),

  template: publicationTemplateSchema,
  categoryId: z.string().trim().min(1).max(64).nullable().optional(),

  coverImageUrl: assetUrlSchema.nullable().optional(),
  coverImageAlt: optionalShortTextSchema(200).nullable(),

  seoTitle: optionalShortTextSchema(70).nullable(),
  seoDescription: optionalShortTextSchema(170).nullable(),

  content: contentDocumentSchema,
});

export type PublicationInput = z.infer<typeof publicationInputSchema>;

/** PATCH payload: every field optional, but each one still validated. */
export const publicationPatchSchema = publicationInputSchema.partial();
export type PublicationPatch = z.infer<typeof publicationPatchSchema>;

/** Query parameters for the Studio publication table. */
export const publicationListQuerySchema = z.object({
  search: z.string().trim().max(180).optional(),
  status: publicationStatusSchema.optional(),
  categoryId: z.string().trim().max(64).optional(),
  template: publicationTemplateSchema.optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
  pageSize: z.coerce.number().int().min(5).max(50).default(20),
});

export type PublicationListQuery = z.infer<typeof publicationListQuerySchema>;
```

💡 **`coverImageAlt` is `optionalShortTextSchema(200).nullable()` — why both `.optional()` and
`.nullable()`?** The Prisma column is `String?`, which is `string | null` in TypeScript. A JSON
request body can *omit* a key (→ `undefined`) or send `"coverImageAlt": null` (→ explicit clear).
Those mean different things in a PATCH: omitted means "leave it", `null` means "remove it".
Accepting both keeps the API honest.

### 5.10 — Publishability rules

🆕 **`packages/editorial-core/src/publishable.ts`**

```ts
import { hasMeaningfulContent, type ContentDocument } from "./document";
import { isReservedSlug, isValidSlug } from "./slug";
import { PUBLICATION_TEMPLATES, type PublicationTemplateKey } from "./templates";

export type PublishIssue = {
  /** Which Studio field to focus when the staff member clicks the issue. */
  field: string;
  message: string;
  severity: "error" | "warning";
};

export type PublishabilityInput = {
  title: string;
  slug: string;
  template: string;
  content: ContentDocument;
  categoryId?: string | null;
  excerpt?: string | null;
  coverImageUrl?: string | null;
  coverImageAlt?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
};

export type PublishabilityResult = {
  /** True when there are no `error` issues. Warnings do not block. */
  canPublish: boolean;
  issues: PublishIssue[];
};

/**
 * The single source of truth for "is this ready to go public?".
 *
 * Used in three places:
 *   1. The Studio editor, to render a live checklist.
 *   2. The publish API route, to reject an unready payload.
 *   3. Unit tests.
 *
 * Errors block publishing. Warnings are advice — staff may publish a guide
 * without a cover image, but they should see that they are doing so.
 */
export function checkPublishability(
  input: PublishabilityInput,
): PublishabilityResult {
  const issues: PublishIssue[] = [];

  // --- Errors -------------------------------------------------------------
  if (input.title.trim().length < 3) {
    issues.push({
      field: "title",
      message: "Add a title of at least three characters.",
      severity: "error",
    });
  }

  if (!isValidSlug(input.slug)) {
    issues.push({
      field: "slug",
      message:
        "The URL slug must be 3-200 lowercase letters, numbers and hyphens.",
      severity: "error",
    });
  } else if (isReservedSlug(input.slug)) {
    issues.push({
      field: "slug",
      message: `"${input.slug}" is reserved by the platform. Choose another.`,
      severity: "error",
    });
  }

  if (
    !PUBLICATION_TEMPLATES.includes(input.template as PublicationTemplateKey)
  ) {
    issues.push({
      field: "template",
      message: "Choose a publication template.",
      severity: "error",
    });
  }

  if (!hasMeaningfulContent(input.content)) {
    issues.push({
      field: "content",
      message:
        "Add at least one heading, paragraph, checklist or image. " +
        "A publication cannot be only buttons and links.",
      severity: "error",
    });
  }

  if (input.coverImageUrl && !input.coverImageAlt?.trim()) {
    issues.push({
      field: "coverImageAlt",
      message: "Describe the cover image so screen readers can read it aloud.",
      severity: "error",
    });
  }

  // --- Warnings -----------------------------------------------------------
  if (!input.categoryId) {
    issues.push({
      field: "categoryId",
      message:
        "Without a category this will not appear on any category page.",
      severity: "warning",
    });
  }

  if (!input.excerpt?.trim()) {
    issues.push({
      field: "excerpt",
      message:
        "Add a short summary. It is what readers see on cards and in search results.",
      severity: "warning",
    });
  }

  if (!input.coverImageUrl) {
    issues.push({
      field: "coverImageUrl",
      message:
        "Without a cover image this looks plain on the homepage and when shared on Facebook.",
      severity: "warning",
    });
  }

  if (!input.seoDescription?.trim() && !input.excerpt?.trim()) {
    issues.push({
      field: "seoDescription",
      message:
        "Google will choose its own snippet. Write a 150-character description instead.",
      severity: "warning",
    });
  }

  return {
    canPublish: issues.every((issue) => issue.severity !== "error"),
    issues,
  };
}
```

💡 **Errors versus warnings is a product decision encoded in a function.** Your plan (§23) says
cover images and SEO "may be optional unless the final product rules explicitly require them".
This is how you express that without hardcoding it into a route handler: the rule lives in one
pure function that the UI and the API both consult, and changing a `warning` to an `error` later
is a one-word edit that instantly applies everywhere.

### 5.11 — The storage contract

🆕 **`packages/editorial-core/src/storage.ts`**

```ts
/**
 * Where uploaded media lives.
 *
 * Two implementations exist (Stage 11):
 *   - LocalStorageAdapter : writes to apps/editorial/public/uploads (development)
 *   - BlobStorageAdapter  : writes to Vercel Blob (production)
 *
 * The interface lives here, in a package with no Node or Vercel dependencies,
 * so the upload route, the tests, and any future adapter all agree on the shape.
 */
export type StoredObject = {
  /** Public URL the browser can load. */
  url: string;
  /** Storage key, used as the database primary lookup and for deletion. */
  pathname: string;
  size: number;
  mimeType: string;
};

export type PutObjectInput = {
  /** Original filename from the upload, used only to derive an extension. */
  filename: string;
  mimeType: string;
  body: Uint8Array;
};

export interface StorageAdapter {
  readonly name: "local" | "vercel-blob";
  put(input: PutObjectInput): Promise<StoredObject>;
  remove(pathname: string): Promise<void>;
}

// --- Upload policy --------------------------------------------------------

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export type AllowedImageMimeType =
  (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export const MIME_EXTENSIONS: Record<AllowedImageMimeType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

export function isAllowedImageMimeType(
  value: string,
): value is AllowedImageMimeType {
  return (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(value);
}

/**
 * Identifies a file from its first bytes ("magic numbers").
 *
 * WHY THIS EXISTS: the browser-supplied Content-Type on a multipart upload is
 * attacker-controlled. Anyone can POST a .php or .svg file labelled
 * "image/png". Reading the real bytes is the only trustworthy check, and
 * §25 of the plan requires it ("Do not trust the browser-provided MIME type
 * alone").
 *
 * Returns null when the bytes match nothing we accept.
 */
export function sniffImageMimeType(
  bytes: Uint8Array,
): AllowedImageMimeType | null {
  if (bytes.length < 16) return null;

  const startsWith = (...signature: number[]) =>
    signature.every((byte, index) => bytes[index] === byte);

  // JPEG: FF D8 FF
  if (startsWith(0xff, 0xd8, 0xff)) return "image/jpeg";

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) {
    return "image/png";
  }

  const ascii = (offset: number, length: number) =>
    String.fromCharCode(...bytes.slice(offset, offset + length));

  // WebP and AVIF are both container formats.
  // WebP: "RIFF" .... "WEBP"
  if (ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") {
    return "image/webp";
  }

  // AVIF: .... "ftyp" then a brand such as "avif" or "avis"
  if (ascii(4, 4) === "ftyp") {
    const brand = ascii(8, 4);
    if (brand === "avif" || brand === "avis") return "image/avif";
  }

  return null;
}

/** A filesystem-safe, collision-resistant storage key. */
export function buildStoragePathname(input: {
  filename: string;
  mimeType: AllowedImageMimeType;
  /** Injected so tests can pass a fixed value. */
  randomSuffix: string;
  now?: Date;
}): string {
  const now = input.now ?? new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");

  const stem = input.filename
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

  const safeStem = stem.length > 0 ? stem : "image";
  const extension = MIME_EXTENSIONS[input.mimeType];

  return `editorial/${year}/${month}/${safeStem}-${input.randomSuffix}.${extension}`;
}
```

💡 **Why the storage *path* is derived, never taken from the client.** If you used the uploaded
filename directly, someone would upload `../../../../etc/passwd` or `index.html`. Deriving the path
from a sanitised stem plus a random suffix means a malicious filename produces, at worst, a boring
filename. Note also that the extension comes from the **sniffed** MIME type, not from the original
name — so a file called `photo.png` whose bytes are JPEG is stored as `.jpg`.

### 5.12 — Package entry point

🆕 **`packages/editorial-core/src/index.ts`**

```ts
export * from "./permissions";
export * from "./templates";
export * from "./primitives";
export * from "./blocks";
export * from "./document";
export * from "./slug";
export * from "./reading-time";
export * from "./publication";
export * from "./publishable";
export * from "./storage";
```

### 🧪 Verify Stage 5

```bash
npm install
npm run typecheck:packages
```

Quick smoke test:

```bash
npx tsx -e "
import { slugify, checkPublishability, createEmptyDocument, estimateReadingTime, parseContentDocument } from './packages/editorial-core/src/index';

console.log(slugify('Indian Medical Visa Guide!'));            // indian-medical-visa-guide
console.log(slugify('Dhaka → Kolkata by Train'));              // dhaka-kolkata-by-train
console.log(parseContentDocument({ nonsense: true }));         // { version: 1, rows: [] }

const doc = {
  version: 1,
  rows: [{ id: 'r1', columns: [{ id: 'c1', blocks: [
    { id: 'b1', type: 'heading', level: 2, text: 'Required documents' },
    { id: 'b2', type: 'checklist', items: ['Valid passport', 'Photographs'] },
  ]}]}],
};
console.log(estimateReadingTime(parseContentDocument(doc)));   // 1
console.log(checkPublishability({
  title: 'Indian Medical Visa Guide',
  slug: 'indian-medical-visa-guide',
  template: 'TRAVEL_GUIDE',
  content: parseContentDocument(doc),
}));
"
```

### Commit

```bash
git add -A
git commit -m "feat(editorial-core): add templates, content blocks, validation and storage contract"
```

---

# Part B — The Explore application

## Stage 6 — Editorial app foundation

> **Goal:** a running Next.js app at `localhost:3001/explore` that shares the database, the
> session cookie, and the Trip Bazar BD visual language.

### Files touched

| | Path |
|---|---|
| 🆕 | `apps/editorial/package.json` |
| 🆕 | `apps/editorial/tsconfig.json` |
| 🆕 | `apps/editorial/next.config.ts` |
| 🆕 | `apps/editorial/next-env.d.ts` |
| 🆕 | `apps/editorial/eslint.config.mjs` |
| 🆕 | `apps/editorial/lib/env.ts` |
| 🆕 | `apps/editorial/lib/site.ts` |
| 🆕 | `apps/editorial/lib/auth/session.ts` |
| 🆕 | `apps/editorial/lib/auth/guard.ts` |
| 🆕 | `apps/editorial/lib/api.ts` |
| 🆕 | `apps/editorial/app/globals.css` |
| 🆕 | `apps/editorial/app/layout.tsx` |
| 🆕 | `apps/editorial/app/page.tsx` (placeholder; real one in Stage 7) |
| ✏️ | `.env` / `.env.example` |

### 6.1 — Package manifest

🆕 **`apps/editorial/package.json`**

```json
{
  "name": "@trip-bazar/editorial",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "next dev --port 3001",
    "build": "next build",
    "start": "next start --port 3001",
    "lint": "eslint .",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@trip-bazar/auth": "*",
    "@trip-bazar/database": "*",
    "@trip-bazar/editorial-core": "*",
    "@vercel/blob": "^2.0.0",
    "next": "16.4.5",
    "react": "19.3.1",
    "react-dom": "19.3.1",
    "zod": "^4.6.7"
  },
  "devDependencies": {
    "@types/node": "^22.10.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "eslint": "^9.0.0",
    "eslint-config-next": "16.4.5",
    "typescript": "^5.8.3"
  }
}
```

💡 **`--port 3001` is baked into the script, not left to an env var.** Two Next.js dev servers both
defaulting to 3000 means the second one silently picks 3001 *sometimes*, and your main app's
`/explore` proxy then points at nothing. Pinning it makes the setup deterministic.

```bash
npm install
```

### 6.2 — TypeScript configuration

🆕 **`apps/editorial/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": [
    "next-env.d.ts",
    ".next/types/**/*.ts",
    ".next/dev/types/**/*.ts",
    "**/*.ts",
    "**/*.tsx"
  ],
  "exclude": ["node_modules"]
}
```

💡 Two differences from `apps/main/tsconfig.json`, both deliberate:
`"jsx": "preserve"` (the Next.js default; `react-jsx` also works but `preserve` lets Next own the
transform) and `noUncheckedIndexedAccess: true`, because the editor code indexes into
`rows[i].columns[j]` constantly and the flag turns every one of those into a checked access.

🆕 **`apps/editorial/next-env.d.ts`**

```ts
/// <reference types="next" />
/// <reference types="next/image-types/global" />

// NOTE: This file should not be edited
// see https://nextjs.org/docs/app/api-reference/config/typescript for more information.
```

🆕 **`apps/editorial/eslint.config.mjs`**

```js
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({ baseDirectory: __dirname });

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    ignores: ["node_modules/**", ".next/**", "public/uploads/**"],
  },
];

export default eslintConfig;
```

### 6.3 — Next.js configuration — the `basePath` decision

🆕 **`apps/editorial/next.config.ts`**

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,

  /**
   * Every route and asset is served under /explore.
   *
   * With this set:
   *   app/page.tsx              -> /explore
   *   app/publication/[slug]    -> /explore/publication/:slug
   *   app/studio/page.tsx       -> /explore/studio
   *   /_next/static/...         -> /explore/_next/static/...
   *
   * And <Link href="/studio"> renders href="/explore/studio" automatically —
   * Next prefixes basePath for you, so you must NOT write "/explore/studio"
   * in a Link, or you get "/explore/explore/studio".
   *
   * This is what makes the reverse proxy in Stage 14 a one-line rewrite.
   */
  basePath: "/explore",

  // Workspace packages ship raw TypeScript.
  transpilePackages: [
    "@trip-bazar/database",
    "@trip-bazar/auth",
    "@trip-bazar/editorial-core",
  ],

  images: {
    // Vercel Blob serves from this host. Narrow it to your own store
    // once you know the subdomain, e.g. "abc123.public.blob.vercel-storage.com".
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.public.blob.vercel-storage.com",
      },
    ],
    formats: ["image/avif", "image/webp"],
  },

  async headers() {
    return [
      {
        // The Studio must never be cached by a CDN or indexed.
        source: "/studio/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store, must-revalidate" },
        ],
      },
    ];
  },
};

export default nextConfig;
```

<details>
<summary><b>The single most common <code>basePath</code> mistake — read this</b></summary>

With `basePath: "/explore"`, Next.js **automatically prefixes**:

- `<Link href="...">`
- `router.push("...")`
- `redirect("...")` from `next/navigation`
- static assets in `/public`
- `/_next/*`

It does **not** prefix:

- raw `fetch("/api/...")` calls from client components
- `<a href="...">`
- `Response.redirect()` / `NextResponse.redirect()` with a relative string
- `metadataBase`, `sitemap.ts` and `robots.ts` URLs

So:

| Where | Write | Not |
|---|---|---|
| `<Link>` | `href="/studio/publications"` | `href="/explore/studio/publications"` |
| `redirect()` | `redirect("/studio/forbidden")` | `redirect("/explore/studio/forbidden")` |
| `fetch()` in a client component | `fetch("/explore/api/publications")` | `fetch("/api/publications")` |
| `<a>` to the main site | `href="https://tripbazarbd.com/air-tickets"` | `href="/air-tickets"` |

The `fetch` row is the one that bites. Stage 6.7 gives you a helper so you never type the prefix
by hand.

</details>

### 6.4 — Environment

✏️ **`.env`** — add these keys (your file already has `DATABASE_URL`, `DIRECT_URL`, `OTP_HMAC_SECRET`,
`TEST_*`, `RESEND_API_KEY`, `MAILTRAP_*`):

```bash
# --- Explore editorial platform -------------------------------------------

# Public origin of the main website. Used for canonical URLs, Open Graph,
# and links from Explore back to services and the staff login.
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Where the Studio sends an unauthenticated staff member to log in.
NEXT_PUBLIC_STAFF_LOGIN_URL=http://localhost:3000/admin/login

# Which storage adapter the media upload route uses: "local" or "blob".
EDITORIAL_STORAGE_DRIVER=local

# Required only when EDITORIAL_STORAGE_DRIVER=blob.
# BLOB_READ_WRITE_TOKEN=
```

✏️ **`.env.example`** — replace the stale MVP note entirely:

```bash
# ---------------------------------------------------------------------------
# Trip Bazar BD — environment template
# Copy to .env and fill in. NEVER commit .env itself.
# ---------------------------------------------------------------------------

# --- Database (Neon) -------------------------------------------------------
# Pooled connection, used by the application at runtime.
DATABASE_URL=
# Direct connection, used by `prisma migrate`. Must NOT go through PgBouncer.
DIRECT_URL=

# --- Test database ---------------------------------------------------------
# A SEPARATE Neon database. `npm run test:db:reset` wipes whatever this points at.
TEST_DATABASE_URL=
TEST_DIRECT_URL=

# --- Authentication --------------------------------------------------------
OTP_HMAC_SECRET=

# --- Email -----------------------------------------------------------------
RESEND_API_KEY=
MAILTRAP_HOST=
MAILTRAP_PORT=
MAILTRAP_USER=
MAILTRAP_PASS=

# --- Explore editorial platform --------------------------------------------
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_STAFF_LOGIN_URL=http://localhost:3000/admin/login
EDITORIAL_STORAGE_DRIVER=local
BLOB_READ_WRITE_TOKEN=

# --- Main app: reverse proxy target (production only) ----------------------
# EDITORIAL_DEPLOYMENT_URL=https://tripbazar-editorial.vercel.app
```

🆕 **`apps/editorial/lib/env.ts`**

```ts
/**
 * Environment access, in one place, validated once.
 *
 * Reading process.env inline all over the codebase means a missing variable
 * surfaces as `undefined` deep inside a render, producing "canonical URL is
 * https://undefined/explore/..." in production HTML. Centralising it means
 * the failure is loud and early.
 */

function readPublic(name: string, fallback: string): string {
  const value = process.env[name];
  return value && value.length > 0 ? value : fallback;
}

export const env = {
  /** Public origin of the main Trip Bazar BD website, no trailing slash. */
  siteUrl: readPublic(
    "NEXT_PUBLIC_SITE_URL",
    "http://localhost:3000",
  ).replace(/\/+$/, ""),

  staffLoginUrl: readPublic(
    "NEXT_PUBLIC_STAFF_LOGIN_URL",
    "http://localhost:3000/admin/login",
  ),

  storageDriver: (process.env.EDITORIAL_STORAGE_DRIVER ?? "local") as
    | "local"
    | "blob",

  isProduction: process.env.NODE_ENV === "production",
} as const;

/** Absolute public URL for a path inside Explore, e.g. "/publication/x". */
export function exploreUrl(path = ""): string {
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${env.siteUrl}/explore${suffix === "/" ? "" : suffix}`;
}

/** Absolute URL on the main website, e.g. "/air-tickets". */
export function mainSiteUrl(path = ""): string {
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${env.siteUrl}${suffix}`;
}
```

⚠️ **`NEXT_PUBLIC_*` variables are inlined into the browser bundle at build time.** Never put a
secret behind that prefix. `BLOB_READ_WRITE_TOKEN` has no prefix for exactly this reason — it is
read only in a route handler, on the server.

### 6.5 — Site configuration

🆕 **`apps/editorial/lib/site.ts`**

```ts
import { mainSiteUrl } from "./env";

export const exploreSite = {
  name: "TRIP BAZAR BD",
  section: "Explore",
  title: "Explore — Travel knowledge from TRIP BAZAR BD",
  tagline: "Travel smarter.",
  description:
    "Practical guides, travel updates, and useful information for your next journey.",
  // Mirrors apps/main/lib/site.ts. Duplicated rather than imported because
  // the two apps deploy independently and must not break each other.
  phoneDisplay: "+880 1600-215951",
  phone: "+8801600215951",
  whatsapp: "8801600215951",
} as const;

export const exploreNavLinks = [
  { href: "/", label: "Explore" },
  { href: "/category/visa", label: "Visa" },
  { href: "/category/air-travel", label: "Air Travel" },
  { href: "/category/train-travel", label: "Train Travel" },
  { href: "/category/destinations", label: "Destinations" },
  { href: "/search", label: "Search" },
] as const;

/**
 * The "Travel services" homepage section and the default Service CTA targets.
 * These are absolute URLs on the main website: Explore and the main site are
 * separate Next.js apps, so a <Link> cannot route between them.
 */
export const travelServices = [
  {
    id: "air",
    title: "Air ticket assistance",
    description:
      "Share your route and dates. The team checks current fares and replies with options.",
    href: mainSiteUrl("/air-tickets"),
    icon: "plane",
  },
  {
    id: "indian-train",
    title: "Indian train tickets",
    description:
      "Station, date and class preferences for journeys inside India.",
    href: mainSiteUrl("/indian-train-tickets"),
    icon: "train",
  },
  {
    id: "medical-visa",
    title: "Indian medical visa",
    description:
      "Guidance on hospital invitation coordination and the IVAC process.",
    href: mainSiteUrl("/indian-medical-visa"),
    icon: "medical",
  },
  {
    id: "global-visa",
    title: "Visa assistance",
    description:
      "Destination, purpose and timeframe — we explain the next steps.",
    href: mainSiteUrl("/visa-assistance"),
    icon: "globe",
  },
  {
    id: "haramain",
    title: "Haramain train",
    description: "Makkah, Madinah and Jeddah rail travel for Umrah journeys.",
    href: mainSiteUrl("/saudi-haramain"),
    icon: "rail",
  },
  {
    id: "hotels",
    title: "Hotels & tours",
    description:
      "Accommodation and package inquiries, including hospital-area stays.",
    href: mainSiteUrl("/hotels-tours"),
    icon: "hotel",
  },
] as const;
```

💡 **Why duplicate the phone number instead of importing `apps/main/lib/site.ts`?**
Because the two apps deploy independently. An import would make `apps/editorial` fail to build if
someone refactors a file in `apps/main`, which defeats the point of separate deployments. The rule:
*shared code lives in `packages/`; app-local configuration is duplicated.* If the phone number
starts changing often, promote it to a `packages/brand` package — but not before.

### 6.6 — Reading the session

🆕 **`apps/editorial/lib/auth/session.ts`**

```ts
import { cookies } from "next/headers";

import { SESSION_COOKIE_NAME } from "@trip-bazar/auth";

/**
 * Reads the raw session token from the request cookies.
 *
 * This works because /explore is reverse-proxied through tripbazarbd.com
 * (Stage 14), so the browser considers the cookie first-party and sends it.
 * In local development you must browse through localhost:3000/explore,
 * not localhost:3001/explore, for the same reason.
 */
export async function readSessionToken(): Promise<string> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? "";
}
```

🆕 **`apps/editorial/lib/auth/guard.ts`**

```ts
import { redirect } from "next/navigation";

import { authorizeStaff, type AuthorizedStaff } from "@trip-bazar/auth";
import { EDITORIAL_PERMISSIONS } from "@trip-bazar/editorial-core";

import { env } from "@/lib/env";
import { readSessionToken } from "./session";

/**
 * Guard for Studio *pages* (server components).
 *
 * Redirects instead of throwing, because a human is looking at a browser:
 *   - no / invalid / expired session -> the main app's staff login
 *   - valid session, missing permission -> /studio/forbidden
 *
 * For API *routes* use requireStudioApi in lib/api.ts, which returns JSON.
 */
export async function requireStudioPage(
  permissionCode: string = EDITORIAL_PERMISSIONS.DASHBOARD_READ,
): Promise<AuthorizedStaff> {
  const token = await readSessionToken();
  const result = await authorizeStaff(token, { allOf: [permissionCode] });

  if (
    result.status === "INVALID_SESSION" ||
    result.status === "SESSION_EXPIRED"
  ) {
    // Absolute URL: the login page lives in the OTHER Next.js app.
    const next = encodeURIComponent("/explore/studio");
    redirect(`${env.staffLoginUrl}?next=${next}`);
  }

  if (result.status !== "AUTHORIZED") {
    // ACCOUNT_NOT_ACTIVE and FORBIDDEN both land here. Deliberately the same
    // destination: a suspended staff member learns nothing from the difference.
    redirect("/studio/forbidden");
  }

  return result;
}

/**
 * Resolves the staff context without demanding a specific permission.
 * Used by the Studio layout, which needs the permission list to decide
 * which sidebar links to render.
 */
export async function resolveStudioContext(): Promise<AuthorizedStaff> {
  return requireStudioPage(EDITORIAL_PERMISSIONS.DASHBOARD_READ);
}

/** Convenience for conditional UI inside an already-guarded page. */
export function can(
  staff: Pick<AuthorizedStaff, "permissions">,
  permissionCode: string,
): boolean {
  return staff.permissions.includes(permissionCode);
}
```

⚠️ **`redirect()` works by throwing a special error that Next.js catches.** Never call it inside a
`try { } catch { }` that swallows errors — your `catch` will intercept the redirect and the page
will render anyway. If you must use `try/catch` around a guard, re-throw anything matching
`isRedirectError`.

### 6.7 — API helpers

🆕 **`apps/editorial/lib/api.ts`**

```ts
import { NextResponse } from "next/server";
import { z } from "zod";

import { authorizeStaff, type AuthorizedStaff } from "@trip-bazar/auth";

import { readSessionToken } from "./auth/session";

// --- Response shape -------------------------------------------------------
// Matches the { success, message, data } convention already used by
// apps/main/app/api/*, so client code behaves the same across both apps.

export function apiSuccess<T>(data: T, message = "OK", status = 200) {
  return NextResponse.json({ success: true, message, data }, { status });
}

export function apiError(
  message: string,
  status: number,
  errors?: Record<string, string[] | undefined>,
) {
  return NextResponse.json({ success: false, message, errors }, { status });
}

// --- Authorization --------------------------------------------------------

export type StudioRouteContext = AuthorizedStaff;

/**
 * Authorizes an API request. Returns either the staff context or a
 * ready-to-return NextResponse.
 *
 * Usage:
 *   const auth = await requireStudioApi(EDITORIAL_PERMISSIONS.PUBLICATIONS_CREATE);
 *   if ("response" in auth) return auth.response;
 *   // auth.staff is typed AuthorizedStaff from here on
 */
export async function requireStudioApi(
  permissionCode: string,
): Promise<{ staff: StudioRouteContext } | { response: NextResponse }> {
  const token = await readSessionToken();
  const result = await authorizeStaff(token, { allOf: [permissionCode] });

  switch (result.status) {
    case "AUTHORIZED":
      return { staff: result };

    case "FORBIDDEN":
      return {
        response: apiError(
          "You do not have permission to perform this action.",
          403,
        ),
      };

    case "ACCOUNT_NOT_ACTIVE":
      return {
        response: apiError("Your staff account is not active.", 403),
      };

    default:
      return {
        response: apiError("Sign in to continue.", 401),
      };
  }
}

// --- Request parsing ------------------------------------------------------

export async function parseJsonBody<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
): Promise<
  { data: z.infer<Schema> } | { response: NextResponse }
> {
  let raw: unknown;

  try {
    raw = await request.json();
  } catch {
    return { response: apiError("Invalid JSON request body.", 400) };
  }

  const parsed = schema.safeParse(raw);

  if (!parsed.success) {
    return {
      response: apiError(
        "Some fields need attention.",
        400,
        parsed.error.flatten().fieldErrors as Record<string, string[]>,
      ),
    };
  }

  return { data: parsed.data };
}

// --- Client-side fetch path helper ---------------------------------------

/**
 * Prefixes an Explore API path with the basePath.
 *
 * Next.js prefixes <Link> and router.push for you, but NOT fetch().
 * Always build client fetch URLs with this.
 *
 *   apiPath("/publications")  ->  "/explore/api/publications"
 */
export function apiPath(path: string): string {
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `/explore/api${suffix}`;
}
```

💡 **Why `{ staff } | { response }` instead of throwing?** Because TypeScript can narrow a union
with `if ("response" in auth) return auth.response;`, and after that line `auth.staff` is fully
typed. An exception-based design would need a `try/catch` in every route and would make it easy to
*forget* the check — the union makes forgetting a type error, since `auth.staff` does not exist on
the error branch.

### 6.8 — The design system

🆕 **`apps/editorial/app/globals.css`**

The same tokens as `apps/main/app/globals.css`, so the two sites look like one brand. New class
names are namespaced (`.explore-*`, `.pub-*`, `.studio-*`) so nothing collides if the files are
ever merged.

<details>
<summary><b>Full <code>apps/editorial/app/globals.css</code> — part 1: tokens, reset, layout (click to expand)</b></summary>

```css
@import url('https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Inter:wght@400;500;600;700;800&display=swap');

/* ===========================================================================
   Design tokens — identical values to apps/main/app/globals.css.
   If you change a brand colour, change it in both files.
   =========================================================================== */
:root {
  --navy: #0A2540;
  --navy-2: #12395b;
  --navy-3: #1a476b;
  --cyan: #00A8E8;
  --cyan-soft: #e9f8fd;
  --cyan-deep: #007eae;
  --orange: #FF6B35;
  --orange-soft: #fff1ea;
  --bg: #F8FAFC;
  --surface: #FFFFFF;
  --surface-2: #f3f7fa;
  --ink: #203449;
  --muted: #64788b;
  --line: #e2eaf0;
  --line-strong: #ccd9e3;
  --green: #168A54;
  --green-soft: #eaf7f0;
  --danger: #b42318;
  --danger-soft: #fff1f0;
  --amber: #B54708;
  --amber-soft: #fffaeb;

  --shadow-sm: 0 5px 18px rgba(10,37,64,.055);
  --shadow-md: 0 18px 48px rgba(10,37,64,.09);
  --shadow-lg: 0 28px 70px rgba(10,37,64,.13);

  --radius-sm: 10px;
  --radius: 16px;
  --radius-lg: 26px;

  --max: 1200px;
  --focus: 0 0 0 3px rgba(0,168,232,.22);

  /* Reading widths, driven by PublicationTemplate.readingWidth */
  --read-narrow: 640px;
  --read-standard: 760px;
  --read-wide: 920px;
  --read-extra-wide: 1100px;
}

* { box-sizing: border-box; }

html {
  scroll-behavior: smooth;
  scroll-padding-top: 96px;
}

body {
  margin: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: Inter, "Hind Siliguri", system-ui, sans-serif;
  line-height: 1.65;
  -webkit-font-smoothing: antialiased;
}

body, button, input, select, textarea {
  font-family: Inter, "Hind Siliguri", system-ui, sans-serif;
}

a { color: inherit; text-decoration: none; }
button { cursor: pointer; }
button:disabled { cursor: not-allowed; opacity: .45; }
img { max-width: 100%; height: auto; display: block; }
svg { flex: 0 0 auto; }
::selection { background: rgba(0,168,232,.18); color: var(--navy); }

:focus-visible {
  outline: none;
  box-shadow: var(--focus);
  border-radius: 6px;
}

h1, h2, h3, h4, p { margin-top: 0; }
h1, h2, h3, h4 { color: var(--navy); letter-spacing: -.04em; }
h1 { font-size: clamp(32px, 4.6vw, 54px); line-height: 1.06; }
h2 { font-size: clamp(24px, 3vw, 36px); line-height: 1.14; }
h3 { font-size: clamp(18px, 2vw, 22px); line-height: 1.25; }
h4 { font-size: 16px; line-height: 1.3; }
p  { color: var(--muted); }

/* --- Layout primitives --------------------------------------------------- */
.container { width: min(var(--max), calc(100% - 48px)); margin: 0 auto; }
.section { padding: 72px 0; }
.section-tight { padding: 44px 0; }

.stack > * + * { margin-top: 14px; }
.cluster { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }

.eyebrow {
  display: inline-flex; align-items: center; gap: 9px;
  color: var(--cyan-deep);
  font-size: 10px; font-weight: 800;
  text-transform: uppercase; letter-spacing: .16em;
}
.eyebrow::before {
  content: ""; width: 22px; height: 2px;
  border-radius: 3px; background: var(--orange);
}

.section-head {
  display: flex; align-items: flex-end; justify-content: space-between;
  gap: 32px; margin-bottom: 28px;
}
.section-head h2 { margin: 10px 0 0; }
.section-head p { max-width: 460px; margin: 6px 0 0; font-size: 14px; }

/* --- Buttons ------------------------------------------------------------- */
.button {
  display: inline-flex; min-height: 44px;
  align-items: center; justify-content: center; gap: 9px;
  padding: 11px 18px;
  border: 1px solid transparent; border-radius: 12px;
  font-size: 13px; font-weight: 800; letter-spacing: -.01em; line-height: 1.2;
  transition: transform .18s ease, box-shadow .18s ease,
              background .18s ease, border-color .18s ease;
}
.button:hover { transform: translateY(-1px); }
.button-dark { color: #fff; background: var(--navy); box-shadow: 0 8px 18px rgba(10,37,64,.13); }
.button-dark:hover { background: var(--navy-2); }
.button-cyan { color: #fff; background: var(--cyan); box-shadow: 0 8px 18px rgba(0,168,232,.2); }
.button-cyan:hover { background: var(--cyan-deep); }
.button-outline { color: var(--navy); background: #fff; border-color: var(--line-strong); }
.button-outline:hover { border-color: var(--cyan); color: var(--cyan-deep); }
.button-ghost { color: var(--muted); background: transparent; }
.button-ghost:hover { color: var(--navy); background: var(--surface-2); }
.button-danger { color: #fff; background: var(--danger); }
.button-small { min-height: 34px; padding: 7px 12px; font-size: 12px; border-radius: 9px; }
.button-wide { width: 100%; }

.text-link {
  display: inline-flex; align-items: center; gap: 7px;
  color: var(--cyan-deep); font-size: 13px; font-weight: 800;
}
.text-link:hover { color: var(--navy); }

/* --- Badges -------------------------------------------------------------- */
.badge {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 4px 9px; border-radius: 999px;
  font-size: 10.5px; font-weight: 800;
  text-transform: uppercase; letter-spacing: .07em;
}
.badge-category { background: var(--cyan-soft); color: var(--cyan-deep); }
.badge-draft     { background: var(--surface-2); color: var(--muted); }
.badge-published { background: var(--green-soft); color: var(--green); }
.badge-archived  { background: var(--amber-soft); color: var(--amber); }
.badge-template  { background: var(--orange-soft); color: var(--orange); }

/* --- Cards --------------------------------------------------------------- */
.card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sm);
}
.card-padded { padding: 22px; }

/* --- Empty states -------------------------------------------------------- */
.empty-state {
  padding: 56px 24px; text-align: center;
  background: var(--surface);
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius);
}
.empty-state h3 { margin-bottom: 8px; }
.empty-state p { max-width: 420px; margin: 0 auto 18px; font-size: 14px; }

/* --- Utilities ----------------------------------------------------------- */
.visually-hidden {
  position: absolute; width: 1px; height: 1px;
  padding: 0; margin: -1px; overflow: hidden;
  clip: rect(0 0 0 0); white-space: nowrap; border: 0;
}
.table-scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; }
```

</details>

<details>
<summary><b>Full <code>globals.css</code> — part 2: public Explore pages (click to expand)</b></summary>

```css
/* ===========================================================================
   Public Explore — header and footer
   =========================================================================== */
.explore-header {
  position: sticky; top: 0; z-index: 60;
  background: rgba(255,255,255,.94);
  backdrop-filter: blur(16px);
  border-bottom: 1px solid rgba(10,37,64,.08);
}
.explore-header-inner {
  min-height: 70px;
  display: flex; align-items: center; justify-content: space-between; gap: 22px;
}
.explore-brand { display: inline-flex; align-items: baseline; gap: 10px; }
.explore-brand strong {
  font-size: 15px; font-weight: 800; letter-spacing: -.035em; color: var(--navy);
}
.explore-brand strong em { color: var(--cyan); font-style: normal; }
.explore-brand span {
  padding: 3px 9px; border-radius: 999px;
  background: var(--navy); color: #fff;
  font-size: 10px; font-weight: 800;
  text-transform: uppercase; letter-spacing: .14em;
}
.explore-nav {
  display: flex; align-items: center; gap: clamp(14px, 2vw, 26px);
  font-size: 12.5px; font-weight: 700; color: #51677a;
}
.explore-nav a:hover, .explore-nav a[aria-current="page"] { color: var(--cyan); }

.explore-footer {
  margin-top: 72px; padding: 56px 0 32px;
  background: var(--navy); color: rgba(255,255,255,.72);
}
.explore-footer h4 { color: #fff; font-size: 12px; text-transform: uppercase; letter-spacing: .12em; }
.explore-footer a:hover { color: var(--cyan); }
.explore-footer-grid {
  display: grid; gap: 32px;
  grid-template-columns: 1.4fr 1fr 1fr;
}
.explore-footer-links { display: flex; flex-direction: column; gap: 9px; font-size: 13px; }
.explore-footer-base {
  margin-top: 36px; padding-top: 20px;
  border-top: 1px solid rgba(255,255,255,.12);
  display: flex; justify-content: space-between; gap: 16px;
  font-size: 11.5px;
}

/* ===========================================================================
   Public Explore — hero
   =========================================================================== */
.explore-hero {
  position: relative; overflow: hidden;
  padding: 84px 0 72px;
  background: linear-gradient(115deg, #f2faff 0%, #f9fcfe 52%, #eef9fd 100%);
  border-bottom: 1px solid var(--line);
}
.explore-hero::after {
  content: ""; position: absolute; pointer-events: none;
  width: 620px; height: 620px; right: -200px; top: -280px; border-radius: 50%;
  background: radial-gradient(circle, rgba(0,168,232,.13), rgba(0,168,232,0) 68%);
}
.explore-hero-inner { position: relative; z-index: 1; max-width: 720px; }
.explore-hero h1 { margin: 16px 0 14px; }
.explore-hero p { font-size: clamp(15px, 1.6vw, 18px); max-width: 560px; }
.explore-hero-search { margin-top: 26px; display: flex; gap: 10px; max-width: 520px; }
.explore-hero-search input {
  flex: 1; min-height: 48px; padding: 12px 16px;
  border: 1px solid var(--line-strong); border-radius: 12px;
  background: #fff; font-size: 14px; color: var(--ink);
}
.explore-hero-search input::placeholder { color: #93a5b5; }

/* ===========================================================================
   Public Explore — publication cards
   =========================================================================== */
.pub-grid {
  display: grid; gap: 22px;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
}
.pub-grid-2 { grid-template-columns: repeat(auto-fill, minmax(380px, 1fr)); }

.pub-card {
  display: flex; flex-direction: column; overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sm);
  transition: transform .2s ease, box-shadow .2s ease, border-color .2s ease;
}
.pub-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-md);
  border-color: var(--line-strong);
}
.pub-card-media {
  position: relative; aspect-ratio: 16 / 9;
  background: linear-gradient(135deg, var(--navy), var(--navy-3));
  overflow: hidden;
}
.pub-card-media img { width: 100%; height: 100%; object-fit: cover; }
.pub-card-media-fallback {
  position: absolute; inset: 0;
  display: grid; place-items: center;
  color: rgba(255,255,255,.5);
  font-size: 11px; font-weight: 800;
  text-transform: uppercase; letter-spacing: .18em;
}
.pub-card-body { display: flex; flex-direction: column; gap: 10px; padding: 18px 20px 20px; flex: 1; }
.pub-card-body h3 { margin: 0; font-size: 17px; line-height: 1.32; }
.pub-card:hover .pub-card-body h3 { color: var(--cyan-deep); }
.pub-card-excerpt {
  margin: 0; font-size: 13.5px; line-height: 1.6;
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical;
  overflow: hidden;
}
.pub-card-meta {
  margin-top: auto; padding-top: 12px;
  border-top: 1px solid var(--line);
  display: flex; align-items: center; gap: 10px;
  color: var(--muted); font-size: 11.5px; font-weight: 600;
}
.pub-card-meta .dot { width: 3px; height: 3px; border-radius: 50%; background: var(--line-strong); }

/* --- Featured ------------------------------------------------------------ */
.pub-featured {
  display: grid; gap: 0; overflow: hidden;
  grid-template-columns: 1.1fr .9fr;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
}
.pub-featured-media { position: relative; min-height: 340px; background: var(--navy); }
.pub-featured-media img { width: 100%; height: 100%; object-fit: cover; }
.pub-featured-body {
  display: flex; flex-direction: column; justify-content: center;
  gap: 16px; padding: clamp(28px, 4vw, 52px);
}
.pub-featured-body h2 { margin: 0; font-size: clamp(24px, 2.8vw, 34px); }
.pub-featured-body p { margin: 0; font-size: 15px; line-height: 1.7; }

/* --- Category tiles ------------------------------------------------------ */
.category-grid {
  display: grid; gap: 16px;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
}
.category-tile {
  display: flex; flex-direction: column; gap: 8px;
  padding: 22px 20px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  transition: border-color .2s ease, transform .2s ease, box-shadow .2s ease;
}
.category-tile:hover {
  border-color: var(--cyan);
  transform: translateY(-2px);
  box-shadow: var(--shadow-sm);
}
.category-tile strong { font-size: 15px; color: var(--navy); letter-spacing: -.02em; }
.category-tile span { font-size: 12.5px; color: var(--muted); line-height: 1.55; }
.category-tile em {
  margin-top: 4px; font-style: normal;
  font-size: 11px; font-weight: 800; color: var(--cyan-deep);
}

/* --- Travel services ----------------------------------------------------- */
.service-grid {
  display: grid; gap: 16px;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
}
.service-tile {
  display: flex; flex-direction: column; gap: 8px; padding: 22px;
  background: var(--surface); border: 1px solid var(--line);
  border-radius: var(--radius);
}
.service-tile:hover { border-color: var(--cyan); }
.service-tile strong { font-size: 15px; color: var(--navy); }
.service-tile p { margin: 0; font-size: 13px; }

/* --- Breadcrumbs --------------------------------------------------------- */
.breadcrumbs {
  display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
  font-size: 12px; font-weight: 600; color: var(--muted);
}
.breadcrumbs a:hover { color: var(--cyan-deep); }
.breadcrumbs span[aria-hidden] { color: var(--line-strong); }
```

</details>

<details>
<summary><b>Full <code>globals.css</code> — part 3: publication content and blocks (click to expand)</b></summary>

```css
/* ===========================================================================
   Publication page
   =========================================================================== */
.pub-header { padding: 40px 0 28px; }
.pub-header h1 { margin: 14px 0 12px; }
.pub-lede {
  font-size: clamp(16px, 1.8vw, 19px);
  line-height: 1.65; color: #4a5f74; max-width: 680px;
}
.pub-byline {
  margin-top: 22px; padding-top: 18px;
  border-top: 1px solid var(--line);
  display: flex; flex-wrap: wrap; align-items: center; gap: 12px;
  font-size: 12.5px; color: var(--muted); font-weight: 600;
}
.pub-cover {
  margin: 0 0 40px; overflow: hidden;
  border-radius: var(--radius-lg); background: var(--surface-2);
}
.pub-cover img { width: 100%; }
.pub-cover figcaption {
  padding: 10px 4px 0; font-size: 12px; color: var(--muted);
}

/* Reading width driven by the template definition. */
.pub-body { margin: 0 auto; }
.pub-body[data-width="narrow"]      { max-width: var(--read-narrow); }
.pub-body[data-width="standard"]    { max-width: var(--read-standard); }
.pub-body[data-width="wide"]        { max-width: var(--read-wide); }
.pub-body[data-width="extra-wide"]  { max-width: var(--read-extra-wide); }

/* --- Rows and columns ---------------------------------------------------- */
.content-row { margin-bottom: 30px; }
.content-row-columns { display: grid; gap: 26px; }
.content-row[data-columns="1"] .content-row-columns { grid-template-columns: 1fr; }
.content-row[data-columns="2"] .content-row-columns { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.content-row[data-columns="3"] .content-row-columns { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.content-column > * + * { margin-top: 18px; }

/* --- Block: heading ------------------------------------------------------ */
.block-heading { margin: 10px 0 0; scroll-margin-top: 96px; }
.block-heading-2 { font-size: clamp(22px, 2.4vw, 28px); }
.block-heading-3 { font-size: clamp(18px, 2vw, 21px); }
.block-heading-4 { font-size: 16px; }

/* --- Block: paragraph ---------------------------------------------------- */
.block-paragraph {
  margin: 0; font-size: 15.5px; line-height: 1.82; color: #41566c;
  white-space: pre-line; /* authors' line breaks are preserved */
}

/* --- Block: image and gallery -------------------------------------------- */
.block-image { margin: 0; }
.block-image img { border-radius: var(--radius); }
.block-image figcaption,
.block-gallery figcaption {
  margin-top: 9px; font-size: 12.5px; color: var(--muted); line-height: 1.5;
}
.block-gallery-grid {
  display: grid; gap: 12px;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
}
.block-gallery-grid figure { margin: 0; }
.block-gallery-grid img { border-radius: var(--radius-sm); aspect-ratio: 4/3; object-fit: cover; }

/* --- Block: steps -------------------------------------------------------- */
.block-steps { counter-reset: step; list-style: none; padding: 0; margin: 0; }
.block-steps > li {
  position: relative; padding: 0 0 22px 52px;
  border-left: 2px solid var(--line); margin-left: 15px;
}
.block-steps > li:last-child { border-left-color: transparent; padding-bottom: 0; }
.block-steps > li::before {
  counter-increment: step; content: counter(step);
  position: absolute; left: -16px; top: -2px;
  width: 30px; height: 30px; border-radius: 50%;
  display: grid; place-items: center;
  background: var(--navy); color: #fff;
  font-size: 12.5px; font-weight: 800;
}
.block-steps strong { display: block; color: var(--navy); font-size: 15px; margin-bottom: 5px; }
.block-steps p { margin: 0; font-size: 14px; line-height: 1.7; }

/* --- Block: checklist ---------------------------------------------------- */
.block-checklist { padding: 22px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); }
.block-checklist h4 { margin-bottom: 14px; }
.block-checklist ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.block-checklist li {
  display: flex; gap: 11px; align-items: flex-start;
  font-size: 14.5px; line-height: 1.6; color: var(--ink);
}
.block-checklist li::before {
  content: ""; flex: 0 0 auto; margin-top: 4px;
  width: 15px; height: 15px; border-radius: 4px;
  border: 2px solid var(--cyan);
  background:
    linear-gradient(45deg, transparent 42%, var(--cyan) 42%, var(--cyan) 58%, transparent 58%),
    linear-gradient(-45deg, transparent 42%, var(--cyan) 42%, var(--cyan) 58%, transparent 58%);
  background-size: 9px 9px; background-position: center; background-repeat: no-repeat;
}

/* --- Block: callout ------------------------------------------------------ */
.block-callout {
  display: flex; gap: 14px; padding: 18px 20px;
  border-radius: var(--radius); border: 1px solid transparent;
}
.block-callout strong { display: block; margin-bottom: 4px; font-size: 14px; }
.block-callout p { margin: 0; font-size: 14px; line-height: 1.68; }
.block-callout-info    { background: var(--cyan-soft);  border-color: #bfe9f9; }
.block-callout-info strong, .block-callout-info p { color: #075a7c; }
.block-callout-warning { background: var(--amber-soft); border-color: #fcdfa6; }
.block-callout-warning strong, .block-callout-warning p { color: #8a4a07; }
.block-callout-success { background: var(--green-soft); border-color: #bfe6d1; }
.block-callout-success strong, .block-callout-success p { color: #0e6b42; }
.block-callout-icon {
  flex: 0 0 auto; width: 22px; height: 22px; border-radius: 50%;
  display: grid; place-items: center;
  font-size: 13px; font-weight: 800; color: #fff;
}
.block-callout-info .block-callout-icon    { background: var(--cyan); }
.block-callout-warning .block-callout-icon { background: var(--orange); }
.block-callout-success .block-callout-icon { background: var(--green); }

/* --- Block: comparison --------------------------------------------------- */
.block-comparison h4 { margin-bottom: 12px; }
.block-comparison table {
  width: 100%; border-collapse: collapse;
  background: var(--surface); border: 1px solid var(--line);
  border-radius: var(--radius); overflow: hidden; font-size: 14px;
}
.block-comparison th, .block-comparison td {
  padding: 12px 14px; text-align: left; border-bottom: 1px solid var(--line);
  vertical-align: top;
}
.block-comparison thead th {
  background: var(--surface-2); color: var(--navy);
  font-size: 12px; font-weight: 800;
  text-transform: uppercase; letter-spacing: .06em;
}
.block-comparison tbody th { color: var(--navy); font-weight: 700; }
.block-comparison tbody tr:last-child td,
.block-comparison tbody tr:last-child th { border-bottom: 0; }

/* --- Block: FAQ ---------------------------------------------------------- */
.block-faq h4 { margin-bottom: 12px; }
.block-faq details {
  background: var(--surface); border: 1px solid var(--line);
  border-radius: var(--radius-sm); margin-bottom: 10px;
}
.block-faq summary {
  list-style: none; cursor: pointer;
  padding: 15px 18px; padding-right: 44px; position: relative;
  color: var(--navy); font-size: 14.5px; font-weight: 700;
}
.block-faq summary::-webkit-details-marker { display: none; }
.block-faq summary::after {
  content: "+"; position: absolute; right: 18px; top: 50%;
  transform: translateY(-50%); color: var(--cyan);
  font-size: 19px; font-weight: 700; line-height: 1;
}
.block-faq details[open] summary::after { content: "−"; }
.block-faq details > p {
  margin: 0; padding: 0 18px 16px;
  font-size: 14px; line-height: 1.72; white-space: pre-line;
}

/* --- Block: service CTA -------------------------------------------------- */
.block-service-cta {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 18px; padding: 24px 26px; border-radius: var(--radius);
  background: linear-gradient(120deg, var(--navy) 0%, var(--navy-3) 100%);
  color: #fff;
}
.block-service-cta strong { display: block; color: #fff; font-size: 17px; margin-bottom: 5px; }
.block-service-cta p { margin: 0; color: rgba(255,255,255,.76); font-size: 13.5px; max-width: 460px; }

/* --- Block: link and PDF ------------------------------------------------- */
.block-link, .block-pdf {
  display: flex; align-items: center; gap: 13px;
  padding: 15px 18px; background: var(--surface);
  border: 1px solid var(--line); border-radius: var(--radius-sm);
}
.block-link:hover, .block-pdf:hover { border-color: var(--cyan); }
.block-link strong, .block-pdf strong { color: var(--navy); font-size: 14.5px; }
.block-link span, .block-pdf span { display: block; color: var(--muted); font-size: 12.5px; }
.block-pdf-tag {
  margin-left: auto; padding: 4px 9px; border-radius: 6px;
  background: var(--danger-soft); color: var(--danger);
  font-size: 10.5px; font-weight: 800; letter-spacing: .06em;
}

/* --- Related publications + article CTA ---------------------------------- */
.pub-related { margin-top: 64px; padding-top: 40px; border-top: 1px solid var(--line); }
```

</details>

<details>
<summary><b>Full <code>globals.css</code> — part 4: Studio and responsive (click to expand)</b></summary>

```css
/* ===========================================================================
   Editorial Studio
   =========================================================================== */
.studio-shell { display: grid; grid-template-columns: 248px 1fr; min-height: 100vh; }

.studio-sidebar {
  position: sticky; top: 0; height: 100vh;
  display: flex; flex-direction: column;
  padding: 22px 16px;
  background: var(--navy); color: rgba(255,255,255,.7);
  overflow-y: auto;
}
.studio-sidebar-brand { padding: 0 8px 22px; }
.studio-sidebar-brand strong { display: block; color: #fff; font-size: 14px; font-weight: 800; letter-spacing: -.03em; }
.studio-sidebar-brand span {
  display: block; margin-top: 3px;
  color: var(--cyan); font-size: 10px; font-weight: 800;
  text-transform: uppercase; letter-spacing: .16em;
}
.studio-nav { display: flex; flex-direction: column; gap: 2px; }
.studio-nav-group {
  padding: 16px 8px 6px; font-size: 9.5px; font-weight: 800;
  text-transform: uppercase; letter-spacing: .16em; color: rgba(255,255,255,.34);
}
.studio-nav a {
  display: flex; align-items: center; gap: 10px;
  padding: 9px 11px; border-radius: 9px;
  font-size: 13px; font-weight: 600; color: rgba(255,255,255,.72);
  transition: background .16s ease, color .16s ease;
}
.studio-nav a:hover { background: rgba(255,255,255,.07); color: #fff; }
.studio-nav a[aria-current="page"] { background: var(--cyan); color: #fff; font-weight: 700; }
.studio-sidebar-foot {
  margin-top: auto; padding-top: 18px;
  border-top: 1px solid rgba(255,255,255,.12); font-size: 12px;
}
.studio-sidebar-foot strong { display: block; color: #fff; font-size: 12.5px; }
.studio-sidebar-foot span { color: rgba(255,255,255,.5); font-size: 11px; }

.studio-main { min-width: 0; background: var(--bg); }
.studio-topbar {
  position: sticky; top: 0; z-index: 30;
  display: flex; align-items: center; justify-content: space-between; gap: 18px;
  padding: 16px 28px;
  background: rgba(248,250,252,.92); backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--line);
}
.studio-topbar h1 { margin: 0; font-size: 20px; letter-spacing: -.03em; }
.studio-topbar p { margin: 2px 0 0; font-size: 12.5px; }
.studio-content { padding: 28px; }

/* --- Stat cards ---------------------------------------------------------- */
.stat-grid { display: grid; gap: 14px; grid-template-columns: repeat(auto-fit, minmax(165px, 1fr)); }
.stat-card {
  padding: 18px 20px; background: var(--surface);
  border: 1px solid var(--line); border-radius: var(--radius);
}
.stat-card dt {
  font-size: 10.5px; font-weight: 800; color: var(--muted);
  text-transform: uppercase; letter-spacing: .1em;
}
.stat-card dd {
  margin: 8px 0 0; font-size: 30px; font-weight: 800;
  color: var(--navy); letter-spacing: -.04em; line-height: 1;
}

/* --- Data tables --------------------------------------------------------- */
.data-table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
.data-table thead th {
  padding: 11px 14px; text-align: left;
  background: var(--surface-2); color: var(--muted);
  font-size: 10.5px; font-weight: 800;
  text-transform: uppercase; letter-spacing: .08em;
  border-bottom: 1px solid var(--line); white-space: nowrap;
}
.data-table tbody td { padding: 13px 14px; border-bottom: 1px solid var(--line); vertical-align: middle; }
.data-table tbody tr:hover { background: #fafcfe; }
.data-table-title { color: var(--navy); font-weight: 700; }
.data-table-title:hover { color: var(--cyan-deep); }
.data-table-actions { display: flex; gap: 6px; justify-content: flex-end; }

/* --- Forms --------------------------------------------------------------- */
.field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 16px; }
.field > label {
  font-size: 12px; font-weight: 800; color: var(--navy);
  letter-spacing: -.01em;
}
.field-hint { font-size: 11.5px; color: var(--muted); line-height: 1.5; }
.field-error { font-size: 11.5px; color: var(--danger); font-weight: 600; }
.field input[type="text"],
.field input[type="url"],
.field input[type="number"],
.field input[type="search"],
.field select,
.field textarea {
  width: 100%; padding: 10px 13px;
  border: 1px solid var(--line-strong); border-radius: var(--radius-sm);
  background: #fff; color: var(--ink); font-size: 14px; line-height: 1.5;
}
.field textarea { min-height: 96px; resize: vertical; }
.field input:disabled, .field textarea:disabled, .field select:disabled {
  background: var(--surface-2); color: var(--muted);
}
.field-row { display: grid; gap: 14px; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }
.field-counter { font-size: 11px; color: var(--muted); text-align: right; }
.field-counter[data-over="true"] { color: var(--danger); font-weight: 700; }

.filter-bar {
  display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-end;
  padding: 16px; margin-bottom: 18px;
  background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius);
}
.filter-bar .field { margin-bottom: 0; min-width: 160px; }

/* --- Editor layout ------------------------------------------------------- */
.editor-grid { display: grid; gap: 22px; grid-template-columns: minmax(0, 1fr) 330px; align-items: start; }
.editor-aside { position: sticky; top: 92px; display: flex; flex-direction: column; gap: 16px; }

.editor-row {
  padding: 14px; margin-bottom: 14px;
  background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius);
}
.editor-row-head {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding-bottom: 12px; margin-bottom: 12px; border-bottom: 1px dashed var(--line);
}
.editor-row-label {
  font-size: 10.5px; font-weight: 800; color: var(--muted);
  text-transform: uppercase; letter-spacing: .1em;
}
.editor-columns { display: grid; gap: 12px; }
.editor-columns[data-columns="1"] { grid-template-columns: 1fr; }
.editor-columns[data-columns="2"] { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.editor-columns[data-columns="3"] { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.editor-column {
  padding: 12px; min-height: 90px;
  background: var(--surface-2); border: 1px dashed var(--line-strong);
  border-radius: var(--radius-sm);
}
.editor-block {
  padding: 12px; margin-bottom: 10px;
  background: #fff; border: 1px solid var(--line); border-radius: var(--radius-sm);
}
.editor-block-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  margin-bottom: 10px;
}
.editor-block-type {
  font-size: 10.5px; font-weight: 800; color: var(--cyan-deep);
  text-transform: uppercase; letter-spacing: .1em;
}
.editor-icon-button {
  width: 28px; height: 28px; display: grid; place-items: center;
  border: 1px solid var(--line); border-radius: 7px;
  background: #fff; color: var(--muted); font-size: 13px; line-height: 1;
}
.editor-icon-button:hover:not(:disabled) { border-color: var(--cyan); color: var(--cyan-deep); }
.editor-icon-button[data-variant="danger"]:hover:not(:disabled) {
  border-color: var(--danger); color: var(--danger);
}

.block-menu { display: grid; gap: 6px; grid-template-columns: repeat(auto-fit, minmax(128px, 1fr)); }
.block-menu button {
  padding: 9px 11px; text-align: left;
  border: 1px solid var(--line); border-radius: 9px; background: #fff;
}
.block-menu button:hover { border-color: var(--cyan); background: var(--cyan-soft); }
.block-menu strong { display: block; font-size: 12.5px; color: var(--navy); }
.block-menu span { display: block; font-size: 11px; color: var(--muted); }

.publish-check { display: grid; gap: 8px; }
.publish-check li { display: flex; gap: 9px; font-size: 12.5px; line-height: 1.55; list-style: none; }
.publish-check li[data-severity="error"]   { color: var(--danger); }
.publish-check li[data-severity="warning"] { color: var(--amber); }
.publish-check li::before { content: "●"; font-size: 9px; line-height: 1.9; }

.save-indicator { font-size: 12px; font-weight: 700; color: var(--muted); }
.save-indicator[data-state="saving"] { color: var(--cyan-deep); }
.save-indicator[data-state="saved"]  { color: var(--green); }
.save-indicator[data-state="error"]  { color: var(--danger); }

/* --- Media library ------------------------------------------------------- */
.media-grid { display: grid; gap: 14px; grid-template-columns: repeat(auto-fill, minmax(165px, 1fr)); }
.media-item {
  overflow: hidden; background: var(--surface);
  border: 1px solid var(--line); border-radius: var(--radius-sm); text-align: left;
}
.media-item:hover { border-color: var(--cyan); }
.media-item img { aspect-ratio: 4/3; width: 100%; object-fit: cover; background: var(--surface-2); }
.media-item-body { padding: 9px 11px; }
.media-item-body strong {
  display: block; font-size: 11.5px; color: var(--navy);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.media-item-body span { font-size: 10.5px; color: var(--muted); }
.media-dropzone {
  padding: 32px; margin-bottom: 20px; text-align: center;
  background: var(--surface); border: 2px dashed var(--line-strong);
  border-radius: var(--radius);
}
.media-dropzone[data-dragging="true"] { border-color: var(--cyan); background: var(--cyan-soft); }

/* --- Homepage manager ---------------------------------------------------- */
.section-row {
  display: flex; align-items: center; gap: 14px;
  padding: 14px 16px; margin-bottom: 10px;
  background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius);
}
.section-row[data-enabled="false"] { opacity: .55; }
.section-row-main { flex: 1; min-width: 0; }
.section-row-main strong { display: block; font-size: 14px; color: var(--navy); }
.section-row-main span { font-size: 11.5px; color: var(--muted); }

.toggle {
  position: relative; width: 42px; height: 24px; flex: 0 0 auto;
  border: 0; border-radius: 999px; background: var(--line-strong);
  transition: background .18s ease;
}
.toggle[aria-pressed="true"] { background: var(--green); }
.toggle::after {
  content: ""; position: absolute; top: 3px; left: 3px;
  width: 18px; height: 18px; border-radius: 50%;
  background: #fff; transition: transform .18s ease;
}
.toggle[aria-pressed="true"]::after { transform: translateX(18px); }

/* ===========================================================================
   Responsive
   =========================================================================== */
@media (max-width: 1100px) {
  .editor-grid { grid-template-columns: 1fr; }
  .editor-aside { position: static; }
}

@media (max-width: 960px) {
  .pub-featured { grid-template-columns: 1fr; }
  .pub-featured-media { min-height: 240px; }
  .explore-footer-grid { grid-template-columns: 1fr 1fr; }

  .studio-shell { grid-template-columns: 1fr; }
  .studio-sidebar {
    position: static; height: auto; flex-direction: row;
    align-items: center; gap: 14px; overflow-x: auto; padding: 14px 16px;
  }
  .studio-sidebar-brand { padding: 0 10px 0 0; border-right: 1px solid rgba(255,255,255,.12); }
  .studio-nav { flex-direction: row; gap: 4px; }
  .studio-nav-group, .studio-sidebar-foot { display: none; }
}

@media (max-width: 760px) {
  .container { width: calc(100% - 32px); }
  .section { padding: 48px 0; }
  .explore-nav { display: none; }
  .explore-footer-grid { grid-template-columns: 1fr; }
  .studio-content { padding: 18px 16px; }
  .studio-topbar { padding: 14px 16px; }

  /* Multi-column rows collapse to one column on phones.
     This is why the editor only allows 1-3 columns: anything more
     would be unreadable here no matter how it is styled. */
  .content-row[data-columns="2"] .content-row-columns,
  .content-row[data-columns="3"] .content-row-columns,
  .editor-columns[data-columns="2"],
  .editor-columns[data-columns="3"] { grid-template-columns: 1fr; }

  .block-service-cta { flex-direction: column; align-items: flex-start; }
  .pub-byline { font-size: 11.5px; }
}

@media (prefers-reduced-motion: reduce) {
  * { animation-duration: .001ms !important; transition-duration: .001ms !important; }
  html { scroll-behavior: auto; }
  .pub-card:hover, .button:hover { transform: none; }
}

@media print {
  .explore-header, .explore-footer, .block-service-cta, .pub-related { display: none; }
  body { background: #fff; }
}
```

</details>

💡 **Why `data-*` attributes drive layout instead of extra class names.** `.content-row[data-columns="2"]`
means the renderer writes `<div className="content-row" data-columns={row.columns.length}>` — the
number comes straight from the data, with no mapping table from `2` to `"content-row--two-col"`.
One less thing to keep in sync.

### 6.9 — Root layout

🆕 **`apps/editorial/app/layout.tsx`**

```tsx
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "./globals.css";
import { env, exploreUrl } from "@/lib/env";
import { exploreSite } from "@/lib/site";

export const metadata: Metadata = {
  /**
   * Every relative URL in page metadata resolves against this.
   *
   * It MUST be the public Trip Bazar BD origin plus /explore, not the
   * internal Vercel deployment URL — otherwise Google indexes
   * "tripbazar-editorial.vercel.app" and splits your search ranking
   * across two domains.
   */
  metadataBase: new URL(exploreUrl("/")),

  title: {
    default: `${exploreSite.section} | ${exploreSite.name}`,
    template: `%s | ${exploreSite.name}`,
  },
  description: exploreSite.description,
  applicationName: `${exploreSite.name} ${exploreSite.section}`,

  openGraph: {
    type: "website",
    locale: "en_BD",
    siteName: exploreSite.name,
    title: exploreSite.title,
    description: exploreSite.description,
    url: exploreUrl("/"),
  },
  twitter: {
    card: "summary_large_image",
    title: exploreSite.title,
    description: exploreSite.description,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0A2540",
};

export default function EditorialRootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

💡 **Note what is *not* here: no header, no footer.** The Studio and the public pages need
completely different chrome. Putting the public header in the root layout would wrap the Studio in
it too. Instead, `app/(public)/layout.tsx` and `app/studio/layout.tsx` each add their own — see
Stage 7 and Stage 9.

🆕 **`apps/editorial/app/page.tsx`** — a placeholder so the app boots. Stage 7 replaces it.

```tsx
export default function ExploreHomePlaceholder() {
  return (
    <main className="container section">
      <p className="eyebrow">Trip Bazar BD</p>
      <h1>Explore</h1>
      <p>The editorial platform foundation is running.</p>
    </main>
  );
}
```

### 🧪 Verify Stage 6

```bash
npm install
npm run typecheck:editorial
npm run dev:editorial
```

Open **http://localhost:3001/explore** — you should see the placeholder.
Open **http://localhost:3001/** — you should get a 404. **That is correct**: `basePath` means
nothing is served at the root.

Then check the production build, which catches things `dev` does not:

```bash
npm run build:editorial
```

<details>
<summary><b>Troubleshooting Stage 6</b></summary>

| Symptom | Cause | Fix |
|---|---|---|
| 404 at `/explore` but 200 at `/` | `basePath` missing or misspelled | §6.3 |
| `Module parse failed` / `Unexpected token 'export'` | `transpilePackages` missing a package | §6.3 |
| `Error: Invalid URL` during build | `NEXT_PUBLIC_SITE_URL` unset and `metadataBase` got `undefined` | `.env` (§6.4); `lib/env.ts` falls back, so check the variable name |
| CSS not applied | `globals.css` not imported in the root layout | §6.9 |
| `cookies() was called outside a request scope` | A guard called at module top level | Call guards inside the component function body |
| Port 3001 already in use | Another dev server | `lsof -i :3001` then kill it |

</details>

### Commit

```bash
git add -A
git commit -m "feat(editorial): scaffold the Explore Next.js application"
```

---

## Stage 7 — Data access + public homepage

> **Goal:** a database-driven Explore homepage whose sections staff can reorder and switch off.

### The rule that makes this stage safe

> **Public pages read through functions that can only return published content.**

Not "should only" — *can* only. Every public query lives in `lib/queries/public.ts`, every one of
them hardcodes `status: "PUBLISHED"`, and no public page ever calls `prisma` directly. A draft
cannot leak because there is no code path that would return one.

```text
app/(public)/page.tsx
        │  calls
        ▼
lib/queries/public.ts        ← status: "PUBLISHED" is baked in here
        │  calls
        ▼
@trip-bazar/database
```

### Files touched

| | Path |
|---|---|
| 🆕 | `apps/editorial/lib/queries/public.ts` |
| 🆕 | `apps/editorial/lib/format.ts` |
| 🆕 | `apps/editorial/components/icon.tsx` |
| 🆕 | `apps/editorial/components/public/explore-header.tsx` |
| 🆕 | `apps/editorial/components/public/explore-footer.tsx` |
| 🆕 | `apps/editorial/components/public/publication-card.tsx` |
| 🆕 | `apps/editorial/components/public/featured-publication.tsx` |
| 🆕 | `apps/editorial/components/public/category-grid.tsx` |
| 🆕 | `apps/editorial/components/public/service-grid.tsx` |
| 🆕 | `apps/editorial/components/public/empty-state.tsx` |
| 🆕 | `apps/editorial/app/(public)/layout.tsx` |
| 🆕 | `apps/editorial/app/(public)/page.tsx` |
| 🗑️ | `apps/editorial/app/page.tsx` (the placeholder) |

💡 **`(public)` in parentheses is a Next.js *route group*.** It groups files under a shared layout
**without** adding a URL segment. So `app/(public)/page.tsx` is still `/explore`, not
`/explore/public`. This is how you give the public pages a header and footer that the Studio does
not inherit.

### 7.1 — Formatting helpers

🆕 **`apps/editorial/lib/format.ts`**

```ts
/**
 * Dates are formatted for a Bangladeshi audience: day first, Asia/Dhaka.
 *
 * The timezone is pinned explicitly. Without it, a server in Washington and a
 * browser in Dhaka render different dates for the same timestamp, React logs a
 * hydration mismatch, and a publication dated "1 January" flickers to
 * "31 December".
 */
const DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Dhaka",
});

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Dhaka",
});

export function formatDate(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(date.getTime()) ? "" : DATE_FORMATTER.format(date);
}

export function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(date.getTime()) ? "" : DATE_TIME_FORMATTER.format(date);
}

/** "3 min read". Falls back to nothing when readingTime was never computed. */
export function formatReadingTime(minutes: number | null | undefined): string {
  if (!minutes || minutes < 1) return "";
  return `${minutes} min read`;
}

/** ISO 8601 for <time dateTime> and structured data. */
export function toIsoDate(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Human label for a PublicationTemplate / status enum value. */
export function humaniseEnum(value: string): string {
  return value
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
```

### 7.2 — Public queries

🆕 **`apps/editorial/lib/queries/public.ts`**

```ts
import { prisma } from "@trip-bazar/database";

/**
 * Shared select shape for publication cards.
 *
 * Defined once, used by every listing query. Two benefits:
 *   1. One TypeScript type (PublicationCardData) across every component.
 *   2. No over-fetching: `content` is a potentially large JSONB blob and must
 *      never be loaded for a card that only shows a title and an excerpt.
 */
const publicationCardSelect = {
  id: true,
  title: true,
  slug: true,
  excerpt: true,
  coverImageUrl: true,
  coverImageAlt: true,
  template: true,
  readingTime: true,
  publishedAt: true,
  category: { select: { name: true, slug: true } },
} as const;

export type PublicationCardData = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  template: string;
  readingTime: number | null;
  publishedAt: Date | null;
  category: { name: string; slug: string } | null;
};

/**
 * The condition that makes something publicly visible.
 *
 * `publishedAt: { lte: new Date() }` is belt and braces: it means a row whose
 * publishedAt was set to a future date stays hidden even if its status says
 * PUBLISHED. That is the groundwork for scheduled publishing (Stage 16) with
 * no further query changes.
 *
 * It is a FUNCTION, not a module-level const. See the note below this file.
 *
 *   // WRONG — `new Date()` is frozen at the moment the module was imported:
 *   // const PUBLIC_WHERE = { status: "PUBLISHED", publishedAt: { lte: new Date() } };
 */
function publicWhere() {
  // Rebuilt per call so `new Date()` is evaluated at request time,
  // not once when the module was first imported.
  return { status: "PUBLISHED" as const, publishedAt: { lte: new Date() } };
}

// --- Homepage configuration ----------------------------------------------

export type HomepageSectionConfig = {
  key: string;
  heading: string | null;
  subheading: string | null;
  sortOrder: number;
  itemLimit: number;
};

/** Enabled sections, in the order staff chose. */
export async function getHomepageSections(): Promise<HomepageSectionConfig[]> {
  return prisma.homepageSection.findMany({
    where: { isEnabled: true },
    orderBy: { sortOrder: "asc" },
    select: {
      key: true,
      heading: true,
      subheading: true,
      sortOrder: true,
      itemLimit: true,
    },
  });
}

// --- Sections -------------------------------------------------------------

/** The single Featured publication, or null. */
export async function getFeaturedPublication(): Promise<PublicationCardData | null> {
  const placement = await prisma.editorialPlacement.findFirst({
    where: {
      slot: "FEATURED",
      publication: publicWhere(),
    },
    orderBy: { updatedAt: "desc" },
    select: { publication: { select: publicationCardSelect } },
  });

  return placement?.publication ?? null;
}

/** Editor's Picks, in the order staff arranged them. */
export async function getEditorPicks(
  limit: number,
): Promise<PublicationCardData[]> {
  const placements = await prisma.editorialPlacement.findMany({
    where: {
      slot: "EDITOR_PICK",
      publication: publicWhere(),
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    take: limit,
    select: { publication: { select: publicationCardSelect } },
  });

  return placements.map((placement) => placement.publication);
}

/**
 * Most recently published.
 *
 * `excludeIds` keeps the Featured publication from also appearing in Latest,
 * which otherwise makes the homepage look like a bug.
 */
export async function getLatestPublications(
  limit: number,
  excludeIds: string[] = [],
): Promise<PublicationCardData[]> {
  return prisma.publication.findMany({
    where: {
      ...publicWhere(),
      ...(excludeIds.length > 0 ? { id: { notIn: excludeIds } } : {}),
    },
    orderBy: { publishedAt: "desc" },
    take: limit,
    select: publicationCardSelect,
  });
}

export type CategoryWithCount = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  publicationCount: number;
};

/** Active categories with a count of their published publications. */
export async function getActiveCategories(
  limit = 12,
): Promise<CategoryWithCount[]> {
  const categories = await prisma.publicationCategory.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    take: limit,
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      _count: { select: { publications: { where: publicWhere() } } },
    },
  });

  return categories.map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    publicationCount: category._count.publications,
  }));
}

// --- Single publication ---------------------------------------------------

/** Full publication by slug, including `content`. Null when not public. */
export async function getPublicationBySlug(slug: string) {
  return prisma.publication.findFirst({
    where: { slug, ...publicWhere() },
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      coverImageUrl: true,
      coverImageAlt: true,
      template: true,
      content: true,
      seoTitle: true,
      seoDescription: true,
      readingTime: true,
      publishedAt: true,
      firstPublishedAt: true,
      updatedAt: true,
      category: { select: { id: true, name: true, slug: true } },
      author: { select: { fullName: true } },
    },
  });
}

/**
 * Related publications: same category first, newest first.
 * Falls back to any recent publication when the category is thin,
 * so the section is never half-empty.
 */
export async function getRelatedPublications(input: {
  publicationId: string;
  categoryId: string | null;
  limit?: number;
}): Promise<PublicationCardData[]> {
  const limit = input.limit ?? 3;

  const sameCategory = input.categoryId
    ? await prisma.publication.findMany({
        where: {
          ...publicWhere(),
          categoryId: input.categoryId,
          id: { not: input.publicationId },
        },
        orderBy: { publishedAt: "desc" },
        take: limit,
        select: publicationCardSelect,
      })
    : [];

  if (sameCategory.length >= limit) {
    return sameCategory;
  }

  const excludeIds = [input.publicationId, ...sameCategory.map((p) => p.id)];

  const filler = await prisma.publication.findMany({
    where: { ...publicWhere(), id: { notIn: excludeIds } },
    orderBy: { publishedAt: "desc" },
    take: limit - sameCategory.length,
    select: publicationCardSelect,
  });

  return [...sameCategory, ...filler];
}

// --- Category pages -------------------------------------------------------

export async function getCategoryBySlug(slug: string) {
  return prisma.publicationCategory.findFirst({
    where: { slug, isActive: true },
    select: { id: true, name: true, slug: true, description: true },
  });
}

export async function getPublicationsByCategory(input: {
  categoryId: string;
  page: number;
  pageSize: number;
}) {
  const [items, total] = await Promise.all([
    prisma.publication.findMany({
      where: { ...publicWhere(), categoryId: input.categoryId },
      orderBy: { publishedAt: "desc" },
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
      select: publicationCardSelect,
    }),
    prisma.publication.count({
      where: { ...publicWhere(), categoryId: input.categoryId },
    }),
  ]);

  return { items, total };
}

// --- Sitemap --------------------------------------------------------------

export async function getAllPublicSlugs() {
  return prisma.publication.findMany({
    where: publicWhere(),
    orderBy: { publishedAt: "desc" },
    select: { slug: true, updatedAt: true, publishedAt: true },
  });
}

export async function getAllActiveCategorySlugs() {
  return prisma.publicationCategory.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { slug: true, updatedAt: true },
  });
}
```

<details>
<summary><b>Why <code>publicWhere()</code> is a function, not a module-level constant</b></summary>

A module-level `const` containing `new Date()` is evaluated **once**, when the module is first
imported. On a long-running server that is the moment the process booted. Two weeks later it is
still filtering against a fortnight-old timestamp, and a publication scheduled for yesterday is
invisible until the next deploy.

Calling `publicWhere()` evaluates `new Date()` per request. The cost is one object allocation. The
wrong version is kept as a commented-out line directly above it, because this is a mistake people
make repeatedly and seeing it named is worth two lines of comment.

</details>

💡 **`_count: { select: { publications: { where: ... } } }`** is a filtered relation count — one
SQL query with a `LEFT JOIN ... GROUP BY`, not one query per category. With twelve categories that
is the difference between 1 and 13 round trips to Neon.

### 7.3 — Icons

🆕 **`apps/editorial/components/icon.tsx`**

```tsx
/**
 * Inline SVG icons. No icon library.
 *
 * Why: every icon package ships hundreds of paths and a runtime. Explore needs
 * about ten icons. Inlining them is roughly 2 KB, renders on the server with no
 * hydration, and cannot break on a dependency bump.
 */

export type IconName =
  | "arrow-right"
  | "arrow-up-right"
  | "search"
  | "clock"
  | "calendar"
  | "plane"
  | "train"
  | "rail"
  | "medical"
  | "globe"
  | "hotel"
  | "document"
  | "external";

const PATHS: Record<IconName, string> = {
  "arrow-right": "M5 12h14M13 6l6 6-6 6",
  "arrow-up-right": "M7 17 17 7M8 7h9v9",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2",
  calendar: "M7 3v4M17 3v4M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z",
  plane: "M10 20l2-5 7 3-1-5 4-4-5 1-3-7-2 6-6 1 3 3-2 5 3-2Z",
  train: "M8 19l-2 2M16 19l2 2M6 15h12M7 4h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z",
  rail: "M4 18h16M4 6h16M8 6v12M16 6v12",
  medical: "M12 7v10M7 12h10M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z",
  hotel: "M3 20h18M5 20V8l7-4 7 4v12M10 20v-5h4v5",
  document: "M14 3v5h5M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V8l-4-5Z",
  external: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h5",
};

export function Icon({
  name,
  size = 16,
  strokeWidth = 1.8,
}: {
  name: IconName;
  size?: number;
  strokeWidth?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
```

💡 **`aria-hidden="true"` on every icon.** An icon next to the text "Read guide" tells a screen
reader nothing new; announcing it produces "image, arrow right, link, Read guide". Decorative
graphics are hidden; meaning lives in the text.

### 7.4 — Header and footer

🆕 **`apps/editorial/components/public/explore-header.tsx`**

```tsx
import Link from "next/link";

import { Icon } from "@/components/icon";
import { mainSiteUrl } from "@/lib/env";
import { exploreNavLinks, exploreSite } from "@/lib/site";

/**
 * A server component. It holds no state, so there is no reason to ship it
 * to the browser — "use client" here would cost kilobytes for nothing.
 *
 * Active-link highlighting is deliberately omitted: it needs usePathname(),
 * which would make this a client component. The category pages set their own
 * aria-current where it matters.
 */
export function ExploreHeader() {
  return (
    <header className="explore-header">
      <div className="container explore-header-inner">
        <Link href="/" className="explore-brand" aria-label="Trip Bazar BD Explore home">
          <strong>
            TRIP BAZAR <em>BD</em>
          </strong>
          <span>{exploreSite.section}</span>
        </Link>

        <nav className="explore-nav" aria-label="Explore navigation">
          {exploreNavLinks.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="cluster">
          {/*
            An <a>, not a <Link>: the main website is a different Next.js
            application. <Link> would attempt a client-side route transition
            to a page this app does not have.
          */}
          <a className="text-link" href={mainSiteUrl("/")}>
            Main website
            <Icon name="arrow-up-right" size={14} />
          </a>

          <a
            className="button button-dark button-small"
            href={`https://wa.me/${exploreSite.whatsapp}`}
            target="_blank"
            rel="noreferrer"
          >
            Talk to us
          </a>
        </div>
      </div>
    </header>
  );
}
```

🆕 **`apps/editorial/components/public/explore-footer.tsx`**

```tsx
import Link from "next/link";

import { mainSiteUrl } from "@/lib/env";
import { exploreSite, travelServices } from "@/lib/site";

export function ExploreFooter({
  categories = [],
}: {
  categories?: ReadonlyArray<{ name: string; slug: string }>;
}) {
  return (
    <footer className="explore-footer">
      <div className="container">
        <div className="explore-footer-grid">
          <div>
            <h4>Trip Bazar BD Explore</h4>
            <p style={{ marginTop: 12, fontSize: 13, lineHeight: 1.7 }}>
              {exploreSite.description}
            </p>
            <a
              className="text-link"
              style={{ marginTop: 14, color: "var(--cyan)" }}
              href={`tel:${exploreSite.phone}`}
            >
              {exploreSite.phoneDisplay}
            </a>
          </div>

          <div>
            <h4>Topics</h4>
            <div className="explore-footer-links" style={{ marginTop: 14 }}>
              {categories.length > 0 ? (
                categories.map((category) => (
                  <Link key={category.slug} href={`/category/${category.slug}`}>
                    {category.name}
                  </Link>
                ))
              ) : (
                <span style={{ fontSize: 13 }}>Topics are being prepared.</span>
              )}
            </div>
          </div>

          <div>
            <h4>Services</h4>
            <div className="explore-footer-links" style={{ marginTop: 14 }}>
              {travelServices.slice(0, 5).map((service) => (
                <a key={service.id} href={service.href}>
                  {service.title}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="explore-footer-base">
          <span>
            © {new Date().getFullYear()} {exploreSite.name}. All rights reserved.
          </span>
          <span className="cluster" style={{ gap: 16 }}>
            <a href={mainSiteUrl("/privacy")}>Privacy</a>
            <a href={mainSiteUrl("/terms")}>Terms</a>
            <a href={mainSiteUrl("/contact")}>Contact</a>
          </span>
        </div>
      </div>
    </footer>
  );
}
```

### 7.5 — Publication card

🆕 **`apps/editorial/components/public/publication-card.tsx`**

```tsx
import Image from "next/image";
import Link from "next/link";

import { formatDate, formatReadingTime, toIsoDate } from "@/lib/format";
import type { PublicationCardData } from "@/lib/queries/public";

export function PublicationCard({
  publication,
  priority = false,
}: {
  publication: PublicationCardData;
  /** Set on the first card above the fold so LCP is not delayed. */
  priority?: boolean;
}) {
  const readingTime = formatReadingTime(publication.readingTime);
  const publishedLabel = formatDate(publication.publishedAt);

  return (
    <article className="pub-card">
      <Link href={`/publication/${publication.slug}`} aria-label={publication.title}>
        <div className="pub-card-media">
          {publication.coverImageUrl ? (
            <Image
              src={publication.coverImageUrl}
              alt={publication.coverImageAlt ?? ""}
              fill
              sizes="(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 33vw"
              style={{ objectFit: "cover" }}
              priority={priority}
            />
          ) : (
            <span className="pub-card-media-fallback">
              {publication.category?.name ?? "Explore"}
            </span>
          )}
        </div>
      </Link>

      <div className="pub-card-body">
        {publication.category ? (
          <Link href={`/category/${publication.category.slug}`}>
            <span className="badge badge-category">{publication.category.name}</span>
          </Link>
        ) : null}

        <h3>
          <Link href={`/publication/${publication.slug}`}>{publication.title}</Link>
        </h3>

        {publication.excerpt ? (
          <p className="pub-card-excerpt">{publication.excerpt}</p>
        ) : null}

        <div className="pub-card-meta">
          {publishedLabel ? (
            <time dateTime={toIsoDate(publication.publishedAt)}>{publishedLabel}</time>
          ) : null}
          {publishedLabel && readingTime ? <span className="dot" /> : null}
          {readingTime ? <span>{readingTime}</span> : null}
        </div>
      </div>
    </article>
  );
}
```

💡 **`alt={publication.coverImageAlt ?? ""}`.** An empty `alt` is the correct markup for a
*decorative* image — screen readers skip it. Omitting `alt` entirely makes them read the filename
aloud ("v-i-s-a-guide-dot-w-e-b-p"). Since the card's heading already names the publication, an
empty string is right when staff left the alt text blank.

💡 **Why the card contains two separate `<Link>`s to the same URL rather than one wrapper.** A
single link wrapping everything would swallow the category badge link — you cannot nest an `<a>`
inside an `<a>`, and browsers silently restructure the DOM when you try. Two sibling links keep the
markup valid and the category clickable.

### 7.6 — Featured, categories, services, empty state

🆕 **`apps/editorial/components/public/featured-publication.tsx`**

```tsx
import Image from "next/image";
import Link from "next/link";

import { Icon } from "@/components/icon";
import { formatDate, formatReadingTime, toIsoDate } from "@/lib/format";
import type { PublicationCardData } from "@/lib/queries/public";

export function FeaturedPublication({
  publication,
}: {
  publication: PublicationCardData;
}) {
  return (
    <article className="pub-featured">
      <div className="pub-featured-media">
        {publication.coverImageUrl ? (
          <Image
            src={publication.coverImageUrl}
            alt={publication.coverImageAlt ?? ""}
            fill
            sizes="(max-width: 960px) 100vw, 55vw"
            style={{ objectFit: "cover" }}
            priority
          />
        ) : null}
      </div>

      <div className="pub-featured-body">
        <div className="cluster">
          {publication.category ? (
            <span className="badge badge-category">{publication.category.name}</span>
          ) : null}
          {publication.publishedAt ? (
            <time
              dateTime={toIsoDate(publication.publishedAt)}
              style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600 }}
            >
              {formatDate(publication.publishedAt)}
            </time>
          ) : null}
        </div>

        <h2>
          <Link href={`/publication/${publication.slug}`}>{publication.title}</Link>
        </h2>

        {publication.excerpt ? <p>{publication.excerpt}</p> : null}

        <div className="cluster" style={{ marginTop: 6 }}>
          <Link className="button button-dark" href={`/publication/${publication.slug}`}>
            Read the guide
            <Icon name="arrow-right" size={15} />
          </Link>
          {publication.readingTime ? (
            <span style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600 }}>
              {formatReadingTime(publication.readingTime)}
            </span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
```

🆕 **`apps/editorial/components/public/category-grid.tsx`**

```tsx
import Link from "next/link";

import type { CategoryWithCount } from "@/lib/queries/public";

export function CategoryGrid({
  categories,
}: {
  categories: readonly CategoryWithCount[];
}) {
  return (
    <div className="category-grid">
      {categories.map((category) => (
        <Link
          key={category.id}
          href={`/category/${category.slug}`}
          className="category-tile"
        >
          <strong>{category.name}</strong>
          {category.description ? <span>{category.description}</span> : null}
          <em>
            {category.publicationCount}{" "}
            {category.publicationCount === 1 ? "publication" : "publications"}
          </em>
        </Link>
      ))}
    </div>
  );
}
```

🆕 **`apps/editorial/components/public/service-grid.tsx`**

```tsx
import { Icon, type IconName } from "@/components/icon";
import { travelServices } from "@/lib/site";

export function ServiceGrid() {
  return (
    <div className="service-grid">
      {travelServices.map((service) => (
        <a key={service.id} href={service.href} className="service-tile">
          <span style={{ color: "var(--cyan)" }}>
            <Icon name={service.icon as IconName} size={22} />
          </span>
          <strong>{service.title}</strong>
          <p>{service.description}</p>
          <span className="text-link" style={{ marginTop: 6 }}>
            Open service
            <Icon name="arrow-up-right" size={13} />
          </span>
        </a>
      ))}
    </div>
  );
}
```

🆕 **`apps/editorial/components/public/empty-state.tsx`**

```tsx
import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
```

💡 **Empty states are a feature, not a fallback.** On launch day there will be zero publications.
A homepage that renders a bare heading and nothing else looks broken; one that says "The first
guides are being prepared" looks intentional. Write the empty state at the same time as the
populated one, every time.

### 7.7 — The public layout

🆕 **`apps/editorial/app/(public)/layout.tsx`**

```tsx
import type { ReactNode } from "react";

import { ExploreFooter } from "@/components/public/explore-footer";
import { ExploreHeader } from "@/components/public/explore-header";
import { getActiveCategories } from "@/lib/queries/public";

/**
 * Wraps every public Explore page. The Studio is outside this route group,
 * so it does not inherit the header or footer.
 */
export default async function PublicLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  // The footer lists topics, so the layout needs categories.
  // This query runs once per request for every public page.
  const categories = await getActiveCategories(8);

  return (
    <>
      <ExploreHeader />
      <main>{children}</main>
      <ExploreFooter
        categories={categories.map((category) => ({
          name: category.name,
          slug: category.slug,
        }))}
      />
    </>
  );
}
```

### 7.8 — The homepage

🗑️ Delete `apps/editorial/app/page.tsx` (the placeholder) — it would conflict with
`app/(public)/page.tsx`, since both resolve to `/explore`.

```bash
rm apps/editorial/app/page.tsx
```

🆕 **`apps/editorial/app/(public)/page.tsx`**

```tsx
import Link from "next/link";

import { Icon } from "@/components/icon";
import { CategoryGrid } from "@/components/public/category-grid";
import { EmptyState } from "@/components/public/empty-state";
import { FeaturedPublication } from "@/components/public/featured-publication";
import { PublicationCard } from "@/components/public/publication-card";
import { ServiceGrid } from "@/components/public/service-grid";
import {
  getActiveCategories,
  getEditorPicks,
  getFeaturedPublication,
  getHomepageSections,
  getLatestPublications,
  type HomepageSectionConfig,
} from "@/lib/queries/public";
import { exploreSite } from "@/lib/site";

/**
 * Revalidate every five minutes.
 *
 * The homepage is read constantly and changes rarely, so serving a cached
 * render is right. Publishing calls revalidatePath("/") (Stage 10), so a new
 * publication appears immediately rather than after the window elapses —
 * the 300 seconds is only a safety net for changes made outside the Studio.
 */
export const revalidate = 300;

function sectionHeading(
  sections: HomepageSectionConfig[],
  key: string,
  fallback: string,
): string {
  return sections.find((s) => s.key === key)?.heading?.trim() || fallback;
}

function sectionLimit(
  sections: HomepageSectionConfig[],
  key: string,
  fallback: number,
): number {
  return sections.find((s) => s.key === key)?.itemLimit ?? fallback;
}

export default async function ExploreHomePage() {
  // 1. Which sections are on, and in what order?
  const sections = await getHomepageSections();
  const enabled = new Set(sections.map((section) => section.key));

  // 2. Fetch only what the enabled sections need, all in parallel.
  const [featured, categories, editorPicks] = await Promise.all([
    enabled.has("FEATURED") ? getFeaturedPublication() : Promise.resolve(null),
    enabled.has("CATEGORIES")
      ? getActiveCategories(sectionLimit(sections, "CATEGORIES", 8))
      : Promise.resolve([]),
    enabled.has("EDITOR_PICKS")
      ? getEditorPicks(sectionLimit(sections, "EDITOR_PICKS", 4))
      : Promise.resolve([]),
  ]);

  // 3. Latest depends on `featured`, so it runs after the batch above.
  const latest = enabled.has("LATEST")
    ? await getLatestPublications(
        sectionLimit(sections, "LATEST", 6),
        featured ? [featured.id] : [],
      )
    : [];

  const hasAnyContent =
    Boolean(featured) || latest.length > 0 || editorPicks.length > 0;

  // 4. Render in the order staff configured.
  const renderers: Record<string, () => React.ReactNode> = {
    FEATURED: () =>
      featured ? (
        <section className="section-tight" key="FEATURED">
          <div className="container">
            <p className="eyebrow">{sectionHeading(sections, "FEATURED", "Featured")}</p>
            <div style={{ marginTop: 18 }}>
              <FeaturedPublication publication={featured} />
            </div>
          </div>
        </section>
      ) : null,

    CATEGORIES: () =>
      categories.length > 0 ? (
        <section className="section" key="CATEGORIES">
          <div className="container">
            <div className="section-head">
              <div>
                <p className="eyebrow">Topics</p>
                <h2>{sectionHeading(sections, "CATEGORIES", "Explore by topic")}</h2>
              </div>
            </div>
            <CategoryGrid categories={categories} />
          </div>
        </section>
      ) : null,

    LATEST: () =>
      latest.length > 0 ? (
        <section className="section" key="LATEST">
          <div className="container">
            <div className="section-head">
              <div>
                <p className="eyebrow">Recently published</p>
                <h2>{sectionHeading(sections, "LATEST", "Latest publications")}</h2>
              </div>
              <Link className="text-link" href="/search">
                Browse everything
                <Icon name="arrow-right" size={14} />
              </Link>
            </div>
            <div className="pub-grid">
              {latest.map((publication, index) => (
                <PublicationCard
                  key={publication.id}
                  publication={publication}
                  priority={index === 0 && !featured}
                />
              ))}
            </div>
          </div>
        </section>
      ) : null,

    EDITOR_PICKS: () =>
      editorPicks.length > 0 ? (
        <section className="section" key="EDITOR_PICKS">
          <div className="container">
            <div className="section-head">
              <div>
                <p className="eyebrow">Chosen by our team</p>
                <h2>{sectionHeading(sections, "EDITOR_PICKS", "Editor's Picks")}</h2>
              </div>
            </div>
            <div className="pub-grid pub-grid-2">
              {editorPicks.map((publication) => (
                <PublicationCard key={publication.id} publication={publication} />
              ))}
            </div>
          </div>
        </section>
      ) : null,

    SERVICES: () => (
      <section className="section" key="SERVICES">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">How we help</p>
              <h2>{sectionHeading(sections, "SERVICES", "Travel services")}</h2>
              <p>
                Reading is the first step. When you are ready, the team can check
                live availability and prepare a quotation.
              </p>
            </div>
          </div>
          <ServiceGrid />
        </div>
      </section>
    ),
  };

  return (
    <>
      <section className="explore-hero">
        <div className="container explore-hero-inner">
          <p className="eyebrow">{exploreSite.name} · Explore</p>
          <h1>{exploreSite.tagline}</h1>
          <p>{exploreSite.description}</p>

          {/*
            A plain GET form. No JavaScript, no client component, no state.
            It submits to /explore/search?q=... and works before hydration —
            which matters on a slow Bangladeshi mobile connection.
          */}
          <form className="explore-hero-search" action="/explore/search" method="get">
            <label className="visually-hidden" htmlFor="explore-search">
              Search Explore
            </label>
            <input
              id="explore-search"
              type="search"
              name="q"
              placeholder="Search guides, visas, train routes…"
            />
            <button type="submit" className="button button-cyan">
              <Icon name="search" size={15} />
              Search
            </button>
          </form>
        </div>
      </section>

      {!hasAnyContent ? (
        <section className="section">
          <div className="container">
            <EmptyState
              title="The first guides are on their way"
              description="Our team is preparing practical travel guides, visa checklists and route comparisons. In the meantime, you can reach us directly on WhatsApp."
              action={
                <a
                  className="button button-dark"
                  href={`https://wa.me/${exploreSite.whatsapp}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Talk to us
                </a>
              }
            />
          </div>
        </section>
      ) : null}

      {sections.map((section) => renderers[section.key]?.() ?? null)}
    </>
  );
}
```

<details>
<summary><b>Why a <code>renderers</code> map instead of a chain of <code>if</code> statements</b></summary>

The homepage order comes from the database. With `if` statements the JSX order would be fixed in
code and the `sortOrder` column would do nothing. Mapping over `sections` and looking up a renderer
makes the **database the source of truth for order**, which is precisely what §12 of your plan asks
for.

`renderers[section.key]?.() ?? null` also handles the case where a row holds a key your code does
not know about — after a rollback, say. It renders nothing instead of crashing.

</details>

💡 **Why `Promise.all` for three queries, then a separate `await` for Latest.**
Those three are independent, so running them together makes the page wait once instead of three
times. `getLatestPublications` needs `featured.id` to exclude it, so it genuinely must wait. Be
deliberate about which awaits are sequential — an accidental serial chain of six queries turns a
120 ms page into a 700 ms page.

### 🧪 Verify Stage 7

```bash
npm run typecheck:editorial
npm run dev:editorial
```

Open **http://localhost:3001/explore**. With an empty database you should see the hero, the
categories grid (four seeded categories), the services grid, and the "first guides are on their
way" empty state.

Create a test publication to see the full page:

```bash
npx tsx -e "
import { prisma } from './packages/database/src/client';

const staff = await prisma.staff.findFirst({ where: { status: 'ACTIVE' } });
if (!staff) throw new Error('Create an active staff account first (scripts/create-super-admin.ts)');

const category = await prisma.publicationCategory.findUnique({ where: { slug: 'visa' } });

await prisma.publication.create({
  data: {
    title: 'Indian Medical Visa: everything you need to prepare',
    slug: 'indian-medical-visa-preparation',
    excerpt: 'Hospital invitation, IVAC appointment and the documents to carry. A practical checklist for patients and attendants travelling from Bangladesh.',
    template: 'TRAVEL_GUIDE',
    status: 'PUBLISHED',
    publishedAt: new Date(),
    firstPublishedAt: new Date(),
    readingTime: 4,
    authorId: staff.id,
    categoryId: category?.id ?? null,
    content: {
      version: 1,
      rows: [{ id: 'r1', columns: [{ id: 'c1', blocks: [
        { id: 'b1', type: 'heading', level: 2, text: 'Documents to prepare' },
        { id: 'b2', type: 'checklist', title: 'Before your IVAC appointment', items: [
          'Passport valid for at least six months',
          'Recent passport-size photographs',
          'Hospital invitation letter',
          'Previous medical documents, if any',
        ]},
        { id: 'b3', type: 'callout', tone: 'warning', title: 'Approval is never guaranteed', text: 'The relevant authority makes the final decision on every visa application.' },
      ]}]},
      ],
    },
  },
});

console.log('Test publication created.');
await prisma.\$disconnect();
"
```

Reload. You should now see it in Latest publications. Then mark it Featured:

```bash
npx tsx -e "
import { prisma } from './packages/database/src/client';
const pub = await prisma.publication.findUnique({ where: { slug: 'indian-medical-visa-preparation' } });
await prisma.editorialPlacement.create({ data: { slot: 'FEATURED', publicationId: pub.id } });
console.log('Featured.');
await prisma.\$disconnect();
"
```

And confirm the section controls work:

```bash
# Disable Editor's Picks; the section should vanish from the homepage.
npx tsx -e "
import { prisma } from './packages/database/src/client';
await prisma.homepageSection.update({ where: { key: 'EDITOR_PICKS' }, data: { isEnabled: false } });
await prisma.\$disconnect();
"
```

### Commit

```bash
git add -A
git commit -m "feat(explore): add public data layer and database-driven homepage"
```

---

## Stage 8 — Renderer, publication page, category page

> **Goal:** turn validated JSON into React components — never into HTML strings.

### The security rule for this stage

> **The renderer never executes content from the database. It `switch`es over a validated
> `type` and returns a known component.**

There is no `dangerouslySetInnerHTML` anywhere in this stage, and there never should be. A
compromised or careless staff account can put text in the database; it cannot put *behaviour*
there, because the only thing the renderer does with text is pass it to React as a child, and React
escapes it.

```text
JSONB column
     │
     ▼  parseContentDocument()  ← Zod. Unknown shapes become an empty document.
ContentDocument
     │
     ▼  <BlockRenderer>         ← switch over block.type
React elements                  ← no HTML strings, ever
```

### Files touched

| | Path |
|---|---|
| 🆕 | `apps/editorial/components/render/block-renderer.tsx` |
| 🆕 | `apps/editorial/components/render/blocks/text-blocks.tsx` |
| 🆕 | `apps/editorial/components/render/blocks/media-blocks.tsx` |
| 🆕 | `apps/editorial/components/render/blocks/structure-blocks.tsx` |
| 🆕 | `apps/editorial/components/render/blocks/action-blocks.tsx` |
| 🆕 | `apps/editorial/components/render/content-document.tsx` |
| 🆕 | `apps/editorial/components/public/publication-article.tsx` |
| 🆕 | `apps/editorial/app/(public)/publication/[slug]/page.tsx` |
| 🆕 | `apps/editorial/app/(public)/category/[slug]/page.tsx` |

### 8.1 — Text blocks

🆕 **`apps/editorial/components/render/blocks/text-blocks.tsx`**

```tsx
import type {
  CalloutBlock,
  HeadingBlock,
  ParagraphBlock,
} from "@trip-bazar/editorial-core";

/**
 * Headings render as h2/h3/h4 according to `level`.
 *
 * The publication title is the page's only h1. Letting content start at h1
 * would produce two h1 elements, which breaks the document outline that
 * screen readers and search engines rely on — hence `level: 2 | 3 | 4`
 * in the schema rather than `1 | 2 | 3`.
 */
export function HeadingBlockView({ block }: { block: HeadingBlock }) {
  const Tag = `h${block.level}` as "h2" | "h3" | "h4";

  return (
    <Tag className={`block-heading block-heading-${block.level}`} id={headingAnchor(block)}>
      {block.text}
    </Tag>
  );
}

/** A stable anchor so a heading can be deep-linked. */
function headingAnchor(block: HeadingBlock): string {
  return `h-${block.id}`;
}

export function ParagraphBlockView({ block }: { block: ParagraphBlock }) {
  // CSS sets `white-space: pre-line`, so authors' line breaks survive
  // without us ever parsing or injecting markup.
  return <p className="block-paragraph">{block.text}</p>;
}

const CALLOUT_SYMBOLS: Record<CalloutBlock["tone"], string> = {
  info: "i",
  warning: "!",
  success: "✓",
};

const CALLOUT_LABELS: Record<CalloutBlock["tone"], string> = {
  info: "Information",
  warning: "Important",
  success: "Good to know",
};

export function CalloutBlockView({ block }: { block: CalloutBlock }) {
  return (
    <aside className={`block-callout block-callout-${block.tone}`} role="note">
      <span className="block-callout-icon" aria-hidden="true">
        {CALLOUT_SYMBOLS[block.tone]}
      </span>
      <div>
        <strong>{block.title ?? CALLOUT_LABELS[block.tone]}</strong>
        <p>{block.text}</p>
      </div>
    </aside>
  );
}
```

### 8.2 — Media blocks

🆕 **`apps/editorial/components/render/blocks/media-blocks.tsx`**

```tsx
import Image from "next/image";

import type { GalleryBlock, ImageBlock } from "@trip-bazar/editorial-core";

export function ImageBlockView({ block }: { block: ImageBlock }) {
  const hasIntrinsicSize = Boolean(block.width && block.height);

  return (
    <figure className="block-image">
      {hasIntrinsicSize ? (
        <Image
          src={block.url}
          alt={block.alt}
          width={block.width as number}
          height={block.height as number}
          sizes="(max-width: 760px) 100vw, 760px"
        />
      ) : (
        /*
          No stored dimensions, so we cannot avoid layout shift with
          width/height. A fixed aspect-ratio wrapper plus `fill` is the
          next best thing: the space is reserved before the image loads.
        */
        <span
          style={{
            position: "relative",
            display: "block",
            width: "100%",
            aspectRatio: "16 / 9",
            borderRadius: "var(--radius)",
            overflow: "hidden",
            background: "var(--surface-2)",
          }}
        >
          <Image
            src={block.url}
            alt={block.alt}
            fill
            sizes="(max-width: 760px) 100vw, 760px"
            style={{ objectFit: "cover" }}
          />
        </span>
      )}

      {block.caption ? <figcaption>{block.caption}</figcaption> : null}
    </figure>
  );
}

export function GalleryBlockView({ block }: { block: GalleryBlock }) {
  return (
    <section className="block-gallery" aria-label={block.title ?? "Image gallery"}>
      {block.title ? <h4>{block.title}</h4> : null}

      <div className="block-gallery-grid">
        {block.items.map((item, index) => (
          <figure key={`${block.id}-${index}`}>
            <span
              style={{
                position: "relative",
                display: "block",
                width: "100%",
                aspectRatio: "4 / 3",
                borderRadius: "var(--radius-sm)",
                overflow: "hidden",
                background: "var(--surface-2)",
              }}
            >
              <Image
                src={item.url}
                alt={item.alt}
                fill
                sizes="(max-width: 760px) 50vw, 240px"
                style={{ objectFit: "cover" }}
              />
            </span>
            {item.caption ? <figcaption>{item.caption}</figcaption> : null}
          </figure>
        ))}
      </div>
    </section>
  );
}
```

💡 **Why `next/image` and not `<img>`.** Next.js serves AVIF/WebP, resizes to the device width,
and lazy-loads below the fold. On a 3G connection in Dhaka that is the difference between a
2.4 MB hero photo and a 90 KB one. The price is the `remotePatterns` configuration in
`next.config.ts` (§6.3) — if an image 404s silently, that allowlist is the first thing to check.

### 8.3 — Structure blocks

🆕 **`apps/editorial/components/render/blocks/structure-blocks.tsx`**

```tsx
import type {
  ChecklistBlock,
  ComparisonBlock,
  FaqBlock,
  StepsBlock,
} from "@trip-bazar/editorial-core";

export function StepsBlockView({ block }: { block: StepsBlock }) {
  return (
    <section aria-label={block.title ?? "Steps"}>
      {block.title ? <h4>{block.title}</h4> : null}

      {/* <ol>, not <ul>: the order is the information. */}
      <ol className="block-steps">
        {block.items.map((item, index) => (
          <li key={`${block.id}-${index}`}>
            <strong>{item.title}</strong>
            {item.text ? <p>{item.text}</p> : null}
          </li>
        ))}
      </ol>
    </section>
  );
}

export function ChecklistBlockView({ block }: { block: ChecklistBlock }) {
  return (
    <section className="block-checklist" aria-label={block.title ?? "Checklist"}>
      {block.title ? <h4>{block.title}</h4> : null}
      <ul>
        {block.items.map((item, index) => (
          <li key={`${block.id}-${index}`}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

export function ComparisonBlockView({ block }: { block: ComparisonBlock }) {
  return (
    <section className="block-comparison" aria-label={block.title ?? "Comparison"}>
      {block.title ? <h4>{block.title}</h4> : null}

      {/*
        The wrapper scrolls horizontally instead of letting the table
        force the whole page wide on a phone. A five-column comparison
        cannot shrink to 360px and stay readable, so it scrolls — and
        only the table does.
      */}
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {block.headers.map((header, index) => (
                <th key={`${block.id}-h-${index}`} scope="col">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, rowIndex) => (
              <tr key={`${block.id}-r-${rowIndex}`}>
                {row.map((cell, cellIndex) =>
                  /*
                    The first cell of each row labels that row, so it is a
                    <th scope="row">. Screen readers then announce
                    "Cost, Train, Lower" instead of just "Lower".
                  */
                  cellIndex === 0 ? (
                    <th key={`${block.id}-r-${rowIndex}-${cellIndex}`} scope="row">
                      {cell}
                    </th>
                  ) : (
                    <td key={`${block.id}-r-${rowIndex}-${cellIndex}`}>{cell}</td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function FaqBlockView({ block }: { block: FaqBlock }) {
  return (
    <section className="block-faq" aria-label={block.title ?? "Frequently asked questions"}>
      {block.title ? <h4>{block.title}</h4> : null}

      {/*
        Native <details>/<summary>. No JavaScript, no state, no client
        component — it expands before hydration and works with keyboard
        and screen readers out of the box.
      */}
      {block.items.map((item, index) => (
        <details key={`${block.id}-${index}`}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>
      ))}
    </section>
  );
}
```

### 8.4 — Action blocks

🆕 **`apps/editorial/components/render/blocks/action-blocks.tsx`**

```tsx
import type {
  LinkBlock,
  PdfBlock,
  ServiceCtaBlock,
} from "@trip-bazar/editorial-core";

import { Icon } from "@/components/icon";

/**
 * True when the href leaves tripbazarbd.com.
 * External links get target="_blank" plus rel="noreferrer".
 */
function isExternal(href: string): boolean {
  if (href.startsWith("/") || href.startsWith("#")) return false;

  try {
    const url = new URL(href);
    if (url.protocol === "mailto:" || url.protocol === "tel:") return true;
    return !url.hostname.endsWith("tripbazarbd.com");
  } catch {
    return false;
  }
}

export function ServiceCtaBlockView({ block }: { block: ServiceCtaBlock }) {
  const external = isExternal(block.href);

  return (
    <aside className="block-service-cta">
      <div>
        <strong>{block.title}</strong>
        {block.text ? <p>{block.text}</p> : null}
      </div>

      <a
        className="button button-cyan"
        href={block.href}
        {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      >
        {block.label}
        <Icon name="arrow-right" size={15} />
      </a>
    </aside>
  );
}

export function LinkBlockView({ block }: { block: LinkBlock }) {
  const external = isExternal(block.href);

  return (
    <a
      className="block-link"
      href={block.href}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
    >
      <span style={{ color: "var(--cyan)" }}>
        <Icon name={external ? "external" : "arrow-right"} size={18} />
      </span>
      <span style={{ flex: 1 }}>
        <strong>{block.label}</strong>
        {block.description ? <span>{block.description}</span> : null}
      </span>
      {external ? (
        <span className="visually-hidden">(opens in a new tab)</span>
      ) : null}
    </a>
  );
}

export function PdfBlockView({ block }: { block: PdfBlock }) {
  return (
    <a className="block-pdf" href={block.href} target="_blank" rel="noreferrer">
      <span style={{ color: "var(--danger)" }}>
        <Icon name="document" size={18} />
      </span>
      <span style={{ flex: 1 }}>
        <strong>{block.label}</strong>
        <span>Opens in a new tab</span>
      </span>
      <span className="block-pdf-tag">
        PDF{block.sizeLabel ? ` · ${block.sizeLabel}` : ""}
      </span>
    </a>
  );
}
```

💡 **`rel="noreferrer"` on every `target="_blank"`.** Without it the new tab receives a
`window.opener` reference to your page and can navigate it elsewhere — the "reverse tabnabbing"
attack. Modern browsers imply `noopener`, but being explicit costs nothing and covers older ones.

### 8.5 — The renderer

🆕 **`apps/editorial/components/render/block-renderer.tsx`**

```tsx
import type { ContentBlock } from "@trip-bazar/editorial-core";

import {
  LinkBlockView,
  PdfBlockView,
  ServiceCtaBlockView,
} from "./blocks/action-blocks";
import { GalleryBlockView, ImageBlockView } from "./blocks/media-blocks";
import {
  ChecklistBlockView,
  ComparisonBlockView,
  FaqBlockView,
  StepsBlockView,
} from "./blocks/structure-blocks";
import {
  CalloutBlockView,
  HeadingBlockView,
  ParagraphBlockView,
} from "./blocks/text-blocks";

/**
 * Maps one validated block to one React component.
 *
 * This is the whole security model: there is no code path from database text
 * to executed markup. The `switch` only chooses which component runs, and each
 * component passes text to React as children, which React escapes.
 *
 * The `never` default makes forgetting a new block type a compile error.
 */
export function BlockRenderer({ block }: { block: ContentBlock }) {
  switch (block.type) {
    case "heading":
      return <HeadingBlockView block={block} />;
    case "paragraph":
      return <ParagraphBlockView block={block} />;
    case "callout":
      return <CalloutBlockView block={block} />;
    case "image":
      return <ImageBlockView block={block} />;
    case "gallery":
      return <GalleryBlockView block={block} />;
    case "steps":
      return <StepsBlockView block={block} />;
    case "checklist":
      return <ChecklistBlockView block={block} />;
    case "comparison":
      return <ComparisonBlockView block={block} />;
    case "faq":
      return <FaqBlockView block={block} />;
    case "service-cta":
      return <ServiceCtaBlockView block={block} />;
    case "link":
      return <LinkBlockView block={block} />;
    case "pdf":
      return <PdfBlockView block={block} />;
    default: {
      const unreachable: never = block;
      void unreachable;
      return null;
    }
  }
}
```

🆕 **`apps/editorial/components/render/content-document.tsx`**

```tsx
import type { ContentDocument, ReadingWidth } from "@trip-bazar/editorial-core";

import { BlockRenderer } from "./block-renderer";

/**
 * Renders the row/column grid.
 *
 * `data-columns` carries the column count so CSS can pick the grid template
 * and collapse to one column under 760px — see globals.css part 4.
 */
export function ContentDocumentView({
  document,
  readingWidth,
}: {
  document: ContentDocument;
  readingWidth: ReadingWidth;
}) {
  if (document.rows.length === 0) {
    return null;
  }

  return (
    <div className="pub-body" data-width={readingWidth}>
      {document.rows.map((row) => (
        <div key={row.id} className="content-row" data-columns={row.columns.length}>
          <div className="content-row-columns">
            {row.columns.map((column) => (
              <div key={column.id} className="content-column">
                {column.blocks.map((block) => (
                  <BlockRenderer key={block.id} block={block} />
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
```

### 8.6 — The publication article

🆕 **`apps/editorial/components/public/publication-article.tsx`**

```tsx
import Image from "next/image";
import Link from "next/link";

import {
  getTemplate,
  parseContentDocument,
  type PublicationTemplateKey,
} from "@trip-bazar/editorial-core";

import { Icon } from "@/components/icon";
import { ContentDocumentView } from "@/components/render/content-document";
import { formatDate, formatReadingTime, toIsoDate } from "@/lib/format";

export type ArticleData = {
  title: string;
  slug: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  template: string;
  content: unknown;
  readingTime: number | null;
  publishedAt: Date | null;
  updatedAt: Date;
  category: { name: string; slug: string } | null;
  author: { fullName: string } | null;
};

/**
 * Shared by the public publication page AND the Studio draft preview.
 *
 * This is the point of §22 of the plan: one component means a staff member's
 * preview is byte-for-byte what a reader will see. Two components would drift.
 */
export function PublicationArticle({
  publication,
  isPreview = false,
}: {
  publication: ArticleData;
  isPreview?: boolean;
}) {
  const template = getTemplate(publication.template as PublicationTemplateKey);
  const document = parseContentDocument(publication.content);
  const readingTime = formatReadingTime(publication.readingTime);

  return (
    <article>
      {isPreview ? (
        <div
          className="container"
          style={{
            marginTop: 20,
            padding: "12px 16px",
            borderRadius: "var(--radius-sm)",
            background: "var(--amber-soft)",
            border: "1px solid #fcdfa6",
            color: "#8a4a07",
            fontSize: 13,
            fontWeight: 700,
          }}
          role="status"
        >
          Draft preview — this is not visible to the public.
        </div>
      ) : null}

      <header className="pub-header">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Explore</Link>
            <span aria-hidden="true">/</span>
            {publication.category ? (
              <>
                <Link href={`/category/${publication.category.slug}`}>
                  {publication.category.name}
                </Link>
                <span aria-hidden="true">/</span>
              </>
            ) : null}
            <span>{publication.title}</span>
          </nav>

          <div className="cluster" style={{ marginTop: 18 }}>
            {publication.category ? (
              <span className="badge badge-category">{publication.category.name}</span>
            ) : null}
            <span className="badge badge-template">{template.label}</span>
          </div>

          <h1>{publication.title}</h1>

          {publication.excerpt ? (
            <p className="pub-lede">{publication.excerpt}</p>
          ) : null}

          <div className="pub-byline">
            {publication.author ? <span>By {publication.author.fullName}</span> : null}

            {publication.publishedAt ? (
              <>
                <span aria-hidden="true">·</span>
                <time dateTime={toIsoDate(publication.publishedAt)}>
                  {/*
                    TRAVEL_UPDATE templates put the date first and label it
                    "Updated", because for a travel notice the date IS the
                    headline. The template definition decides; the renderer
                    just reads the flag.
                  */}
                  {template.emphasiseDate ? "Updated " : ""}
                  {formatDate(publication.publishedAt)}
                </time>
              </>
            ) : null}

            {readingTime ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="cluster" style={{ gap: 6 }}>
                  <Icon name="clock" size={13} />
                  {readingTime}
                </span>
              </>
            ) : null}
          </div>
        </div>
      </header>

      {template.showCoverImage && publication.coverImageUrl ? (
        <div className="container">
          <figure className="pub-cover">
            <span
              style={{
                position: "relative",
                display: "block",
                width: "100%",
                aspectRatio: "21 / 9",
              }}
            >
              <Image
                src={publication.coverImageUrl}
                alt={publication.coverImageAlt ?? ""}
                fill
                sizes="(max-width: 1200px) 100vw, 1200px"
                style={{ objectFit: "cover" }}
                priority
              />
            </span>
            {publication.coverImageAlt ? (
              <figcaption>{publication.coverImageAlt}</figcaption>
            ) : null}
          </figure>
        </div>
      ) : null}

      <div className="container">
        <ContentDocumentView document={document} readingWidth={template.readingWidth} />
      </div>
    </article>
  );
}
```

### 8.7 — The publication page

🆕 **`apps/editorial/app/(public)/publication/[slug]/page.tsx`**

```tsx
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Icon } from "@/components/icon";
import { PublicationCard } from "@/components/public/publication-card";
import { PublicationArticle } from "@/components/public/publication-article";
import { exploreUrl, mainSiteUrl } from "@/lib/env";
import { toIsoDate } from "@/lib/format";
import { exploreSite } from "@/lib/site";
import {
  getPublicationBySlug,
  getRelatedPublications,
} from "@/lib/queries/public";

export const revalidate = 300;

/**
 * In Next.js 15+ `params` is a Promise. Awaiting it is required —
 * destructuring it synchronously is the single most common upgrade error.
 */
type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const publication = await getPublicationBySlug(slug);

  if (!publication) {
    return { title: "Publication not found", robots: { index: false, follow: false } };
  }

  const title = publication.seoTitle?.trim() || publication.title;
  const description =
    publication.seoDescription?.trim() ||
    publication.excerpt?.trim() ||
    exploreSite.description;

  const canonical = exploreUrl(`/publication/${publication.slug}`);

  return {
    title,
    description,
    /**
     * The canonical URL MUST point at tripbazarbd.com/explore/...,
     * never at the editorial deployment's own Vercel URL. Otherwise Google
     * sees two copies of every page and splits the ranking between them.
     */
    alternates: { canonical },
    openGraph: {
      type: "article",
      title,
      description,
      url: canonical,
      publishedTime: toIsoDate(publication.publishedAt) || undefined,
      modifiedTime: toIsoDate(publication.updatedAt) || undefined,
      section: publication.category?.name,
      images: publication.coverImageUrl
        ? [{ url: publication.coverImageUrl, alt: publication.coverImageAlt ?? title }]
        : undefined,
    },
    twitter: {
      card: publication.coverImageUrl ? "summary_large_image" : "summary",
      title,
      description,
    },
  };
}

export default async function PublicationPage({ params }: PageProps) {
  const { slug } = await params;
  const publication = await getPublicationBySlug(slug);

  // getPublicationBySlug only returns PUBLISHED rows, so a draft, an
  // archived publication and a typo all land on the same 404.
  if (!publication) {
    notFound();
  }

  const related = await getRelatedPublications({
    publicationId: publication.id,
    categoryId: publication.category?.id ?? null,
    limit: 3,
  });

  /**
   * Structured data. Google uses it to show the headline, date and image in
   * results. JSON.stringify is safe here because every value comes from
   * typed, validated database columns and JSON.stringify escapes quotes.
   */
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: publication.title,
    description: publication.excerpt ?? publication.seoDescription ?? undefined,
    datePublished: toIsoDate(publication.publishedAt) || undefined,
    dateModified: toIsoDate(publication.updatedAt) || undefined,
    author: publication.author
      ? { "@type": "Person", name: publication.author.fullName }
      : undefined,
    publisher: {
      "@type": "Organization",
      name: exploreSite.name,
      url: mainSiteUrl("/"),
    },
    image: publication.coverImageUrl ? [publication.coverImageUrl] : undefined,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": exploreUrl(`/publication/${publication.slug}`),
    },
    articleSection: publication.category?.name,
  };

  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />

      <PublicationArticle publication={publication} />

      {related.length > 0 ? (
        <section className="container pub-related">
          <div className="section-head">
            <div>
              <p className="eyebrow">Keep reading</p>
              <h2 style={{ fontSize: 26 }}>Related publications</h2>
            </div>
          </div>
          <div className="pub-grid">
            {related.map((item) => (
              <PublicationCard key={item.id} publication={item} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="container" style={{ marginTop: 44 }}>
        <aside className="block-service-cta">
          <div>
            <strong>Need help with this journey?</strong>
            <p>
              Share your route, dates and passenger details. Our team checks current
              availability and replies with the applicable conditions.
            </p>
          </div>
          <a
            className="button button-cyan"
            href={`https://wa.me/${exploreSite.whatsapp}`}
            target="_blank"
            rel="noreferrer"
          >
            Talk to us
            <Icon name="arrow-right" size={15} />
          </a>
        </aside>
      </section>

      <div className="container" style={{ marginTop: 32 }}>
        <Link className="text-link" href="/">
          <Icon name="arrow-right" size={14} />
          Back to Explore
        </Link>
      </div>
    </>
  );
}
```

<details>
<summary><b>The one place <code>dangerouslySetInnerHTML</code> is acceptable — and why</b></summary>

The JSON-LD `<script>` is the only one. It is defensible because:

1. The content is produced by `JSON.stringify` of an object **you** built from typed columns —
   never a string from the database used as markup.
2. `JSON.stringify` escapes `"` and `\`, so a publication titled `</script><script>alert(1)` cannot
   break out. (If you want belt and braces, add
   `.replace(/</g, "\\u003c")` — it is valid JSON and closes the theoretical `</script>` hole.)
3. There is no alternative: React cannot render a `<script>` body as a text child.

Everywhere else in the renderer, text goes through React children and is escaped automatically.
If you find yourself reaching for `dangerouslySetInnerHTML` on *content*, you have taken a wrong
turn — add a block type instead.

</details>

### 8.8 — The category page

🆕 **`apps/editorial/app/(public)/category/[slug]/page.tsx`**

```tsx
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EmptyState } from "@/components/public/empty-state";
import { PublicationCard } from "@/components/public/publication-card";
import { exploreUrl } from "@/lib/env";
import {
  getCategoryBySlug,
  getPublicationsByCategory,
} from "@/lib/queries/public";

export const revalidate = 300;

const PAGE_SIZE = 12;

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    return { title: "Topic not found", robots: { index: false, follow: false } };
  }

  const title = `${category.name} travel guides`;
  const description =
    category.description ??
    `Practical ${category.name.toLowerCase()} information and guides from Trip Bazar BD.`;

  return {
    title,
    description,
    alternates: { canonical: exploreUrl(`/category/${category.slug}`) },
    openGraph: {
      type: "website",
      title,
      description,
      url: exploreUrl(`/category/${category.slug}`),
    },
  };
}

export default async function CategoryPage({ params, searchParams }: PageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);

  const category = await getCategoryBySlug(slug);

  // getCategoryBySlug filters on isActive, so a disabled category 404s —
  // which is what §11.3 of the plan means by "not publicly visible".
  if (!category) {
    notFound();
  }

  const parsedPage = Number.parseInt(query.page ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const { items, total } = await getPublicationsByCategory({
    categoryId: category.id,
    page,
    pageSize: PAGE_SIZE,
  });

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <section className="explore-hero" style={{ padding: "56px 0 44px" }}>
        <div className="container explore-hero-inner">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Explore</Link>
            <span aria-hidden="true">/</span>
            <span>{category.name}</span>
          </nav>
          <h1 style={{ marginTop: 16, fontSize: "clamp(30px, 4vw, 44px)" }}>
            {category.name}
          </h1>
          {category.description ? <p>{category.description}</p> : null}
          <p style={{ marginTop: 10, fontSize: 13, fontWeight: 700, color: "var(--muted)" }}>
            {total} {total === 1 ? "publication" : "publications"}
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {items.length === 0 ? (
            <EmptyState
              title={`No ${category.name.toLowerCase()} publications yet`}
              description="Our team is preparing content for this topic. Browse the other topics in the meantime."
              action={
                <Link className="button button-outline" href="/">
                  Back to Explore
                </Link>
              }
            />
          ) : (
            <div className="pub-grid">
              {items.map((publication, index) => (
                <PublicationCard
                  key={publication.id}
                  publication={publication}
                  priority={index === 0}
                />
              ))}
            </div>
          )}

          {totalPages > 1 ? (
            <nav
              className="cluster"
              aria-label="Pagination"
              style={{ marginTop: 36, justifyContent: "center", gap: 10 }}
            >
              {page > 1 ? (
                <Link
                  className="button button-outline button-small"
                  href={`/category/${category.slug}?page=${page - 1}`}
                  rel="prev"
                >
                  Previous
                </Link>
              ) : null}

              <span style={{ fontSize: 12.5, color: "var(--muted)", fontWeight: 700 }}>
                Page {page} of {totalPages}
              </span>

              {page < totalPages ? (
                <Link
                  className="button button-outline button-small"
                  href={`/category/${category.slug}?page=${page + 1}`}
                  rel="next"
                >
                  Next
                </Link>
              ) : null}
            </nav>
          ) : null}
        </div>
      </section>
    </>
  );
}
```

💡 **Why `searchParams` is also a Promise.** Same Next.js 15 change as `params`. Note the
`Promise.all([params, searchParams])` — awaiting them separately works, but resolving both at once
is the habit worth forming.

💡 **Offset pagination (`skip`/`take`) is fine here and will not be fine forever.** At page 500 of a
large table Postgres still reads and discards 6,000 rows. For an editorial site with a few hundred
publications that never matters. When it does, switch to cursor pagination
(`cursor: { id }` + `take`). Do not do it now — it complicates the URL structure for no present
benefit.

### 🧪 Verify Stage 8

```bash
npm run typecheck:editorial
npm run dev:editorial
```

- **http://localhost:3001/explore/publication/indian-medical-visa-preparation** — renders your test
  publication with heading, checklist and callout.
- **http://localhost:3001/explore/category/visa** — lists it.
- **http://localhost:3001/explore/category/nonexistent** — 404.
- **View source** — confirm `<link rel="canonical" href="http://localhost:3000/explore/publication/...">`
  and the `application/ld+json` block.

Confirm drafts are not reachable:

```bash
npx tsx -e "
import { prisma } from './packages/database/src/client';
await prisma.publication.update({
  where: { slug: 'indian-medical-visa-preparation' },
  data: { status: 'DRAFT' },
});
console.log('Set to DRAFT. The public URL must now 404.');
await prisma.\$disconnect();
"
```

Reload the publication URL — it must 404. Then set it back to `PUBLISHED`.

### Commit

```bash
git add -A
git commit -m "feat(explore): add block renderer, publication page and category page"
```

---

# Part C — The Studio

## Stage 9 — Studio shell and dashboard

> **Goal:** a permission-gated Studio at `/explore/studio` with a sidebar that only shows what the
> signed-in staff member may actually do.

### How authentication flows across two apps

```text
Staff clicks "Editorial Studio" in the main site
                  │
                  ▼
   GET tripbazarbd.com/explore/studio
                  │  (reverse proxy, Stage 14)
                  ▼
   Editorial app reads the `session` cookie
                  │
                  ▼
   authorizeStaff(token, { allOf: ["editorial.dashboard.read"] })
                  │
       ┌──────────┼───────────────┬─────────────────┐
       ▼          ▼               ▼                 ▼
  no cookie   expired      not a staff member    no permission
       │          │               │                 │
       └──────────┴───────────────┘                 ▼
                  ▼                        /explore/studio/forbidden
     tripbazarbd.com/admin/login?next=/explore/studio
```

💡 **The editorial app has no login form.** `/explore/studio/login` does not exist, because
inventing one would mean a second password form, a second rate limiter, and a second place to get
credential handling wrong. The Studio redirects to the main app's existing `/admin/login` and the
shared cookie does the rest. This is §7 and §34 of your plan, implemented.

### Files touched

| | Path |
|---|---|
| 🆕 | `apps/editorial/lib/queries/studio.ts` |
| 🆕 | `apps/editorial/components/studio/studio-sidebar.tsx` |
| 🆕 | `apps/editorial/components/studio/studio-topbar.tsx` |
| 🆕 | `apps/editorial/app/studio/layout.tsx` |
| 🆕 | `apps/editorial/app/studio/page.tsx` |
| 🆕 | `apps/editorial/app/studio/forbidden/page.tsx` |
| 🆕 | `apps/editorial/app/studio/publications/page.tsx` |
| 🆕 | `apps/editorial/components/studio/publication-filters.tsx` |
| ✏️ | `apps/main/components/site-header.tsx` (add a Studio link for staff) |

### 9.1 — Studio queries

🆕 **`apps/editorial/lib/queries/studio.ts`**

```ts
import { prisma } from "@trip-bazar/database";
import type { PublicationListQuery } from "@trip-bazar/editorial-core";

/**
 * Studio queries. Unlike lib/queries/public.ts these DO return drafts and
 * archived publications — that is their purpose. Every caller must have been
 * through requireStudioPage or requireStudioApi first.
 */

// --- Dashboard ------------------------------------------------------------

export type StudioStats = {
  total: number;
  draft: number;
  published: number;
  archived: number;
  categories: number;
  mediaAssets: number;
};

export async function getStudioStats(): Promise<StudioStats> {
  /**
   * groupBy gets all four publication counts in ONE query instead of four.
   * With $transaction the remaining counts also travel as a single round trip,
   * which matters because Neon round trips dominate the dashboard's latency.
   */
  const [statusGroups, categories, mediaAssets] = await prisma.$transaction([
    prisma.publication.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.publicationCategory.count(),
    prisma.mediaAsset.count(),
  ]);

  const byStatus = new Map(
    statusGroups.map((group) => [group.status, group._count._all]),
  );

  const draft = byStatus.get("DRAFT") ?? 0;
  const published = byStatus.get("PUBLISHED") ?? 0;
  const archived = byStatus.get("ARCHIVED") ?? 0;

  return {
    total: draft + published + archived,
    draft,
    published,
    archived,
    categories,
    mediaAssets,
  };
}

const studioRowSelect = {
  id: true,
  title: true,
  slug: true,
  status: true,
  template: true,
  updatedAt: true,
  publishedAt: true,
  category: { select: { id: true, name: true } },
  author: { select: { fullName: true } },
} as const;

export type StudioPublicationRow = {
  id: string;
  title: string;
  slug: string;
  status: string;
  template: string;
  updatedAt: Date;
  publishedAt: Date | null;
  category: { id: string; name: string } | null;
  author: { fullName: string } | null;
};

export async function getRecentlyUpdated(
  limit = 6,
): Promise<StudioPublicationRow[]> {
  return prisma.publication.findMany({
    orderBy: { updatedAt: "desc" },
    take: limit,
    select: studioRowSelect,
  });
}

// --- Publication table ----------------------------------------------------

export async function listPublications(query: PublicationListQuery) {
  const where = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.template ? { template: query.template } : {}),
    ...(query.search
      ? {
          OR: [
            // `mode: "insensitive"` compiles to ILIKE in Postgres.
            { title: { contains: query.search, mode: "insensitive" as const } },
            { slug: { contains: query.search, mode: "insensitive" as const } },
            { excerpt: { contains: query.search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.publication.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      select: studioRowSelect,
    }),
    prisma.publication.count({ where }),
  ]);

  return { items, total, page: query.page, pageSize: query.pageSize };
}

export async function getPublicationForEditor(id: string) {
  return prisma.publication.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      coverImageUrl: true,
      coverImageAlt: true,
      template: true,
      status: true,
      content: true,
      seoTitle: true,
      seoDescription: true,
      readingTime: true,
      publishedAt: true,
      firstPublishedAt: true,
      archivedAt: true,
      createdAt: true,
      updatedAt: true,
      categoryId: true,
      category: { select: { id: true, name: true, slug: true } },
      author: { select: { id: true, fullName: true } },
    },
  });
}

// --- Supporting lists -----------------------------------------------------

export async function getAllCategories() {
  return prisma.publicationCategory.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      sortOrder: true,
      isActive: true,
      _count: { select: { publications: true } },
    },
  });
}

/** Slugs currently taken, for makeUniqueSlug(). Excludes one id when editing. */
export async function getTakenSlugs(excludeId?: string): Promise<Set<string>> {
  const rows = await prisma.publication.findMany({
    where: excludeId ? { id: { not: excludeId } } : undefined,
    select: { slug: true },
  });

  return new Set(rows.map((row) => row.slug));
}

// --- Audit ----------------------------------------------------------------

export async function listAuditEntries(limit = 60) {
  return prisma.editorialAuditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      action: true,
      summary: true,
      entityType: true,
      createdAt: true,
      staff: { select: { fullName: true } },
      publication: { select: { id: true, title: true, slug: true } },
    },
  });
}
```

⚠️ **`getTakenSlugs` loads every slug into memory.** At a few thousand publications that is a few
hundred kilobytes and perfectly fine. Past roughly 50,000 it is not — at that point replace it with
a targeted `findMany({ where: { slug: { startsWith: base } } })`. Noting the limit here so you can
recognise it later rather than discovering it in production.

### 9.2 — The sidebar

🆕 **`apps/editorial/components/studio/studio-sidebar.tsx`**

```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { EDITORIAL_PERMISSIONS } from "@trip-bazar/editorial-core";

type NavItem = {
  href: string;
  label: string;
  /** The permission needed to see this link. */
  permission: string;
  group: "Content" | "Presentation" | "Insight";
};

const NAV_ITEMS: readonly NavItem[] = [
  {
    href: "/studio/publications",
    label: "Publications",
    permission: EDITORIAL_PERMISSIONS.PUBLICATIONS_READ,
    group: "Content",
  },
  {
    href: "/studio/categories",
    label: "Categories",
    permission: EDITORIAL_PERMISSIONS.CATEGORIES_READ,
    group: "Content",
  },
  {
    href: "/studio/media",
    label: "Media",
    permission: EDITORIAL_PERMISSIONS.MEDIA_READ,
    group: "Content",
  },
  {
    href: "/studio/homepage",
    label: "Homepage",
    permission: EDITORIAL_PERMISSIONS.HOMEPAGE_READ,
    group: "Presentation",
  },
  {
    href: "/studio/analytics",
    label: "Analytics",
    permission: EDITORIAL_PERMISSIONS.ANALYTICS_READ,
    group: "Insight",
  },
  {
    href: "/studio/audit",
    label: "Audit log",
    permission: EDITORIAL_PERMISSIONS.AUDIT_READ,
    group: "Insight",
  },
];

const GROUP_ORDER = ["Content", "Presentation", "Insight"] as const;

export function StudioSidebar({
  staffName,
  staffEmail,
  permissions,
}: {
  staffName: string;
  staffEmail: string;
  /** Resolved once in the layout; see the security note below. */
  permissions: readonly string[];
}) {
  const pathname = usePathname();
  const held = new Set(permissions);

  const visible = NAV_ITEMS.filter((item) => held.has(item.permission));

  /**
   * usePathname() returns the path WITHOUT basePath, so comparing against
   * "/studio/publications" is correct. If you ever see "/explore/studio/..."
   * here, basePath has been removed from next.config.ts.
   */
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <aside className="studio-sidebar">
      <div className="studio-sidebar-brand">
        <strong>TRIP BAZAR BD</strong>
        <span>Editorial Studio</span>
      </div>

      <nav className="studio-nav" aria-label="Studio navigation">
        <Link href="/studio" aria-current={pathname === "/studio" ? "page" : undefined}>
          Overview
        </Link>

        {GROUP_ORDER.map((group) => {
          const groupItems = visible.filter((item) => item.group === group);
          if (groupItems.length === 0) return null;

          return (
            <div key={group}>
              <p className="studio-nav-group">{group}</p>
              {groupItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          );
        })}

        <p className="studio-nav-group">Public site</p>
        {/* <Link> works: the public Explore pages are in THIS app. */}
        <Link href="/">View Explore</Link>
      </nav>

      <div className="studio-sidebar-foot">
        <strong>{staffName}</strong>
        <span>{staffEmail}</span>
      </div>
    </aside>
  );
}
```

> ⚠️ **This component hides links. It does not protect anything.**
> `permissions` is sent to the browser, so a determined person can read it and type
> `/explore/studio/homepage` directly. That is fine — the *page* calls `requireStudioPage`, and the
> *API route* calls `requireStudioApi`. The sidebar is for convenience; the server is for security.
> Never let a hidden button be your only defence.

🆕 **`apps/editorial/components/studio/studio-topbar.tsx`**

```tsx
import type { ReactNode } from "react";

export function StudioTopbar({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="studio-topbar">
      <div>
        <h1>{title}</h1>
        {description ? <p>{description}</p> : null}
      </div>
      {actions ? <div className="cluster">{actions}</div> : null}
    </div>
  );
}
```

### 9.3 — The Studio layout

🆕 **`apps/editorial/app/studio/layout.tsx`**

```tsx
import type { Metadata } from "next";
import type { ReactNode } from "react";

import { StudioSidebar } from "@/components/studio/studio-sidebar";
import { resolveStudioContext } from "@/lib/auth/guard";

/**
 * noindex applies to the Studio and every page under it.
 * next.config.ts also sets the X-Robots-Tag header for /studio/* — two layers,
 * because a meta tag is only read if the crawler renders the page, and a header
 * is honoured even for a non-rendered fetch.
 */
export const metadata: Metadata = {
  title: "Editorial Studio",
  robots: { index: false, follow: false, nocache: true },
};

/**
 * Studio pages must never be statically rendered: they depend on cookies().
 * Next.js infers this from cookies(), but declaring it makes the intent
 * explicit and prevents a future refactor from accidentally caching a page
 * that contains one staff member's data.
 */
export const dynamic = "force-dynamic";

export default async function StudioLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  // One authorization call for the whole Studio. Redirects when it fails.
  const staff = await resolveStudioContext();

  return (
    <div className="studio-shell">
      <StudioSidebar
        staffName={staff.account.fullName}
        staffEmail={staff.account.email}
        permissions={staff.permissions}
      />
      <div className="studio-main">{children}</div>
    </div>
  );
}
```

⚠️ **The layout guard is not sufficient on its own.** Next.js layouts and pages can render
independently — a client-side navigation may re-render the page without re-running the layout.
Every Studio page below still calls `requireStudioPage` with *its own* permission. The layout check
is the coarse gate (`editorial.dashboard.read`); the page check is the specific one.

### 9.4 — The forbidden page

🆕 **`apps/editorial/app/studio/forbidden/page.tsx`**

```tsx
import Link from "next/link";

import { mainSiteUrl } from "@/lib/env";

export default function StudioForbiddenPage() {
  return (
    <div className="studio-content">
      <div className="empty-state" style={{ maxWidth: 560, margin: "40px auto" }}>
        <h3>You do not have access to this area</h3>
        <p>
          Your staff account is signed in, but it has not been granted the
          permission this page requires. A Super Admin can adjust your role.
        </p>
        <div className="cluster" style={{ justifyContent: "center" }}>
          <Link className="button button-outline" href="/studio">
            Back to Studio overview
          </Link>
          <a className="button button-ghost" href={mainSiteUrl("/contact")}>
            Contact an administrator
          </a>
        </div>
      </div>
    </div>
  );
}
```

> ⚠️ This page lives **inside** `app/studio/`, so the layout guard runs for it too. That is
> intentional: someone who is not signed in at all gets the login redirect, not this page. The
> forbidden page is specifically for "signed in, insufficient permission", which is exactly the
> distinction a staff member needs in order to know what to ask for.

### 9.5 — The dashboard

🆕 **`apps/editorial/app/studio/page.tsx`**

```tsx
import Link from "next/link";

import { EDITORIAL_PERMISSIONS } from "@trip-bazar/editorial-core";

import { StudioTopbar } from "@/components/studio/studio-topbar";
import { can, requireStudioPage } from "@/lib/auth/guard";
import { formatDateTime, humaniseEnum } from "@/lib/format";
import { getRecentlyUpdated, getStudioStats } from "@/lib/queries/studio";

const STATUS_BADGE: Record<string, string> = {
  DRAFT: "badge-draft",
  PUBLISHED: "badge-published",
  ARCHIVED: "badge-archived",
};

export default async function StudioDashboardPage() {
  const staff = await requireStudioPage(EDITORIAL_PERMISSIONS.DASHBOARD_READ);

  const canReadPublications = can(staff, EDITORIAL_PERMISSIONS.PUBLICATIONS_READ);
  const canCreate = can(staff, EDITORIAL_PERMISSIONS.PUBLICATIONS_CREATE);

  const [stats, recent] = await Promise.all([
    getStudioStats(),
    canReadPublications ? getRecentlyUpdated(6) : Promise.resolve([]),
  ]);

  return (
    <>
      <StudioTopbar
        title={`Welcome, ${staff.account.fullName.split(" ")[0]}`}
        description="Everything published on Explore is managed from here."
        actions={
          canCreate ? (
            <Link className="button button-dark button-small" href="/studio/publications/new">
              New publication
            </Link>
          ) : null
        }
      />

      <div className="studio-content">
        <dl className="stat-grid">
          <div className="stat-card">
            <dt>Total publications</dt>
            <dd>{stats.total}</dd>
          </div>
          <div className="stat-card">
            <dt>Published</dt>
            <dd>{stats.published}</dd>
          </div>
          <div className="stat-card">
            <dt>Drafts</dt>
            <dd>{stats.draft}</dd>
          </div>
          <div className="stat-card">
            <dt>Archived</dt>
            <dd>{stats.archived}</dd>
          </div>
          <div className="stat-card">
            <dt>Categories</dt>
            <dd>{stats.categories}</dd>
          </div>
          <div className="stat-card">
            <dt>Media files</dt>
            <dd>{stats.mediaAssets}</dd>
          </div>
        </dl>

        {canReadPublications ? (
          <section className="card" style={{ marginTop: 24 }}>
            <div
              className="cluster"
              style={{
                justifyContent: "space-between",
                padding: "16px 18px",
                borderBottom: "1px solid var(--line)",
              }}
            >
              <h2 style={{ margin: 0, fontSize: 16 }}>Recently updated</h2>
              <Link className="text-link" href="/studio/publications">
                All publications
              </Link>
            </div>

            {recent.length === 0 ? (
              <div style={{ padding: 32, textAlign: "center" }}>
                <p style={{ marginBottom: 14 }}>No publications yet.</p>
                {canCreate ? (
                  <Link className="button button-dark button-small" href="/studio/publications/new">
                    Create the first one
                  </Link>
                ) : null}
              </div>
            ) : (
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Title</th>
                      <th scope="col">Status</th>
                      <th scope="col">Template</th>
                      <th scope="col">Updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((publication) => (
                      <tr key={publication.id}>
                        <td>
                          <Link
                            className="data-table-title"
                            href={`/studio/publications/${publication.id}`}
                          >
                            {publication.title}
                          </Link>
                        </td>
                        <td>
                          <span className={`badge ${STATUS_BADGE[publication.status]}`}>
                            {publication.status.toLowerCase()}
                          </span>
                        </td>
                        <td style={{ color: "var(--muted)", fontSize: 12.5 }}>
                          {humaniseEnum(publication.template)}
                        </td>
                        <td style={{ color: "var(--muted)", fontSize: 12.5, whiteSpace: "nowrap" }}>
                          {formatDateTime(publication.updatedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : null}
      </div>
    </>
  );
}
```

💡 **Six stat cards and one table — that is the whole dashboard.** §19 of your plan says not to
overload it, and the reason is concrete: a dashboard is the page staff see most, so every query on
it runs most often. Charts and trend lines belong behind `editorial.analytics.read` on their own
page, where the cost is paid only by the people who asked for it.

### 9.6 — The publication table

🆕 **`apps/editorial/components/studio/publication-filters.tsx`**

```tsx
"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import {
  PUBLICATION_STATUSES,
  templateOptions,
} from "@trip-bazar/editorial-core";

/**
 * Filters write to the URL query string; the server component re-renders.
 *
 * Why the URL and not local state:
 *   - the filtered view is linkable and survives a refresh
 *   - the back button behaves the way people expect
 *   - the filtering stays on the server, so no publication list is shipped
 *     to the browser for client-side filtering
 */
export function PublicationFilters({
  categories,
}: {
  categories: ReadonlyArray<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState(searchParams.get("search") ?? "");

  function applyFilters(next: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());

    for (const [key, value] of Object.entries(next)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }

    // Any filter change returns to page 1; staying on page 7 of a
    // now-3-page result set shows an empty table.
    params.delete("page");

    startTransition(() => {
      router.push(`/studio/publications?${params.toString()}`);
    });
  }

  /**
   * Debounce the search box: 350 ms after the last keystroke.
   * Without it every character fires a database query.
   */
  useEffect(() => {
    const current = searchParams.get("search") ?? "";
    if (search === current) return;

    const timer = setTimeout(() => applyFilters({ search }), 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  return (
    <div className="filter-bar">
      <div className="field" style={{ flex: 1, minWidth: 220 }}>
        <label htmlFor="filter-search">Search</label>
        <input
          id="filter-search"
          type="search"
          value={search}
          placeholder="Title, slug or summary"
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="filter-status">Status</label>
        <select
          id="filter-status"
          value={searchParams.get("status") ?? ""}
          onChange={(event) => applyFilters({ status: event.target.value })}
        >
          <option value="">All</option>
          {PUBLICATION_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status.charAt(0) + status.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="filter-category">Category</label>
        <select
          id="filter-category"
          value={searchParams.get("categoryId") ?? ""}
          onChange={(event) => applyFilters({ categoryId: event.target.value })}
        >
          <option value="">All</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="filter-template">Template</label>
        <select
          id="filter-template"
          value={searchParams.get("template") ?? ""}
          onChange={(event) => applyFilters({ template: event.target.value })}
        >
          <option value="">All</option>
          {templateOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        className="button button-ghost button-small"
        onClick={() => {
          setSearch("");
          startTransition(() => router.push("/studio/publications"));
        }}
      >
        Reset
      </button>

      <span className="save-indicator" data-state={isPending ? "saving" : undefined}>
        {isPending ? "Filtering…" : ""}
      </span>
    </div>
  );
}
```

🆕 **`apps/editorial/app/studio/publications/page.tsx`**

```tsx
import Link from "next/link";

import {
  EDITORIAL_PERMISSIONS,
  publicationListQuerySchema,
} from "@trip-bazar/editorial-core";

import { PublicationFilters } from "@/components/studio/publication-filters";
import { StudioTopbar } from "@/components/studio/studio-topbar";
import { PublicationRowActions } from "@/components/studio/publication-row-actions";
import { can, requireStudioPage } from "@/lib/auth/guard";
import { formatDateTime, humaniseEnum } from "@/lib/format";
import { getAllCategories, listPublications } from "@/lib/queries/studio";

const STATUS_BADGE: Record<string, string> = {
  DRAFT: "badge-draft",
  PUBLISHED: "badge-published",
  ARCHIVED: "badge-archived",
};

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function StudioPublicationsPage({ searchParams }: PageProps) {
  const staff = await requireStudioPage(EDITORIAL_PERMISSIONS.PUBLICATIONS_READ);

  const rawParams = await searchParams;

  /**
   * Query strings are untrusted input. `?page=-5&pageSize=100000` would
   * otherwise reach Prisma's skip/take directly. The schema coerces and
   * clamps; `catch` falls back to defaults instead of throwing a 500 at
   * someone who mistyped a URL.
   */
  const query = publicationListQuerySchema.catch({ page: 1, pageSize: 20 }).parse({
    search: typeof rawParams.search === "string" ? rawParams.search : undefined,
    status: typeof rawParams.status === "string" ? rawParams.status : undefined,
    categoryId:
      typeof rawParams.categoryId === "string" ? rawParams.categoryId : undefined,
    template: typeof rawParams.template === "string" ? rawParams.template : undefined,
    page: rawParams.page,
    pageSize: rawParams.pageSize,
  });

  const [{ items, total }, categories] = await Promise.all([
    listPublications(query),
    getAllCategories(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / query.pageSize));

  const permissions = {
    canCreate: can(staff, EDITORIAL_PERMISSIONS.PUBLICATIONS_CREATE),
    canUpdate: can(staff, EDITORIAL_PERMISSIONS.PUBLICATIONS_UPDATE),
    canPublish: can(staff, EDITORIAL_PERMISSIONS.PUBLICATIONS_PUBLISH),
    canArchive: can(staff, EDITORIAL_PERMISSIONS.PUBLICATIONS_ARCHIVE),
    canDelete: can(staff, EDITORIAL_PERMISSIONS.PUBLICATIONS_DELETE),
  };

  return (
    <>
      <StudioTopbar
        title="Publications"
        description={`${total} ${total === 1 ? "publication" : "publications"}`}
        actions={
          permissions.canCreate ? (
            <Link className="button button-dark button-small" href="/studio/publications/new">
              New publication
            </Link>
          ) : null
        }
      />

      <div className="studio-content">
        <PublicationFilters
          categories={categories.map((category) => ({
            id: category.id,
            name: category.name,
          }))}
        />

        {items.length === 0 ? (
          <div className="empty-state">
            <h3>No publications match these filters</h3>
            <p>Adjust the filters above, or create a new publication.</p>
            {permissions.canCreate ? (
              <Link className="button button-dark" href="/studio/publications/new">
                New publication
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="card table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Title</th>
                  <th scope="col">Category</th>
                  <th scope="col">Template</th>
                  <th scope="col">Status</th>
                  <th scope="col">Author</th>
                  <th scope="col">Updated</th>
                  <th scope="col" style={{ textAlign: "right" }}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((publication) => (
                  <tr key={publication.id}>
                    <td>
                      <Link
                        className="data-table-title"
                        href={`/studio/publications/${publication.id}`}
                      >
                        {publication.title}
                      </Link>
                      <div style={{ color: "var(--muted)", fontSize: 11.5, marginTop: 2 }}>
                        /{publication.slug}
                      </div>
                    </td>
                    <td style={{ fontSize: 12.5, color: "var(--muted)" }}>
                      {publication.category?.name ?? "—"}
                    </td>
                    <td style={{ fontSize: 12.5, color: "var(--muted)" }}>
                      {humaniseEnum(publication.template)}
                    </td>
                    <td>
                      <span className={`badge ${STATUS_BADGE[publication.status]}`}>
                        {publication.status.toLowerCase()}
                      </span>
                    </td>
                    <td style={{ fontSize: 12.5, color: "var(--muted)" }}>
                      {publication.author?.fullName ?? "—"}
                    </td>
                    <td style={{ fontSize: 12.5, color: "var(--muted)", whiteSpace: "nowrap" }}>
                      {formatDateTime(publication.updatedAt)}
                    </td>
                    <td>
                      <PublicationRowActions
                        publication={{
                          id: publication.id,
                          slug: publication.slug,
                          title: publication.title,
                          status: publication.status,
                        }}
                        permissions={permissions}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 ? (
          <nav
            className="cluster"
            aria-label="Pagination"
            style={{ marginTop: 20, justifyContent: "center" }}
          >
            {query.page > 1 ? (
              <Link
                className="button button-outline button-small"
                href={`/studio/publications?page=${query.page - 1}`}
              >
                Previous
              </Link>
            ) : null}
            <span style={{ fontSize: 12.5, color: "var(--muted)", fontWeight: 700 }}>
              Page {query.page} of {totalPages}
            </span>
            {query.page < totalPages ? (
              <Link
                className="button button-outline button-small"
                href={`/studio/publications?page=${query.page + 1}`}
              >
                Next
              </Link>
            ) : null}
          </nav>
        ) : null}
      </div>
    </>
  );
}
```

> `PublicationRowActions` is written in Stage 10, alongside the API routes it calls. Until then,
> replace that `<td>` with `<td />` so the page compiles.

### 9.7 — Link the Studio from the main site

✏️ **`apps/main/components/site-header.tsx`** — the header already fetches `/api/auth/me`, which
returns customers only. Add a staff check so staff see the Studio link.

First, a tiny endpoint the header can call:

🆕 **`apps/main/app/api/staff/auth/me/route.ts`**

```ts
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

import { resolveStaffContext, SESSION_COOKIE_NAME } from '@trip-bazar/auth';
import { EDITORIAL_PERMISSIONS } from '@trip-bazar/editorial-core';

/**
 * Tells the header whether the visitor is staff, and whether they may
 * open the Editorial Studio. Returns no permission list — the browser does
 * not need one, and not sending it is one less thing to leak.
 */
export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value ?? '';

  const result = await resolveStaffContext(token);

  if (result.status !== 'AUTHORIZED') {
    return NextResponse.json({ success: false, staff: null }, { status: 200 });
  }

  return NextResponse.json({
    success: true,
    staff: {
      fullName: result.account.fullName,
      canOpenStudio: result.permissions.includes(
        EDITORIAL_PERMISSIONS.DASHBOARD_READ,
      ),
    },
  });
}
```

> `apps/main/package.json` needs `"@trip-bazar/editorial-core": "*"` and
> `apps/main/next.config.ts` needs it in `transpilePackages` for this import.

Then, inside `SiteHeader`, add a second state and effect:

```tsx
// --- add near the existing useState calls ---
const [studioStaff, setStudioStaff] = useState<{
  fullName: string;
  canOpenStudio: boolean;
} | null>(null);

// --- add a second effect, after the existing customer effect ---
useEffect(() => {
  let active = true;

  fetch("/api/staff/auth/me", { cache: "no-store" })
    .then((response) => response.json())
    .then((result) => {
      if (active) setStudioStaff(result.success ? result.staff : null);
    })
    .catch(() => {
      if (active) setStudioStaff(null);
    });

  return () => {
    active = false;
  };
}, [pathname]);

// --- add inside .header-actions, before the "Talk to us" button ---
{studioStaff?.canOpenStudio ? (
  // A plain <a>: /explore is a DIFFERENT Next.js application reached
  // through the reverse proxy, so <Link> cannot route to it.
  <a className="account-link" href="/explore/studio">
    Editorial Studio
  </a>
) : null}
```

And a public Explore link for everyone — add to `apps/main/lib/site.ts`:

```ts
export const navLinks = [
  { href: "/", label: "Home" },
  { href: "/#services", label: "Services" },
  { href: "/explore", label: "Explore" },   // ← new
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];
```

⚠️ `navLinks` is rendered with `<Link href={link.href}>`. For `/explore` that produces a client-side
navigation attempt to a route the main app does not have. Either special-case it in the header:

```tsx
{navLinks.map((link) =>
  link.href === "/explore" ? (
    <a key={link.href} href={link.href}>{link.label}</a>
  ) : (
    <Link key={link.href} href={link.href} className={pathname === link.href ? "active" : ""}>
      {link.label}
    </Link>
  ),
)}
```

…or add `prefetch={false}` and accept a full page load. The `<a>` is cleaner.

### 🧪 Verify Stage 9

```bash
npm install            # picks up the new editorial-core dep in apps/main
npm run typecheck:editorial
npm run typecheck:main
npm run dev:editorial
npm run dev:main       # in a second terminal
```

Checks, in order:

1. **http://localhost:3001/explore/studio** while logged out → redirects to
   `localhost:3000/admin/login?next=%2Fexplore%2Fstudio`.
2. Log in as a Super Admin at `localhost:3000/admin/login`.
3. Reload `localhost:3001/explore/studio` → the dashboard renders with your name.
   *(The cookie is on `localhost:3000`, so in development the Studio only sees it once the proxy
   from Stage 14 is configured. Until then, set `NEXT_PUBLIC_SITE_URL=http://localhost:3001` and
   log in through a page served from port 3001, or jump ahead and add the rewrite now — the rewrite
   is three lines and makes development much less confusing.)*
4. Create a staff member with the `Editorial Author` role; confirm the sidebar shows Publications,
   Categories and Media but **not** Homepage, Analytics or Audit.
5. As that author, open `/explore/studio/homepage` directly → the forbidden page.

### Commit

```bash
git add -A
git commit -m "feat(studio): add permission-gated Studio shell, dashboard and publication table"
```

---

## Stage 10 — Publication API and the visual editor

> **Goal:** staff can create, edit, preview, publish, archive, duplicate and delete publications,
> with every action permission-checked and audit-logged.

This stage has two halves:

- **10A — the API** (`/explore/api/publications/*`), where all the rules live.
- **10B — the editor UI**, which is only a form over that API.

### 10A.1 — Audit logging

🆕 **`apps/editorial/lib/audit.ts`**

```ts
import { prisma, type EditorialAuditAction } from "@trip-bazar/database";

type RecordAuditInput = {
  staffId: string;
  action: EditorialAuditAction;
  publicationId?: string | null;
  entityType?: "publication" | "category" | "media" | "homepage" | "placement";
  entityId?: string | null;
  summary?: string;
  details?: Record<string, unknown>;
};

/**
 * Writes one audit row.
 *
 * NEVER throws. An audit failure must not roll back the action it records —
 * a publication that went live but was not logged is a reporting gap;
 * a publication that failed to go live because the log table was full
 * is an outage. Log the logging failure and move on.
 *
 * NEVER put a password, session token, OTP or API key in `details`.
 */
export async function recordAudit(input: RecordAuditInput): Promise<void> {
  try {
    await prisma.editorialAuditLog.create({
      data: {
        staffId: input.staffId,
        action: input.action,
        publicationId: input.publicationId ?? null,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        summary: input.summary?.slice(0, 300) ?? null,
        details: (input.details ?? undefined) as never,
      },
    });
  } catch (error) {
    console.error("[audit] failed to record entry", {
      action: input.action,
      error,
    });
  }
}
```

🆕 **`apps/editorial/lib/revalidate.ts`**

```ts
import { revalidatePath } from "next/cache";

/**
 * Public Explore pages are cached (`export const revalidate = 300`).
 * After a publish or archive the cached HTML is stale, so we clear it.
 *
 * Call this AFTER the database write succeeds, never before.
 */
export function revalidatePublicPages(slug?: string, categorySlug?: string) {
  // The homepage: Featured, Latest and Editor's Picks all change.
  revalidatePath("/");
  revalidatePath("/search");

  if (slug) {
    revalidatePath(`/publication/${slug}`);
  }

  if (categorySlug) {
    revalidatePath(`/category/${categorySlug}`);
  }
}
```

💡 **`revalidatePath` takes the path *without* `basePath`.** It operates on Next.js's internal
route keys, which are pre-prefix. `revalidatePath("/explore/")` silently matches nothing — a
confusing bug, because there is no error, the page just stays stale.

### 10A.2 — List and create

🆕 **`apps/editorial/app/api/publications/route.ts`**

```ts
import {
  EDITORIAL_PERMISSIONS,
  createEmptyDocument,
  estimateReadingTime,
  isReservedSlug,
  isValidSlug,
  makeUniqueSlug,
  publicationInputSchema,
  publicationListQuerySchema,
  slugify,
} from "@trip-bazar/editorial-core";
import { prisma } from "@trip-bazar/database";
import { z } from "zod";

import { recordAudit } from "@/lib/audit";
import { apiError, apiSuccess, parseJsonBody, requireStudioApi } from "@/lib/api";
import { getTakenSlugs, listPublications } from "@/lib/queries/studio";

export const dynamic = "force-dynamic";

// --- GET /explore/api/publications ---------------------------------------

export async function GET(request: Request) {
  const auth = await requireStudioApi(EDITORIAL_PERMISSIONS.PUBLICATIONS_READ);
  if ("response" in auth) return auth.response;

  const url = new URL(request.url);

  const query = publicationListQuerySchema
    .catch({ page: 1, pageSize: 20 })
    .parse(Object.fromEntries(url.searchParams));

  const result = await listPublications(query);

  return apiSuccess(result);
}

// --- POST /explore/api/publications --------------------------------------

/**
 * Creating a publication accepts far less than updating one.
 *
 * Why: a new publication is always a DRAFT with an empty document. Asking the
 * staff member to fill in SEO fields and content before the row exists would
 * mean an unsaved form they can lose by closing a tab. Create first, edit
 * after — the same reason every CMS has a "New" button that just works.
 */
const createPublicationSchema = z.object({
  title: z.string().trim().min(3, "A title of at least three characters is required").max(180),
  slug: z.string().trim().max(200).optional(),
  template: publicationInputSchema.shape.template,
  categoryId: z.string().trim().max(64).nullable().optional(),
});

export async function POST(request: Request) {
  const auth = await requireStudioApi(EDITORIAL_PERMISSIONS.PUBLICATIONS_CREATE);
  if ("response" in auth) return auth.response;

  const body = await parseJsonBody(request, createPublicationSchema);
  if ("response" in body) return body.response;

  const { title, template, categoryId } = body.data;

  // 1. Resolve the slug: use the supplied one, else derive it from the title.
  const requested = body.data.slug?.trim() ? slugify(body.data.slug) : slugify(title);

  if (!isValidSlug(requested)) {
    return apiError(
      "Could not build a URL slug from this title. Type one manually using " +
        "lowercase English letters, numbers and hyphens.",
      400,
      { slug: ["A valid slug is required"] },
    );
  }

  if (isReservedSlug(requested)) {
    return apiError(`"${requested}" is reserved by the platform.`, 400, {
      slug: ["This slug is reserved"],
    });
  }

  // 2. De-duplicate against existing slugs.
  const taken = await getTakenSlugs();
  const slug = makeUniqueSlug(requested, taken);

  // 3. Validate the category, if one was chosen.
  if (categoryId) {
    const exists = await prisma.publicationCategory.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });

    if (!exists) {
      return apiError("That category no longer exists.", 400, {
        categoryId: ["Unknown category"],
      });
    }
  }

  const content = createEmptyDocument();

  try {
    const publication = await prisma.publication.create({
      data: {
        title,
        slug,
        template,
        status: "DRAFT",
        categoryId: categoryId ?? null,
        // authorId comes from the SESSION, never from the request body.
        // Accepting it from the client would let any author attribute a
        // publication to a colleague.
        authorId: auth.staff.staffId,
        content: content as never,
        readingTime: estimateReadingTime(content),
      },
      select: { id: true, slug: true, title: true },
    });

    await recordAudit({
      staffId: auth.staff.staffId,
      action: "PUBLICATION_CREATED",
      publicationId: publication.id,
      entityType: "publication",
      summary: `Created draft "${publication.title}"`,
      details: { slug: publication.slug, template },
    });

    return apiSuccess(publication, "Draft created.", 201);
  } catch (error) {
    // A unique-constraint race: two staff members created the same slug
    // between getTakenSlugs() and create(). Rare, but it does happen.
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return apiError("That URL slug was just taken. Try again.", 409, {
        slug: ["Slug already exists"],
      });
    }

    console.error("[publications.create]", error);
    return apiError("Could not create the publication.", 500);
  }
}
```

💡 **`authorId: auth.staff.staffId`** — not from the body. This is the general rule: **identity
always comes from the session, never from the payload.** Every CMS that got this wrong shipped a
vulnerability where one user could write rows as another.

💡 **Why catch `P2002` instead of relying on `getTakenSlugs`.** `getTakenSlugs()` and `create()` are
two statements with a gap between them. Two staff creating "Visa guide" simultaneously both read
the same slug set, both compute `visa-guide`, and the second insert violates the unique index.
Checking first is a good experience; catching `P2002` is the correctness guarantee. You need both.

### 10A.3 — Read, update and delete one publication

🆕 **`apps/editorial/app/api/publications/[id]/route.ts`**

```ts
import {
  EDITORIAL_PERMISSIONS,
  estimateReadingTime,
  isReservedSlug,
  isValidSlug,
  publicationPatchSchema,
  slugify,
} from "@trip-bazar/editorial-core";
import { prisma } from "@trip-bazar/database";

import { recordAudit } from "@/lib/audit";
import { apiError, apiSuccess, parseJsonBody, requireStudioApi } from "@/lib/api";
import { getPublicationForEditor } from "@/lib/queries/studio";
import { revalidatePublicPages } from "@/lib/revalidate";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

// --- GET ------------------------------------------------------------------

export async function GET(_request: Request, { params }: RouteContext) {
  const auth = await requireStudioApi(EDITORIAL_PERMISSIONS.PUBLICATIONS_READ);
  if ("response" in auth) return auth.response;

  const { id } = await params;
  const publication = await getPublicationForEditor(id);

  if (!publication) return apiError("Publication not found.", 404);

  return apiSuccess(publication);
}

// --- PATCH ----------------------------------------------------------------

export async function PATCH(request: Request, { params }: RouteContext) {
  const auth = await requireStudioApi(EDITORIAL_PERMISSIONS.PUBLICATIONS_UPDATE);
  if ("response" in auth) return auth.response;

  const { id } = await params;

  const existing = await prisma.publication.findUnique({
    where: { id },
    select: {
      id: true,
      slug: true,
      title: true,
      status: true,
      category: { select: { slug: true } },
    },
  });

  if (!existing) return apiError("Publication not found.", 404);

  const body = await parseJsonBody(request, publicationPatchSchema);
  if ("response" in body) return body.response;

  const patch = body.data;
  const data: Record<string, unknown> = {};

  // --- Slug -----------------------------------------------------------
  if (patch.slug !== undefined) {
    const nextSlug = slugify(patch.slug);

    if (!isValidSlug(nextSlug)) {
      return apiError("That URL slug is not valid.", 400, {
        slug: ["Use lowercase letters, numbers and hyphens"],
      });
    }

    if (isReservedSlug(nextSlug)) {
      return apiError(`"${nextSlug}" is reserved by the platform.`, 400, {
        slug: ["This slug is reserved"],
      });
    }

    if (nextSlug !== existing.slug) {
      const clash = await prisma.publication.findFirst({
        where: { slug: nextSlug, id: { not: id } },
        select: { id: true },
      });

      if (clash) {
        return apiError("Another publication already uses that slug.", 409, {
          slug: ["Slug already in use"],
        });
      }

      data.slug = nextSlug;
    }
  }

  // --- Plain fields ----------------------------------------------------
  if (patch.title !== undefined) data.title = patch.title;
  if (patch.excerpt !== undefined) data.excerpt = patch.excerpt ?? null;
  if (patch.template !== undefined) data.template = patch.template;
  if (patch.coverImageUrl !== undefined) data.coverImageUrl = patch.coverImageUrl ?? null;
  if (patch.coverImageAlt !== undefined) data.coverImageAlt = patch.coverImageAlt ?? null;
  if (patch.seoTitle !== undefined) data.seoTitle = patch.seoTitle ?? null;
  if (patch.seoDescription !== undefined) data.seoDescription = patch.seoDescription ?? null;

  // --- Category --------------------------------------------------------
  if (patch.categoryId !== undefined) {
    if (patch.categoryId) {
      const category = await prisma.publicationCategory.findUnique({
        where: { id: patch.categoryId },
        select: { id: true },
      });

      if (!category) {
        return apiError("That category no longer exists.", 400, {
          categoryId: ["Unknown category"],
        });
      }
    }

    data.categoryId = patch.categoryId ?? null;
  }

  // --- Content ---------------------------------------------------------
  if (patch.content !== undefined) {
    data.content = patch.content as never;
    // Recompute once, here, so every read is free (Stage 4 note).
    data.readingTime = estimateReadingTime(patch.content);
  }

  if (Object.keys(data).length === 0) {
    return apiSuccess({ id }, "Nothing to update.");
  }

  const updated = await prisma.publication.update({
    where: { id },
    data,
    select: {
      id: true,
      slug: true,
      title: true,
      status: true,
      updatedAt: true,
      readingTime: true,
      category: { select: { slug: true } },
    },
  });

  await recordAudit({
    staffId: auth.staff.staffId,
    action: "PUBLICATION_UPDATED",
    publicationId: updated.id,
    entityType: "publication",
    summary: `Updated "${updated.title}"`,
    // Field NAMES only, never values: a details blob full of content
    // duplicates the publication in a table nobody prunes.
    details: { fields: Object.keys(data) },
  });

  // Only a live publication has public pages worth clearing.
  if (updated.status === "PUBLISHED") {
    revalidatePublicPages(updated.slug, updated.category?.slug);

    // The old URL must be cleared too, or the stale copy lingers.
    if (data.slug && existing.slug !== updated.slug) {
      revalidatePublicPages(existing.slug, existing.category?.slug);
    }
  }

  return apiSuccess(updated, "Saved.");
}

// --- DELETE ---------------------------------------------------------------

export async function DELETE(_request: Request, { params }: RouteContext) {
  const auth = await requireStudioApi(EDITORIAL_PERMISSIONS.PUBLICATIONS_DELETE);
  if ("response" in auth) return auth.response;

  const { id } = await params;

  const existing = await prisma.publication.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      category: { select: { slug: true } },
    },
  });

  if (!existing) return apiError("Publication not found.", 404);

  /**
   * A published publication cannot be deleted directly.
   *
   * §13 of the plan separates deletion from archiving. The practical reason:
   * a live URL may be in a WhatsApp message, a Facebook post or Google's
   * index. Archive first, see what breaks, delete later. Forcing the two-step
   * makes accidental destruction of an indexed page impossible.
   */
  if (existing.status === "PUBLISHED") {
    return apiError(
      "Archive this publication before deleting it. " +
        "Deleting a live page breaks links that may already be shared.",
      409,
    );
  }

  // Record the audit entry BEFORE the delete: EditorialAuditLog.publicationId
  // is SetNull, so the row survives but loses its link. Capturing the title
  // and slug in `details` keeps the entry readable.
  await recordAudit({
    staffId: auth.staff.staffId,
    action: "PUBLICATION_DELETED",
    publicationId: existing.id,
    entityType: "publication",
    summary: `Deleted "${existing.title}"`,
    details: { slug: existing.slug, status: existing.status },
  });

  // EditorialPlacement cascades; the audit row's FK becomes null.
  await prisma.publication.delete({ where: { id } });

  revalidatePublicPages(existing.slug, existing.category?.slug);

  return apiSuccess({ id }, "Publication deleted.");
}
```

### 10A.4 — Publish, archive, restore, duplicate

🆕 **`apps/editorial/app/api/publications/[id]/publish/route.ts`**

```ts
import {
  EDITORIAL_PERMISSIONS,
  checkPublishability,
  parseContentDocument,
} from "@trip-bazar/editorial-core";
import { prisma } from "@trip-bazar/database";

import { recordAudit } from "@/lib/audit";
import { apiError, apiSuccess, requireStudioApi } from "@/lib/api";
import { revalidatePublicPages } from "@/lib/revalidate";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * POST /explore/api/publications/:id/publish
 *
 * The one operation that makes content public. Guarded by its own permission
 * so that an Editorial Author can write everything and publish nothing.
 */
export async function POST(_request: Request, { params }: RouteContext) {
  const auth = await requireStudioApi(EDITORIAL_PERMISSIONS.PUBLICATIONS_PUBLISH);
  if ("response" in auth) return auth.response;

  const { id } = await params;

  const publication = await prisma.publication.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      template: true,
      status: true,
      content: true,
      coverImageUrl: true,
      coverImageAlt: true,
      seoTitle: true,
      seoDescription: true,
      categoryId: true,
      firstPublishedAt: true,
      category: { select: { slug: true } },
    },
  });

  if (!publication) return apiError("Publication not found.", 404);

  // Re-validate on the server. The editor shows the same checklist, but the
  // UI is advisory; this is the gate. Never trust a client-side check.
  const readiness = checkPublishability({
    title: publication.title,
    slug: publication.slug,
    template: publication.template,
    content: parseContentDocument(publication.content),
    categoryId: publication.categoryId,
    excerpt: publication.excerpt,
    coverImageUrl: publication.coverImageUrl,
    coverImageAlt: publication.coverImageAlt,
    seoTitle: publication.seoTitle,
    seoDescription: publication.seoDescription,
  });

  if (!readiness.canPublish) {
    return apiError("This publication is not ready to publish.", 400, {
      publish: readiness.issues
        .filter((issue) => issue.severity === "error")
        .map((issue) => issue.message),
    });
  }

  const now = new Date();
  const isFirstPublish = publication.firstPublishedAt === null;

  const updated = await prisma.publication.update({
    where: { id },
    data: {
      status: "PUBLISHED",
      publishedAt: now,
      // Written exactly once, ever.
      ...(isFirstPublish ? { firstPublishedAt: now } : {}),
      // Publishing out of the archive clears the archive timestamp.
      archivedAt: null,
    },
    select: { id: true, slug: true, title: true, publishedAt: true, status: true },
  });

  await recordAudit({
    staffId: auth.staff.staffId,
    action: "PUBLICATION_PUBLISHED",
    publicationId: updated.id,
    entityType: "publication",
    summary: `Published "${updated.title}"`,
    details: {
      firstPublish: isFirstPublish,
      previousStatus: publication.status,
      warnings: readiness.issues
        .filter((issue) => issue.severity === "warning")
        .map((issue) => issue.field),
    },
  });

  revalidatePublicPages(updated.slug, publication.category?.slug);

  return apiSuccess(updated, "Published.");
}
```

🆕 **`apps/editorial/app/api/publications/[id]/archive/route.ts`**

```ts
import { EDITORIAL_PERMISSIONS } from "@trip-bazar/editorial-core";
import { prisma } from "@trip-bazar/database";
import { z } from "zod";

import { recordAudit } from "@/lib/audit";
import { apiError, apiSuccess, parseJsonBody, requireStudioApi } from "@/lib/api";
import { revalidatePublicPages } from "@/lib/revalidate";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

const archiveSchema = z.object({
  /** "archive" hides it from the public; "restore" returns it to DRAFT. */
  action: z.enum(["archive", "restore"]).default("archive"),
});

export async function POST(request: Request, { params }: RouteContext) {
  const auth = await requireStudioApi(EDITORIAL_PERMISSIONS.PUBLICATIONS_ARCHIVE);
  if ("response" in auth) return auth.response;

  const { id } = await params;

  const body = await parseJsonBody(request, archiveSchema);
  if ("response" in body) return body.response;

  const publication = await prisma.publication.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      category: { select: { slug: true } },
    },
  });

  if (!publication) return apiError("Publication not found.", 404);

  const archiving = body.data.action === "archive";

  if (archiving && publication.status === "ARCHIVED") {
    return apiSuccess({ id }, "Already archived.");
  }

  if (!archiving && publication.status !== "ARCHIVED") {
    return apiError("Only an archived publication can be restored.", 409);
  }

  const updated = await prisma.publication.update({
    where: { id },
    data: archiving
      ? { status: "ARCHIVED", archivedAt: new Date() }
      : // Restore to DRAFT, never straight to PUBLISHED: going live again
        // is a publish decision and needs the publish permission.
        { status: "DRAFT", archivedAt: null },
    select: { id: true, status: true, slug: true, title: true },
  });

  // Archiving removes it from the homepage; the placements go with it.
  if (archiving) {
    await prisma.editorialPlacement.deleteMany({ where: { publicationId: id } });
  }

  await recordAudit({
    staffId: auth.staff.staffId,
    action: archiving ? "PUBLICATION_ARCHIVED" : "PUBLICATION_RESTORED",
    publicationId: updated.id,
    entityType: "publication",
    summary: archiving
      ? `Archived "${updated.title}"`
      : `Restored "${updated.title}" to draft`,
    details: { previousStatus: publication.status },
  });

  revalidatePublicPages(updated.slug, publication.category?.slug);

  return apiSuccess(updated, archiving ? "Archived." : "Restored to draft.");
}
```

💡 **Archiving deletes the placements.** Without that line, an archived publication would stay in
the `FEATURED` slot. The public query filters on status, so nothing would render — the homepage
would simply have no Featured section and nobody would understand why. Cleaning up the placement
makes the Studio's homepage manager show the truth.

🆕 **`apps/editorial/app/api/publications/[id]/duplicate/route.ts`**

```ts
import {
  EDITORIAL_PERMISSIONS,
  makeUniqueSlug,
} from "@trip-bazar/editorial-core";
import { prisma } from "@trip-bazar/database";

import { recordAudit } from "@/lib/audit";
import { apiError, apiSuccess, requireStudioApi } from "@/lib/api";
import { getTakenSlugs } from "@/lib/queries/studio";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * Duplicating is how staff reuse structure: a "Visa checklist" for India
 * becomes the starting point for Thailand without rebuilding twelve blocks.
 *
 * Requires CREATE, not UPDATE: the result is a new publication.
 */
export async function POST(_request: Request, { params }: RouteContext) {
  const auth = await requireStudioApi(EDITORIAL_PERMISSIONS.PUBLICATIONS_CREATE);
  if ("response" in auth) return auth.response;

  const { id } = await params;

  const source = await prisma.publication.findUnique({
    where: { id },
    select: {
      title: true,
      slug: true,
      excerpt: true,
      template: true,
      content: true,
      coverImageUrl: true,
      coverImageAlt: true,
      seoTitle: true,
      seoDescription: true,
      categoryId: true,
      readingTime: true,
    },
  });

  if (!source) return apiError("Publication not found.", 404);

  const taken = await getTakenSlugs();

  const copy = await prisma.publication.create({
    data: {
      title: `${source.title} (copy)`.slice(0, 180),
      slug: makeUniqueSlug(`${source.slug}-copy`.slice(0, 180), taken),
      excerpt: source.excerpt,
      template: source.template,
      // A duplicate is ALWAYS a draft, with no publication dates.
      // Copying publishedAt would put an unreviewed clone straight onto
      // the public site.
      status: "DRAFT",
      publishedAt: null,
      firstPublishedAt: null,
      archivedAt: null,
      content: source.content as never,
      coverImageUrl: source.coverImageUrl,
      coverImageAlt: source.coverImageAlt,
      // SEO fields are NOT copied: two pages with identical titles and
      // descriptions is exactly the duplicate content Google penalises.
      seoTitle: null,
      seoDescription: null,
      categoryId: source.categoryId,
      readingTime: source.readingTime,
      // The duplicate belongs to whoever made it.
      authorId: auth.staff.staffId,
    },
    select: { id: true, slug: true, title: true },
  });

  await recordAudit({
    staffId: auth.staff.staffId,
    action: "PUBLICATION_DUPLICATED",
    publicationId: copy.id,
    entityType: "publication",
    summary: `Duplicated "${source.title}"`,
    details: { sourceSlug: source.slug, newSlug: copy.slug },
  });

  return apiSuccess(copy, "Duplicate created as a draft.", 201);
}
```

<details>
<summary><b>The complete API surface, and which permission each route demands</b></summary>

| Method | Path | Permission |
|---|---|---|
| `GET` | `/explore/api/publications` | `editorial.publications.read` |
| `POST` | `/explore/api/publications` | `editorial.publications.create` |
| `GET` | `/explore/api/publications/:id` | `editorial.publications.read` |
| `PATCH` | `/explore/api/publications/:id` | `editorial.publications.update` |
| `DELETE` | `/explore/api/publications/:id` | `editorial.publications.delete` |
| `POST` | `/explore/api/publications/:id/publish` | `editorial.publications.publish` |
| `POST` | `/explore/api/publications/:id/archive` | `editorial.publications.archive` |
| `POST` | `/explore/api/publications/:id/duplicate` | `editorial.publications.create` |
| `GET/POST` | `/explore/api/categories` | `editorial.categories.read` / `.create` |
| `PATCH/DELETE` | `/explore/api/categories/:id` | `editorial.categories.update` / `.delete` |
| `GET/POST` | `/explore/api/media` | `editorial.media.read` / `.upload` |
| `DELETE` | `/explore/api/media/:id` | `editorial.media.delete` |
| `GET/PATCH` | `/explore/api/homepage` | `editorial.homepage.read` / `.update` |
| `PUT` | `/explore/api/homepage/placements` | `editorial.homepage.update` |

**Publish and archive are separate verbs on separate routes, not a `status` field on PATCH.**
If status were just another PATCH field, `editorial.publications.update` would implicitly grant
publishing, and the Editorial Author role would be meaningless. Modelling state transitions as
dedicated endpoints is what makes per-transition permissions possible.

</details>

### 10A.5 — Row actions

🆕 **`apps/editorial/components/studio/publication-row-actions.tsx`**

```tsx
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { apiPath } from "@/lib/api";

type Permissions = {
  canCreate: boolean;
  canUpdate: boolean;
  canPublish: boolean;
  canArchive: boolean;
  canDelete: boolean;
};

export function PublicationRowActions({
  publication,
  permissions,
}: {
  publication: { id: string; slug: string; title: string; status: string };
  permissions: Permissions;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [busy, setBusy] = useState(false);

  async function call(path: string, method: "POST" | "DELETE", body?: unknown) {
    setBusy(true);

    try {
      const response = await fetch(apiPath(path), {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        // A plain alert is fine for a first version. Swap in a toast later;
        // what matters now is that the staff member always learns WHY,
        // which is why the API returns specific messages.
        const detail = result.errors?.publish?.join("\n") ?? "";
        window.alert(`${result.message ?? "Action failed."}\n\n${detail}`.trim());
        return;
      }

      // refresh() re-runs the server component and re-fetches the table.
      startTransition(() => router.refresh());
    } catch {
      window.alert("Could not reach the server. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  const disabled = busy || isPending;

  return (
    <div className="data-table-actions">
      {permissions.canUpdate ? (
        <Link
          className="button button-outline button-small"
          href={`/studio/publications/${publication.id}`}
        >
          Edit
        </Link>
      ) : null}

      <Link
        className="button button-ghost button-small"
        href={
          publication.status === "PUBLISHED"
            ? `/publication/${publication.slug}`
            : `/studio/publications/${publication.id}/preview`
        }
      >
        {publication.status === "PUBLISHED" ? "View" : "Preview"}
      </Link>

      {permissions.canPublish && publication.status !== "PUBLISHED" ? (
        <button
          type="button"
          className="button button-cyan button-small"
          disabled={disabled}
          onClick={() => call(`/publications/${publication.id}/publish`, "POST")}
        >
          Publish
        </button>
      ) : null}

      {permissions.canArchive && publication.status === "PUBLISHED" ? (
        <button
          type="button"
          className="button button-outline button-small"
          disabled={disabled}
          onClick={() => {
            if (
              window.confirm(
                `Archive "${publication.title}"?\n\n` +
                  "It will be removed from Explore and from the homepage. " +
                  "Existing links will stop working. You can restore it later.",
              )
            ) {
              call(`/publications/${publication.id}/archive`, "POST", {
                action: "archive",
              });
            }
          }}
        >
          Archive
        </button>
      ) : null}

      {permissions.canArchive && publication.status === "ARCHIVED" ? (
        <button
          type="button"
          className="button button-outline button-small"
          disabled={disabled}
          onClick={() =>
            call(`/publications/${publication.id}/archive`, "POST", {
              action: "restore",
            })
          }
        >
          Restore
        </button>
      ) : null}

      {permissions.canCreate ? (
        <button
          type="button"
          className="button button-ghost button-small"
          disabled={disabled}
          onClick={() => call(`/publications/${publication.id}/duplicate`, "POST")}
        >
          Duplicate
        </button>
      ) : null}

      {permissions.canDelete && publication.status !== "PUBLISHED" ? (
        <button
          type="button"
          className="button button-ghost button-small"
          style={{ color: "var(--danger)" }}
          disabled={disabled}
          onClick={() => {
            if (
              window.confirm(
                `Permanently delete "${publication.title}"?\n\n` +
                  "This cannot be undone.",
              )
            ) {
              call(`/publications/${publication.id}`, "DELETE");
            }
          }}
        >
          Delete
        </button>
      ) : null}
    </div>
  );
}
```

💡 **`window.confirm` for destructive actions.** It is not pretty, but it is *synchronous, native,
keyboard-accessible, and impossible to mis-wire*. A custom modal is a nicer thing to build in
version two; shipping destructive buttons with no confirmation at all is never acceptable, and a
half-finished custom modal is worse than the native one.

### 🧪 Verify Stage 10A

With a Super Admin session cookie in your browser, from the browser console on
`localhost:3001/explore/studio`:

```js
// Create
const created = await fetch("/explore/api/publications", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ title: "Dhaka to Kolkata by train", template: "STEP_BY_STEP_GUIDE" }),
}).then((r) => r.json());
console.log(created);

// Publishing an empty draft must FAIL with a clear reason
console.log(await fetch(`/explore/api/publications/${created.data.id}/publish`, {
  method: "POST",
}).then((r) => r.json()));
// → { success: false, errors: { publish: ["Add at least one heading, paragraph, ..."] } }
```

Then confirm permission enforcement: sign in as the `Editorial Author` staff member and repeat the
publish call. It must return **403**, not 400.

---

### 10B.1 — Immutable editor operations

🆕 **`apps/editorial/lib/editor/factory.ts`**

```ts
import {
  CONTENT_DOCUMENT_VERSION,
  type ContentBlock,
  type ContentBlockType,
  type ContentColumn,
  type ContentDocument,
  type ContentRow,
} from "@trip-bazar/editorial-core";

/**
 * Short, URL-safe, collision-resistant ids for blocks, rows and columns.
 *
 * crypto.randomUUID() exists in every browser Next.js 16 supports, but only in
 * a secure context — and `http://localhost` counts as secure, so this is safe
 * in development too. The fallback covers an old mobile browser.
 */
function createId(prefix: string): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);

  return `${prefix}-${random}`;
}

// --- Factories ------------------------------------------------------------

/**
 * Builds a new block with sensible, SCHEMA-VALID defaults.
 *
 * Every default must satisfy the Zod schema, or the publishability check
 * fails the moment a block is added and the staff member sees an error they
 * did not cause. Where a schema requires a non-empty value (heading text,
 * image alt) the default is placeholder prose, not "".
 */
export function createBlock(type: ContentBlockType): ContentBlock {
  const id = createId("b");

  switch (type) {
    case "heading":
      return { id, type: "heading", level: 2, text: "Section heading" };

    case "paragraph":
      return { id, type: "paragraph", text: "Write the explanation here." };

    case "callout":
      return {
        id,
        type: "callout",
        tone: "info",
        title: "Good to know",
        text: "Add the important detail here.",
      };

    case "image":
      return { id, type: "image", url: "/placeholder.png", alt: "Describe this image" };

    case "gallery":
      return {
        id,
        type: "gallery",
        items: [
          { url: "/placeholder.png", alt: "Describe this image" },
          { url: "/placeholder.png", alt: "Describe this image" },
        ],
      };

    case "steps":
      return {
        id,
        type: "steps",
        items: [
          { title: "First step", text: "" },
          { title: "Second step", text: "" },
        ],
      };

    case "checklist":
      return { id, type: "checklist", title: "Prepare these", items: ["First item"] };

    case "comparison":
      return {
        id,
        type: "comparison",
        headers: ["Feature", "Option A", "Option B"],
        rows: [["Cost", "", ""]],
      };

    case "faq":
      return {
        id,
        type: "faq",
        items: [{ question: "Common question?", answer: "The answer." }],
      };

    case "service-cta":
      return {
        id,
        type: "service-cta",
        title: "Need help with this?",
        text: "Our team can check current availability and reply with options.",
        label: "Talk to us",
        href: "https://wa.me/8801600215951",
      };

    case "link":
      return { id, type: "link", label: "Related page", href: "https://" };

    case "pdf":
      return { id, type: "pdf", label: "Download the form", href: "https://" };

    default: {
      const unreachable: never = type;
      throw new Error(`Unknown block type: ${String(unreachable)}`);
    }
  }
}

export function createColumn(): ContentColumn {
  return { id: createId("c"), blocks: [] };
}

export function createRow(columnCount: 1 | 2 | 3): ContentRow {
  return {
    id: createId("r"),
    columns: Array.from({ length: columnCount }, createColumn),
  };
}

export function createDocument(): ContentDocument {
  return { version: CONTENT_DOCUMENT_VERSION, rows: [] };
}

// --- Pure operations ------------------------------------------------------
//
// Every function below returns a NEW document. Nothing is mutated.
//
// Why that matters in React: `setState(document)` with a mutated object is
// the same reference, so React skips the re-render and the editor appears
// frozen. Returning new objects is not a style preference here; it is what
// makes the UI update at all. It also makes undo trivial to add later —
// just keep the previous documents in an array.

export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length || from === to) return [...items];

  const next = [...items];
  const [moved] = next.splice(from, 1);
  if (moved !== undefined) next.splice(to, 0, moved);
  return next;
}

export function addRow(
  document: ContentDocument,
  columnCount: 1 | 2 | 3,
): ContentDocument {
  return { ...document, rows: [...document.rows, createRow(columnCount)] };
}

export function removeRow(
  document: ContentDocument,
  rowId: string,
): ContentDocument {
  return { ...document, rows: document.rows.filter((row) => row.id !== rowId) };
}

export function moveRow(
  document: ContentDocument,
  rowId: string,
  direction: -1 | 1,
): ContentDocument {
  const index = document.rows.findIndex((row) => row.id === rowId);
  if (index === -1) return document;

  return { ...document, rows: moveItem(document.rows, index, index + direction) };
}

/**
 * Changes a row's column count.
 *
 * Shrinking 3 → 1 would drop two columns of work, so the blocks from the
 * removed columns are APPENDED to the first column instead. Nothing a staff
 * member typed is ever silently destroyed by a layout change.
 */
export function setRowColumns(
  document: ContentDocument,
  rowId: string,
  columnCount: 1 | 2 | 3,
): ContentDocument {
  return {
    ...document,
    rows: document.rows.map((row) => {
      if (row.id !== rowId) return row;
      if (row.columns.length === columnCount) return row;

      if (columnCount > row.columns.length) {
        const extra = Array.from(
          { length: columnCount - row.columns.length },
          createColumn,
        );
        return { ...row, columns: [...row.columns, ...extra] };
      }

      const kept = row.columns.slice(0, columnCount);
      const orphaned = row.columns.slice(columnCount).flatMap((c) => c.blocks);
      const first = kept[0];

      if (!first) return row;

      return {
        ...row,
        columns: [
          { ...first, blocks: [...first.blocks, ...orphaned] },
          ...kept.slice(1),
        ],
      };
    }),
  };
}

function mapColumn(
  document: ContentDocument,
  columnId: string,
  update: (column: ContentColumn) => ContentColumn,
): ContentDocument {
  return {
    ...document,
    rows: document.rows.map((row) => ({
      ...row,
      columns: row.columns.map((column) =>
        column.id === columnId ? update(column) : column,
      ),
    })),
  };
}

export function addBlock(
  document: ContentDocument,
  columnId: string,
  type: ContentBlockType,
): ContentDocument {
  return mapColumn(document, columnId, (column) => ({
    ...column,
    blocks: [...column.blocks, createBlock(type)],
  }));
}

export function updateBlock(
  document: ContentDocument,
  blockId: string,
  patch: Partial<ContentBlock>,
): ContentDocument {
  return {
    ...document,
    rows: document.rows.map((row) => ({
      ...row,
      columns: row.columns.map((column) => ({
        ...column,
        blocks: column.blocks.map((block) =>
          block.id === blockId
            ? ({ ...block, ...patch } as ContentBlock)
            : block,
        ),
      })),
    })),
  };
}

export function removeBlock(
  document: ContentDocument,
  columnId: string,
  blockId: string,
): ContentDocument {
  return mapColumn(document, columnId, (column) => ({
    ...column,
    blocks: column.blocks.filter((block) => block.id !== blockId),
  }));
}

export function moveBlock(
  document: ContentDocument,
  columnId: string,
  blockId: string,
  direction: -1 | 1,
): ContentDocument {
  return mapColumn(document, columnId, (column) => {
    const index = column.blocks.findIndex((block) => block.id === blockId);
    if (index === -1) return column;

    return { ...column, blocks: moveItem(column.blocks, index, index + direction) };
  });
}
```

💡 **Every function here is pure: same input, same output, no side effects, no `document` mutation.**
That is what makes them unit-testable without React, a browser or a database (Stage 15), and it is
why reorder buttons are enough — drag-and-drop would be a different *input method* for the exact
same `moveItem` call. Build the model first; fancier input is a later, optional layer.

### 10B.2 — Block forms

🆕 **`apps/editorial/components/studio/editor/block-fields.tsx`**

<details>
<summary><b>Full file — one form per block type (click to expand)</b></summary>

```tsx
"use client";

import {
  CALLOUT_TONES,
  type CalloutBlock,
  type ChecklistBlock,
  type ComparisonBlock,
  type ContentBlock,
  type FaqBlock,
  type GalleryBlock,
  type HeadingBlock,
  type ImageBlock,
  type LinkBlock,
  type ParagraphBlock,
  type PdfBlock,
  type ServiceCtaBlock,
  type StepsBlock,
} from "@trip-bazar/editorial-core";

type Update = (patch: Partial<ContentBlock>) => void;

/** A labelled text input with a character counter. */
function TextField({
  label,
  value,
  onChange,
  max,
  placeholder,
  hint,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  max: number;
  placeholder?: string;
  hint?: string;
  multiline?: boolean;
}) {
  const id = `${label.toLowerCase().replace(/\s+/g, "-")}-${Math.random().toString(36).slice(2, 7)}`;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {multiline ? (
        <textarea
          id={id}
          value={value}
          maxLength={max}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input
          id={id}
          type="text"
          value={value}
          maxLength={max}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {hint ? <span className="field-hint">{hint}</span> : null}
      <span className="field-counter" data-over={value.length > max}>
        {value.length} / {max}
      </span>
    </div>
  );
}

/** Add / remove / reorder controls for a list of sub-items. */
function ListControls({
  index,
  total,
  onMove,
  onRemove,
  canRemove,
}: {
  index: number;
  total: number;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
  canRemove: boolean;
}) {
  return (
    <div className="cluster" style={{ gap: 4 }}>
      <button
        type="button"
        className="editor-icon-button"
        aria-label="Move up"
        disabled={index === 0}
        onClick={() => onMove(-1)}
      >
        ↑
      </button>
      <button
        type="button"
        className="editor-icon-button"
        aria-label="Move down"
        disabled={index === total - 1}
        onClick={() => onMove(1)}
      >
        ↓
      </button>
      <button
        type="button"
        className="editor-icon-button"
        data-variant="danger"
        aria-label="Remove"
        disabled={!canRemove}
        onClick={onRemove}
      >
        ×
      </button>
    </div>
  );
}

function move<T>(items: readonly T[], from: number, direction: -1 | 1): T[] {
  const to = from + direction;
  if (to < 0 || to >= items.length) return [...items];
  const next = [...items];
  const [moved] = next.splice(from, 1);
  if (moved !== undefined) next.splice(to, 0, moved);
  return next;
}

// --- Per-type forms -------------------------------------------------------

function HeadingFields({ block, update }: { block: HeadingBlock; update: Update }) {
  return (
    <>
      <div className="field">
        <label htmlFor={`${block.id}-level`}>Level</label>
        <select
          id={`${block.id}-level`}
          value={block.level}
          onChange={(event) =>
            update({ level: Number(event.target.value) as 2 | 3 | 4 })
          }
        >
          <option value={2}>Main section (H2)</option>
          <option value={3}>Sub-section (H3)</option>
          <option value={4}>Minor heading (H4)</option>
        </select>
        <span className="field-hint">
          The publication title is already the page&apos;s H1.
        </span>
      </div>
      <TextField
        label="Heading text"
        value={block.text}
        max={160}
        onChange={(text) => update({ text })}
      />
    </>
  );
}

function ParagraphFields({ block, update }: { block: ParagraphBlock; update: Update }) {
  return (
    <TextField
      label="Paragraph"
      value={block.text}
      max={4000}
      multiline
      hint="Line breaks are preserved. Keep paragraphs short and scannable."
      onChange={(text) => update({ text })}
    />
  );
}

function CalloutFields({ block, update }: { block: CalloutBlock; update: Update }) {
  return (
    <>
      <div className="field">
        <label htmlFor={`${block.id}-tone`}>Tone</label>
        <select
          id={`${block.id}-tone`}
          value={block.tone}
          onChange={(event) =>
            update({ tone: event.target.value as CalloutBlock["tone"] })
          }
        >
          {CALLOUT_TONES.map((tone) => (
            <option key={tone} value={tone}>
              {tone === "info" ? "Information (blue)" : null}
              {tone === "warning" ? "Important (orange)" : null}
              {tone === "success" ? "Good to know (green)" : null}
            </option>
          ))}
        </select>
      </div>
      <TextField
        label="Title (optional)"
        value={block.title ?? ""}
        max={160}
        onChange={(title) => update({ title: title || undefined })}
      />
      <TextField
        label="Text"
        value={block.text}
        max={1200}
        multiline
        onChange={(text) => update({ text })}
      />
    </>
  );
}

function ImageFields({
  block,
  update,
  onPickImage,
}: {
  block: ImageBlock;
  update: Update;
  onPickImage?: (apply: (url: string, alt: string) => void) => void;
}) {
  return (
    <>
      <div className="field">
        <label htmlFor={`${block.id}-url`}>Image</label>
        <div className="cluster">
          <input
            id={`${block.id}-url`}
            type="text"
            value={block.url}
            onChange={(event) => update({ url: event.target.value })}
            placeholder="/uploads/… or https://…"
          />
          {onPickImage ? (
            <button
              type="button"
              className="button button-outline button-small"
              onClick={() =>
                onPickImage((url, alt) =>
                  update({ url, alt: alt || block.alt }),
                )
              }
            >
              Choose
            </button>
          ) : null}
        </div>
      </div>
      <TextField
        label="Alt text"
        value={block.alt}
        max={200}
        hint="Required. Describe what the image shows for screen readers and for when it fails to load."
        onChange={(alt) => update({ alt })}
      />
      <TextField
        label="Caption (optional)"
        value={block.caption ?? ""}
        max={240}
        onChange={(caption) => update({ caption: caption || undefined })}
      />
    </>
  );
}

function GalleryFields({
  block,
  update,
  onPickImage,
}: {
  block: GalleryBlock;
  update: Update;
  onPickImage?: (apply: (url: string, alt: string) => void) => void;
}) {
  const setItems = (items: GalleryBlock["items"]) => update({ items });

  return (
    <>
      <TextField
        label="Gallery title (optional)"
        value={block.title ?? ""}
        max={160}
        onChange={(title) => update({ title: title || undefined })}
      />

      {block.items.map((item, index) => (
        <div
          key={index}
          style={{
            padding: 10,
            marginBottom: 8,
            border: "1px solid var(--line)",
            borderRadius: 9,
          }}
        >
          <div className="editor-block-head">
            <span className="editor-block-type">Image {index + 1}</span>
            <ListControls
              index={index}
              total={block.items.length}
              canRemove={block.items.length > 2}
              onMove={(direction) => setItems(move(block.items, index, direction))}
              onRemove={() => setItems(block.items.filter((_, i) => i !== index))}
            />
          </div>

          <div className="field">
            <label htmlFor={`${block.id}-${index}-url`}>URL</label>
            <div className="cluster">
              <input
                id={`${block.id}-${index}-url`}
                type="text"
                value={item.url}
                onChange={(event) =>
                  setItems(
                    block.items.map((current, i) =>
                      i === index ? { ...current, url: event.target.value } : current,
                    ),
                  )
                }
              />
              {onPickImage ? (
                <button
                  type="button"
                  className="button button-outline button-small"
                  onClick={() =>
                    onPickImage((url, alt) =>
                      setItems(
                        block.items.map((current, i) =>
                          i === index
                            ? { ...current, url, alt: alt || current.alt }
                            : current,
                        ),
                      ),
                    )
                  }
                >
                  Choose
                </button>
              ) : null}
            </div>
          </div>

          <TextField
            label="Alt text"
            value={item.alt}
            max={200}
            onChange={(alt) =>
              setItems(
                block.items.map((current, i) =>
                  i === index ? { ...current, alt } : current,
                ),
              )
            }
          />
        </div>
      ))}

      <button
        type="button"
        className="button button-outline button-small"
        disabled={block.items.length >= 12}
        onClick={() =>
          setItems([...block.items, { url: "/placeholder.png", alt: "Describe this image" }])
        }
      >
        Add image ({block.items.length}/12)
      </button>
    </>
  );
}

function StepsFields({ block, update }: { block: StepsBlock; update: Update }) {
  const setItems = (items: StepsBlock["items"]) => update({ items });

  return (
    <>
      <TextField
        label="Title (optional)"
        value={block.title ?? ""}
        max={160}
        onChange={(title) => update({ title: title || undefined })}
      />

      {block.items.map((item, index) => (
        <div
          key={index}
          style={{
            padding: 10,
            marginBottom: 8,
            border: "1px solid var(--line)",
            borderRadius: 9,
          }}
        >
          <div className="editor-block-head">
            <span className="editor-block-type">Step {index + 1}</span>
            <ListControls
              index={index}
              total={block.items.length}
              canRemove={block.items.length > 2}
              onMove={(direction) => setItems(move(block.items, index, direction))}
              onRemove={() => setItems(block.items.filter((_, i) => i !== index))}
            />
          </div>

          <TextField
            label="Step title"
            value={item.title}
            max={160}
            onChange={(title) =>
              setItems(
                block.items.map((current, i) =>
                  i === index ? { ...current, title } : current,
                ),
              )
            }
          />
          <TextField
            label="Explanation (optional)"
            value={item.text ?? ""}
            max={1200}
            multiline
            onChange={(text) =>
              setItems(
                block.items.map((current, i) =>
                  i === index ? { ...current, text: text || undefined } : current,
                ),
              )
            }
          />
        </div>
      ))}

      <button
        type="button"
        className="button button-outline button-small"
        disabled={block.items.length >= 25}
        onClick={() => setItems([...block.items, { title: "Next step", text: "" }])}
      >
        Add step ({block.items.length}/25)
      </button>
    </>
  );
}

function ChecklistFields({ block, update }: { block: ChecklistBlock; update: Update }) {
  const setItems = (items: string[]) => update({ items });

  return (
    <>
      <TextField
        label="Title (optional)"
        value={block.title ?? ""}
        max={160}
        onChange={(title) => update({ title: title || undefined })}
      />

      {block.items.map((item, index) => (
        <div key={index} className="cluster" style={{ marginBottom: 6 }}>
          <input
            type="text"
            value={item}
            maxLength={300}
            aria-label={`Checklist item ${index + 1}`}
            style={{
              flex: 1,
              padding: "9px 12px",
              border: "1px solid var(--line-strong)",
              borderRadius: 9,
              fontSize: 14,
            }}
            onChange={(event) =>
              setItems(
                block.items.map((current, i) =>
                  i === index ? event.target.value : current,
                ),
              )
            }
          />
          <ListControls
            index={index}
            total={block.items.length}
            canRemove={block.items.length > 1}
            onMove={(direction) => setItems(move(block.items, index, direction))}
            onRemove={() => setItems(block.items.filter((_, i) => i !== index))}
          />
        </div>
      ))}

      <button
        type="button"
        className="button button-outline button-small"
        disabled={block.items.length >= 40}
        onClick={() => setItems([...block.items, ""])}
      >
        Add item ({block.items.length}/40)
      </button>
    </>
  );
}

function ComparisonFields({ block, update }: { block: ComparisonBlock; update: Update }) {
  /**
   * Adding or removing a column MUST resize every row at the same time.
   * The Zod schema refines that every row length equals headers.length,
   * so an inconsistent table cannot be saved — handling it here means the
   * staff member never sees that error.
   */
  function setColumnCount(count: number) {
    const headers = Array.from(
      { length: count },
      (_, i) => block.headers[i] ?? `Column ${i + 1}`,
    );
    const rows = block.rows.map((row) =>
      Array.from({ length: count }, (_, i) => row[i] ?? ""),
    );
    update({ headers, rows });
  }

  return (
    <>
      <TextField
        label="Table title (optional)"
        value={block.title ?? ""}
        max={160}
        onChange={(title) => update({ title: title || undefined })}
      />

      <div className="field">
        <label>Column headings</label>
        {block.headers.map((header, index) => (
          <input
            key={index}
            type="text"
            value={header}
            maxLength={80}
            aria-label={`Column ${index + 1} heading`}
            style={{
              marginBottom: 6,
              padding: "9px 12px",
              border: "1px solid var(--line-strong)",
              borderRadius: 9,
              fontSize: 14,
            }}
            onChange={(event) =>
              update({
                headers: block.headers.map((current, i) =>
                  i === index ? event.target.value : current,
                ),
              })
            }
          />
        ))}
        <div className="cluster">
          <button
            type="button"
            className="button button-outline button-small"
            disabled={block.headers.length >= 5}
            onClick={() => setColumnCount(block.headers.length + 1)}
          >
            Add column
          </button>
          <button
            type="button"
            className="button button-ghost button-small"
            disabled={block.headers.length <= 2}
            onClick={() => setColumnCount(block.headers.length - 1)}
          >
            Remove column
          </button>
        </div>
      </div>

      <div className="field">
        <label>Rows</label>
        {block.rows.map((row, rowIndex) => (
          <div key={rowIndex} className="cluster" style={{ marginBottom: 6 }}>
            {row.map((cell, cellIndex) => (
              <input
                key={cellIndex}
                type="text"
                value={cell}
                maxLength={400}
                placeholder={block.headers[cellIndex] ?? ""}
                aria-label={`Row ${rowIndex + 1}, ${block.headers[cellIndex] ?? "cell"}`}
                style={{
                  flex: 1,
                  minWidth: 90,
                  padding: "9px 12px",
                  border: "1px solid var(--line-strong)",
                  borderRadius: 9,
                  fontSize: 13.5,
                }}
                onChange={(event) =>
                  update({
                    rows: block.rows.map((currentRow, r) =>
                      r === rowIndex
                        ? currentRow.map((currentCell, c) =>
                            c === cellIndex ? event.target.value : currentCell,
                          )
                        : currentRow,
                    ),
                  })
                }
              />
            ))}
            <ListControls
              index={rowIndex}
              total={block.rows.length}
              canRemove={block.rows.length > 1}
              onMove={(direction) =>
                update({ rows: move(block.rows, rowIndex, direction) })
              }
              onRemove={() =>
                update({ rows: block.rows.filter((_, r) => r !== rowIndex) })
              }
            />
          </div>
        ))}
        <button
          type="button"
          className="button button-outline button-small"
          disabled={block.rows.length >= 30}
          onClick={() =>
            update({
              rows: [...block.rows, block.headers.map(() => "")],
            })
          }
        >
          Add row ({block.rows.length}/30)
        </button>
      </div>
    </>
  );
}

function FaqFields({ block, update }: { block: FaqBlock; update: Update }) {
  const setItems = (items: FaqBlock["items"]) => update({ items });

  return (
    <>
      <TextField
        label="Title (optional)"
        value={block.title ?? ""}
        max={160}
        onChange={(title) => update({ title: title || undefined })}
      />

      {block.items.map((item, index) => (
        <div
          key={index}
          style={{
            padding: 10,
            marginBottom: 8,
            border: "1px solid var(--line)",
            borderRadius: 9,
          }}
        >
          <div className="editor-block-head">
            <span className="editor-block-type">Question {index + 1}</span>
            <ListControls
              index={index}
              total={block.items.length}
              canRemove={block.items.length > 1}
              onMove={(direction) => setItems(move(block.items, index, direction))}
              onRemove={() => setItems(block.items.filter((_, i) => i !== index))}
            />
          </div>

          <TextField
            label="Question"
            value={item.question}
            max={240}
            onChange={(question) =>
              setItems(
                block.items.map((current, i) =>
                  i === index ? { ...current, question } : current,
                ),
              )
            }
          />
          <TextField
            label="Answer"
            value={item.answer}
            max={2000}
            multiline
            onChange={(answer) =>
              setItems(
                block.items.map((current, i) =>
                  i === index ? { ...current, answer } : current,
                ),
              )
            }
          />
        </div>
      ))}

      <button
        type="button"
        className="button button-outline button-small"
        disabled={block.items.length >= 20}
        onClick={() =>
          setItems([...block.items, { question: "New question?", answer: "" }])
        }
      >
        Add question ({block.items.length}/20)
      </button>
    </>
  );
}

function ServiceCtaFields({ block, update }: { block: ServiceCtaBlock; update: Update }) {
  return (
    <>
      <TextField label="Title" value={block.title} max={160} onChange={(title) => update({ title })} />
      <TextField
        label="Text (optional)"
        value={block.text ?? ""}
        max={600}
        multiline
        onChange={(text) => update({ text: text || undefined })}
      />
      <div className="field-row">
        <TextField
          label="Button label"
          value={block.label}
          max={60}
          onChange={(label) => update({ label })}
        />
        <TextField
          label="Button link"
          value={block.href}
          max={2048}
          hint="https://…, a WhatsApp link, or a path on tripbazarbd.com starting with /"
          onChange={(href) => update({ href })}
        />
      </div>
    </>
  );
}

function LinkFields({ block, update }: { block: LinkBlock; update: Update }) {
  return (
    <>
      <TextField label="Label" value={block.label} max={200} onChange={(label) => update({ label })} />
      <TextField label="Link" value={block.href} max={2048} onChange={(href) => update({ href })} />
      <TextField
        label="Description (optional)"
        value={block.description ?? ""}
        max={300}
        onChange={(description) => update({ description: description || undefined })}
      />
    </>
  );
}

function PdfFields({ block, update }: { block: PdfBlock; update: Update }) {
  return (
    <>
      <TextField
        label="Document name"
        value={block.label}
        max={200}
        onChange={(label) => update({ label })}
      />
      <TextField label="Link" value={block.href} max={2048} onChange={(href) => update({ href })} />
      <TextField
        label="Size label (optional)"
        value={block.sizeLabel ?? ""}
        max={40}
        placeholder="420 KB"
        onChange={(sizeLabel) => update({ sizeLabel: sizeLabel || undefined })}
      />
    </>
  );
}

// --- The dispatcher -------------------------------------------------------

export function BlockFields({
  block,
  update,
  onPickImage,
}: {
  block: ContentBlock;
  update: Update;
  onPickImage?: (apply: (url: string, alt: string) => void) => void;
}) {
  switch (block.type) {
    case "heading":
      return <HeadingFields block={block} update={update} />;
    case "paragraph":
      return <ParagraphFields block={block} update={update} />;
    case "callout":
      return <CalloutFields block={block} update={update} />;
    case "image":
      return <ImageFields block={block} update={update} onPickImage={onPickImage} />;
    case "gallery":
      return <GalleryFields block={block} update={update} onPickImage={onPickImage} />;
    case "steps":
      return <StepsFields block={block} update={update} />;
    case "checklist":
      return <ChecklistFields block={block} update={update} />;
    case "comparison":
      return <ComparisonFields block={block} update={update} />;
    case "faq":
      return <FaqFields block={block} update={update} />;
    case "service-cta":
      return <ServiceCtaFields block={block} update={update} />;
    case "link":
      return <LinkFields block={block} update={update} />;
    case "pdf":
      return <PdfFields block={block} update={update} />;
    default: {
      const unreachable: never = block;
      void unreachable;
      return null;
    }
  }
}
```

</details>

💡 **The pattern to notice:** every form is a *controlled* component that calls `update(patch)` and
nothing else. No local state, no `useEffect`, no form library. The one source of truth is the
`ContentDocument` held by `PublicationEditor`, which means "what you see" and "what will be saved"
cannot diverge. `TextField` and `ListControls` do all the repetitive work, so adding a thirteenth
block type is one small component plus one `case`.

### 10B.3 — The row builder

🆕 **`apps/editorial/components/studio/editor/row-builder.tsx`**

```tsx
"use client";

import {
  BLOCK_CATALOGUE,
  type ContentBlock,
  type ContentBlockType,
  type ContentDocument,
} from "@trip-bazar/editorial-core";
import { useState } from "react";

import { BlockFields } from "./block-fields";

type Props = {
  document: ContentDocument;
  onChange: (next: ContentDocument) => void;
  onPickImage?: (apply: (url: string, alt: string) => void) => void;
  operations: {
    addRow: (columnCount: 1 | 2 | 3) => void;
    removeRow: (rowId: string) => void;
    moveRow: (rowId: string, direction: -1 | 1) => void;
    setRowColumns: (rowId: string, columnCount: 1 | 2 | 3) => void;
    addBlock: (columnId: string, type: ContentBlockType) => void;
    updateBlock: (blockId: string, patch: Partial<ContentBlock>) => void;
    removeBlock: (columnId: string, blockId: string) => void;
    moveBlock: (columnId: string, blockId: string, direction: -1 | 1) => void;
  };
};

const GROUP_LABELS: Record<string, string> = {
  text: "Text",
  media: "Images",
  structure: "Structure",
  action: "Actions",
};

export function RowBuilder({ document, onPickImage, operations }: Props) {
  // Which column currently has its "Add block" menu open.
  const [openMenuColumn, setOpenMenuColumn] = useState<string | null>(null);

  return (
    <div>
      {document.rows.length === 0 ? (
        <div className="empty-state" style={{ padding: "36px 20px" }}>
          <h3 style={{ fontSize: 17 }}>Start building</h3>
          <p>Add a row, then add content blocks inside it.</p>
        </div>
      ) : null}

      {document.rows.map((row, rowIndex) => (
        <div key={row.id} className="editor-row">
          <div className="editor-row-head">
            <span className="editor-row-label">
              Row {rowIndex + 1} · {row.columns.length}{" "}
              {row.columns.length === 1 ? "column" : "columns"}
            </span>

            <div className="cluster" style={{ gap: 5 }}>
              <select
                aria-label={`Row ${rowIndex + 1} column layout`}
                value={row.columns.length}
                style={{
                  padding: "5px 8px",
                  fontSize: 12,
                  border: "1px solid var(--line)",
                  borderRadius: 7,
                }}
                onChange={(event) =>
                  operations.setRowColumns(
                    row.id,
                    Number(event.target.value) as 1 | 2 | 3,
                  )
                }
              >
                <option value={1}>1 column</option>
                <option value={2}>2 columns</option>
                <option value={3}>3 columns</option>
              </select>

              <button
                type="button"
                className="editor-icon-button"
                aria-label="Move row up"
                disabled={rowIndex === 0}
                onClick={() => operations.moveRow(row.id, -1)}
              >
                ↑
              </button>
              <button
                type="button"
                className="editor-icon-button"
                aria-label="Move row down"
                disabled={rowIndex === document.rows.length - 1}
                onClick={() => operations.moveRow(row.id, 1)}
              >
                ↓
              </button>
              <button
                type="button"
                className="editor-icon-button"
                data-variant="danger"
                aria-label="Delete row"
                onClick={() => {
                  const blockCount = row.columns.reduce(
                    (sum, column) => sum + column.blocks.length,
                    0,
                  );

                  if (
                    blockCount === 0 ||
                    window.confirm(
                      `Delete this row and its ${blockCount} block(s)?`,
                    )
                  ) {
                    operations.removeRow(row.id);
                  }
                }}
              >
                ×
              </button>
            </div>
          </div>

          <div className="editor-columns" data-columns={row.columns.length}>
            {row.columns.map((column) => (
              <div key={column.id} className="editor-column">
                {column.blocks.map((block, blockIndex) => (
                  <div key={block.id} className="editor-block">
                    <div className="editor-block-head">
                      <span className="editor-block-type">
                        {BLOCK_CATALOGUE.find((entry) => entry.type === block.type)
                          ?.label ?? block.type}
                      </span>

                      <div className="cluster" style={{ gap: 4 }}>
                        <button
                          type="button"
                          className="editor-icon-button"
                          aria-label="Move block up"
                          disabled={blockIndex === 0}
                          onClick={() => operations.moveBlock(column.id, block.id, -1)}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="editor-icon-button"
                          aria-label="Move block down"
                          disabled={blockIndex === column.blocks.length - 1}
                          onClick={() => operations.moveBlock(column.id, block.id, 1)}
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className="editor-icon-button"
                          data-variant="danger"
                          aria-label="Delete block"
                          onClick={() => operations.removeBlock(column.id, block.id)}
                        >
                          ×
                        </button>
                      </div>
                    </div>

                    <BlockFields
                      block={block}
                      onPickImage={onPickImage}
                      update={(patch) => operations.updateBlock(block.id, patch)}
                    />
                  </div>
                ))}

                {openMenuColumn === column.id ? (
                  <div style={{ marginTop: 8 }}>
                    {(["text", "media", "structure", "action"] as const).map((group) => (
                      <div key={group} style={{ marginBottom: 8 }}>
                        <p className="editor-row-label" style={{ marginBottom: 5 }}>
                          {GROUP_LABELS[group]}
                        </p>
                        <div className="block-menu">
                          {BLOCK_CATALOGUE.filter((entry) => entry.group === group).map(
                            (entry) => (
                              <button
                                key={entry.type}
                                type="button"
                                onClick={() => {
                                  operations.addBlock(column.id, entry.type);
                                  setOpenMenuColumn(null);
                                }}
                              >
                                <strong>{entry.label}</strong>
                                <span>{entry.hint}</span>
                              </button>
                            ),
                          )}
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="button button-ghost button-small"
                      onClick={() => setOpenMenuColumn(null)}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="button button-outline button-small button-wide"
                    disabled={column.blocks.length >= 40}
                    onClick={() => setOpenMenuColumn(column.id)}
                  >
                    + Add block
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="cluster" style={{ marginTop: 14 }}>
        <span className="editor-row-label">Add a row:</span>
        <button
          type="button"
          className="button button-outline button-small"
          onClick={() => operations.addRow(1)}
        >
          1 column
        </button>
        <button
          type="button"
          className="button button-outline button-small"
          onClick={() => operations.addRow(2)}
        >
          2 columns
        </button>
        <button
          type="button"
          className="button button-outline button-small"
          onClick={() => operations.addRow(3)}
        >
          3 columns
        </button>
      </div>
    </div>
  );
}
```

### 10B.4 — The editor

🆕 **`apps/editorial/components/studio/editor/publication-editor.tsx`**

<details>
<summary><b>Full file (click to expand)</b></summary>

```tsx
"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import {
  checkPublishability,
  estimateReadingTime,
  parseContentDocument,
  slugify,
  templateOptions,
  type ContentBlock,
  type ContentBlockType,
  type ContentDocument,
  type PublicationTemplateKey,
} from "@trip-bazar/editorial-core";

import { MediaPickerDialog } from "@/components/studio/media-picker-dialog";
import { apiPath } from "@/lib/api";
import * as ops from "@/lib/editor/factory";
import { RowBuilder } from "./row-builder";

export type EditorPublication = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  template: string;
  status: string;
  content: unknown;
  seoTitle: string | null;
  seoDescription: string | null;
  categoryId: string | null;
};

type SaveState = "idle" | "saving" | "saved" | "error";

export function PublicationEditor({
  publication,
  categories,
  permissions,
}: {
  publication: EditorPublication;
  categories: ReadonlyArray<{ id: string; name: string }>;
  permissions: {
    canUpdate: boolean;
    canPublish: boolean;
    canArchive: boolean;
    canUploadMedia: boolean;
  };
}) {
  const router = useRouter();

  // --- Form state ---------------------------------------------------------
  const [title, setTitle] = useState(publication.title);
  const [slug, setSlug] = useState(publication.slug);
  const [excerpt, setExcerpt] = useState(publication.excerpt ?? "");
  const [template, setTemplate] = useState(publication.template);
  const [categoryId, setCategoryId] = useState(publication.categoryId ?? "");
  const [coverImageUrl, setCoverImageUrl] = useState(publication.coverImageUrl ?? "");
  const [coverImageAlt, setCoverImageAlt] = useState(publication.coverImageAlt ?? "");
  const [seoTitle, setSeoTitle] = useState(publication.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(publication.seoDescription ?? "");

  const [document, setDocument] = useState<ContentDocument>(() =>
    parseContentDocument(publication.content),
  );

  const [status, setStatus] = useState(publication.status);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveMessage, setSaveMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  /**
   * `slugTouched` records whether the staff member has edited the slug by hand.
   * Until they do, the slug follows the title. Once they do, it stops — because
   * silently rewriting a deliberately chosen URL is infuriating.
   */
  const [slugTouched, setSlugTouched] = useState(
    publication.slug !== slugify(publication.title),
  );

  // Media picker state. `applyRef` holds the callback for whichever field
  // opened the dialog, so one dialog serves the cover image and every block.
  const [pickerOpen, setPickerOpen] = useState(false);
  const [applyPick, setApplyPick] = useState<
    ((url: string, alt: string) => void) | null
  >(null);

  const openPicker = useCallback(
    (apply: (url: string, alt: string) => void) => {
      // Wrapped in a function because useState treats a bare function
      // argument as a lazy initialiser.
      setApplyPick(() => apply);
      setPickerOpen(true);
    },
    [],
  );

  // --- Derived ------------------------------------------------------------
  const readiness = useMemo(
    () =>
      checkPublishability({
        title,
        slug,
        template,
        content: document,
        categoryId: categoryId || null,
        excerpt: excerpt || null,
        coverImageUrl: coverImageUrl || null,
        coverImageAlt: coverImageAlt || null,
        seoTitle: seoTitle || null,
        seoDescription: seoDescription || null,
      }),
    [
      title, slug, template, document, categoryId, excerpt,
      coverImageUrl, coverImageAlt, seoTitle, seoDescription,
    ],
  );

  const readingTime = useMemo(() => estimateReadingTime(document), [document]);

  // --- Document operations ------------------------------------------------
  // Each one wraps a pure function from lib/editor/factory.ts.
  const operations = useMemo(
    () => ({
      addRow: (count: 1 | 2 | 3) => setDocument((d) => ops.addRow(d, count)),
      removeRow: (rowId: string) => setDocument((d) => ops.removeRow(d, rowId)),
      moveRow: (rowId: string, direction: -1 | 1) =>
        setDocument((d) => ops.moveRow(d, rowId, direction)),
      setRowColumns: (rowId: string, count: 1 | 2 | 3) =>
        setDocument((d) => ops.setRowColumns(d, rowId, count)),
      addBlock: (columnId: string, type: ContentBlockType) =>
        setDocument((d) => ops.addBlock(d, columnId, type)),
      updateBlock: (blockId: string, patch: Partial<ContentBlock>) =>
        setDocument((d) => ops.updateBlock(d, blockId, patch)),
      removeBlock: (columnId: string, blockId: string) =>
        setDocument((d) => ops.removeBlock(d, columnId, blockId)),
      moveBlock: (columnId: string, blockId: string, direction: -1 | 1) =>
        setDocument((d) => ops.moveBlock(d, columnId, blockId, direction)),
    }),
    [],
  );

  // --- Persistence --------------------------------------------------------
  async function saveDraft(): Promise<boolean> {
    setSaveState("saving");
    setFieldErrors({});

    try {
      const response = await fetch(apiPath(`/publications/${publication.id}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug,
          excerpt: excerpt || null,
          template,
          categoryId: categoryId || null,
          coverImageUrl: coverImageUrl || null,
          coverImageAlt: coverImageAlt || null,
          seoTitle: seoTitle || null,
          seoDescription: seoDescription || null,
          content: document,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setSaveState("error");
        setSaveMessage(result.message ?? "Could not save.");
        setFieldErrors(result.errors ?? {});
        return false;
      }

      // The server may have normalised the slug (lowercasing, stripping
      // punctuation). Adopt its version so the UI shows the truth.
      if (result.data?.slug) {
        setSlug(result.data.slug);
      }

      setSaveState("saved");
      setSaveMessage("All changes saved");
      return true;
    } catch {
      setSaveState("error");
      setSaveMessage("Could not reach the server.");
      return false;
    }
  }

  async function publish() {
    // Save first: publish reads the DATABASE, not this form. Publishing
    // without saving would put the last-saved version live, not what is
    // on screen — a genuinely dangerous surprise.
    const saved = await saveDraft();
    if (!saved) return;

    setSaveState("saving");

    const response = await fetch(
      apiPath(`/publications/${publication.id}/publish`),
      { method: "POST" },
    );
    const result = await response.json();

    if (!response.ok || !result.success) {
      setSaveState("error");
      setSaveMessage(
        result.errors?.publish?.join(" ") ?? result.message ?? "Could not publish.",
      );
      return;
    }

    setStatus("PUBLISHED");
    setSaveState("saved");
    setSaveMessage("Published");
    router.refresh();
  }

  async function changeArchiveState(action: "archive" | "restore") {
    if (
      action === "archive" &&
      !window.confirm(
        "Archive this publication?\n\nIt will be removed from Explore and from " +
          "the homepage. Existing links will stop working.",
      )
    ) {
      return;
    }

    setSaveState("saving");

    const response = await fetch(
      apiPath(`/publications/${publication.id}/archive`),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      },
    );
    const result = await response.json();

    if (!response.ok || !result.success) {
      setSaveState("error");
      setSaveMessage(result.message ?? "Could not change the status.");
      return;
    }

    setStatus(result.data.status);
    setSaveState("saved");
    setSaveMessage(action === "archive" ? "Archived" : "Restored to draft");
    router.refresh();
  }

  function markDirty() {
    if (saveState !== "idle") {
      setSaveState("idle");
      setSaveMessage("Unsaved changes");
    }
  }

  const disabled = !permissions.canUpdate || saveState === "saving";

  return (
    <>
      <div className="studio-topbar">
        <div>
          <h1 style={{ fontSize: 17 }}>{title || "Untitled publication"}</h1>
          <p>
            <span
              className={`badge ${
                status === "PUBLISHED"
                  ? "badge-published"
                  : status === "ARCHIVED"
                    ? "badge-archived"
                    : "badge-draft"
              }`}
            >
              {status.toLowerCase()}
            </span>{" "}
            · {readingTime} min read · /{slug}
          </p>
        </div>

        <div className="cluster">
          <span className="save-indicator" data-state={saveState} role="status">
            {saveMessage}
          </span>

          <Link
            className="button button-ghost button-small"
            href={`/studio/publications/${publication.id}/preview`}
            target="_blank"
          >
            Preview
          </Link>

          <button
            type="button"
            className="button button-outline button-small"
            disabled={disabled}
            onClick={() => void saveDraft()}
          >
            Save draft
          </button>

          {permissions.canPublish && status !== "PUBLISHED" ? (
            <button
              type="button"
              className="button button-cyan button-small"
              disabled={disabled || !readiness.canPublish}
              title={
                readiness.canPublish
                  ? undefined
                  : "Resolve the issues listed in the sidebar first"
              }
              onClick={() => void publish()}
            >
              Publish
            </button>
          ) : null}

          {permissions.canPublish && status === "PUBLISHED" ? (
            <button
              type="button"
              className="button button-cyan button-small"
              disabled={disabled || !readiness.canPublish}
              onClick={() => void publish()}
            >
              Update live page
            </button>
          ) : null}

          {permissions.canArchive && status === "PUBLISHED" ? (
            <button
              type="button"
              className="button button-ghost button-small"
              disabled={disabled}
              onClick={() => void changeArchiveState("archive")}
            >
              Archive
            </button>
          ) : null}

          {permissions.canArchive && status === "ARCHIVED" ? (
            <button
              type="button"
              className="button button-outline button-small"
              disabled={disabled}
              onClick={() => void changeArchiveState("restore")}
            >
              Restore
            </button>
          ) : null}
        </div>
      </div>

      <div className="studio-content">
        <div className="editor-grid">
          {/* ---------- Content builder ---------- */}
          <div>
            <h2 style={{ fontSize: 15, marginBottom: 12 }}>Content</h2>
            <RowBuilder
              document={document}
              onChange={setDocument}
              onPickImage={permissions.canUploadMedia ? openPicker : undefined}
              operations={{
                ...operations,
                addRow: (count) => {
                  operations.addRow(count);
                  markDirty();
                },
                updateBlock: (blockId, patch) => {
                  operations.updateBlock(blockId, patch);
                  markDirty();
                },
              }}
            />
          </div>

          {/* ---------- Settings sidebar ---------- */}
          <aside className="editor-aside">
            <section className="card card-padded">
              <h2 style={{ fontSize: 14, marginBottom: 14 }}>Publication settings</h2>

              <div className="field">
                <label htmlFor="pub-title">Title</label>
                <input
                  id="pub-title"
                  type="text"
                  value={title}
                  maxLength={180}
                  disabled={disabled}
                  onChange={(event) => {
                    const next = event.target.value;
                    setTitle(next);
                    if (!slugTouched) setSlug(slugify(next));
                    markDirty();
                  }}
                />
                {fieldErrors.title ? (
                  <span className="field-error">{fieldErrors.title[0]}</span>
                ) : null}
                <span className="field-counter" data-over={title.length > 180}>
                  {title.length} / 180
                </span>
              </div>

              <div className="field">
                <label htmlFor="pub-slug">URL slug</label>
                <input
                  id="pub-slug"
                  type="text"
                  value={slug}
                  maxLength={200}
                  disabled={disabled}
                  onChange={(event) => {
                    setSlugTouched(true);
                    setSlug(event.target.value);
                    markDirty();
                  }}
                />
                <span className="field-hint">
                  /explore/publication/<strong>{slug || "…"}</strong>
                  {status === "PUBLISHED"
                    ? " — changing this breaks links that are already shared."
                    : ""}
                </span>
                {fieldErrors.slug ? (
                  <span className="field-error">{fieldErrors.slug[0]}</span>
                ) : null}
              </div>

              <div className="field">
                <label htmlFor="pub-excerpt">Summary</label>
                <textarea
                  id="pub-excerpt"
                  value={excerpt}
                  maxLength={300}
                  disabled={disabled}
                  placeholder="One or two sentences shown on cards and in search results."
                  onChange={(event) => {
                    setExcerpt(event.target.value);
                    markDirty();
                  }}
                />
                <span className="field-counter" data-over={excerpt.length > 300}>
                  {excerpt.length} / 300
                </span>
              </div>

              <div className="field">
                <label htmlFor="pub-template">Template</label>
                <select
                  id="pub-template"
                  value={template}
                  disabled={disabled}
                  onChange={(event) => {
                    setTemplate(event.target.value as PublicationTemplateKey);
                    markDirty();
                  }}
                >
                  {templateOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <span className="field-hint">
                  {templateOptions.find((o) => o.value === template)?.description}
                </span>
              </div>

              <div className="field">
                <label htmlFor="pub-category">Category</label>
                <select
                  id="pub-category"
                  value={categoryId}
                  disabled={disabled}
                  onChange={(event) => {
                    setCategoryId(event.target.value);
                    markDirty();
                  }}
                >
                  <option value="">No category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            <section className="card card-padded">
              <h2 style={{ fontSize: 14, marginBottom: 14 }}>Cover image</h2>

              <div className="field">
                <label htmlFor="pub-cover">Image URL</label>
                <div className="cluster">
                  <input
                    id="pub-cover"
                    type="text"
                    value={coverImageUrl}
                    disabled={disabled}
                    onChange={(event) => {
                      setCoverImageUrl(event.target.value);
                      markDirty();
                    }}
                  />
                  {permissions.canUploadMedia ? (
                    <button
                      type="button"
                      className="button button-outline button-small"
                      onClick={() =>
                        openPicker((url, alt) => {
                          setCoverImageUrl(url);
                          if (alt) setCoverImageAlt(alt);
                          markDirty();
                        })
                      }
                    >
                      Choose
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="field">
                <label htmlFor="pub-cover-alt">Alt text</label>
                <input
                  id="pub-cover-alt"
                  type="text"
                  value={coverImageAlt}
                  maxLength={200}
                  disabled={disabled}
                  onChange={(event) => {
                    setCoverImageAlt(event.target.value);
                    markDirty();
                  }}
                />
                <span className="field-hint">
                  Required when a cover image is set.
                </span>
              </div>
            </section>

            <section className="card card-padded">
              <h2 style={{ fontSize: 14, marginBottom: 14 }}>Search engine</h2>

              <div className="field">
                <label htmlFor="pub-seo-title">SEO title</label>
                <input
                  id="pub-seo-title"
                  type="text"
                  value={seoTitle}
                  maxLength={70}
                  disabled={disabled}
                  placeholder={title}
                  onChange={(event) => {
                    setSeoTitle(event.target.value);
                    markDirty();
                  }}
                />
                <span className="field-counter" data-over={seoTitle.length > 60}>
                  {seoTitle.length} / 70 — Google shows about 60
                </span>
              </div>

              <div className="field">
                <label htmlFor="pub-seo-description">Meta description</label>
                <textarea
                  id="pub-seo-description"
                  value={seoDescription}
                  maxLength={170}
                  disabled={disabled}
                  placeholder={excerpt}
                  onChange={(event) => {
                    setSeoDescription(event.target.value);
                    markDirty();
                  }}
                />
                <span
                  className="field-counter"
                  data-over={seoDescription.length > 155}
                >
                  {seoDescription.length} / 170 — Google shows about 155
                </span>
              </div>
            </section>

            <section className="card card-padded">
              <h2 style={{ fontSize: 14, marginBottom: 12 }}>
                Before publishing
              </h2>

              {readiness.issues.length === 0 ? (
                <p style={{ fontSize: 12.5, color: "var(--green)", fontWeight: 700 }}>
                  Everything looks ready.
                </p>
              ) : (
                <ul className="publish-check">
                  {readiness.issues.map((issue) => (
                    <li key={`${issue.field}-${issue.message}`} data-severity={issue.severity}>
                      {issue.message}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      </div>

      {pickerOpen ? (
        <MediaPickerDialog
          onClose={() => setPickerOpen(false)}
          onSelect={(url, alt) => {
            applyPick?.(url, alt);
            setPickerOpen(false);
            markDirty();
          }}
        />
      ) : null}
    </>
  );
}
```

</details>

<details>
<summary><b>Four decisions in that component worth internalising</b></summary>

**1. `publish()` saves first.**
The publish route reads the database, not the form. Publishing without saving would put the
*last saved* version live while the staff member looks at their newest edits. Save, then publish,
then refresh.

**2. `slugTouched` stops the title from overwriting a hand-chosen slug.**
The initial value is `publication.slug !== slugify(publication.title)` — if they already differ,
somebody chose the slug deliberately, so do not touch it.

**3. `setApplyPick(() => apply)`, not `setApplyPick(apply)`.**
`useState` treats a function argument as a lazy initialiser and *calls* it. Storing a callback in
state always needs the extra arrow. This catches everyone once.

**4. Manual save, not autosave.**
Autosave sounds kinder but means every keystroke can write a half-finished sentence to a row that
might be live. An explicit "Save draft" plus a visible "Unsaved changes" indicator is honest and
predictable. Add autosave later if staff ask for it — behind a draft-only guard.

</details>

### 10B.5 — Editor pages

🆕 **`apps/editorial/app/studio/publications/new/page.tsx`**

```tsx
import { EDITORIAL_PERMISSIONS } from "@trip-bazar/editorial-core";

import { NewPublicationForm } from "@/components/studio/new-publication-form";
import { StudioTopbar } from "@/components/studio/studio-topbar";
import { requireStudioPage } from "@/lib/auth/guard";
import { getAllCategories } from "@/lib/queries/studio";

export default async function NewPublicationPage() {
  await requireStudioPage(EDITORIAL_PERMISSIONS.PUBLICATIONS_CREATE);

  const categories = await getAllCategories();

  return (
    <>
      <StudioTopbar
        title="New publication"
        description="Give it a title and a template. You can change everything later."
      />
      <div className="studio-content">
        <NewPublicationForm
          categories={categories
            .filter((category) => category.isActive)
            .map((category) => ({ id: category.id, name: category.name }))}
        />
      </div>
    </>
  );
}
```

🆕 **`apps/editorial/components/studio/new-publication-form.tsx`**

```tsx
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { slugify, templateOptions } from "@trip-bazar/editorial-core";

import { apiPath } from "@/lib/api";

export function NewPublicationForm({
  categories,
}: {
  categories: ReadonlyArray<{ id: string; name: string }>;
}) {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [template, setTemplate] = useState(templateOptions[1]?.value ?? "TRAVEL_GUIDE");
  const [categoryId, setCategoryId] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const previewSlug = slugify(title);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const response = await fetch(apiPath("/publications"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          template,
          categoryId: categoryId || null,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setError(result.message ?? "Could not create the publication.");
        return;
      }

      // Straight into the editor. The row now exists, so nothing can be lost.
      router.push(`/studio/publications/${result.data.id}`);
    } catch {
      setError("Could not reach the server.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="card card-padded" style={{ maxWidth: 620 }} onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="new-title">Title</label>
        <input
          id="new-title"
          type="text"
          value={title}
          maxLength={180}
          required
          autoFocus
          placeholder="Indian Medical Visa: everything you need to prepare"
          onChange={(event) => setTitle(event.target.value)}
        />
        <span className="field-hint">
          URL: /explore/publication/<strong>{previewSlug || "…"}</strong>
        </span>
        {title.length >= 3 && previewSlug.length === 0 ? (
          <span className="field-error">
            This title produces an empty slug (usually because it is written in
            Bengali). You will be asked to type an English slug in the editor.
          </span>
        ) : null}
      </div>

      <div className="field">
        <label htmlFor="new-template">Template</label>
        <select
          id="new-template"
          value={template}
          onChange={(event) => setTemplate(event.target.value)}
        >
          {templateOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span className="field-hint">
          {templateOptions.find((option) => option.value === template)?.description}
        </span>
      </div>

      <div className="field">
        <label htmlFor="new-category">Category</label>
        <select
          id="new-category"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
        >
          <option value="">Choose later</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      {error ? (
        <p className="field-error" role="alert" style={{ marginBottom: 12 }}>
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        className="button button-dark"
        disabled={submitting || title.trim().length < 3}
      >
        {submitting ? "Creating…" : "Create draft and start editing"}
      </button>
    </form>
  );
}
```

🆕 **`apps/editorial/app/studio/publications/[id]/page.tsx`**

```tsx
import { notFound } from "next/navigation";

import { EDITORIAL_PERMISSIONS } from "@trip-bazar/editorial-core";

import { PublicationEditor } from "@/components/studio/editor/publication-editor";
import { can, requireStudioPage } from "@/lib/auth/guard";
import { getAllCategories, getPublicationForEditor } from "@/lib/queries/studio";

type PageProps = { params: Promise<{ id: string }> };

export default async function EditPublicationPage({ params }: PageProps) {
  const staff = await requireStudioPage(EDITORIAL_PERMISSIONS.PUBLICATIONS_READ);

  const { id } = await params;

  const [publication, categories] = await Promise.all([
    getPublicationForEditor(id),
    getAllCategories(),
  ]);

  if (!publication) notFound();

  return (
    <PublicationEditor
      publication={{
        id: publication.id,
        title: publication.title,
        slug: publication.slug,
        excerpt: publication.excerpt,
        coverImageUrl: publication.coverImageUrl,
        coverImageAlt: publication.coverImageAlt,
        template: publication.template,
        status: publication.status,
        content: publication.content,
        seoTitle: publication.seoTitle,
        seoDescription: publication.seoDescription,
        categoryId: publication.categoryId,
      }}
      categories={categories
        .filter((category) => category.isActive)
        .map((category) => ({ id: category.id, name: category.name }))}
      permissions={{
        canUpdate: can(staff, EDITORIAL_PERMISSIONS.PUBLICATIONS_UPDATE),
        canPublish: can(staff, EDITORIAL_PERMISSIONS.PUBLICATIONS_PUBLISH),
        canArchive: can(staff, EDITORIAL_PERMISSIONS.PUBLICATIONS_ARCHIVE),
        canUploadMedia: can(staff, EDITORIAL_PERMISSIONS.MEDIA_READ),
      }}
    />
  );
}
```

🆕 **`apps/editorial/app/studio/publications/[id]/preview/page.tsx`**

```tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EDITORIAL_PERMISSIONS } from "@trip-bazar/editorial-core";

import { PublicationArticle } from "@/components/public/publication-article";
import { requireStudioPage } from "@/lib/auth/guard";
import { getPublicationForEditor } from "@/lib/queries/studio";

/**
 * A draft preview must never be indexed.
 *
 * Three layers:
 *   1. This metadata block.
 *   2. The X-Robots-Tag header on /studio/* in next.config.ts.
 *   3. requireStudioPage — a crawler has no session, so it gets a redirect
 *      to the login page and never sees the content at all.
 *
 * Layer 3 is the real protection; 1 and 2 are defence in depth.
 */
export const metadata: Metadata = {
  title: "Preview",
  robots: { index: false, follow: false, noarchive: true, nosnippet: true },
};

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ id: string }> };

export default async function PublicationPreviewPage({ params }: PageProps) {
  await requireStudioPage(EDITORIAL_PERMISSIONS.PUBLICATIONS_READ);

  const { id } = await params;
  const publication = await getPublicationForEditor(id);

  if (!publication) notFound();

  /**
   * The SAME component the public page uses. That is the whole point:
   * what a staff member approves here is exactly what a reader receives.
   */
  return (
    <PublicationArticle
      isPreview={publication.status !== "PUBLISHED"}
      publication={{
        title: publication.title,
        slug: publication.slug,
        excerpt: publication.excerpt,
        coverImageUrl: publication.coverImageUrl,
        coverImageAlt: publication.coverImageAlt,
        template: publication.template,
        content: publication.content,
        readingTime: publication.readingTime,
        // Fall back to `updatedAt` so a never-published draft still renders a date.
        publishedAt: publication.publishedAt ?? publication.updatedAt,
        updatedAt: publication.updatedAt,
        category: publication.category
          ? { name: publication.category.name, slug: publication.category.slug }
          : null,
        author: publication.author ? { fullName: publication.author.fullName } : null,
      }}
    />
  );
}
```

> The preview page sits inside `app/studio/`, so it inherits the Studio layout — which means the
> sidebar frames the preview. If you prefer a clean full-width preview, move the route to
> `app/(preview)/studio-preview/[id]/page.tsx` and guard it there. Starting inside the Studio is
> simpler and the guard is already proven.

### 🧪 Verify Stage 10

```bash
npm run typecheck:editorial
npm run dev:editorial
```

Walk the whole workflow:

1. `/explore/studio/publications/new` → title "Dhaka to Kolkata by train", template
   *Step-by-step Guide* → **Create**.
2. In the editor: add a 1-column row → add a **Paragraph** → add a **Steps** block with three steps.
3. Watch the sidebar checklist: the content error disappears; warnings about the summary and cover
   image remain.
4. **Save draft** → the indicator turns green.
5. **Preview** (new tab) → the amber "Draft preview" banner, then your content.
6. **Publish** → status badge turns green.
7. Open `/explore/publication/dhaka-to-kolkata-by-train` → it renders publicly.
8. **Archive** → public URL 404s; the Studio shows **Restore**.
9. As the `Editorial Author` staff member: the Publish button is absent, and a direct
   `POST /explore/api/publications/:id/publish` returns **403**.
10. Confirm the audit trail:

```bash
npx tsx -e "
import { prisma } from './packages/database/src/client';
console.table(await prisma.editorialAuditLog.findMany({
  orderBy: { createdAt: 'desc' }, take: 10,
  select: { action: true, summary: true, createdAt: true, staff: { select: { fullName: true } } },
}));
await prisma.\$disconnect();
"
```

### Commit

```bash
git add -A
git commit -m "feat(studio): add publication API and the structured visual editor"
```

---

## Stage 11 — Media library

> **Goal:** staff upload images from the Studio; the files land in local disk during development
> and in Vercel Blob in production, with no code change between them.

### Why an adapter instead of calling Vercel Blob directly

```text
        upload route (one implementation)
                    │
                    ▼
            StorageAdapter          ← the interface, in editorial-core
             ▲            ▲
             │            │
   LocalStorageAdapter   BlobStorageAdapter
   (dev: public/uploads) (prod: Vercel Blob)
```

You can build and test the entire media library — upload, validation, library grid, picker dialog,
deletion — **before you have a `BLOB_READ_WRITE_TOKEN`**. When the token arrives, you flip
`EDITORIAL_STORAGE_DRIVER=blob` and nothing else changes. If you ever move to S3 or Cloudflare R2,
you write one more file.

### Files touched

| | Path |
|---|---|
| 🆕 | `apps/editorial/lib/storage/local.ts` |
| 🆕 | `apps/editorial/lib/storage/blob.ts` |
| 🆕 | `apps/editorial/lib/storage/index.ts` |
| 🆕 | `apps/editorial/app/api/media/route.ts` |
| 🆕 | `apps/editorial/app/api/media/[id]/route.ts` |
| 🆕 | `apps/editorial/app/studio/media/page.tsx` |
| 🆕 | `apps/editorial/components/studio/media-uploader.tsx` |
| 🆕 | `apps/editorial/components/studio/media-library.tsx` |
| 🆕 | `apps/editorial/components/studio/media-picker-dialog.tsx` |

### 11.1 — The local adapter

🆕 **`apps/editorial/lib/storage/local.ts`**

```ts
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { dirname, join, normalize, sep } from "node:path";

import {
  buildStoragePathname,
  isAllowedImageMimeType,
  type PutObjectInput,
  type StorageAdapter,
  type StoredObject,
} from "@trip-bazar/editorial-core";

/**
 * Development storage: writes into apps/editorial/public/uploads.
 *
 * NOT for production. Vercel's filesystem is ephemeral — every deployment
 * starts from the build output, so uploaded files vanish on the next deploy.
 * Use it locally so you never need a Blob token to build the feature.
 */
const UPLOAD_ROOT = join(process.cwd(), "public", "uploads");

function resolveSafePath(pathname: string): string {
  // normalize() collapses "..", so a crafted pathname cannot escape the root.
  const target = normalize(join(UPLOAD_ROOT, pathname));

  if (!target.startsWith(UPLOAD_ROOT + sep)) {
    throw new Error("Refusing to write outside the upload directory");
  }

  return target;
}

export const localStorageAdapter: StorageAdapter = {
  name: "local",

  async put(input: PutObjectInput): Promise<StoredObject> {
    if (!isAllowedImageMimeType(input.mimeType)) {
      throw new Error(`Unsupported media type: ${input.mimeType}`);
    }

    const pathname = buildStoragePathname({
      filename: input.filename,
      mimeType: input.mimeType,
      randomSuffix: crypto.randomUUID().slice(0, 8),
    });

    const target = resolveSafePath(pathname);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, input.body);

    return {
      // basePath is "/explore", and Next serves /public from the basePath root.
      url: `/explore/uploads/${pathname}`,
      pathname,
      size: input.body.byteLength,
      mimeType: input.mimeType,
    };
  },

  async remove(pathname: string): Promise<void> {
    try {
      await unlink(resolveSafePath(pathname));
    } catch (error) {
      // Already gone is success. Anything else is worth knowing about.
      if (
        !(error && typeof error === "object" && "code" in error && error.code === "ENOENT")
      ) {
        throw error;
      }
    }
  },
};
```

⚠️ **`resolveSafePath` is not optional.** `buildStoragePathname` already sanitises, but adapters get
called from more than one place over a project's life. A second check costs one `normalize()` and
removes an entire class of path-traversal bug permanently.

### 11.2 — The Vercel Blob adapter

🆕 **`apps/editorial/lib/storage/blob.ts`**

```ts
import { del, put } from "@vercel/blob";

import {
  buildStoragePathname,
  isAllowedImageMimeType,
  type PutObjectInput,
  type StorageAdapter,
  type StoredObject,
} from "@trip-bazar/editorial-core";

/**
 * Production storage.
 *
 * Requires BLOB_READ_WRITE_TOKEN. That variable has NO NEXT_PUBLIC_ prefix,
 * so it exists only on the server. This module is imported solely by the
 * upload route handler and never reaches the browser bundle.
 */
export const blobStorageAdapter: StorageAdapter = {
  name: "vercel-blob",

  async put(input: PutObjectInput): Promise<StoredObject> {
    if (!isAllowedImageMimeType(input.mimeType)) {
      throw new Error(`Unsupported media type: ${input.mimeType}`);
    }

    const token = process.env.BLOB_READ_WRITE_TOKEN;

    if (!token) {
      throw new Error(
        "BLOB_READ_WRITE_TOKEN is not set. Either configure it, or set " +
          "EDITORIAL_STORAGE_DRIVER=local for development.",
      );
    }

    const pathname = buildStoragePathname({
      filename: input.filename,
      mimeType: input.mimeType,
      randomSuffix: crypto.randomUUID().slice(0, 8),
    });

    const result = await put(pathname, Buffer.from(input.body), {
      access: "public",
      contentType: input.mimeType,
      token,
      /**
       * We already add our own random suffix, so Blob's suffix would make
       * the stored pathname differ from the one we computed — and we use
       * ours as the database unique key.
       */
      addRandomSuffix: false,
      /**
       * One year, immutable. Safe because the pathname contains a random
       * suffix: a replacement image is a NEW pathname, never an overwrite.
       */
      cacheControlMaxAge: 31_536_000,
    });

    return {
      url: result.url,
      pathname,
      size: input.body.byteLength,
      mimeType: input.mimeType,
    };
  },

  async remove(pathname: string): Promise<void> {
    const token = process.env.BLOB_READ_WRITE_TOKEN;
    if (!token) return;

    try {
      await del(pathname, { token });
    } catch (error) {
      console.error("[storage.blob] delete failed", { pathname, error });
    }
  },
};
```

🆕 **`apps/editorial/lib/storage/index.ts`**

```ts
import type { StorageAdapter } from "@trip-bazar/editorial-core";

import { env } from "@/lib/env";
import { blobStorageAdapter } from "./blob";
import { localStorageAdapter } from "./local";

/**
 * Picks the adapter from EDITORIAL_STORAGE_DRIVER.
 *
 * Production defaults to Blob even if the variable is missing, because a
 * production deployment silently writing to an ephemeral filesystem is a
 * much worse failure than a clear "token not set" error.
 */
export function getStorageAdapter(): StorageAdapter {
  if (env.storageDriver === "blob") return blobStorageAdapter;
  if (env.isProduction) return blobStorageAdapter;
  return localStorageAdapter;
}
```

### 11.3 — The upload route

🆕 **`apps/editorial/app/api/media/route.ts`**

```ts
import {
  EDITORIAL_PERMISSIONS,
  MAX_IMAGE_BYTES,
  sniffImageMimeType,
} from "@trip-bazar/editorial-core";
import { prisma } from "@trip-bazar/database";

import { recordAudit } from "@/lib/audit";
import { apiError, apiSuccess, requireStudioApi } from "@/lib/api";
import { getStorageAdapter } from "@/lib/storage";

export const dynamic = "force-dynamic";

/**
 * Route segment config: Next.js buffers the request body, so a very large
 * upload would otherwise be held in memory before our size check runs.
 * We also check Content-Length first, below, to reject early.
 */
export const maxDuration = 30;

// --- GET /explore/api/media ----------------------------------------------

export async function GET(request: Request) {
  const auth = await requireStudioApi(EDITORIAL_PERMISSIONS.MEDIA_READ);
  if ("response" in auth) return auth.response;

  const url = new URL(request.url);
  const search = url.searchParams.get("search")?.trim() ?? "";

  const rawLimit = Number.parseInt(url.searchParams.get("limit") ?? "48", 10);
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 48;

  const items = await prisma.mediaAsset.findMany({
    where: search
      ? {
          OR: [
            { filename: { contains: search, mode: "insensitive" } },
            { altText: { contains: search, mode: "insensitive" } },
          ],
        }
      : undefined,
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      url: true,
      filename: true,
      mimeType: true,
      size: true,
      width: true,
      height: true,
      altText: true,
      createdAt: true,
      uploadedBy: { select: { fullName: true } },
    },
  });

  return apiSuccess({ items });
}

// --- POST /explore/api/media ---------------------------------------------

export async function POST(request: Request) {
  const auth = await requireStudioApi(EDITORIAL_PERMISSIONS.MEDIA_UPLOAD);
  if ("response" in auth) return auth.response;

  // 1. Reject obviously oversized uploads before reading the body.
  const declaredLength = Number.parseInt(
    request.headers.get("content-length") ?? "0",
    10,
  );

  if (Number.isFinite(declaredLength) && declaredLength > MAX_IMAGE_BYTES * 1.1) {
    return apiError(
      `That file is larger than the ${MAX_IMAGE_BYTES / (1024 * 1024)} MB limit.`,
      413,
    );
  }

  // 2. Parse the multipart body.
  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return apiError("Could not read the uploaded file.", 400);
  }

  const file = formData.get("file");
  const altText = (formData.get("altText") as string | null)?.trim() ?? "";

  if (!(file instanceof File)) {
    return apiError("No file was received.", 400, {
      file: ["Choose an image to upload"],
    });
  }

  // 3. Size, checked against the real bytes this time.
  if (file.size === 0) {
    return apiError("That file is empty.", 400);
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return apiError(
      `${file.name} is ${(file.size / (1024 * 1024)).toFixed(1)} MB. ` +
        `The limit is ${MAX_IMAGE_BYTES / (1024 * 1024)} MB. ` +
        "Compress it with Squoosh or TinyPNG and try again.",
      413,
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  /**
   * 4. THE IMPORTANT CHECK.
   *
   * file.type comes from the browser and is attacker-controlled. We ignore it
   * entirely and identify the file from its own first bytes. A .php or .svg
   * renamed to .png and labelled image/png fails here.
   *
   * SVG is excluded from the allowlist on purpose: SVG is XML that can
   * contain <script>, so a "public image" would be a stored-XSS vector.
   */
  const sniffed = sniffImageMimeType(bytes);

  if (!sniffed) {
    return apiError(
      "That file is not a supported image. Upload a JPEG, PNG, WebP or AVIF.",
      415,
      { file: ["Unsupported image format"] },
    );
  }

  // 5. Store it.
  const storage = getStorageAdapter();
  let stored;

  try {
    stored = await storage.put({
      filename: file.name,
      mimeType: sniffed,
      body: bytes,
    });
  } catch (error) {
    console.error("[media.upload] storage failure", error);
    return apiError(
      "Could not save the file to storage. Check the server configuration.",
      500,
    );
  }

  // 6. Register it.
  try {
    const asset = await prisma.mediaAsset.create({
      data: {
        url: stored.url,
        pathname: stored.pathname,
        filename: file.name.slice(0, 255),
        mimeType: sniffed,
        size: stored.size,
        altText: altText ? altText.slice(0, 200) : null,
        uploadedById: auth.staff.staffId,
      },
      select: {
        id: true,
        url: true,
        filename: true,
        mimeType: true,
        size: true,
        altText: true,
      },
    });

    await recordAudit({
      staffId: auth.staff.staffId,
      action: "MEDIA_UPLOADED",
      entityType: "media",
      entityId: asset.id,
      summary: `Uploaded ${asset.filename}`,
      details: { pathname: stored.pathname, mimeType: sniffed, size: stored.size },
    });

    return apiSuccess(asset, "Uploaded.", 201);
  } catch (error) {
    // The file is in storage but the row failed. Remove the orphan so the
    // bucket does not fill with files nothing references.
    await storage.remove(stored.pathname).catch(() => undefined);

    console.error("[media.upload] database failure", error);
    return apiError("Could not register the uploaded file.", 500);
  }
}
```

🆕 **`apps/editorial/app/api/media/[id]/route.ts`**

```ts
import { EDITORIAL_PERMISSIONS } from "@trip-bazar/editorial-core";
import { prisma } from "@trip-bazar/database";
import { z } from "zod";

import { recordAudit } from "@/lib/audit";
import { apiError, apiSuccess, parseJsonBody, requireStudioApi } from "@/lib/api";
import { getStorageAdapter } from "@/lib/storage";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

const patchSchema = z.object({
  altText: z.string().trim().max(200).nullable(),
});

/** Editing default alt text on an existing asset. */
export async function PATCH(request: Request, { params }: RouteContext) {
  const auth = await requireStudioApi(EDITORIAL_PERMISSIONS.MEDIA_UPLOAD);
  if ("response" in auth) return auth.response;

  const { id } = await params;

  const body = await parseJsonBody(request, patchSchema);
  if ("response" in body) return body.response;

  const asset = await prisma.mediaAsset.update({
    where: { id },
    data: { altText: body.data.altText || null },
    select: { id: true, altText: true },
  });

  return apiSuccess(asset, "Saved.");
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const auth = await requireStudioApi(EDITORIAL_PERMISSIONS.MEDIA_DELETE);
  if ("response" in auth) return auth.response;

  const { id } = await params;

  const asset = await prisma.mediaAsset.findUnique({
    where: { id },
    select: { id: true, url: true, pathname: true, filename: true },
  });

  if (!asset) return apiError("Media file not found.", 404);

  /**
   * Is this image used anywhere?
   *
   * Cover images are a column, so that is a cheap query. Content blocks are
   * inside JSONB, so we use a raw string containment check on the serialised
   * JSON — crude, but it is the difference between "deleted a file that was
   * on a live page" and "told the staff member where it is used".
   */
  const [coverUses, contentUses] = await Promise.all([
    prisma.publication.count({ where: { coverImageUrl: asset.url } }),
    prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*)::bigint AS count
      FROM "Publication"
      WHERE "content"::text LIKE ${"%" + asset.url + "%"}
    `,
  ]);

  const contentCount = Number(contentUses[0]?.count ?? 0n);
  const totalUses = coverUses + contentCount;

  if (totalUses > 0) {
    return apiError(
      `This image is used by ${totalUses} publication(s). ` +
        "Replace it there before deleting the file.",
      409,
      { media: [`In use by ${totalUses} publication(s)`] },
    );
  }

  await recordAudit({
    staffId: auth.staff.staffId,
    action: "MEDIA_DELETED",
    entityType: "media",
    entityId: asset.id,
    summary: `Deleted ${asset.filename}`,
    details: { pathname: asset.pathname },
  });

  // Database row first: a dangling row pointing at a deleted file shows a
  // broken thumbnail (annoying). A deleted row pointing at a live file
  // leaks storage forever (invisible, and expensive).
  await prisma.mediaAsset.delete({ where: { id } });
  await getStorageAdapter().remove(asset.pathname);

  return apiSuccess({ id }, "Deleted.");
}
```

💡 **`"content"::text LIKE '%url%'` is deliberately simple.** The proper solution is a JSONB
containment query or a materialised `publication_media` join table. Both are more code than this
feature justifies today, and both can be added later without changing the route's contract. What
matters is that **something** checks, so a live page never loses its image silently. Noting the
crudeness here is better than pretending it is optimal.

### 11.4 — Media UI

🆕 **`apps/editorial/components/studio/media-uploader.tsx`**

```tsx
"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_BYTES } from "@trip-bazar/editorial-core";

import { apiPath } from "@/lib/api";

export function MediaUploader({
  onUploaded,
}: {
  onUploaded?: (asset: { id: string; url: string; altText: string | null }) => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function upload(files: FileList | null) {
    if (!files || files.length === 0) return;

    setUploading(true);
    setError("");

    const failures: string[] = [];

    // Serial, not Promise.all: ten parallel 5 MB uploads from a Bangladeshi
    // mobile connection will time out. One at a time is slower and finishes.
    for (const file of Array.from(files)) {
      const formData = new FormData();
      formData.append("file", file);

      try {
        const response = await fetch(apiPath("/media"), {
          method: "POST",
          body: formData,
          // No Content-Type header: the browser must set the multipart
          // boundary itself. Setting it by hand breaks the upload.
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          failures.push(`${file.name}: ${result.message ?? "failed"}`);
        } else {
          onUploaded?.(result.data);
        }
      } catch {
        failures.push(`${file.name}: connection failed`);
      }
    }

    setUploading(false);
    if (failures.length > 0) setError(failures.join("\n"));
    if (inputRef.current) inputRef.current.value = "";

    router.refresh();
  }

  return (
    <div
      className="media-dropzone"
      data-dragging={dragging}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        void upload(event.dataTransfer.files);
      }}
    >
      <p style={{ marginBottom: 12, fontSize: 14 }}>
        {uploading
          ? "Uploading…"
          : "Drag images here, or choose files from your computer."}
      </p>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ALLOWED_IMAGE_MIME_TYPES.join(",")}
        className="visually-hidden"
        id="media-file-input"
        disabled={uploading}
        onChange={(event) => void upload(event.target.files)}
      />

      <label
        htmlFor="media-file-input"
        className="button button-dark button-small"
        style={{ cursor: uploading ? "not-allowed" : "pointer" }}
      >
        Choose images
      </label>

      <p style={{ marginTop: 12, fontSize: 11.5, color: "var(--muted)" }}>
        JPEG, PNG, WebP or AVIF · up to{" "}
        {MAX_IMAGE_BYTES / (1024 * 1024)} MB each
      </p>

      {error ? (
        <p
          className="field-error"
          role="alert"
          style={{ marginTop: 12, whiteSpace: "pre-line" }}
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
```

💡 **`accept` is a convenience, not a validation.** It filters the file picker dialog. Drag-and-drop
bypasses it entirely, and so does anyone using `curl`. The real check is `sniffImageMimeType` on
the server. Client-side `accept` makes the common path pleasant; the server makes it safe.

🆕 **`apps/editorial/components/studio/media-library.tsx`**

```tsx
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { apiPath } from "@/lib/api";
import { formatDate, formatFileSize } from "@/lib/format";

export type MediaAssetView = {
  id: string;
  url: string;
  filename: string;
  mimeType: string;
  size: number;
  altText: string | null;
  createdAt: Date | string;
  uploadedBy: { fullName: string } | null;
};

export function MediaLibrary({
  assets,
  canDelete,
}: {
  assets: readonly MediaAssetView[];
  canDelete: boolean;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<MediaAssetView | null>(null);
  const [busy, setBusy] = useState(false);

  async function remove(asset: MediaAssetView) {
    if (!window.confirm(`Delete ${asset.filename}? This cannot be undone.`)) return;

    setBusy(true);

    const response = await fetch(apiPath(`/media/${asset.id}`), { method: "DELETE" });
    const result = await response.json();

    setBusy(false);

    if (!response.ok || !result.success) {
      window.alert(result.message ?? "Could not delete this file.");
      return;
    }

    setSelected(null);
    router.refresh();
  }

  if (assets.length === 0) {
    return (
      <div className="empty-state">
        <h3>No images yet</h3>
        <p>Upload the first image using the box above.</p>
      </div>
    );
  }

  return (
    <>
      <div className="media-grid">
        {assets.map((asset) => (
          <button
            key={asset.id}
            type="button"
            className="media-item"
            onClick={() => setSelected(asset)}
          >
            {/* A plain <img>: next/image adds no value for a 165px admin thumbnail. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset.url} alt={asset.altText ?? asset.filename} loading="lazy" />
            <span className="media-item-body">
              <strong>{asset.filename}</strong>
              <span>{formatFileSize(asset.size)}</span>
            </span>
          </button>
        ))}
      </div>

      {selected ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Details for ${selected.filename}`}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            display: "grid",
            placeItems: "center",
            padding: 20,
            background: "rgba(10,37,64,.5)",
          }}
          onClick={() => setSelected(null)}
        >
          <div
            className="card card-padded"
            style={{ maxWidth: 560, width: "100%" }}
            onClick={(event) => event.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selected.url}
              alt={selected.altText ?? selected.filename}
              style={{ borderRadius: "var(--radius-sm)", marginBottom: 14 }}
            />

            <h3 style={{ fontSize: 16, marginBottom: 8 }}>{selected.filename}</h3>
            <p style={{ fontSize: 12.5, marginBottom: 14 }}>
              {formatFileSize(selected.size)} · {selected.mimeType} ·{" "}
              {formatDate(selected.createdAt)}
              {selected.uploadedBy ? ` · ${selected.uploadedBy.fullName}` : ""}
            </p>

            <div className="field">
              <label htmlFor="asset-url">URL</label>
              <input id="asset-url" type="text" readOnly value={selected.url} />
            </div>

            <div className="cluster">
              <button
                type="button"
                className="button button-outline button-small"
                onClick={() => {
                  void navigator.clipboard?.writeText(selected.url);
                }}
              >
                Copy URL
              </button>

              {canDelete ? (
                <button
                  type="button"
                  className="button button-ghost button-small"
                  style={{ color: "var(--danger)" }}
                  disabled={busy}
                  onClick={() => void remove(selected)}
                >
                  Delete
                </button>
              ) : null}

              <button
                type="button"
                className="button button-ghost button-small"
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
```

🆕 **`apps/editorial/components/studio/media-picker-dialog.tsx`**

```tsx
"use client";

import { useEffect, useState } from "react";

import { apiPath } from "@/lib/api";
import { formatFileSize } from "@/lib/format";
import { MediaUploader } from "./media-uploader";

type PickerAsset = {
  id: string;
  url: string;
  filename: string;
  size: number;
  altText: string | null;
};

/**
 * Modal image picker, opened from the publication editor.
 *
 * Fetches on mount rather than receiving a prop, so the editor does not carry
 * the whole media library in its props — and so a newly uploaded image appears
 * without a page reload.
 */
export function MediaPickerDialog({
  onClose,
  onSelect,
}: {
  onClose: () => void;
  onSelect: (url: string, altText: string) => void;
}) {
  const [assets, setAssets] = useState<PickerAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;

    fetch(apiPath(`/media?limit=60&search=${encodeURIComponent(search)}`))
      .then((response) => response.json())
      .then((result) => {
        if (active && result.success) setAssets(result.data.items);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search]);

  // Escape closes the dialog — expected behaviour for any modal.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose an image"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 120,
        display: "grid",
        placeItems: "start center",
        padding: 20,
        overflowY: "auto",
        background: "rgba(10,37,64,.5)",
      }}
      onClick={onClose}
    >
      <div
        className="card card-padded"
        style={{ maxWidth: 820, width: "100%", marginTop: 40 }}
        onClick={(event) => event.stopPropagation()}
      >
        <div
          className="cluster"
          style={{ justifyContent: "space-between", marginBottom: 16 }}
        >
          <h2 style={{ margin: 0, fontSize: 17 }}>Choose an image</h2>
          <button type="button" className="button button-ghost button-small" onClick={onClose}>
            Close
          </button>
        </div>

        <MediaUploader
          onUploaded={(asset) =>
            setAssets((current) => [
              { ...asset, filename: "Just uploaded", size: 0 },
              ...current,
            ])
          }
        />

        <div className="field">
          <label htmlFor="picker-search">Search</label>
          <input
            id="picker-search"
            type="search"
            value={search}
            placeholder="Filename or alt text"
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        {loading ? (
          <p style={{ fontSize: 13 }}>Loading…</p>
        ) : assets.length === 0 ? (
          <p style={{ fontSize: 13 }}>No images found. Upload one above.</p>
        ) : (
          <div className="media-grid">
            {assets.map((asset) => (
              <button
                key={asset.id}
                type="button"
                className="media-item"
                onClick={() => onSelect(asset.url, asset.altText ?? "")}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset.url} alt={asset.altText ?? asset.filename} loading="lazy" />
                <span className="media-item-body">
                  <strong>{asset.filename}</strong>
                  <span>{asset.size > 0 ? formatFileSize(asset.size) : ""}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
```

🆕 **`apps/editorial/app/studio/media/page.tsx`**

```tsx
import { EDITORIAL_PERMISSIONS } from "@trip-bazar/editorial-core";
import { prisma } from "@trip-bazar/database";

import { MediaLibrary } from "@/components/studio/media-library";
import { MediaUploader } from "@/components/studio/media-uploader";
import { StudioTopbar } from "@/components/studio/studio-topbar";
import { can, requireStudioPage } from "@/lib/auth/guard";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function StudioMediaPage() {
  const staff = await requireStudioPage(EDITORIAL_PERMISSIONS.MEDIA_READ);

  const assets = await prisma.mediaAsset.findMany({
    orderBy: { createdAt: "desc" },
    take: 96,
    select: {
      id: true,
      url: true,
      filename: true,
      mimeType: true,
      size: true,
      altText: true,
      createdAt: true,
      uploadedBy: { select: { fullName: true } },
    },
  });

  return (
    <>
      <StudioTopbar
        title="Media"
        description={`${assets.length} image${assets.length === 1 ? "" : "s"} · storage: ${
          env.storageDriver === "blob" ? "Vercel Blob" : "local disk (development)"
        }`}
      />

      <div className="studio-content">
        {can(staff, EDITORIAL_PERMISSIONS.MEDIA_UPLOAD) ? <MediaUploader /> : null}

        <MediaLibrary
          assets={assets}
          canDelete={can(staff, EDITORIAL_PERMISSIONS.MEDIA_DELETE)}
        />
      </div>
    </>
  );
}
```

### 🧪 Verify Stage 11

```bash
mkdir -p apps/editorial/public/uploads
npm run typecheck:editorial
npm run dev:editorial
```

1. `/explore/studio/media` → the topbar reads "storage: local disk (development)".
2. Upload a JPEG → it appears in the grid; the file is on disk under
   `apps/editorial/public/uploads/editorial/<year>/<month>/`.
3. **The MIME spoofing test** — this is the one that matters:

```bash
# A text file renamed to .png, declared as image/png.
printf '<?php echo "pwned"; ?>' > /tmp/evil.png

curl -i -X POST http://localhost:3001/explore/api/media \
  -H "Cookie: session=<paste your session cookie value>" \
  -F "file=@/tmp/evil.png;type=image/png"
```

Expected: **415** with `"That file is not a supported image."` If it returns 201, `sniffImageMimeType`
is not being called — fix that before going any further.

4. Try to delete an image used as a cover image → **409** naming the publication count.
5. Set `EDITORIAL_STORAGE_DRIVER=blob` without a token → the upload returns 500 with the
   "BLOB_READ_WRITE_TOKEN is not set" message, which proves the adapter switch works.

### Commit

```bash
git add -A
git commit -m "feat(studio): add media library with pluggable storage adapters"
```

---

## Stage 12 — Category and homepage management

> **Goal:** staff control the topic list and the homepage arrangement without a developer.

### Files touched

| | Path |
|---|---|
| 🆕 | `apps/editorial/app/api/categories/route.ts` |
| 🆕 | `apps/editorial/app/api/categories/[id]/route.ts` |
| 🆕 | `apps/editorial/app/api/homepage/route.ts` |
| 🆕 | `apps/editorial/app/api/homepage/placements/route.ts` |
| 🆕 | `apps/editorial/app/studio/categories/page.tsx` |
| 🆕 | `apps/editorial/components/studio/category-manager.tsx` |
| 🆕 | `apps/editorial/app/studio/homepage/page.tsx` |
| 🆕 | `apps/editorial/components/studio/homepage-manager.tsx` |
| 🆕 | `apps/editorial/app/studio/audit/page.tsx` |
| 🆕 | `apps/editorial/app/studio/analytics/page.tsx` |

### 12.1 — Category API

🆕 **`apps/editorial/app/api/categories/route.ts`**

```ts
import { EDITORIAL_PERMISSIONS, slugify } from "@trip-bazar/editorial-core";
import { prisma } from "@trip-bazar/database";
import { z } from "zod";

import { recordAudit } from "@/lib/audit";
import { apiError, apiSuccess, parseJsonBody, requireStudioApi } from "@/lib/api";
import { getAllCategories } from "@/lib/queries/studio";
import { revalidatePublicPages } from "@/lib/revalidate";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireStudioApi(EDITORIAL_PERMISSIONS.CATEGORIES_READ);
  if ("response" in auth) return auth.response;

  return apiSuccess({ items: await getAllCategories() });
}

const createCategorySchema = z.object({
  // VARCHAR(80) in the schema — mirrored here so the form rejects first.
  name: z.string().trim().min(2, "A name is required").max(80),
  slug: z.string().trim().max(100).optional(),
  description: z.string().trim().max(2000).optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export async function POST(request: Request) {
  const auth = await requireStudioApi(EDITORIAL_PERMISSIONS.CATEGORIES_CREATE);
  if ("response" in auth) return auth.response;

  const body = await parseJsonBody(request, createCategorySchema);
  if ("response" in body) return body.response;

  const slug = slugify(body.data.slug?.trim() || body.data.name);

  if (!slug) {
    return apiError(
      "Could not build a URL slug from that name. Type one manually.",
      400,
      { slug: ["A valid slug is required"] },
    );
  }

  try {
    const category = await prisma.publicationCategory.create({
      data: {
        name: body.data.name,
        slug,
        description: body.data.description || null,
        sortOrder: body.data.sortOrder,
        isActive: true,
      },
      select: { id: true, name: true, slug: true },
    });

    await recordAudit({
      staffId: auth.staff.staffId,
      action: "CATEGORY_CREATED",
      entityType: "category",
      entityId: category.id,
      summary: `Created category "${category.name}"`,
    });

    revalidatePublicPages();

    return apiSuccess(category, "Category created.", 201);
  } catch (error) {
    // Both `name` and `slug` are @unique on PublicationCategory.
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return apiError("A category with that name or slug already exists.", 409);
    }

    console.error("[categories.create]", error);
    return apiError("Could not create the category.", 500);
  }
}
```

🆕 **`apps/editorial/app/api/categories/[id]/route.ts`**

```ts
import { EDITORIAL_PERMISSIONS, slugify } from "@trip-bazar/editorial-core";
import { prisma } from "@trip-bazar/database";
import { z } from "zod";

import { recordAudit } from "@/lib/audit";
import { apiError, apiSuccess, parseJsonBody, requireStudioApi } from "@/lib/api";
import { revalidatePublicPages } from "@/lib/revalidate";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

const patchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  slug: z.string().trim().max(100).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(request: Request, { params }: RouteContext) {
  const auth = await requireStudioApi(EDITORIAL_PERMISSIONS.CATEGORIES_UPDATE);
  if ("response" in auth) return auth.response;

  const { id } = await params;

  const existing = await prisma.publicationCategory.findUnique({
    where: { id },
    select: { id: true, name: true, slug: true, isActive: true },
  });

  if (!existing) return apiError("Category not found.", 404);

  const body = await parseJsonBody(request, patchSchema);
  if ("response" in body) return body.response;

  const data: Record<string, unknown> = {};

  if (body.data.name !== undefined) data.name = body.data.name;
  if (body.data.description !== undefined) data.description = body.data.description || null;
  if (body.data.sortOrder !== undefined) data.sortOrder = body.data.sortOrder;
  if (body.data.isActive !== undefined) data.isActive = body.data.isActive;

  if (body.data.slug !== undefined) {
    const nextSlug = slugify(body.data.slug);
    if (!nextSlug) {
      return apiError("That slug is not valid.", 400, { slug: ["Invalid slug"] });
    }
    data.slug = nextSlug;
  }

  if (Object.keys(data).length === 0) {
    return apiSuccess({ id }, "Nothing to update.");
  }

  try {
    const updated = await prisma.publicationCategory.update({
      where: { id },
      data,
      select: { id: true, name: true, slug: true, isActive: true, sortOrder: true },
    });

    await recordAudit({
      staffId: auth.staff.staffId,
      action: "CATEGORY_UPDATED",
      entityType: "category",
      entityId: updated.id,
      summary: `Updated category "${updated.name}"`,
      details: { fields: Object.keys(data) },
    });

    // Disabling a category removes its page and changes the homepage grid.
    revalidatePublicPages(undefined, existing.slug);
    if (updated.slug !== existing.slug) {
      revalidatePublicPages(undefined, updated.slug);
    }

    return apiSuccess(updated, "Saved.");
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return apiError("Another category already uses that name or slug.", 409);
    }

    console.error("[categories.update]", error);
    return apiError("Could not update the category.", 500);
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const auth = await requireStudioApi(EDITORIAL_PERMISSIONS.CATEGORIES_DELETE);
  if ("response" in auth) return auth.response;

  const { id } = await params;

  const category = await prisma.publicationCategory.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      slug: true,
      _count: { select: { publications: true } },
    },
  });

  if (!category) return apiError("Category not found.", 404);

  /**
   * The schema says Publication.categoryId is `onDelete: SetNull`, so Postgres
   * WOULD allow this — the publications would survive with no category.
   *
   * We refuse anyway. "Your twelve visa guides silently left every category
   * page" is not an outcome anyone wants from one button. §24 of the plan
   * calls for a safe behaviour; the safe behaviour is to make the staff
   * member reassign first, and offer "disable" as the reversible alternative.
   */
  if (category._count.publications > 0) {
    return apiError(
      `"${category.name}" still contains ${category._count.publications} ` +
        "publication(s). Move them to another category first, or disable this " +
        "category instead of deleting it.",
      409,
      { category: [`${category._count.publications} publication(s) attached`] },
    );
  }

  await recordAudit({
    staffId: auth.staff.staffId,
    action: "CATEGORY_DELETED",
    entityType: "category",
    entityId: category.id,
    summary: `Deleted category "${category.name}"`,
    details: { slug: category.slug },
  });

  await prisma.publicationCategory.delete({ where: { id } });
  revalidatePublicPages(undefined, category.slug);

  return apiSuccess({ id }, "Category deleted.");
}
```

### 12.2 — Homepage API

🆕 **`apps/editorial/app/api/homepage/route.ts`**

```ts
import { EDITORIAL_PERMISSIONS } from "@trip-bazar/editorial-core";
import { prisma } from "@trip-bazar/database";
import { z } from "zod";

import { recordAudit } from "@/lib/audit";
import { apiSuccess, parseJsonBody, requireStudioApi } from "@/lib/api";
import { revalidatePublicPages } from "@/lib/revalidate";

export const dynamic = "force-dynamic";

const SECTION_KEYS = [
  "FEATURED",
  "CATEGORIES",
  "LATEST",
  "EDITOR_PICKS",
  "SERVICES",
] as const;

export async function GET() {
  const auth = await requireStudioApi(EDITORIAL_PERMISSIONS.HOMEPAGE_READ);
  if ("response" in auth) return auth.response;

  const sections = await prisma.homepageSection.findMany({
    orderBy: { sortOrder: "asc" },
  });

  return apiSuccess({ sections });
}

/**
 * The whole section list is sent at once, not one PATCH per section.
 *
 * Reordering five sections with individual requests means five round trips
 * and a window where two sections share sortOrder 3. One payload, one
 * transaction, one consistent state.
 */
const updateSectionsSchema = z.object({
  sections: z
    .array(
      z.object({
        key: z.enum(SECTION_KEYS),
        heading: z.string().trim().max(120).nullable().optional(),
        subheading: z.string().trim().max(200).nullable().optional(),
        sortOrder: z.coerce.number().int().min(0).max(99),
        isEnabled: z.boolean(),
        itemLimit: z.coerce.number().int().min(1).max(24),
      }),
    )
    .min(1)
    .max(SECTION_KEYS.length),
});

export async function PATCH(request: Request) {
  const auth = await requireStudioApi(EDITORIAL_PERMISSIONS.HOMEPAGE_UPDATE);
  if ("response" in auth) return auth.response;

  const body = await parseJsonBody(request, updateSectionsSchema);
  if ("response" in body) return body.response;

  // $transaction: all five updates land together or none do.
  await prisma.$transaction(
    body.data.sections.map((section) =>
      prisma.homepageSection.upsert({
        where: { key: section.key },
        update: {
          heading: section.heading ?? null,
          subheading: section.subheading ?? null,
          sortOrder: section.sortOrder,
          isEnabled: section.isEnabled,
          itemLimit: section.itemLimit,
        },
        create: {
          key: section.key,
          heading: section.heading ?? null,
          subheading: section.subheading ?? null,
          sortOrder: section.sortOrder,
          isEnabled: section.isEnabled,
          itemLimit: section.itemLimit,
        },
      }),
    ),
  );

  await recordAudit({
    staffId: auth.staff.staffId,
    action: "HOMEPAGE_UPDATED",
    entityType: "homepage",
    summary: "Updated Explore homepage sections",
    details: {
      order: body.data.sections
        .slice()
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((section) => section.key),
      disabled: body.data.sections
        .filter((section) => !section.isEnabled)
        .map((section) => section.key),
    },
  });

  revalidatePublicPages();

  return apiSuccess({ updated: body.data.sections.length }, "Homepage updated.");
}
```

🆕 **`apps/editorial/app/api/homepage/placements/route.ts`**

```ts
import { EDITORIAL_PERMISSIONS } from "@trip-bazar/editorial-core";
import { prisma } from "@trip-bazar/database";
import { z } from "zod";

import { recordAudit } from "@/lib/audit";
import { apiError, apiSuccess, parseJsonBody, requireStudioApi } from "@/lib/api";
import { revalidatePublicPages } from "@/lib/revalidate";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireStudioApi(EDITORIAL_PERMISSIONS.HOMEPAGE_READ);
  if ("response" in auth) return auth.response;

  const placements = await prisma.editorialPlacement.findMany({
    orderBy: [{ slot: "asc" }, { sortOrder: "asc" }],
    select: {
      id: true,
      slot: true,
      sortOrder: true,
      publication: {
        select: { id: true, title: true, slug: true, status: true },
      },
    },
  });

  return apiSuccess({ placements });
}

const putPlacementsSchema = z.object({
  slot: z.enum(["FEATURED", "EDITOR_PICK"]),
  /** Publication ids, in the order they should appear. */
  publicationIds: z.array(z.string().trim().min(1).max(64)).max(12),
});

/**
 * PUT, not POST: this REPLACES the contents of one slot.
 *
 * Replace-whole-slot rather than add/remove/reorder endpoints means the
 * client sends the state it wants and the server makes it so. There is no
 * sequence of partial calls that can leave two publications in the FEATURED
 * slot, or a gap in sortOrder.
 */
export async function PUT(request: Request) {
  const auth = await requireStudioApi(EDITORIAL_PERMISSIONS.HOMEPAGE_UPDATE);
  if ("response" in auth) return auth.response;

  const body = await parseJsonBody(request, putPlacementsSchema);
  if ("response" in body) return body.response;

  const { slot, publicationIds } = body.data;

  // FEATURED is a single slot. Enforce it here, not just in the UI.
  if (slot === "FEATURED" && publicationIds.length > 1) {
    return apiError("Only one publication can be featured at a time.", 400);
  }

  if (publicationIds.length > 0) {
    // Only PUBLISHED publications may be placed. A draft in the Featured
    // slot would render nothing and look like a bug.
    const valid = await prisma.publication.findMany({
      where: { id: { in: publicationIds }, status: "PUBLISHED" },
      select: { id: true },
    });

    if (valid.length !== publicationIds.length) {
      return apiError(
        "One or more of those publications is not published. " +
          "Only published publications can be placed on the homepage.",
        400,
      );
    }
  }

  await prisma.$transaction([
    prisma.editorialPlacement.deleteMany({ where: { slot } }),
    ...publicationIds.map((publicationId, index) =>
      prisma.editorialPlacement.create({
        data: { slot, publicationId, sortOrder: index },
      }),
    ),
  ]);

  await recordAudit({
    staffId: auth.staff.staffId,
    action: "PLACEMENT_UPDATED",
    entityType: "placement",
    summary:
      slot === "FEATURED"
        ? publicationIds.length > 0
          ? "Changed the featured publication"
          : "Cleared the featured publication"
        : `Set ${publicationIds.length} Editor's Pick(s)`,
    details: { slot, count: publicationIds.length },
  });

  revalidatePublicPages();

  return apiSuccess({ slot, count: publicationIds.length }, "Homepage updated.");
}
```

💡 **`deleteMany` then `create`, inside one `$transaction`.** Between those two statements the slot
is empty. Without the transaction, a visitor loading the homepage at that exact moment would see no
Featured section. Inside a transaction, no other connection ever observes the intermediate state.

### 12.3 — Category manager UI

🆕 **`apps/editorial/components/studio/category-manager.tsx`**

<details>
<summary><b>Full file (click to expand)</b></summary>

```tsx
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { slugify } from "@trip-bazar/editorial-core";

import { apiPath } from "@/lib/api";

export type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  _count: { publications: number };
};

type Permissions = {
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
};

export function CategoryManager({
  categories,
  permissions,
}: {
  categories: readonly CategoryRow[];
  permissions: Permissions;
}) {
  const router = useRouter();

  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function call(path: string, method: string, body?: unknown) {
    setBusy(true);
    setMessage("");

    try {
      const response = await fetch(apiPath(path), {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setMessage(result.message ?? "Action failed.");
        return false;
      }

      router.refresh();
      return true;
    } catch {
      setMessage("Could not reach the server.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {permissions.canCreate ? (
        <form
          className="card card-padded"
          style={{ marginBottom: 20, maxWidth: 560 }}
          onSubmit={async (event) => {
            event.preventDefault();
            const ok = await call("/categories", "POST", {
              name: newName,
              sortOrder: categories.length + 1,
            });
            if (ok) setNewName("");
          }}
        >
          <div className="field" style={{ marginBottom: 10 }}>
            <label htmlFor="new-category">New category</label>
            <input
              id="new-category"
              type="text"
              value={newName}
              maxLength={80}
              placeholder="Hotels"
              onChange={(event) => setNewName(event.target.value)}
            />
            <span className="field-hint">
              URL: /explore/category/<strong>{slugify(newName) || "…"}</strong>
            </span>
          </div>

          <button
            type="submit"
            className="button button-dark button-small"
            disabled={busy || newName.trim().length < 2}
          >
            Add category
          </button>
        </form>
      ) : null}

      {message ? (
        <p className="field-error" role="alert" style={{ marginBottom: 14 }}>
          {message}
        </p>
      ) : null}

      <div className="card table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Slug</th>
              <th scope="col">Publications</th>
              <th scope="col">Order</th>
              <th scope="col">Active</th>
              <th scope="col" style={{ textAlign: "right" }}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {categories.map((category, index) => (
              <tr key={category.id}>
                <td>
                  <span className="data-table-title">{category.name}</span>
                  {category.description ? (
                    <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 2 }}>
                      {category.description}
                    </div>
                  ) : null}
                </td>
                <td style={{ fontSize: 12.5, color: "var(--muted)" }}>/{category.slug}</td>
                <td style={{ fontSize: 12.5 }}>{category._count.publications}</td>
                <td style={{ fontSize: 12.5 }}>
                  <div className="cluster" style={{ gap: 4 }}>
                    <button
                      type="button"
                      className="editor-icon-button"
                      aria-label={`Move ${category.name} up`}
                      disabled={!permissions.canUpdate || busy || index === 0}
                      onClick={() =>
                        void call(`/categories/${category.id}`, "PATCH", {
                          sortOrder: Math.max(0, category.sortOrder - 1),
                        })
                      }
                    >
                      ↑
                    </button>
                    <span>{category.sortOrder}</span>
                    <button
                      type="button"
                      className="editor-icon-button"
                      aria-label={`Move ${category.name} down`}
                      disabled={
                        !permissions.canUpdate || busy || index === categories.length - 1
                      }
                      onClick={() =>
                        void call(`/categories/${category.id}`, "PATCH", {
                          sortOrder: category.sortOrder + 1,
                        })
                      }
                    >
                      ↓
                    </button>
                  </div>
                </td>
                <td>
                  <button
                    type="button"
                    className="toggle"
                    aria-pressed={category.isActive}
                    aria-label={`${category.isActive ? "Disable" : "Enable"} ${category.name}`}
                    disabled={!permissions.canUpdate || busy}
                    onClick={() =>
                      void call(`/categories/${category.id}`, "PATCH", {
                        isActive: !category.isActive,
                      })
                    }
                  />
                </td>
                <td>
                  <div className="data-table-actions">
                    {permissions.canDelete ? (
                      <button
                        type="button"
                        className="button button-ghost button-small"
                        style={{ color: "var(--danger)" }}
                        disabled={busy || category._count.publications > 0}
                        title={
                          category._count.publications > 0
                            ? "Move its publications elsewhere first"
                            : undefined
                        }
                        onClick={() => {
                          if (window.confirm(`Delete the "${category.name}" category?`)) {
                            void call(`/categories/${category.id}`, "DELETE");
                          }
                        }}
                      >
                        Delete
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
```

</details>

🆕 **`apps/editorial/app/studio/categories/page.tsx`**

```tsx
import { EDITORIAL_PERMISSIONS } from "@trip-bazar/editorial-core";

import { CategoryManager } from "@/components/studio/category-manager";
import { StudioTopbar } from "@/components/studio/studio-topbar";
import { can, requireStudioPage } from "@/lib/auth/guard";
import { getAllCategories } from "@/lib/queries/studio";

export const dynamic = "force-dynamic";

export default async function StudioCategoriesPage() {
  const staff = await requireStudioPage(EDITORIAL_PERMISSIONS.CATEGORIES_READ);
  const categories = await getAllCategories();

  return (
    <>
      <StudioTopbar
        title="Categories"
        description="Topics that group publications on Explore. Disabled categories disappear from the public site."
      />
      <div className="studio-content">
        <CategoryManager
          categories={categories}
          permissions={{
            canCreate: can(staff, EDITORIAL_PERMISSIONS.CATEGORIES_CREATE),
            canUpdate: can(staff, EDITORIAL_PERMISSIONS.CATEGORIES_UPDATE),
            canDelete: can(staff, EDITORIAL_PERMISSIONS.CATEGORIES_DELETE),
          }}
        />
      </div>
    </>
  );
}
```

### 12.4 — Homepage manager UI

🆕 **`apps/editorial/components/studio/homepage-manager.tsx`**

<details>
<summary><b>Full file (click to expand)</b></summary>

```tsx
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { apiPath } from "@/lib/api";

export type SectionRow = {
  key: string;
  heading: string | null;
  subheading: string | null;
  sortOrder: number;
  isEnabled: boolean;
  itemLimit: number;
};

export type PlaceablePublication = {
  id: string;
  title: string;
  slug: string;
};

const SECTION_LABELS: Record<string, { label: string; detail: string }> = {
  FEATURED: {
    label: "Featured publication",
    detail: "One hand-picked publication, shown large at the top.",
  },
  CATEGORIES: {
    label: "Explore by topic",
    detail: "Tiles for every active category.",
  },
  LATEST: {
    label: "Latest publications",
    detail: "Fills itself automatically, newest first.",
  },
  EDITOR_PICKS: {
    label: "Editor's Picks",
    detail: "Hand-picked publications, in the order you arrange them.",
  },
  SERVICES: {
    label: "Travel services",
    detail: "Links to the Trip Bazar BD service pages.",
  },
};

export function HomepageManager({
  sections: initialSections,
  featuredId,
  editorPickIds,
  publishedPublications,
  canUpdate,
}: {
  sections: readonly SectionRow[];
  featuredId: string | null;
  editorPickIds: readonly string[];
  publishedPublications: readonly PlaceablePublication[];
  canUpdate: boolean;
}) {
  const router = useRouter();

  const [sections, setSections] = useState<SectionRow[]>(
    [...initialSections].sort((a, b) => a.sortOrder - b.sortOrder),
  );
  const [featured, setFeatured] = useState(featuredId ?? "");
  const [picks, setPicks] = useState<string[]>([...editorPickIds]);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  function moveSection(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;

    const next = [...sections];
    const [moved] = next.splice(index, 1);
    if (moved) next.splice(target, 0, moved);

    // Renumber from 1 so sortOrder always matches the visible order.
    setSections(next.map((section, i) => ({ ...section, sortOrder: i + 1 })));
  }

  function patchSection(key: string, patch: Partial<SectionRow>) {
    setSections((current) =>
      current.map((section) =>
        section.key === key ? { ...section, ...patch } : section,
      ),
    );
  }

  async function saveSections() {
    setBusy(true);
    setMessage("");

    const response = await fetch(apiPath("/homepage"), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sections }),
    });

    const result = await response.json();
    setBusy(false);
    setMessage(result.message ?? (result.success ? "Saved." : "Could not save."));

    if (result.success) router.refresh();
  }

  async function savePlacements(
    slot: "FEATURED" | "EDITOR_PICK",
    publicationIds: string[],
  ) {
    setBusy(true);
    setMessage("");

    const response = await fetch(apiPath("/homepage/placements"), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slot, publicationIds }),
    });

    const result = await response.json();
    setBusy(false);
    setMessage(result.message ?? (result.success ? "Saved." : "Could not save."));

    if (result.success) router.refresh();
  }

  const available = publishedPublications.filter((p) => !picks.includes(p.id));

  return (
    <>
      {message ? (
        <p
          className="save-indicator"
          role="status"
          data-state={message.toLowerCase().includes("could not") ? "error" : "saved"}
          style={{ marginBottom: 14 }}
        >
          {message}
        </p>
      ) : null}

      {/* ---------- Sections ---------- */}
      <section style={{ marginBottom: 28 }}>
        <div className="section-head" style={{ marginBottom: 14 }}>
          <div>
            <h2 style={{ fontSize: 16, margin: 0 }}>Homepage sections</h2>
            <p style={{ margin: "4px 0 0", fontSize: 12.5 }}>
              Switch sections on or off and arrange their order. The public
              homepage follows this exactly.
            </p>
          </div>
          {canUpdate ? (
            <button
              type="button"
              className="button button-dark button-small"
              disabled={busy}
              onClick={() => void saveSections()}
            >
              Save section settings
            </button>
          ) : null}
        </div>

        {sections.map((section, index) => (
          <div key={section.key} className="section-row" data-enabled={section.isEnabled}>
            <div className="cluster" style={{ gap: 4 }}>
              <button
                type="button"
                className="editor-icon-button"
                aria-label="Move section up"
                disabled={!canUpdate || index === 0}
                onClick={() => moveSection(index, -1)}
              >
                ↑
              </button>
              <button
                type="button"
                className="editor-icon-button"
                aria-label="Move section down"
                disabled={!canUpdate || index === sections.length - 1}
                onClick={() => moveSection(index, 1)}
              >
                ↓
              </button>
            </div>

            <div className="section-row-main">
              <strong>{SECTION_LABELS[section.key]?.label ?? section.key}</strong>
              <span>{SECTION_LABELS[section.key]?.detail}</span>
            </div>

            <div className="field" style={{ marginBottom: 0, width: 180 }}>
              <input
                type="text"
                aria-label={`Heading for ${section.key}`}
                value={section.heading ?? ""}
                maxLength={120}
                placeholder="Default heading"
                disabled={!canUpdate}
                onChange={(event) =>
                  patchSection(section.key, { heading: event.target.value || null })
                }
              />
            </div>

            {section.key !== "SERVICES" && section.key !== "FEATURED" ? (
              <div className="field" style={{ marginBottom: 0, width: 80 }}>
                <input
                  type="number"
                  aria-label={`Item limit for ${section.key}`}
                  min={1}
                  max={24}
                  value={section.itemLimit}
                  disabled={!canUpdate}
                  onChange={(event) =>
                    patchSection(section.key, {
                      itemLimit: Number(event.target.value),
                    })
                  }
                />
              </div>
            ) : null}

            <button
              type="button"
              className="toggle"
              aria-pressed={section.isEnabled}
              aria-label={`${section.isEnabled ? "Disable" : "Enable"} ${section.key}`}
              disabled={!canUpdate}
              onClick={() =>
                patchSection(section.key, { isEnabled: !section.isEnabled })
              }
            />
          </div>
        ))}
      </section>

      {/* ---------- Featured ---------- */}
      <section className="card card-padded" style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 15, marginBottom: 10 }}>Featured publication</h2>

        <div className="field">
          <label htmlFor="featured-select">Choose one published publication</label>
          <select
            id="featured-select"
            value={featured}
            disabled={!canUpdate || busy}
            onChange={(event) => setFeatured(event.target.value)}
          >
            <option value="">No featured publication</option>
            {publishedPublications.map((publication) => (
              <option key={publication.id} value={publication.id}>
                {publication.title}
              </option>
            ))}
          </select>
          <span className="field-hint">
            Only published publications can be featured.
          </span>
        </div>

        {canUpdate ? (
          <button
            type="button"
            className="button button-dark button-small"
            disabled={busy}
            onClick={() =>
              void savePlacements("FEATURED", featured ? [featured] : [])
            }
          >
            Save featured publication
          </button>
        ) : null}
      </section>

      {/* ---------- Editor's Picks ---------- */}
      <section className="card card-padded">
        <h2 style={{ fontSize: 15, marginBottom: 10 }}>Editor&apos;s Picks</h2>

        {picks.length === 0 ? (
          <p style={{ fontSize: 13, marginBottom: 12 }}>
            Nothing picked yet. Add publications below.
          </p>
        ) : (
          <ol style={{ paddingLeft: 18, marginBottom: 14 }}>
            {picks.map((id, index) => {
              const publication = publishedPublications.find((p) => p.id === id);

              return (
                <li key={id} style={{ marginBottom: 8 }}>
                  <div className="cluster" style={{ justifyContent: "space-between" }}>
                    <span style={{ fontSize: 13.5, color: "var(--navy)", fontWeight: 600 }}>
                      {publication?.title ?? "(removed publication)"}
                    </span>

                    <div className="cluster" style={{ gap: 4 }}>
                      <button
                        type="button"
                        className="editor-icon-button"
                        aria-label="Move up"
                        disabled={!canUpdate || index === 0}
                        onClick={() => {
                          const next = [...picks];
                          const [moved] = next.splice(index, 1);
                          if (moved) next.splice(index - 1, 0, moved);
                          setPicks(next);
                        }}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="editor-icon-button"
                        aria-label="Move down"
                        disabled={!canUpdate || index === picks.length - 1}
                        onClick={() => {
                          const next = [...picks];
                          const [moved] = next.splice(index, 1);
                          if (moved) next.splice(index + 1, 0, moved);
                          setPicks(next);
                        }}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="editor-icon-button"
                        data-variant="danger"
                        aria-label="Remove"
                        disabled={!canUpdate}
                        onClick={() => setPicks(picks.filter((p) => p !== id))}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        {canUpdate ? (
          <>
            <div className="field">
              <label htmlFor="add-pick">Add a publication</label>
              <select
                id="add-pick"
                value=""
                disabled={busy || picks.length >= 12 || available.length === 0}
                onChange={(event) => {
                  if (event.target.value) setPicks([...picks, event.target.value]);
                }}
              >
                <option value="">
                  {available.length === 0 ? "Nothing left to add" : "Choose…"}
                </option>
                {available.map((publication) => (
                  <option key={publication.id} value={publication.id}>
                    {publication.title}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="button button-dark button-small"
              disabled={busy}
              onClick={() => void savePlacements("EDITOR_PICK", picks)}
            >
              Save Editor&apos;s Picks
            </button>
          </>
        ) : null}
      </section>
    </>
  );
}
```

</details>

🆕 **`apps/editorial/app/studio/homepage/page.tsx`**

```tsx
import { EDITORIAL_PERMISSIONS } from "@trip-bazar/editorial-core";
import { prisma } from "@trip-bazar/database";

import { HomepageManager } from "@/components/studio/homepage-manager";
import { StudioTopbar } from "@/components/studio/studio-topbar";
import { can, requireStudioPage } from "@/lib/auth/guard";

export const dynamic = "force-dynamic";

export default async function StudioHomepagePage() {
  const staff = await requireStudioPage(EDITORIAL_PERMISSIONS.HOMEPAGE_READ);

  const [sections, placements, published] = await Promise.all([
    prisma.homepageSection.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.editorialPlacement.findMany({
      orderBy: [{ slot: "asc" }, { sortOrder: "asc" }],
      select: { slot: true, sortOrder: true, publicationId: true },
    }),
    prisma.publication.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      take: 120,
      select: { id: true, title: true, slug: true },
    }),
  ]);

  const featured = placements.find((placement) => placement.slot === "FEATURED");

  const picks = placements
    .filter((placement) => placement.slot === "EDITOR_PICK")
    .map((placement) => placement.publicationId);

  return (
    <>
      <StudioTopbar
        title="Homepage"
        description="Control what appears on tripbazarbd.com/explore and in what order."
      />
      <div className="studio-content">
        <HomepageManager
          sections={sections.map((section) => ({
            key: section.key,
            heading: section.heading,
            subheading: section.subheading,
            sortOrder: section.sortOrder,
            isEnabled: section.isEnabled,
            itemLimit: section.itemLimit,
          }))}
          featuredId={featured?.publicationId ?? null}
          editorPickIds={picks}
          publishedPublications={published}
          canUpdate={can(staff, EDITORIAL_PERMISSIONS.HOMEPAGE_UPDATE)}
        />
      </div>
    </>
  );
}
```

### 12.5 — Audit and analytics pages

🆕 **`apps/editorial/app/studio/audit/page.tsx`**

```tsx
import Link from "next/link";

import { EDITORIAL_PERMISSIONS } from "@trip-bazar/editorial-core";

import { StudioTopbar } from "@/components/studio/studio-topbar";
import { requireStudioPage } from "@/lib/auth/guard";
import { formatDateTime, humaniseEnum } from "@/lib/format";
import { listAuditEntries } from "@/lib/queries/studio";

export const dynamic = "force-dynamic";

export default async function StudioAuditPage() {
  await requireStudioPage(EDITORIAL_PERMISSIONS.AUDIT_READ);

  const entries = await listAuditEntries(80);

  return (
    <>
      <StudioTopbar
        title="Audit log"
        description="Who changed what, and when. The 80 most recent editorial actions."
      />

      <div className="studio-content">
        {entries.length === 0 ? (
          <div className="empty-state">
            <h3>Nothing recorded yet</h3>
            <p>Editorial actions will appear here as staff work.</p>
          </div>
        ) : (
          <div className="card table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">Who</th>
                  <th scope="col">Action</th>
                  <th scope="col">Detail</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id}>
                    <td style={{ fontSize: 12, color: "var(--muted)", whiteSpace: "nowrap" }}>
                      {formatDateTime(entry.createdAt)}
                    </td>
                    <td style={{ fontSize: 12.5 }}>
                      {/* staffId is SetNull, so a removed staff account shows here. */}
                      {entry.staff?.fullName ?? "(removed staff account)"}
                    </td>
                    <td>
                      <span className="badge badge-draft">
                        {humaniseEnum(entry.action)}
                      </span>
                    </td>
                    <td style={{ fontSize: 12.5 }}>
                      {entry.publication ? (
                        <Link
                          className="data-table-title"
                          href={`/studio/publications/${entry.publication.id}`}
                        >
                          {entry.summary ?? entry.publication.title}
                        </Link>
                      ) : (
                        (entry.summary ?? "—")
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
```

🆕 **`apps/editorial/app/studio/analytics/page.tsx`**

```tsx
import { EDITORIAL_PERMISSIONS } from "@trip-bazar/editorial-core";

import { StudioTopbar } from "@/components/studio/studio-topbar";
import { requireStudioPage } from "@/lib/auth/guard";

export const dynamic = "force-dynamic";

/**
 * Deliberately a placeholder.
 *
 * §29 of the plan says analytics is a later stage, and building a tracking
 * system before anyone has asked a question of it produces a table full of
 * rows nobody reads. The page exists so the permission and the sidebar link
 * are real; the content arrives when there is a decision it would inform.
 */
export default async function StudioAnalyticsPage() {
  await requireStudioPage(EDITORIAL_PERMISSIONS.ANALYTICS_READ);

  return (
    <>
      <StudioTopbar
        title="Analytics"
        description="Publication performance."
      />
      <div className="studio-content">
        <div className="empty-state">
          <h3>Analytics are not enabled yet</h3>
          <p>
            Once Explore has a steady flow of visitors we will add view counts,
            popular publications and service-link clicks here. In the meantime,
            Vercel Analytics on the main deployment shows overall traffic.
          </p>
        </div>
      </div>
    </>
  );
}
```

### 🧪 Verify Stage 12

1. `/explore/studio/categories` → add "Hotels", reorder, disable it; confirm
   `/explore/category/hotels` 404s while disabled.
2. Try deleting a category that holds publications → **409** naming the count.
3. `/explore/studio/homepage` → move *Editor's Picks* above *Latest*, **Save section settings**,
   reload `/explore` → the order changed.
4. Disable *Featured* → the section vanishes from the public homepage.
5. Set a Featured publication, add two Editor's Picks, reorder them → the public homepage matches.
6. Try to place a **draft** via the API → **400**:

```bash
curl -X PUT http://localhost:3001/explore/api/homepage/placements \
  -H "Cookie: session=<your session cookie>" \
  -H "Content-Type: application/json" \
  -d '{"slot":"FEATURED","publicationIds":["<a draft id>"]}'
```

7. `/explore/studio/audit` → every action above is listed with your name.

### Commit

```bash
git add -A
git commit -m "feat(studio): add category, homepage and audit management"
```

---

# Part D — Production

## Stage 13 — Search

> **Goal:** readers can find a publication by typing words, using only Postgres.

### Files touched

| | Path |
|---|---|
| ✏️ | `apps/editorial/lib/queries/public.ts` (add `searchPublications`) |
| 🆕 | `apps/editorial/app/(public)/search/page.tsx` |

### 13.1 — The query

✏️ Append to **`apps/editorial/lib/queries/public.ts`**:

```ts
export type SearchResult = {
  items: PublicationCardData[];
  total: number;
};

/**
 * Text search over published publications.
 *
 * Uses ILIKE (`contains` + `mode: "insensitive"`), not Postgres full-text
 * search. Why, deliberately:
 *
 *   - At a few hundred publications ILIKE is fast enough that the difference
 *     is unmeasurable.
 *   - `to_tsvector('english', ...)` would stem English words but does nothing
 *     for Bengali, and much of this content mixes both.
 *   - ILIKE matches partial words ("visa" finds "visas", "e-visa"), which is
 *     what people typing into a search box actually expect.
 *
 * When this stops being fast enough the upgrade path is a generated tsvector
 * column plus a GIN index, behind the SAME function signature. Nothing that
 * calls searchPublications would change.
 */
export async function searchPublications(input: {
  query: string;
  categoryId?: string;
  page?: number;
  pageSize?: number;
}): Promise<SearchResult> {
  const term = input.query.trim();
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 12;

  // Two characters is the floor: a single letter matches almost everything
  // and turns the query into a full table scan for no useful result.
  if (term.length < 2) {
    return { items: [], total: 0 };
  }

  const where = {
    ...publicWhere(),
    ...(input.categoryId ? { categoryId: input.categoryId } : {}),
    OR: [
      { title: { contains: term, mode: "insensitive" as const } },
      { excerpt: { contains: term, mode: "insensitive" as const } },
      { slug: { contains: term, mode: "insensitive" as const } },
      { category: { name: { contains: term, mode: "insensitive" as const } } },
    ],
  };

  const [items, total] = await Promise.all([
    prisma.publication.findMany({
      where,
      // No relevance ranking: ILIKE gives no score. Newest first is an
      // honest ordering, and for travel information recency matters.
      orderBy: { publishedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: publicationCardSelect,
    }),
    prisma.publication.count({ where }),
  ]);

  return { items, total };
}
```

### 13.2 — The search page

🆕 **`apps/editorial/app/(public)/search/page.tsx`**

```tsx
import type { Metadata } from "next";
import Link from "next/link";

import { Icon } from "@/components/icon";
import { EmptyState } from "@/components/public/empty-state";
import { PublicationCard } from "@/components/public/publication-card";
import { exploreUrl } from "@/lib/env";
import {
  getActiveCategories,
  getLatestPublications,
  searchPublications,
} from "@/lib/queries/public";

export const metadata: Metadata = {
  title: "Search",
  description: "Search travel guides, visa information and travel updates.",
  alternates: { canonical: exploreUrl("/search") },
  // A results page is thin, duplicated content. Let crawlers follow the
  // links out of it, but do not let them index the page itself.
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

const PAGE_SIZE = 12;

type PageProps = {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
};

export default async function SearchPage({ searchParams }: PageProps) {
  const params = await searchParams;

  const query = (params.q ?? "").trim().slice(0, 120);
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const categories = await getActiveCategories(12);
  const category = categories.find((item) => item.slug === params.category);

  const results = query
    ? await searchPublications({
        query,
        categoryId: category?.id,
        page,
        pageSize: PAGE_SIZE,
      })
    : { items: [], total: 0 };

  // With no query, show something rather than a blank page.
  const suggestions = query ? [] : await getLatestPublications(6);

  const totalPages = Math.max(1, Math.ceil(results.total / PAGE_SIZE));

  function pageHref(targetPage: number) {
    const search = new URLSearchParams();
    if (query) search.set("q", query);
    if (params.category) search.set("category", params.category);
    if (targetPage > 1) search.set("page", String(targetPage));
    return `/search?${search.toString()}`;
  }

  return (
    <>
      <section className="explore-hero" style={{ padding: "52px 0 40px" }}>
        <div className="container explore-hero-inner">
          <p className="eyebrow">Explore</p>
          <h1 style={{ fontSize: "clamp(28px, 3.6vw, 40px)" }}>
            {query ? `Results for “${query}”` : "Search Explore"}
          </h1>

          {/* A plain GET form, so it works without JavaScript. */}
          <form className="explore-hero-search" action="/explore/search" method="get">
            <label className="visually-hidden" htmlFor="search-input">
              Search publications
            </label>
            <input
              id="search-input"
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Visa documents, train route, baggage…"
            />
            {params.category ? (
              <input type="hidden" name="category" value={params.category} />
            ) : null}
            <button type="submit" className="button button-cyan">
              <Icon name="search" size={15} />
              Search
            </button>
          </form>

          {/* Category filter chips. Links, not JavaScript. */}
          <div className="cluster" style={{ marginTop: 18 }}>
            <Link
              href={`/search?q=${encodeURIComponent(query)}`}
              className={`badge ${params.category ? "badge-draft" : "badge-category"}`}
            >
              All topics
            </Link>
            {categories.map((item) => (
              <Link
                key={item.id}
                href={`/search?q=${encodeURIComponent(query)}&category=${item.slug}`}
                className={`badge ${
                  params.category === item.slug ? "badge-category" : "badge-draft"
                }`}
              >
                {item.name}
              </Link>
            ))}
          </div>

          {query ? (
            <p style={{ marginTop: 14, fontSize: 13, fontWeight: 700, color: "var(--muted)" }}>
              {results.total} {results.total === 1 ? "result" : "results"}
              {category ? ` in ${category.name}` : ""}
            </p>
          ) : null}
        </div>
      </section>

      <section className="section">
        <div className="container">
          {query && results.items.length === 0 ? (
            <EmptyState
              title={`Nothing found for “${query}”`}
              description="Try a shorter phrase, a different spelling, or browse the topics above. You can also ask our team directly on WhatsApp."
              action={
                <Link className="button button-outline" href="/">
                  Back to Explore
                </Link>
              }
            />
          ) : null}

          {results.items.length > 0 ? (
            <div className="pub-grid">
              {results.items.map((publication) => (
                <PublicationCard key={publication.id} publication={publication} />
              ))}
            </div>
          ) : null}

          {!query && suggestions.length > 0 ? (
            <>
              <div className="section-head">
                <div>
                  <p className="eyebrow">Start here</p>
                  <h2 style={{ fontSize: 24 }}>Recently published</h2>
                </div>
              </div>
              <div className="pub-grid">
                {suggestions.map((publication) => (
                  <PublicationCard key={publication.id} publication={publication} />
                ))}
              </div>
            </>
          ) : null}

          {totalPages > 1 ? (
            <nav
              className="cluster"
              aria-label="Pagination"
              style={{ marginTop: 32, justifyContent: "center" }}
            >
              {page > 1 ? (
                <Link className="button button-outline button-small" href={pageHref(page - 1)}>
                  Previous
                </Link>
              ) : null}
              <span style={{ fontSize: 12.5, color: "var(--muted)", fontWeight: 700 }}>
                Page {page} of {totalPages}
              </span>
              {page < totalPages ? (
                <Link className="button button-outline button-small" href={pageHref(page + 1)}>
                  Next
                </Link>
              ) : null}
            </nav>
          ) : null}
        </div>
      </section>
    </>
  );
}
```

### 🧪 Verify Stage 13

- `/explore/search?q=visa` → matching publications.
- `/explore/search?q=VISA` → the same results (case-insensitive).
- `/explore/search?q=zzzz` → the empty state.
- `/explore/search` with no query → "Recently published".
- `/explore/search?q=visa&category=train-travel` → filtered, and the chip highlights.

### Commit

```bash
git add -A
git commit -m "feat(explore): add publication search"
```

---

## Stage 14 — SEO, proxy, deployment

> **Goal:** `tripbazarbd.com/explore` serves the editorial app, search engines index the right
> URLs, and the session cookie works across both deployments.

### Files touched

| | Path |
|---|---|
| 🆕 | `apps/editorial/app/sitemap.ts` |
| 🆕 | `apps/editorial/app/robots.ts` |
| 🆕 | `apps/editorial/app/(public)/not-found.tsx` |
| 🆕 | `apps/editorial/app/error.tsx` |
| ✏️ | `apps/main/next.config.ts` (the reverse proxy) |
| ✏️ | `apps/main/app/sitemap.ts` |
| ✏️ | `apps/main/app/robots.ts` |

### 14.1 — Sitemap and robots

🆕 **`apps/editorial/app/sitemap.ts`**

```ts
import type { MetadataRoute } from "next";

import { exploreUrl } from "@/lib/env";
import {
  getAllActiveCategorySlugs,
  getAllPublicSlugs,
} from "@/lib/queries/public";

/**
 * Served at /explore/sitemap.xml.
 *
 * Every URL uses exploreUrl(), which builds tripbazarbd.com/explore/... —
 * NEVER the editorial deployment's own Vercel hostname. Submitting internal
 * URLs to Google is the mistake that splits a site's ranking in two.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [publications, categories] = await Promise.all([
    getAllPublicSlugs(),
    getAllActiveCategorySlugs(),
  ]);

  return [
    {
      url: exploreUrl("/"),
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    ...categories.map((category) => ({
      url: exploreUrl(`/category/${category.slug}`),
      lastModified: category.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...publications.map((publication) => ({
      url: exploreUrl(`/publication/${publication.slug}`),
      lastModified: publication.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
```

🆕 **`apps/editorial/app/robots.ts`**

```ts
import type { MetadataRoute } from "next";

import { exploreUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/explore", "/explore/publication/", "/explore/category/"],
        disallow: [
          "/explore/studio",
          "/explore/studio/",
          "/explore/api/",
          "/explore/search",
        ],
      },
    ],
    sitemap: exploreUrl("/sitemap.xml"),
  };
}
```

> ⚠️ **Paths in `robots.ts` include `/explore`.** Unlike `revalidatePath`, robots rules are literal
> strings a crawler compares against the URL it fetched — and crawlers fetch
> `tripbazarbd.com/explore/studio`. The same applies to `sitemap`, which is why it goes through
> `exploreUrl()`.

✏️ **`apps/main/app/robots.ts`** — point crawlers at both sitemaps:

```ts
import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://tripbazarbd.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/admin", "/admin/", "/dashboard", "/explore/studio"],
      },
    ],
    sitemap: [`${siteUrl}/sitemap.xml`, `${siteUrl}/explore/sitemap.xml`],
  };
}
```

### 14.2 — Error pages

🆕 **`apps/editorial/app/(public)/not-found.tsx`**

```tsx
import Link from "next/link";

export default function ExploreNotFound() {
  return (
    <section className="section">
      <div className="container">
        <div className="empty-state" style={{ maxWidth: 560, margin: "0 auto" }}>
          <p className="eyebrow" style={{ justifyContent: "center" }}>
            404
          </p>
          <h3 style={{ marginTop: 12 }}>This page is not available</h3>
          <p>
            It may have been archived, or the link may be out of date.
            Browse the topics on Explore to find what you need.
          </p>
          <div className="cluster" style={{ justifyContent: "center" }}>
            <Link className="button button-dark" href="/">
              Back to Explore
            </Link>
            <Link className="button button-outline" href="/search">
              Search
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
```

🆕 **`apps/editorial/app/error.tsx`**

```tsx
"use client";

import { useEffect } from "react";

/**
 * The error boundary for the whole editorial app.
 *
 * It is a client component because it needs `reset`. Note what it does NOT
 * do: render `error.message`. A database error message can contain a
 * connection string or a table name, and this page is public.
 */
export default function EditorialError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[explore] unhandled error", error);
  }, [error]);

  return (
    <section className="section">
      <div className="container">
        <div className="empty-state" style={{ maxWidth: 560, margin: "0 auto" }}>
          <h3>Something went wrong</h3>
          <p>
            We could not load this page. Please try again in a moment.
            {error.digest ? ` Reference: ${error.digest}` : ""}
          </p>
          <button type="button" className="button button-dark" onClick={reset}>
            Try again
          </button>
        </div>
      </div>
    </section>
  );
}
```

### 14.3 — The reverse proxy

✏️ **`apps/main/next.config.ts`** — this is the piece that makes one domain serve two apps.

```ts
import type { NextConfig } from "next";

/**
 * Origin of the editorial deployment.
 *
 * Production: set EDITORIAL_DEPLOYMENT_URL in the Vercel project settings
 *             to the editorial deployment's own URL.
 * Development: defaults to the local editorial dev server on port 3001.
 */
const editorialOrigin = (
  process.env.EDITORIAL_DEPLOYMENT_URL ?? "http://localhost:3001"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  allowedDevOrigins: ["172.18.0.1", "10.22.71.184"],

  transpilePackages: [
    "@trip-bazar/database",
    "@trip-bazar/auth",
    "@trip-bazar/editorial-core",
  ],

  async rewrites() {
    return [
      // /explore itself
      {
        source: "/explore",
        destination: `${editorialOrigin}/explore`,
      },
      // Everything beneath it: pages, API routes, _next assets, uploads.
      {
        source: "/explore/:path*",
        destination: `${editorialOrigin}/explore/:path*`,
      },
    ];
  },
};

export default nextConfig;
```

<details>
<summary><b>Why a rewrite and not a redirect — and why the URL stays the same</b></summary>

| | Redirect | **Rewrite** |
|---|---|---|
| Browser URL | changes to the editorial domain | stays `tripbazarbd.com/explore/...` |
| Session cookie | **not sent** (different origin) | **sent** (same origin) |
| Google | indexes two domains | indexes one |
| Branding | visitors see a vercel.app URL | visitors see your domain |

The rewrite is what makes the shared-cookie architecture work at all. The browser believes it is
talking only to `tripbazarbd.com`, so the `session` cookie — set with `path: "/"` by the main app —
is sent on every `/explore/*` request. The main deployment forwards the request, headers included,
to the editorial deployment, which reads the cookie and validates it against the same database.
No CORS, no token passing, no second login.

**The `:path*` rewrite must cover `/explore/_next/*` too**, which it does. Miss that and the
editorial pages load with no CSS and no JavaScript — the classic "my proxied app looks like 1996"
symptom.

</details>

⚠️ **Development reality check.** Until this rewrite is in place, `localhost:3001/explore/studio`
cannot see a cookie set on `localhost:3000`. Browsers scope cookies by host **and ignore the port**,
so `localhost:3000` and `localhost:3001` actually *do* share cookies — but `secure`/`sameSite`
behaviour and the absolute login redirect still make the proxied path the sane way to develop.
**Browse through `http://localhost:3000/explore/...` once both dev servers are running.**

### 14.4 — Deployment

Two Vercel projects, one repository.

<details>
<summary><b>Vercel project 1 — main (click to expand)</b></summary>

| Setting | Value |
|---|---|
| Root Directory | `apps/main` |
| Framework | Next.js |
| Build Command | `npm run build` *(Vercel runs it in the workspace)* |
| Install Command | `npm install` *(at the repo root — Vercel detects the workspace)* |
| Node version | 22.x or later |

Environment variables:

```text
DATABASE_URL=<Neon pooled connection>
DIRECT_URL=<Neon direct connection>
OTP_HMAC_SECRET=<existing secret>
RESEND_API_KEY=<existing key>
NEXT_PUBLIC_SITE_URL=https://tripbazarbd.com
EDITORIAL_DEPLOYMENT_URL=https://tripbazar-editorial.vercel.app
```

⚠️ **Deploy the editorial project first**, so you know its URL before setting
`EDITORIAL_DEPLOYMENT_URL`.

</details>

<details>
<summary><b>Vercel project 2 — editorial (click to expand)</b></summary>

| Setting | Value |
|---|---|
| Root Directory | `apps/editorial` |
| Framework | Next.js |
| Build Command | `npm run build` |
| Install Command | `npm install` |

Environment variables:

```text
DATABASE_URL=<the SAME Neon pooled connection>
NEXT_PUBLIC_SITE_URL=https://tripbazarbd.com
NEXT_PUBLIC_STAFF_LOGIN_URL=https://tripbazarbd.com/admin/login
EDITORIAL_STORAGE_DRIVER=blob
BLOB_READ_WRITE_TOKEN=<from Vercel Storage → Blob>
```

Notes:

- **No `DIRECT_URL`.** The editorial app never runs migrations. Omitting it is one fewer credential
  in one fewer place.
- **No `OTP_HMAC_SECRET`, no `RESEND_API_KEY`.** The editorial app sends no email and issues no
  OTPs. Give each deployment only what it needs.
- The root `postinstall` runs `prisma generate`, so the client is built before `next build`.

</details>

<details>
<summary><b>Deployment checklist</b></summary>

- [ ] `npm run build:main` and `npm run build:editorial` both succeed locally
- [ ] `npm test -- --run` passes
- [ ] `npm run prisma:migrate:deploy` has been run against production
- [ ] `npm run prisma:seed` has been run (creates `editorial.*` permissions + homepage sections)
- [ ] Editorial project deployed; its URL copied
- [ ] `EDITORIAL_DEPLOYMENT_URL` set on the main project
- [ ] Main project redeployed (a rewrite change needs a rebuild)
- [ ] `https://tripbazarbd.com/explore` loads with CSS and images
- [ ] `https://tripbazarbd.com/explore/studio` redirects to `/admin/login` when logged out
- [ ] Logging in at `/admin/login` then visiting `/explore/studio` works — **this is the cookie test**
- [ ] `https://tripbazarbd.com/explore/sitemap.xml` lists `tripbazarbd.com` URLs only
- [ ] `https://tripbazarbd.com/robots.txt` lists both sitemaps and disallows `/explore/studio`
- [ ] View source on a publication: `<link rel="canonical">` points at `tripbazarbd.com/explore/...`
- [ ] Upload an image in production → it lands in Vercel Blob and renders
- [ ] `https://tripbazarbd.com/explore/studio` responds with `X-Robots-Tag: noindex`
- [ ] Submit `https://tripbazarbd.com/explore/sitemap.xml` in Google Search Console

</details>

<details>
<summary><b>Production troubleshooting</b></summary>

| Symptom | Cause | Fix |
|---|---|---|
| `/explore` loads unstyled | `_next` assets not proxied | Confirm the `/explore/:path*` rewrite |
| `/explore` 404s | `EDITORIAL_DEPLOYMENT_URL` wrong, or main not rebuilt | Check the variable, redeploy main |
| Studio always redirects to login | Cookie not reaching editorial | Confirm it is a **rewrite**, not a redirect; confirm `path: "/"` on the cookie |
| Canonical URLs show vercel.app | `NEXT_PUBLIC_SITE_URL` unset on the editorial project | Set it, **redeploy** (it is inlined at build time) |
| Images 404 in production | Blob hostname not in `remotePatterns` | §6.3 `images.remotePatterns` |
| Uploads vanish after a deploy | `EDITORIAL_STORAGE_DRIVER` still `local` | Set it to `blob` and add the token |
| `PrismaClientInitializationError` | `DATABASE_URL` missing on editorial | Add it |
| Build: `Cannot find module '../generated/prisma/client'` | `postinstall` did not run | Confirm the root `package.json` has it |
| Google indexed the vercel.app domain | Internal URLs in a sitemap | Fix the sitemap, then add a `noindex` header on the editorial project for non-proxied hosts |

</details>

### Commit

```bash
git add -A
git commit -m "feat(explore): add sitemap, robots, error pages and the /explore reverse proxy"
```

---

## Stage 15 — Tests

> **Goal:** the rules that matter are enforced by tests, not by remembering.

Your repo already has `tests/otp.test.ts` and five integration tests. We add to them; we change
none of them.

### Files touched

| | Path |
|---|---|
| 🆕 | `tests/editorial-slug.test.ts` |
| 🆕 | `tests/editorial-content.test.ts` |
| 🆕 | `tests/editorial-storage.test.ts` |
| 🆕 | `tests/editorial-editor-operations.test.ts` |
| 🆕 | `tests/editorial-publications.integration.test.ts` |
| 🆕 | `tests/helpers/editorial-fixtures.ts` |

### 15.1 — Unit tests: slugs

🆕 **`tests/editorial-slug.test.ts`**

```ts
import { describe, expect, it } from "vitest";

import {
  isReservedSlug,
  isValidSlug,
  makeUniqueSlug,
  slugify,
} from "@trip-bazar/editorial-core";

describe("slugify", () => {
  it("converts a normal title", () => {
    expect(slugify("Indian Medical Visa Guide")).toBe("indian-medical-visa-guide");
  });

  it("strips punctuation and symbols", () => {
    expect(slugify("Dhaka → Kolkata by Train!")).toBe("dhaka-kolkata-by-train");
    expect(slugify("Train vs. Flight: which is better?")).toBe(
      "train-vs-flight-which-is-better",
    );
  });

  it("collapses repeated separators and trims them", () => {
    expect(slugify("  Visa   ---  Guide  ")).toBe("visa-guide");
  });

  it("removes diacritics", () => {
    expect(slugify("Café Façade")).toBe("cafe-facade");
  });

  it("returns an empty string for Bengali-only titles", () => {
    // Documented behaviour: the Studio then asks for a manual slug.
    expect(slugify("ভারতীয় ভিসা")).toBe("");
  });

  it("caps the length with room for a uniqueness suffix", () => {
    expect(slugify("a".repeat(400)).length).toBeLessThanOrEqual(180);
  });
});

describe("isValidSlug", () => {
  it.each([
    ["visa-guide", true],
    ["abc", true],
    ["train-2026", true],
    ["ab", false],          // too short
    ["Visa-Guide", false],  // uppercase
    ["visa guide", false],  // space
    ["-visa", false],       // leading hyphen
    ["visa-", false],       // trailing hyphen
    ["visa--guide", false], // doubled hyphen
    ["", false],
  ])("isValidSlug(%s) === %s", (slug, expected) => {
    expect(isValidSlug(slug)).toBe(expected);
  });
});

describe("isReservedSlug", () => {
  it("rejects route names that would shadow a real page", () => {
    expect(isReservedSlug("studio")).toBe(true);
    expect(isReservedSlug("search")).toBe(true);
    expect(isReservedSlug("api")).toBe(true);
  });

  it("allows ordinary slugs", () => {
    expect(isReservedSlug("visa-guide")).toBe(false);
  });
});

describe("makeUniqueSlug", () => {
  it("returns the base when it is free", () => {
    expect(makeUniqueSlug("visa-guide", new Set())).toBe("visa-guide");
  });

  it("appends an increasing suffix", () => {
    expect(makeUniqueSlug("visa-guide", new Set(["visa-guide"]))).toBe("visa-guide-2");
    expect(
      makeUniqueSlug("visa-guide", new Set(["visa-guide", "visa-guide-2"])),
    ).toBe("visa-guide-3");
  });
});
```

### 15.2 — Unit tests: content validation

🆕 **`tests/editorial-content.test.ts`**

```ts
import { describe, expect, it } from "vitest";

import {
  PUBLICATION_TEMPLATES,
  TEMPLATE_DEFINITIONS,
  checkPublishability,
  contentBlockSchema,
  contentDocumentSchema,
  createEmptyDocument,
  estimateReadingTime,
  extractPlainText,
  hasMeaningfulContent,
  parseContentDocument,
} from "@trip-bazar/editorial-core";

function wrap(blocks: unknown[]) {
  return {
    version: 1,
    rows: [{ id: "r1", columns: [{ id: "c1", blocks }] }],
  };
}

describe("content block schemas", () => {
  it("accepts a valid heading", () => {
    expect(
      contentBlockSchema.safeParse({
        id: "b1",
        type: "heading",
        level: 2,
        text: "Required documents",
      }).success,
    ).toBe(true);
  });

  it("rejects heading level 1 (the title owns h1)", () => {
    expect(
      contentBlockSchema.safeParse({ id: "b1", type: "heading", level: 1, text: "X" })
        .success,
    ).toBe(false);
  });

  it("requires alt text on an image", () => {
    const result = contentBlockSchema.safeParse({
      id: "b1",
      type: "image",
      url: "/uploads/x.webp",
      alt: "",
    });

    expect(result.success).toBe(false);
  });

  it("rejects a javascript: image URL", () => {
    expect(
      contentBlockSchema.safeParse({
        id: "b1",
        type: "image",
        // eslint-disable-next-line no-script-url
        url: "javascript:alert(1)",
        alt: "x",
      }).success,
    ).toBe(false);
  });

  it("rejects a protocol-relative URL", () => {
    expect(
      contentBlockSchema.safeParse({
        id: "b1",
        type: "image",
        url: "//evil.example/x.png",
        alt: "x",
      }).success,
    ).toBe(false);
  });

  it("accepts site-relative and https image URLs", () => {
    for (const url of ["/uploads/x.webp", "https://cdn.example.com/x.webp"]) {
      expect(
        contentBlockSchema.safeParse({ id: "b1", type: "image", url, alt: "x" }).success,
      ).toBe(true);
    }
  });

  it("rejects a comparison whose rows do not match its headers", () => {
    const result = contentBlockSchema.safeParse({
      id: "b1",
      type: "comparison",
      headers: ["Feature", "Train", "Flight"],
      rows: [["Cost", "Lower"]], // 2 cells, 3 headers
    });

    expect(result.success).toBe(false);
  });

  it("rejects a gallery with one image", () => {
    expect(
      contentBlockSchema.safeParse({
        id: "b1",
        type: "gallery",
        items: [{ url: "/a.webp", alt: "a" }],
      }).success,
    ).toBe(false);
  });

  it("rejects an unknown block type", () => {
    expect(
      contentBlockSchema.safeParse({ id: "b1", type: "video", url: "x" }).success,
    ).toBe(false);
  });
});

describe("contentDocumentSchema", () => {
  it("rejects more than three columns in a row", () => {
    expect(
      contentDocumentSchema.safeParse({
        version: 1,
        rows: [
          {
            id: "r1",
            columns: [
              { id: "c1", blocks: [] },
              { id: "c2", blocks: [] },
              { id: "c3", blocks: [] },
              { id: "c4", blocks: [] },
            ],
          },
        ],
      }).success,
    ).toBe(false);
  });

  it("rejects a document with the wrong version", () => {
    expect(contentDocumentSchema.safeParse({ version: 2, rows: [] }).success).toBe(false);
  });
});

describe("parseContentDocument", () => {
  it("returns an empty document for garbage instead of throwing", () => {
    expect(parseContentDocument({ nonsense: true })).toEqual(createEmptyDocument());
    expect(parseContentDocument(null)).toEqual(createEmptyDocument());
    expect(parseContentDocument("<script>")).toEqual(createEmptyDocument());
  });
});

describe("hasMeaningfulContent", () => {
  it("is false for an empty document", () => {
    expect(hasMeaningfulContent(createEmptyDocument())).toBe(false);
  });

  it("is false for rows of empty columns", () => {
    const document = parseContentDocument({
      version: 1,
      rows: [{ id: "r1", columns: [{ id: "c1", blocks: [] }] }],
    });

    expect(hasMeaningfulContent(document)).toBe(false);
  });

  it("is false when the only blocks are links and buttons", () => {
    const document = parseContentDocument(
      wrap([
        { id: "b1", type: "link", label: "Apply here", href: "https://example.com" },
        {
          id: "b2",
          type: "service-cta",
          title: "Need help?",
          label: "Talk to us",
          href: "https://wa.me/8801600215951",
        },
      ]),
    );

    expect(hasMeaningfulContent(document)).toBe(false);
  });

  it("is true once there is a paragraph", () => {
    const document = parseContentDocument(
      wrap([{ id: "b1", type: "paragraph", text: "You need a valid passport." }]),
    );

    expect(hasMeaningfulContent(document)).toBe(true);
  });
});

describe("extractPlainText and estimateReadingTime", () => {
  it("collects text across block types", () => {
    const document = parseContentDocument(
      wrap([
        { id: "b1", type: "heading", level: 2, text: "Documents" },
        { id: "b2", type: "checklist", items: ["Passport", "Photographs"] },
      ]),
    );

    const text = extractPlainText(document);
    expect(text).toContain("Documents");
    expect(text).toContain("Passport");
  });

  it("never reports less than one minute", () => {
    expect(estimateReadingTime(createEmptyDocument())).toBe(1);
  });

  it("counts images towards reading time", () => {
    const withImages = parseContentDocument(
      wrap([
        { id: "b1", type: "paragraph", text: "Short." },
        ...Array.from({ length: 10 }, (_, i) => ({
          id: `img-${i}`,
          type: "image" as const,
          url: `/uploads/${i}.webp`,
          alt: "photo",
        })),
      ]),
    );

    expect(estimateReadingTime(withImages)).toBeGreaterThan(1);
  });
});

describe("checkPublishability", () => {
  const validContent = parseContentDocument(
    wrap([{ id: "b1", type: "paragraph", text: "A valid paragraph of content." }]),
  );

  it("blocks an empty document", () => {
    const result = checkPublishability({
      title: "Visa guide",
      slug: "visa-guide",
      template: "TRAVEL_GUIDE",
      content: createEmptyDocument(),
    });

    expect(result.canPublish).toBe(false);
    expect(result.issues.some((i) => i.field === "content")).toBe(true);
  });

  it("blocks a reserved slug", () => {
    const result = checkPublishability({
      title: "Studio",
      slug: "studio",
      template: "TRAVEL_GUIDE",
      content: validContent,
    });

    expect(result.canPublish).toBe(false);
  });

  it("blocks a cover image with no alt text", () => {
    const result = checkPublishability({
      title: "Visa guide",
      slug: "visa-guide",
      template: "TRAVEL_GUIDE",
      content: validContent,
      coverImageUrl: "/uploads/cover.webp",
      coverImageAlt: "",
    });

    expect(result.canPublish).toBe(false);
    expect(result.issues.some((i) => i.field === "coverImageAlt")).toBe(true);
  });

  it("allows publishing with warnings only", () => {
    const result = checkPublishability({
      title: "Visa guide",
      slug: "visa-guide",
      template: "TRAVEL_GUIDE",
      content: validContent,
    });

    expect(result.canPublish).toBe(true);
    expect(result.issues.every((i) => i.severity === "warning")).toBe(true);
  });
});

describe("template definitions", () => {
  it("defines every template exactly once", () => {
    for (const key of PUBLICATION_TEMPLATES) {
      expect(TEMPLATE_DEFINITIONS[key]?.key).toBe(key);
    }

    expect(Object.keys(TEMPLATE_DEFINITIONS)).toHaveLength(
      PUBLICATION_TEMPLATES.length,
    );
  });
});
```

### 15.3 — Unit tests: upload safety

🆕 **`tests/editorial-storage.test.ts`**

```ts
import { describe, expect, it } from "vitest";

import {
  buildStoragePathname,
  isAllowedImageMimeType,
  sniffImageMimeType,
} from "@trip-bazar/editorial-core";

/** Builds a buffer whose first bytes are a known signature. */
function withSignature(signature: number[], length = 32): Uint8Array {
  const bytes = new Uint8Array(length);
  bytes.set(signature, 0);
  return bytes;
}

function withAscii(offset: number, text: string, length = 32): Uint8Array {
  const bytes = new Uint8Array(length);
  for (let i = 0; i < text.length; i += 1) {
    bytes[offset + i] = text.charCodeAt(i);
  }
  return bytes;
}

describe("sniffImageMimeType", () => {
  it("identifies JPEG", () => {
    expect(sniffImageMimeType(withSignature([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
  });

  it("identifies PNG", () => {
    expect(
      sniffImageMimeType(
        withSignature([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      ),
    ).toBe("image/png");
  });

  it("identifies WebP", () => {
    const bytes = withAscii(0, "RIFF");
    const webp = withAscii(8, "WEBP");
    bytes.set(webp.slice(8, 12), 8);
    expect(sniffImageMimeType(bytes)).toBe("image/webp");
  });

  it("rejects a text file renamed to .png", () => {
    const encoder = new TextEncoder();
    const bytes = new Uint8Array(32);
    bytes.set(encoder.encode('<?php echo "pwned"; ?>'), 0);

    expect(sniffImageMimeType(bytes)).toBeNull();
  });

  it("rejects SVG, which is XML that can carry script", () => {
    const encoder = new TextEncoder();
    const bytes = new Uint8Array(64);
    bytes.set(encoder.encode('<svg xmlns="http://www.w3.org/2000/svg">'), 0);

    expect(sniffImageMimeType(bytes)).toBeNull();
  });

  it("rejects a buffer too short to identify", () => {
    expect(sniffImageMimeType(new Uint8Array([0xff, 0xd8]))).toBeNull();
  });
});

describe("isAllowedImageMimeType", () => {
  it("accepts the four supported formats", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp", "image/avif"]) {
      expect(isAllowedImageMimeType(type)).toBe(true);
    }
  });

  it("rejects everything else", () => {
    for (const type of ["image/svg+xml", "image/gif", "text/html", "application/pdf"]) {
      expect(isAllowedImageMimeType(type)).toBe(false);
    }
  });
});

describe("buildStoragePathname", () => {
  const now = new Date("2027-03-15T10:00:00Z");

  it("builds a dated, sanitised path", () => {
    expect(
      buildStoragePathname({
        filename: "Visa Guide Photo.PNG",
        mimeType: "image/png",
        randomSuffix: "abc12345",
        now,
      }),
    ).toBe("editorial/2027/03/visa-guide-photo-abc12345.png");
  });

  it("neutralises a path traversal attempt in the filename", () => {
    const pathname = buildStoragePathname({
      filename: "../../../../etc/passwd",
      mimeType: "image/png",
      randomSuffix: "abc12345",
      now,
    });

    expect(pathname).not.toContain("..");
    expect(pathname.startsWith("editorial/2027/03/")).toBe(true);
  });

  it("uses the sniffed type for the extension, not the original name", () => {
    // A file called .png whose bytes are JPEG is stored as .jpg.
    expect(
      buildStoragePathname({
        filename: "photo.png",
        mimeType: "image/jpeg",
        randomSuffix: "abc12345",
        now,
      }),
    ).toMatch(/\.jpg$/);
  });

  it("falls back to a default stem for an unnameable file", () => {
    expect(
      buildStoragePathname({
        filename: "!!!.png",
        mimeType: "image/png",
        randomSuffix: "abc12345",
        now,
      }),
    ).toBe("editorial/2027/03/image-abc12345.png");
  });
});
```

### 15.4 — Unit tests: editor operations

🆕 **`tests/editorial-editor-operations.test.ts`**

```ts
import { describe, expect, it } from "vitest";

/**
 * These are the pure functions behind every editor button.
 * Testing them needs no React, no browser and no database — which is
 * exactly why the operations were written as pure functions.
 */
import {
  addBlock,
  addRow,
  createDocument,
  moveBlock,
  moveItem,
  moveRow,
  removeBlock,
  removeRow,
  setRowColumns,
  updateBlock,
} from "../apps/editorial/lib/editor/factory";

describe("moveItem", () => {
  it("moves an item forward and back", () => {
    expect(moveItem(["a", "b", "c"], 0, 1)).toEqual(["b", "a", "c"]);
    expect(moveItem(["a", "b", "c"], 2, 1)).toEqual(["a", "c", "b"]);
  });

  it("is a no-op at the boundaries", () => {
    expect(moveItem(["a", "b"], 0, -1)).toEqual(["a", "b"]);
    expect(moveItem(["a", "b"], 1, 2)).toEqual(["a", "b"]);
  });

  it("does not mutate the input", () => {
    const input = ["a", "b", "c"];
    moveItem(input, 0, 2);
    expect(input).toEqual(["a", "b", "c"]);
  });
});

describe("row operations", () => {
  it("adds rows with the requested column count", () => {
    const document = addRow(addRow(createDocument(), 1), 3);

    expect(document.rows).toHaveLength(2);
    expect(document.rows[0]?.columns).toHaveLength(1);
    expect(document.rows[1]?.columns).toHaveLength(3);
  });

  it("removes a row by id", () => {
    const document = addRow(createDocument(), 1);
    const rowId = document.rows[0]!.id;

    expect(removeRow(document, rowId).rows).toHaveLength(0);
  });

  it("reorders rows", () => {
    let document = addRow(createDocument(), 1);
    document = addRow(document, 2);

    const firstId = document.rows[0]!.id;
    const moved = moveRow(document, firstId, 1);

    expect(moved.rows[1]?.id).toBe(firstId);
  });

  it("never loses blocks when shrinking a row", () => {
    let document = addRow(createDocument(), 3);
    const row = document.rows[0]!;

    document = addBlock(document, row.columns[0]!.id, "paragraph");
    document = addBlock(document, row.columns[1]!.id, "heading");
    document = addBlock(document, row.columns[2]!.id, "checklist");

    const shrunk = setRowColumns(document, row.id, 1);

    expect(shrunk.rows[0]?.columns).toHaveLength(1);
    // All three blocks survive, merged into the first column.
    expect(shrunk.rows[0]?.columns[0]?.blocks).toHaveLength(3);
  });

  it("adds empty columns when growing a row", () => {
    const document = addRow(createDocument(), 1);
    const grown = setRowColumns(document, document.rows[0]!.id, 3);

    expect(grown.rows[0]?.columns).toHaveLength(3);
  });
});

describe("block operations", () => {
  function seed() {
    const document = addRow(createDocument(), 1);
    const columnId = document.rows[0]!.columns[0]!.id;
    return { document, columnId };
  }

  it("adds a schema-valid block", () => {
    const { document, columnId } = seed();
    const next = addBlock(document, columnId, "heading");
    const block = next.rows[0]!.columns[0]!.blocks[0]!;

    expect(block.type).toBe("heading");
    // Defaults must be non-empty, or the publish check fails immediately.
    expect(block).toHaveProperty("text");
    expect((block as { text: string }).text.length).toBeGreaterThan(0);
  });

  it("updates a block by id", () => {
    const { document, columnId } = seed();
    const withBlock = addBlock(document, columnId, "heading");
    const blockId = withBlock.rows[0]!.columns[0]!.blocks[0]!.id;

    const updated = updateBlock(withBlock, blockId, { text: "New heading" });

    expect(
      (updated.rows[0]!.columns[0]!.blocks[0] as { text: string }).text,
    ).toBe("New heading");
  });

  it("removes and reorders blocks", () => {
    const { document, columnId } = seed();

    let next = addBlock(document, columnId, "heading");
    next = addBlock(next, columnId, "paragraph");

    const firstId = next.rows[0]!.columns[0]!.blocks[0]!.id;

    const moved = moveBlock(next, columnId, firstId, 1);
    expect(moved.rows[0]!.columns[0]!.blocks[1]!.id).toBe(firstId);

    const removed = removeBlock(next, columnId, firstId);
    expect(removed.rows[0]!.columns[0]!.blocks).toHaveLength(1);
  });

  it("does not mutate the original document", () => {
    const { document, columnId } = seed();
    const before = JSON.stringify(document);

    addBlock(document, columnId, "heading");

    expect(JSON.stringify(document)).toBe(before);
  });
});
```

### 15.5 — Integration tests

🆕 **`tests/helpers/editorial-fixtures.ts`**

```ts
import { randomUUID } from "node:crypto";

import { prisma } from "@trip-bazar/database";
import { createSession } from "@trip-bazar/auth";

/**
 * Shared fixtures for editorial integration tests.
 *
 * Every created id is tracked so afterEach can clean up. Integration tests
 * share one Neon database, and `fileParallelism: false` in vitest.config.ts
 * keeps files from deleting each other's rows.
 */
export class EditorialFixtures {
  readonly staffIds: string[] = [];
  readonly publicationIds: string[] = [];
  readonly categoryIds: string[] = [];

  async createStaff(roleCode: string, status: "ACTIVE" | "SUSPENDED" = "ACTIVE") {
    const unique = randomUUID();

    const role = await prisma.role.findUnique({ where: { code: roleCode } });

    if (!role) {
      throw new Error(
        `Role ${roleCode} not found. Run "npm run prisma:seed" against the test database.`,
      );
    }

    const staff = await prisma.staff.create({
      data: {
        fullName: `Editorial Test ${roleCode}`,
        email: `editorial-${unique}@example.com`,
        phone: `+8801${unique.replace(/\D/g, "").slice(0, 9)}`,
        passwordHash: "test-only-password-hash",
        status,
        roles: { create: { roleId: role.id } },
      },
    });

    this.staffIds.push(staff.id);

    const session = await createSession({
      accountType: "STAFF",
      accountId: staff.id,
    });

    return { staff, token: session.token };
  }

  async createCategory(name = `Test Category ${randomUUID().slice(0, 8)}`) {
    const category = await prisma.publicationCategory.create({
      data: {
        name,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        isActive: true,
        sortOrder: 99,
      },
    });

    this.categoryIds.push(category.id);
    return category;
  }

  async createPublication(input: {
    authorId: string;
    status?: "DRAFT" | "PUBLISHED" | "ARCHIVED";
    categoryId?: string | null;
    slug?: string;
  }) {
    const unique = randomUUID().slice(0, 8);
    const status = input.status ?? "DRAFT";

    const publication = await prisma.publication.create({
      data: {
        title: `Test publication ${unique}`,
        slug: input.slug ?? `test-publication-${unique}`,
        excerpt: "A test publication.",
        template: "TRAVEL_GUIDE",
        status,
        publishedAt: status === "PUBLISHED" ? new Date() : null,
        firstPublishedAt: status === "PUBLISHED" ? new Date() : null,
        archivedAt: status === "ARCHIVED" ? new Date() : null,
        authorId: input.authorId,
        categoryId: input.categoryId ?? null,
        readingTime: 2,
        content: {
          version: 1,
          rows: [
            {
              id: "r1",
              columns: [
                {
                  id: "c1",
                  blocks: [
                    { id: "b1", type: "paragraph", text: "Test content paragraph." },
                  ],
                },
              ],
            },
          ],
        },
      },
    });

    this.publicationIds.push(publication.id);
    return publication;
  }

  async cleanup() {
    // Order matters: placements cascade from publications, and publications
    // reference staff with onDelete: Restrict.
    if (this.publicationIds.length > 0) {
      await prisma.editorialPlacement.deleteMany({
        where: { publicationId: { in: this.publicationIds } },
      });
      await prisma.publication.deleteMany({
        where: { id: { in: this.publicationIds } },
      });
    }

    if (this.categoryIds.length > 0) {
      await prisma.publicationCategory.deleteMany({
        where: { id: { in: this.categoryIds } },
      });
    }

    if (this.staffIds.length > 0) {
      await prisma.editorialAuditLog.deleteMany({
        where: { staffId: { in: this.staffIds } },
      });
      await prisma.staff.deleteMany({ where: { id: { in: this.staffIds } } });
    }

    this.publicationIds.length = 0;
    this.categoryIds.length = 0;
    this.staffIds.length = 0;
  }
}
```

🆕 **`tests/editorial-publications.integration.test.ts`**

```ts
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { prisma } from "@trip-bazar/database";
import { requirePermission } from "@trip-bazar/auth";
import { EDITORIAL_PERMISSIONS } from "@trip-bazar/editorial-core";

import { EditorialFixtures } from "./helpers/editorial-fixtures";

describe("editorial permissions", () => {
  const fixtures = new EditorialFixtures();

  beforeEach(async () => {
    await fixtures.cleanup();
  });

  afterEach(async () => {
    await fixtures.cleanup();
  });

  it("allows a Super Admin to publish", async () => {
    const { token } = await fixtures.createStaff("SUPER_ADMIN");

    const result = await requirePermission(
      token,
      EDITORIAL_PERMISSIONS.PUBLICATIONS_PUBLISH,
    );

    expect(result.status).toBe("AUTHORIZED");
  });

  it("allows a Content Manager to publish", async () => {
    const { token } = await fixtures.createStaff("CONTENT_MANAGER");

    const result = await requirePermission(
      token,
      EDITORIAL_PERMISSIONS.PUBLICATIONS_PUBLISH,
    );

    expect(result.status).toBe("AUTHORIZED");
  });

  it("allows an Editorial Author to create but NOT to publish", async () => {
    const { token } = await fixtures.createStaff("EDITORIAL_AUTHOR");

    expect(
      (await requirePermission(token, EDITORIAL_PERMISSIONS.PUBLICATIONS_CREATE)).status,
    ).toBe("AUTHORIZED");

    expect(
      (await requirePermission(token, EDITORIAL_PERMISSIONS.PUBLICATIONS_PUBLISH)).status,
    ).toBe("FORBIDDEN");

    expect(
      (await requirePermission(token, EDITORIAL_PERMISSIONS.HOMEPAGE_UPDATE)).status,
    ).toBe("FORBIDDEN");
  });

  it("denies the operations Staff role any editorial access", async () => {
    const { token } = await fixtures.createStaff("STAFF");

    expect(
      (await requirePermission(token, EDITORIAL_PERMISSIONS.DASHBOARD_READ)).status,
    ).toBe("FORBIDDEN");
  });

  it("rejects a suspended staff account", async () => {
    const { token } = await fixtures.createStaff("SUPER_ADMIN", "SUSPENDED");

    expect(
      (await requirePermission(token, EDITORIAL_PERMISSIONS.PUBLICATIONS_READ)).status,
    ).toBe("ACCOUNT_NOT_ACTIVE");
  });
});

describe("public publication visibility", () => {
  const fixtures = new EditorialFixtures();

  /** Mirrors the condition in apps/editorial/lib/queries/public.ts. */
  function publicWhere() {
    return { status: "PUBLISHED" as const, publishedAt: { lte: new Date() } };
  }

  beforeEach(async () => {
    await fixtures.cleanup();
  });

  afterEach(async () => {
    await fixtures.cleanup();
  });

  it("does not expose drafts", async () => {
    const { staff } = await fixtures.createStaff("SUPER_ADMIN");
    const draft = await fixtures.createPublication({
      authorId: staff.id,
      status: "DRAFT",
    });

    const found = await prisma.publication.findFirst({
      where: { slug: draft.slug, ...publicWhere() },
    });

    expect(found).toBeNull();
  });

  it("does not expose archived publications", async () => {
    const { staff } = await fixtures.createStaff("SUPER_ADMIN");
    const archived = await fixtures.createPublication({
      authorId: staff.id,
      status: "ARCHIVED",
    });

    const found = await prisma.publication.findFirst({
      where: { slug: archived.slug, ...publicWhere() },
    });

    expect(found).toBeNull();
  });

  it("exposes published publications", async () => {
    const { staff } = await fixtures.createStaff("SUPER_ADMIN");
    const published = await fixtures.createPublication({
      authorId: staff.id,
      status: "PUBLISHED",
    });

    const found = await prisma.publication.findFirst({
      where: { slug: published.slug, ...publicWhere() },
    });

    expect(found?.id).toBe(published.id);
  });

  it("hides a publication dated in the future", async () => {
    const { staff } = await fixtures.createStaff("SUPER_ADMIN");
    const scheduled = await fixtures.createPublication({
      authorId: staff.id,
      status: "PUBLISHED",
    });

    await prisma.publication.update({
      where: { id: scheduled.id },
      data: { publishedAt: new Date(Date.now() + 86_400_000) },
    });

    const found = await prisma.publication.findFirst({
      where: { slug: scheduled.slug, ...publicWhere() },
    });

    expect(found).toBeNull();
  });

  it("rejects a duplicate slug", async () => {
    const { staff } = await fixtures.createStaff("SUPER_ADMIN");
    const first = await fixtures.createPublication({ authorId: staff.id });

    await expect(
      fixtures.createPublication({ authorId: staff.id, slug: first.slug }),
    ).rejects.toThrow();
  });
});

describe("homepage placements", () => {
  const fixtures = new EditorialFixtures();

  beforeEach(async () => {
    await fixtures.cleanup();
  });

  afterEach(async () => {
    await fixtures.cleanup();
  });

  it("does not return a placement whose publication is a draft", async () => {
    const { staff } = await fixtures.createStaff("SUPER_ADMIN");
    const draft = await fixtures.createPublication({
      authorId: staff.id,
      status: "DRAFT",
    });

    await prisma.editorialPlacement.create({
      data: { slot: "FEATURED", publicationId: draft.id },
    });

    const placement = await prisma.editorialPlacement.findFirst({
      where: {
        slot: "FEATURED",
        publication: { status: "PUBLISHED", publishedAt: { lte: new Date() } },
      },
    });

    expect(placement).toBeNull();
  });

  it("cascades placement deletion when a publication is deleted", async () => {
    const { staff } = await fixtures.createStaff("SUPER_ADMIN");
    const publication = await fixtures.createPublication({
      authorId: staff.id,
      status: "PUBLISHED",
    });

    await prisma.editorialPlacement.create({
      data: { slot: "EDITOR_PICK", publicationId: publication.id },
    });

    await prisma.publication.delete({ where: { id: publication.id } });

    expect(
      await prisma.editorialPlacement.count({
        where: { publicationId: publication.id },
      }),
    ).toBe(0);
  });
});

describe("category visibility", () => {
  const fixtures = new EditorialFixtures();

  beforeEach(async () => {
    await fixtures.cleanup();
  });

  afterEach(async () => {
    await fixtures.cleanup();
  });

  it("hides an inactive category from the public query", async () => {
    const category = await fixtures.createCategory();

    await prisma.publicationCategory.update({
      where: { id: category.id },
      data: { isActive: false },
    });

    const found = await prisma.publicationCategory.findFirst({
      where: { slug: category.slug, isActive: true },
    });

    expect(found).toBeNull();
  });
});
```

### 15.6 — Run them

```bash
# Prepare the TEST database (never production).
npm run test:db:migrate
npx tsx packages/database/prisma/seed.ts   # with TEST_DATABASE_URL in scope
```

> ⚠️ The seed reads `DATABASE_URL`. To seed the test database, run it with that variable swapped:
>
> ```bash
> DATABASE_URL="$TEST_DATABASE_URL" npx tsx packages/database/prisma/seed.ts
> ```
>
> The integration fixtures need the `SUPER_ADMIN`, `CONTENT_MANAGER`, `STAFF` and
> `EDITORIAL_AUTHOR` roles to exist, and they come from the seed.

```bash
npm test -- --run                                    # everything
npm test -- --run tests/editorial-content.test.ts    # one file
npm test -- --run tests/editorial-slug.test.ts tests/editorial-storage.test.ts
```

<details>
<summary><b>What these tests are actually protecting</b></summary>

| Test | The bug it prevents |
|---|---|
| `slugify` returns `""` for Bengali | A publication silently published at `/publication/` |
| `isReservedSlug("studio")` | A publication that permanently shadows the Studio |
| `javascript:` URL rejected | Stored XSS through an image block |
| protocol-relative URL rejected | An image silently loaded from an attacker's host |
| comparison row/header mismatch | A table that renders with missing cells |
| `hasMeaningfulContent` false for CTAs only | A blank page on a Google-indexed URL |
| `parseContentDocument` returns empty for garbage | A 500 on a public page after a schema change |
| `sniffImageMimeType` rejects PHP-as-PNG | Arbitrary file upload |
| `buildStoragePathname` neutralises `../` | Path traversal writing outside the upload directory |
| Editorial Author cannot publish | Unreviewed content going live |
| Suspended staff rejected | A dismissed employee publishing for seven more days |
| Drafts not publicly queryable | Unfinished work indexed by Google |
| Future `publishedAt` hidden | An embargoed update appearing early |
| `setRowColumns` keeps blocks | Losing an afternoon's writing by clicking "1 column" |

</details>

### Commit

```bash
git add -A
git commit -m "test(editorial): add unit and integration coverage for the editorial platform"
```

---

# Appendices

## Appendix A — Complete file map

<details>
<summary><b>Every file this guide creates or changes (click to expand)</b></summary>

```text
Trip_Bazar_Bd/
├── package.json                                   ✏️ scripts, postinstall
├── vitest.config.ts                               ✏️ package aliases, serial runs
├── prisma.config.ts                               ✏️ schema path
├── prisma.test.config.ts                          ✏️ schema path
├── .env / .env.example                            ✏️ Explore variables
├── .gitignore                                     ✏️ generated client, uploads
│
├── docs/
│   └── EXPLORE-BUILD-GUIDE.md                     🆕 this document
│
├── packages/
│   ├── database/
│   │   ├── package.json                           ✏️ exports, scripts
│   │   ├── tsconfig.json                          🆕
│   │   ├── prisma/
│   │   │   ├── schema.prisma                      ✏️ one generator, 4 new models
│   │   │   ├── seed.ts                            🆕 moved from prisma/
│   │   │   └── migrations/
│   │   │       ├── …_migrate_editorial_permissions/   🆕
│   │   │       └── …_add_editorial_platform_models/   🆕
│   │   └── src/
│   │       ├── client.ts                          🆕 Prisma singleton
│   │       └── index.ts                           🆕 public surface
│   │
│   ├── auth/
│   │   ├── package.json                           🆕
│   │   ├── tsconfig.json                          🆕
│   │   └── src/
│   │       ├── constants.ts                       🆕 cookie name, options
│   │       ├── token.ts                           🆕 generate / hash
│   │       ├── session.ts                         🆕 create / delete
│   │       ├── verify-session.ts                  🆕
│   │       ├── verify-staff-session.ts            🆕
│   │       ├── permissions.ts                     🆕 authorizeStaff
│   │       └── index.ts                           🆕
│   │
│   └── editorial-core/
│       ├── package.json                           🆕
│       ├── tsconfig.json                          🆕
│       └── src/
│           ├── permissions.ts                     🆕 18 permission codes
│           ├── templates.ts                       🆕 7 templates
│           ├── primitives.ts                      🆕 URL / text validators
│           ├── blocks.ts                          🆕 12 block schemas
│           ├── document.ts                        🆕 rows / columns / parse
│           ├── slug.ts                            🆕
│           ├── reading-time.ts                    🆕
│           ├── publication.ts                     🆕 payload schemas
│           ├── publishable.ts                     🆕 publish rules
│           ├── storage.ts                         🆕 adapter contract, sniffing
│           └── index.ts                           🆕
│
├── apps/
│   ├── main/
│   │   ├── package.json                           ✏️ workspace deps
│   │   ├── next.config.ts                         ✏️ transpile + /explore rewrite
│   │   ├── lib/prisma.ts                          ✏️ → shim
│   │   ├── lib/site.ts                            ✏️ Explore nav link
│   │   ├── lib/auth/*.ts                          ✏️ → shims
│   │   ├── components/site-header.tsx             ✏️ Studio link for staff
│   │   ├── app/api/staff/auth/me/route.ts         🆕
│   │   ├── app/robots.ts                          ✏️ both sitemaps
│   │   └── lib/generated/                         🗑️
│   │
│   └── editorial/
│       ├── package.json                           🆕
│       ├── tsconfig.json                          🆕
│       ├── next.config.ts                         🆕 basePath: "/explore"
│       ├── next-env.d.ts                          🆕
│       ├── eslint.config.mjs                      🆕
│       │
│       ├── lib/
│       │   ├── env.ts                             🆕
│       │   ├── site.ts                            🆕
│       │   ├── format.ts                          🆕
│       │   ├── api.ts                             🆕 route helpers
│       │   ├── audit.ts                           🆕
│       │   ├── revalidate.ts                      🆕
│       │   ├── auth/session.ts                    🆕
│       │   ├── auth/guard.ts                      🆕
│       │   ├── editor/factory.ts                  🆕 pure operations
│       │   ├── queries/public.ts                  🆕 PUBLISHED-only
│       │   ├── queries/studio.ts                  🆕
│       │   └── storage/{index,local,blob}.ts      🆕
│       │
│       ├── components/
│       │   ├── icon.tsx                           🆕
│       │   ├── public/
│       │   │   ├── explore-header.tsx             🆕
│       │   │   ├── explore-footer.tsx             🆕
│       │   │   ├── publication-card.tsx           🆕
│       │   │   ├── featured-publication.tsx       🆕
│       │   │   ├── category-grid.tsx              🆕
│       │   │   ├── service-grid.tsx               🆕
│       │   │   ├── empty-state.tsx                🆕
│       │   │   └── publication-article.tsx        🆕
│       │   ├── render/
│       │   │   ├── block-renderer.tsx             🆕
│       │   │   ├── content-document.tsx           🆕
│       │   │   └── blocks/{text,media,structure,action}-blocks.tsx  🆕
│       │   └── studio/
│       │       ├── studio-sidebar.tsx             🆕
│       │       ├── studio-topbar.tsx              🆕
│       │       ├── publication-filters.tsx        🆕
│       │       ├── publication-row-actions.tsx    🆕
│       │       ├── new-publication-form.tsx       🆕
│       │       ├── category-manager.tsx           🆕
│       │       ├── homepage-manager.tsx           🆕
│       │       ├── media-uploader.tsx             🆕
│       │       ├── media-library.tsx              🆕
│       │       ├── media-picker-dialog.tsx        🆕
│       │       └── editor/
│       │           ├── publication-editor.tsx     🆕
│       │           ├── row-builder.tsx            🆕
│       │           └── block-fields.tsx           🆕
│       │
│       └── app/
│           ├── globals.css                        🆕 design system
│           ├── layout.tsx                         🆕
│           ├── error.tsx                          🆕
│           ├── sitemap.ts                         🆕
│           ├── robots.ts                          🆕
│           ├── (public)/
│           │   ├── layout.tsx                     🆕 header + footer
│           │   ├── page.tsx                       🆕 homepage
│           │   ├── not-found.tsx                  🆕
│           │   ├── publication/[slug]/page.tsx    🆕
│           │   ├── category/[slug]/page.tsx       🆕
│           │   └── search/page.tsx                🆕
│           ├── studio/
│           │   ├── layout.tsx                     🆕 guard + sidebar
│           │   ├── page.tsx                       🆕 dashboard
│           │   ├── forbidden/page.tsx             🆕
│           │   ├── publications/page.tsx          🆕
│           │   ├── publications/new/page.tsx      🆕
│           │   ├── publications/[id]/page.tsx     🆕
│           │   ├── publications/[id]/preview/page.tsx  🆕
│           │   ├── categories/page.tsx            🆕
│           │   ├── media/page.tsx                 🆕
│           │   ├── homepage/page.tsx              🆕
│           │   ├── analytics/page.tsx             🆕
│           │   └── audit/page.tsx                 🆕
│           └── api/
│               ├── publications/route.ts          🆕
│               ├── publications/[id]/route.ts     🆕
│               ├── publications/[id]/publish/route.ts    🆕
│               ├── publications/[id]/archive/route.ts    🆕
│               ├── publications/[id]/duplicate/route.ts  🆕
│               ├── categories/route.ts            🆕
│               ├── categories/[id]/route.ts       🆕
│               ├── media/route.ts                 🆕
│               ├── media/[id]/route.ts            🆕
│               ├── homepage/route.ts              🆕
│               └── homepage/placements/route.ts   🆕
│
└── tests/
    ├── helpers/editorial-fixtures.ts              🆕
    ├── editorial-slug.test.ts                     🆕
    ├── editorial-content.test.ts                  🆕
    ├── editorial-storage.test.ts                  🆕
    ├── editorial-editor-operations.test.ts        🆕
    └── editorial-publications.integration.test.ts 🆕
```

</details>

## Appendix B — Permission matrix

| Capability | Permission code | Super Admin | Content Manager | Editorial Author | Staff |
|---|---|:-:|:-:|:-:|:-:|
| Open the Studio | `editorial.dashboard.read` | ✅ | ✅ | ✅ | ❌ |
| View publications | `editorial.publications.read` | ✅ | ✅ | ✅ | ❌ |
| Create publications | `editorial.publications.create` | ✅ | ✅ | ✅ | ❌ |
| Edit publications | `editorial.publications.update` | ✅ | ✅ | ✅ | ❌ |
| **Publish** | `editorial.publications.publish` | ✅ | ✅ | ❌ | ❌ |
| **Archive / restore** | `editorial.publications.archive` | ✅ | ✅ | ❌ | ❌ |
| **Delete** | `editorial.publications.delete` | ✅ | ❌ | ❌ | ❌ |
| View categories | `editorial.categories.read` | ✅ | ✅ | ✅ | ❌ |
| Create categories | `editorial.categories.create` | ✅ | ✅ | ❌ | ❌ |
| Edit categories | `editorial.categories.update` | ✅ | ✅ | ❌ | ❌ |
| Delete categories | `editorial.categories.delete` | ✅ | ✅ | ❌ | ❌ |
| View media | `editorial.media.read` | ✅ | ✅ | ✅ | ❌ |
| Upload media | `editorial.media.upload` | ✅ | ✅ | ✅ | ❌ |
| Delete media | `editorial.media.delete` | ✅ | ✅ | ❌ | ❌ |
| View homepage settings | `editorial.homepage.read` | ✅ | ✅ | ❌ | ❌ |
| Manage homepage | `editorial.homepage.update` | ✅ | ✅ | ❌ | ❌ |
| View analytics | `editorial.analytics.read` | ✅ | ✅ | ❌ | ❌ |
| View audit log | `editorial.audit.read` | ✅ | ✅ | ❌ | ❌ |

> These come from `roleDefinitions` in `packages/database/prisma/seed.ts`. The **database** is
> always the authority — a Super Admin can grant any permission to any role, and the code never
> hardcodes a role name.

## Appendix C — Security checklist

Walk this before going live.

<details>
<summary><b>Authentication and authorization</b></summary>

- [ ] Raw session tokens are never stored — only SHA-256 hashes (`Session.tokenHash`)
- [ ] The session cookie is `httpOnly`, `sameSite: "lax"`, `secure` in production
- [ ] Every Studio **page** calls `requireStudioPage` with its own permission
- [ ] Every Studio **API route** calls `requireStudioApi` as its first statement
- [ ] Account status is re-checked on every request, not only at login
- [ ] `authorId` comes from the session, never from a request body
- [ ] A customer session is rejected as `INVALID_SESSION`, not `FORBIDDEN`
- [ ] Sidebar permission filtering is treated as UI only; the server always re-checks

</details>

<details>
<summary><b>Content and rendering</b></summary>

- [ ] No `dangerouslySetInnerHTML` on content — only on the JSON-LD script
- [ ] Every content block is Zod-validated before it is stored
- [ ] Content is re-validated on read (`parseContentDocument`), not trusted
- [ ] `javascript:`, `data:` and protocol-relative URLs are rejected
- [ ] Every array has a `.max()` bound
- [ ] External links carry `rel="noreferrer"`

</details>

<details>
<summary><b>Uploads</b></summary>

- [ ] The real MIME type is sniffed from the file bytes, not read from the request
- [ ] SVG is **not** in the allowlist
- [ ] Size is checked against the actual buffer, not only `Content-Length`
- [ ] Storage paths are derived and sanitised, never taken from the filename
- [ ] The local adapter refuses to write outside the upload directory
- [ ] `BLOB_READ_WRITE_TOKEN` has no `NEXT_PUBLIC_` prefix
- [ ] A failed database insert removes the orphaned stored file

</details>

<details>
<summary><b>Public exposure</b></summary>

- [ ] Every public query hardcodes `status: "PUBLISHED"`
- [ ] Draft previews require a staff session
- [ ] `/explore/studio/*` sends `X-Robots-Tag: noindex` **and** a `robots` meta tag
- [ ] `robots.txt` disallows `/explore/studio` and `/explore/api/`
- [ ] Canonical URLs use `tripbazarbd.com`, never the Vercel hostname
- [ ] The error boundary does not print `error.message`
- [ ] Audit log `details` contain no passwords, tokens or secrets

</details>

## Appendix D — Common mistakes, collected

| # | Mistake | Symptom | Fix |
|---|---|---|---|
| 1 | Missing `transpilePackages` | `Unexpected token 'export'` at build | Add every `@trip-bazar/*` package |
| 2 | `fetch("/api/...")` in a client component | 404 | Use `apiPath()` — Next does not prefix `fetch` |
| 3 | `<Link href="/explore/studio">` inside the editorial app | `/explore/explore/studio` | Write `href="/studio"`; `basePath` prefixes it |
| 4 | `revalidatePath("/explore/")` | Stale pages, no error | Drop the prefix: `revalidatePath("/")` |
| 5 | Robots/sitemap paths **without** `/explore` | Studio indexed | Keep the prefix there — crawlers see real URLs |
| 6 | `new Date()` in a module-level `const` | Scheduled posts never appear | Evaluate it inside a function |
| 7 | Destructuring `params` without `await` | `params.slug is undefined` | `const { slug } = await params` |
| 8 | Mutating the content document | Editor looks frozen | Return new objects from every operation |
| 9 | `setApplyPick(callback)` | The callback runs immediately | `setApplyPick(() => callback)` |
| 10 | Publishing without saving first | The live page shows old content | `saveDraft()` then publish |
| 11 | Trusting `file.type` | Arbitrary file upload | `sniffImageMimeType` |
| 12 | `include: { customer: true }` | `passwordHash` in memory and maybe in JSON | Use an explicit `select` |
| 13 | Deleting permission rows to rename them | Roles silently lose access | `UPDATE` the `code` in place |
| 14 | Seed overwriting `isEnabled` | Deploys undo staff settings | `update: {}` on `homepageSection` |
| 15 | Alias order in `vitest.config.ts` | Subpath imports resolve wrongly | Longest specifier first |
| 16 | `redirect()` inside `try/catch` | The guard does not redirect | Re-throw redirect errors |
| 17 | Redirect instead of rewrite for `/explore` | The Studio can never see the cookie | Use `rewrites()` |
| 18 | Forgetting `/explore/:path*` covers `_next` | Unstyled pages | Keep the wildcard rewrite |
| 19 | Parallel test files | Flaky integration tests | `fileParallelism: false` |
| 20 | Nesting `<a>` inside `<a>` on a card | Category link unclickable | Two sibling links |

## Appendix E — Where to go next

Stage 16 and beyond. None of these are needed for launch; each becomes worthwhile at a specific
point, noted below.

| Feature | Build it when | Sketch |
|---|---|---|
| **Slug redirects** | The first time staff rename a published slug | A `PublicationSlugHistory` table; `not-found.tsx` checks it and issues a 301 |
| **Scheduled publishing** | Staff ask to write on Friday and publish on Monday | `publishedAt` in the future already hides the row. Add a `scheduledAt` field, a Vercel Cron that flips status, and a Studio date picker |
| **Revision history** | A publication is accidentally overwritten | A `PublicationRevision` table storing the prior `content` JSON on every PATCH; restore = copy back |
| **Analytics** | There is a decision the numbers would change | A `PublicationView` table with bot filtering and a 30-day retention job, or Vercel Analytics if page-level counts suffice |
| **Full-text search** | ILIKE takes over 200 ms | A generated `tsvector` column + GIN index, behind the existing `searchPublications` signature |
| **Review workflow** | More than two people write | A `PENDING_REVIEW` status between DRAFT and PUBLISHED, plus `editorial.publications.review` |
| **Bengali publishing** | Bengali content is more than occasional | A `locale` column, `/explore/bn/...` routes, `hreflang` tags. The content schema already handles Bengali text |
| **Drag and drop** | Staff complain about the arrow buttons | `@dnd-kit/core` over the existing `moveItem` — a different input method, same model |
| **Autosave** | Staff lose work | Debounced PATCH, **drafts only**, with the "Unsaved changes" indicator kept |
| **Image dimensions** | Layout shift is measurable | Read width/height at upload (`sharp`, or `createImageBitmap` in the browser) into the existing `MediaAsset.width/height` columns |

---

## Final word

Three ideas carry this whole architecture. If you remember nothing else:

1. **One owner per concern.** One package owns the schema. One package owns sessions. One package
   owns what content *is*. When something needs changing there is exactly one place to change it.

2. **Validate at the boundary, trust inside.** Zod at every entry point — request bodies, query
   strings, JSONB reads. Past that line the types are real and you can stop checking.

3. **The server decides; the client is a convenience.** Hidden buttons are courtesy. Permission
   checks in route handlers are security. Never confuse the two.

Build it in order. Verify each stage before starting the next. When something does not work, the
troubleshooting table for that stage almost certainly covers it.
