# Changelog

Newest first. Add an entry with every change.

## 0.2.0 (1 January 2027)
### Added
- Workspace with the shared game rules, NestJS API and Next.js app.
- API: guest players, skins, runs with server-checked scores, paid revives, coin history and the daily Zilla Wars board.
- Game: collectable coins, day/sunset/night/dawn skies, particles, music, sound effects, medals, sharing and confetti for a new best.
- Scores are kept on the device and sent later if the connection drops. Offline games are playable but unranked.
- Website: landing page, and placeholder pages for Premium and Rewards.
- Tests for the game rules and the API.

### Changed
- Rebuilt from plain JavaScript in TypeScript. The demo is kept in `docs/prototype`.
- The course no longer depends on screen size, so every player gets the same game.

### Removed
- Sample rival scores (the board now shows real points) and the Shop and "2x points" buttons, until they work.

## 0.1.0 (1 January 2027)
- Playable demo.
