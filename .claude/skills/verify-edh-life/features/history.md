# History

History, on the home screen, lists the last 5 games saved for the sheet, newest first: your deck, the result, the
opponents, the date, pod and turns, and whether each game is in the sheet, waiting, failed or discarded.

## Sub-features

- `hi-empty` says where games will show before any is saved.
- `hi-summary` shows one card per saved game.
- `hi-state` reads `Waiting`, `Failed`, `Discarded` or `In sheet`, and changes when a sync finishes.
- `hi-five` keeps 5 games, plus any older one that has not reached the sheet.

## How to get to it (user POV)

- On the home screen, tap `History`. `Back` returns home.

## Driving it with the verify-edh-life harness

Preconditions:

- The baseline state. The sheet stand-in is connected through Settings part way through.

- **Open.** `await app.$('openHistory').tap()`: `app.screen()` is `history`. Cards are `#historyList .game`, the state is `.state` inside one.
- **Wait.** Save a 4-player named game with no sync URL: its card reads `Waiting`.
- **Sync.** Connect in Settings with `SHEET.url` and `SHEET.key`: the cards read `In sheet`.
- **Fail.** Answer the stand-in with `{ ok: false }`: the oldest queued game reads `Failed`, and `Discarded` after `#discardQueued`.
- **Proof.** `evidence.shot('history')`, `evidence.storeDump('history')` (`store.recent`).

## Gotchas

- Games that are not sent to the sheet never show here.
- Games saved before this page existed are not listed.
- The stand-in confirms saves; it does not prove a row landed in the real sheet.
