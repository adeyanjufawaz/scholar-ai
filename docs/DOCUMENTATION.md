# Scholar AI documentation

## Current state
You can add scholarships and graduate roles by hand, filter them, and track applications.

Not built yet: feed collector, professors and papers, login, email alerts, Gmail sending, deployment.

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
- **Opportunities (`/`)**: add an opportunity, filter by type, and choose Track to start an application. The same link cannot be added twice.
- **Tracker (`/tracker`)**: edit the status, date sent and notes, then Save.

A blank deadline or funding field is shown as "Unconfirmed". The list shows open deadlines first (soonest at the top), then unconfirmed, then closed.

| Deadline | Colour |
|---|---|
| 0 to 7 days left | Red (urgent) |
| 8 to 30 days left | Amber (closing soon) |
| More than 30 days | Normal text |

The limits are in `src/lib/deadline.ts`. "Today" uses the server's time zone, which is your computer's while the app runs locally.

## How it fits together
| Path | Purpose |
|---|---|
| `src/app/page.tsx`, `src/app/tracker/page.tsx` | The two pages |
| `src/app/actions.ts` | Everything that writes to the database |
| `src/db/schema.ts`, `src/db/queries.ts` | Tables and read queries |
| `src/lib/validation.ts` | Input rules, checked on the server |
| `src/app/globals.css` | Colours for light and dark mode |

Light or dark mode follows your system setting.

## Data model
**opportunity**: type, title, url (unique), source, deadline, funding, tags, created date. A null deadline or funding means unconfirmed.

**application**: opportunity (one application each), status, notes, sent date. Status is one of saved, drafting, submitted, interview, accepted, rejected.

To change a table, edit `src/db/schema.ts`, then run `npm run db:generate` and `npm run db:migrate`.

## Tests
- `npm run lint`, `npm run typecheck`, `npm test`: quick checks
- `npm run test:e2e`: builds the app and tests it in a browser. It uses a separate `scholar_test` database, which it empties each time. It needs Google Chrome installed.

## Decisions
- **2026-12-24, email:** professor emails will be approve-then-send. The app drafts, you approve each exact message, and it sends through Gmail. Resend is only for alerts to yourself.
- **2026-12-24, database:** Docker Postgres for local development, Neon when the app is deployed.
- **2026-12-24, schema:** Drizzle owns the schema. The Python collector will only write rows.
