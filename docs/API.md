# API

Base path `/v1`. JSON in and out. Send `Authorization: Bearer <token>` on everything except guest sign-in and health.
Errors always look like `{ "statusCode": 400, "message": "..." }`.

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/auth/guest` | | `{ token }` for a new player with 100 coins |
| GET | `/me` | | `{ id, name, skin, best, coins }` |
| PATCH | `/me` | `{ name?, skin? }` | The updated player |
| POST | `/runs` | | `{ id, seed }` |
| POST | `/runs/:id/revive` | | `{ coins }` after paying 50. At most 3 per run |
| POST | `/runs/:id/finish` | `{ flaps: number[] }` | `{ score, coinsCollected, best, coins }` |
| GET | `/wars/today` | | `{ teams, yesterday, myPoints, resetsAt }` |
| GET | `/health` | | `{ status }` |

Limits: 120 requests a minute per address, and 10 a minute for guest sign-in. Limits are kept in memory, so they are per server; move them to Redis before running more than one.
