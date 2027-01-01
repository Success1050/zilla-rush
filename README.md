# Zilla Rush

A tap-to-flap game with daily team wars, for the web and Android.

## Run it
Needs Node 22+ and PostgreSQL 15+.

1. Create an empty PostgreSQL database named `zilla_rush`.
2. Put its address in `apps/api/.env` as `DATABASE_URL`. On a new computer, first copy `apps/api/.env.example` to `apps/api/.env` and `apps/web/.env.example` to `apps/web/.env.local`.
3. Run these, one at a time:

```
npm install
npm run build:core
npm run db:migrate
npm run dev
```

- Website: http://localhost:3100
- Game: http://localhost:3100/play/
- API: http://localhost:4100/v1/health

## Other commands
| Command | Does |
|---|---|
| `npm run db:migrate` | Creates or updates the tables in your database |
| `npm run testdb:start` | Starts a throwaway database for the tests, on port 5434 in `.local/` |
| `npm run testdb:migrate` | Creates the tables in that test database |
| `npm test` | Game rules and API tests (start and migrate the test database first) |
| `npm run typecheck` | Type checks every package |
| `npm run build` | Production builds |

The tests delete all data in the database they use, so they refuse to run against one without "test" in its address.

## Docs
- [Architecture](docs/ARCHITECTURE.md)
- [API](docs/API.md)
- [Product brief and open questions](docs/PRODUCT.md)
- [Changelog](docs/CHANGELOG.md): updated with every change
