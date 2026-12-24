# CLAUDE.md

## Project
A personal finder for fully funded scholarships, professors taking funded students, and fresh graduate tech opportunities. Includes an application tracker. Single user at first. Must run on free tiers.

## Stack
- TypeScript (strict), Next.js (App Router), Tailwind CSS, shadcn/ui
- PostgreSQL on Neon (Docker Postgres for local development), Drizzle ORM, Zod, Auth.js
- Python collector (`httpx`, `feedparser`), run daily by GitHub Actions
- Resend (email alerts), Sentry (errors)
- Vitest, Playwright, pytest
- Hosting: Vercel

## Structure
```
src/app/         frontend: pages (and API routes, if needed)
src/components/  frontend: UI components
src/server/      backend, server only: actions (writes), queries (reads)
src/server/db/   database connection, schema and migrations
src/lib/         logic and validation shared by both
collector/       Python feed collector
tests/           end-to-end tests
docs/            project documentation
```

## Commands
Keep this list true to `package.json`.
- `npm run db:up`: start the local Docker database (needed before `dev`, `db:migrate` and `test:e2e`)
- `npm run dev`: start locally
- `npm run lint`, `npm run typecheck`, `npm test`: checks
- `npm run test:e2e`: Playwright
- `npm run db:generate`, `npm run db:migrate`: schema changes
- `npm run collect`: collect new opportunities into the local database (`npm run collect -- python -m collector --dry-run` saves nothing)
- `npm run test:collector`: collector tests (pytest, in Docker)

## Data model
- `opportunity`: type (scholarship, graduate), title, url (unique), source, deadline (nullable), funding, tags
- `professor`: name, university, country, email, staff page URL, call URL, date checked
- `paper`: professor, title, year, url, summary, question
- `application`: opportunity or professor, status, notes, sent date

## Rules
- Collect only from RSS feeds, official APIs or pages that permit it. Never scrape X.
- Never invent a deadline, funding detail, email, paper or result. Leave it empty and mark it unconfirmed.
- Every professor email and paper needs a source URL.
- Summarise only papers whose text has been read. Say if only the abstract was available.
- Never send an email to a professor without the user's explicit approval of that exact message.
- Secrets go in `.env.local` and GitHub Secrets. Never commit them.
- Treat feed content as untrusted: validate it and never render it as raw HTML.
- Do not add paid services without asking.

## Workflow
- Work on one small feature at a time, on its own branch.
- Update `docs/DOCUMENTATION.md` when setup, behaviour or the data model changes.
- Before saying a task is done, run lint, type checks and tests, and report the results.
- Ask before deleting data or changing the database schema.
