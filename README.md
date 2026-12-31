# Scholar AI

A personal finder and application tracker for fully funded master's scholarships and graduate tech roles.

It gathers opportunities from public feeds and APIs, flags anything the source left unclear, and keeps track of the ones you apply for.

> **Status:** in development. A deployed copy is private: only the owner's GitHub account can sign in.

## Features
- **Opportunity list:** browse scholarships and graduate roles, filter by type, and see which deadlines are close.
- **Application tracker:** follow each application from saved to accepted or rejected, with notes and the date sent.
- **Collector:** gathers new listings from six sources and skips roundup posts, partly funded awards, internships and senior roles.
- **Private by default:** production builds require a GitHub login, limited to one account.
- **No guessing:** a deadline or funding detail that the source does not state clearly is marked as unconfirmed or tagged for checking.

Always confirm the details on the official page before applying.

## Built with
- TypeScript, Next.js, React and Tailwind CSS
- Auth.js
- PostgreSQL and Drizzle ORM
- Python for the collector
- Vitest, Playwright and pytest

## Getting started
You need [Node.js](https://nodejs.org) and [Docker Desktop](https://www.docker.com/products/docker-desktop/), with Docker running.

```bash
git clone https://github.com/adeyanjufawaz/scholar-ai.git
cd scholar-ai
npm install
cp .env.example .env.local
npm run db:up
npm run db:migrate
npm run dev
```

Then open http://localhost:3000. The list starts empty. To fill it, run this in a second terminal:

```bash
npm run collect
```

## Commands
| Command | What it does |
|---|---|
| `npm run dev` | Start the app |
| `npm run db:up` | Start the local database |
| `npm run db:migrate` | Apply database changes |
| `npm run collect` | Collect new opportunities |
| `npm run lint` | Check code style |
| `npm run typecheck` | Check types |
| `npm test` | Run unit tests |
| `npm run test:collector` | Run collector tests in Docker |
| `npm run test:e2e` | Run browser tests (needs Google Chrome and the local database) |

## Planned
- Daily automatic collection
- Professors taking funded students, and their papers
- Email alerts
- Deployment

## Documentation
See [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md) for the sources, the filtering rules, the data model and how the code is organised.
