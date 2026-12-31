# Scholar AI documentation

## Current state
You can collect scholarships and graduate roles from six sources, add them by hand, filter them, and track applications. A deployed copy is private: only one GitHub account can sign in.

Not built yet: daily schedule for the collector, professors and papers, email alerts, Gmail sending, deployment.

The app is ready to deploy but is not deployed yet. See [Deploying](#deploying).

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
- **Opportunities (`/`)**: the four nearest deadlines lead the page. Below them, listings are grouped: other deadlines, scholarships with no confirmed deadline, remote roles open to Nigeria or worldwide, other roles, remote roles that do not list Nigeria, and closed. The last two are folded away until you open them.
- **Search and filter**: search looks at the title, source, funding and tags, and opens the folded groups. The tabs filter by type.
- **Track**: starts an application. The same link cannot be added twice.
- **Tracker (`/tracker`)**: click a stage to move an application to it. Open "Date sent and notes" to edit those, then Save.

A blank deadline or funding field is shown as "Unconfirmed". For roles, the note under the group heading says so. Groups are defined in `src/lib/opportunity-list.ts`, and tag wording in `src/lib/tags.ts`.

| Deadline | Colour |
|---|---|
| 0 to 7 days left | Red (urgent) |
| 8 to 30 days left | Amber (closing soon) |
| More than 30 days | Normal text |

The limits are in `src/lib/deadline.ts`. "Today" uses the server's time zone, which is your computer's while the app runs locally and UTC on Vercel.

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

## Login
Production builds need a GitHub sign-in, and only the account whose numeric id is in `AUTH_OWNER_GITHUB_ID` is accepted. If that setting is missing, nobody gets in. `npm run dev` skips the login, so never expose the development server to the internet.

`src/proxy.ts` sends signed-out visitors to `/login`. The real protection is `requireOwner()` in `src/server/session.ts`: call it first in every new query and action.

## Deploying
1. **Neon:** create a free project and copy its connection string.
2. **Tables:** run `DATABASE_URL="<neon url>" npm run db:migrate`.
3. **Vercel:** import the GitHub repository and set `DATABASE_URL`, `AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` and `AUTH_OWNER_GITHUB_ID` for Production.
4. **GitHub OAuth app:** set the callback URL to `https://<your address>/api/auth/callback/github`.

Settings are explained in `.env.example`. Never commit real values.

## How it fits together
| Path | Purpose |
|---|---|
| `src/app/` | Frontend: the pages |
| `src/components/` | Frontend: forms, cards and buttons |
| `src/server/actions.ts` | Backend: everything the app writes to the database |
| `src/server/queries.ts` | Backend: everything the app reads from the database |
| `src/server/auth.ts`, `session.ts` | Backend: GitHub login and the owner check |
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
- **2026-12-31, login:** Auth.js with GitHub, limited to one account id. Sessions are signed cookies, so there are no login tables.
- **2026-12-24, schema:** Drizzle owns the schema. The Python collector will only write rows.
