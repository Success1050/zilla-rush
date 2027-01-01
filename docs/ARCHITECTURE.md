# Architecture

| Folder | What | Built with |
|---|---|---|
| `packages/game-core` | Game rules, shared by phone and server | TypeScript, no dependencies |
| `apps/web` | Website and game | Next.js (static export), React, Tailwind, Motion, TanStack Query, Zustand |
| `apps/api` | API | NestJS 11, Prisma 6, PostgreSQL |
| `docs/prototype` | The first demo, kept for reference | Plain JavaScript |

## Why a static Next.js export
Capacitor packages plain files. Exporting lets one build serve the website and the mobile app. The cost is that Next.js server features (server actions, API routes, middleware) are unavailable; the NestJS API does that work.

## How a score is checked
1. The game asks the API for a run. The API picks the seed, which decides every pipe and coin.
2. The phone plays using `game-core` and records the tick of each flap.
3. At the end it sends only the flaps. The API replays them with the same rules and works out the score itself.
4. Runs that do not replay, or that lasted less real time than they claim, are refused.

This stops invented scores. It does **not** stop a bot that genuinely plays well, or several accounts per person. Both need more protection before anything of real value, such as gift cards, depends on scores.

`game-core` must stay deterministic (see the note in `engine.ts`). Changing its rules makes runs already in progress fail, so release the API and the apps together. Once the mobile app is in stores, older app versions will need handling through a rules version number.

## Data
- `Player`, `Session`: guests, one per device. Only a hash of the sign-in token is stored.
- `Run`: each game, with its seed, flaps and verified score.
- `CoinEntry`: every coin change, so any balance can be explained.
- `TeamDay`, `PlayerDay`: Zilla Wars points per UTC day. A new day starts new rows, so no reset job is needed.

Money-like changes use conditional updates inside transactions, so double taps cannot spend or earn twice.

## Not added yet, on purpose
Redis, BullMQ and Socket.IO arrive with live matches, when something needs them.
