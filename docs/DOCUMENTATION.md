# Scholar AI documentation

## Current state
You can collect scholarships and graduate roles from six sources, add them by hand, filter them, and track applications.

Not built yet: daily schedule for the collector, professors and papers, login, email alerts, Gmail sending, deployment.

**Do not deploy the app yet.** It has no login, so anyone with the address could read and change your data.

## Setup
You need Node.js and Docker Desktop (running).

```
npm install
cp .env.example .env.local
npm run db:up
npm run db:migrate
npm run dev
```

Then open http://localhost:3000. After the first time, only `npm run db:up` and `npm run dev` are needed.

Your data lives in a Docker volume and survives restarts. `docker compose down -v` deletes it permanently.

## Using the app
- **Opportunities (`/`)**: search, filter by type, add an opportunity, and choose Track to start an application. Search looks at the title, source, funding and tags. The same link cannot be added twice.
- **Remote jobs**: tick "Hide remote jobs that do not list Nigeria" to hide remote jobs that do not accept applicants in Nigeria. On-site jobs abroad stay visible.
- **Tracker (`/tracker`)**: see how many applications are at each status. Choose "Update application" to edit the status, date sent and notes, then Save.

A blank deadline or funding field is shown as "Unconfirmed". The list is grouped: closing within 30 days, closing later, scholarships then graduate roles with no confirmed deadline, and closed. It shows 30 at a time.

The tags `check eligibility` and `check funding` appear as amber "Eligibility unconfirmed" and "Funding unconfirmed" labels. `open to nigeria` and `worldwide` appear in green. The wording is in `src/lib/tags.ts`.

| Deadline | Colour |
|---|---|
| 0 to 7 days left | Red (urgent) |
| 8 to 30 days left | Amber (closing soon) |
| More than 30 days | Normal text |

The limits are in `src/lib/deadline.ts`. "Today" uses the server's time zone, which is your computer's while the app runs locally.

## Collecting opportunities
Run `npm run collect` with Docker Desktop running. The first run downloads packages and is slower.

To preview without saving: `npm run collect -- python -m collector --dry-run`

The collector adds new links and removes closed Himalayas jobs you are not tracking (see below). It never edits anything, and your own entries and tracking are safe. The same role in two cities is saved twice. A repeat in the same place is ignored for 30 days, then treated as a new advert. If one source fails, the others are still saved, and the command ends with an error naming the source.

| Source | What it gives |
|---|---|
| Scholarship Region | Master's scholarships |
| Scholars4Dev | Master's scholarships |
| Opportunities For Africans | Scholarships, filtered to master's |
| Arbeitnow | Graduate tech roles, mostly Germany and Europe |
| Arbeitnow UK | Graduate tech roles in the UK |
| Himalayas | Entry-level remote tech roles |

**What is kept:** master's scholarships hosted outside Africa, and graduate tech roles. Skipped: roundup posts, partly funded awards, awards named for another nationality, passed deadlines, internships and senior roles.

**The rules read text, so they can be wrong.** Always check the official page. These tags mark what the source did not make clear:

| Tag | Meaning |
|---|---|
| `check funding` | Full funding was not clearly stated |
| `check eligibility` | Nigeria was not mentioned, or may be excluded |
| `mentions nigeria` | Nigeria appears in the post. This is not proof of eligibility |
| `open to nigeria`, `worldwide` | A remote job you can do from Nigeria, according to Himalayas |
| `united states only`, `27 countries` | A remote job limited to places that do not include Nigeria |

A deadline is saved only when the post gives one clear final date. Otherwise it stays "Unconfirmed". Roles never get a deadline, because these sources do not state one.

The rules are in `collector/rules.py` and the sources in `collector/sources.py`.

**Closed jobs.** After each run, saved Himalayas jobs that were not seen in that run are checked, up to 100 at a time. A job is deleted only when Himalayas confirms it has closed. Jobs in your tracker are never deleted. Other sources are not checked, because they offer no way to confirm a closure.

## How it fits together
| Path | Purpose |
|---|---|
| `src/app/` | Frontend: the pages |
| `src/components/` | Frontend: forms, cards and buttons |
| `src/server/actions.ts` | Backend: everything the app writes to the database |
| `src/server/queries.ts` | Backend: everything the app reads from the database |
| `src/server/db/` | Database: connection, tables and migrations |
| `src/lib/` | Shared by both, such as input rules and deadline logic |
| `collector/` | Python collector and its tests |
| `src/app/globals.css` | Colours for light and dark mode |

The frontend and backend are one Next.js app, so there is only one thing to run and deploy. Database code is marked server-only: the build fails if browser code imports it.

Light or dark mode follows your system setting.

## Data model
**opportunity**: type, title, url (unique), source, deadline, funding, tags, created date. A null deadline or funding means unconfirmed.

**application**: opportunity (one application each), status, notes, sent date. Status is one of saved, drafting, submitted, interview, accepted, rejected.

To change a table, edit `src/server/db/schema.ts`, then run `npm run db:generate` and `npm run db:migrate`.

## Tests
- `npm run lint`, `npm run typecheck`, `npm test`: quick checks
- `npm run test:collector`: collector tests, run in Docker
- `npm run test:e2e`: builds the app and tests it in a browser. It uses a separate `scholar_test` database, which it empties each time. It needs Google Chrome installed.

## Decisions
- **2026-12-24, email:** professor emails will be approve-then-send. The app drafts, you approve each exact message, and it sends through Gmail. Resend is only for alerts to yourself.
- **2026-12-24, database:** Docker Postgres for local development, Neon when the app is deployed.
- **2026-12-24, schema:** Drizzle owns the schema. The Python collector will only write rows.
