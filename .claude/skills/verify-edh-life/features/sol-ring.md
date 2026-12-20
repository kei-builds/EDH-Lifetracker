# Turn 1 Sol Ring

Turn 1 Sol Ring, in the options menu of a game that goes to the sheet, shades the table, which still shows
beneath, and makes each panel one button that tags or untags its player. The tags fill in the Sol Ring count and the win question on the finish screen, and the queue
entry records who had one.

## Sub-features

- `sr-tag` tags a player with a tap on their panel, untags with a second tap, and goes back to the table with `Done`.
- `sr-menu` shows the number of tags in the menu, and hides the entry in games that are not sent to the sheet.
- `sr-undo` leaves the tags alone when Undo takes back a step made before them.
- `sr-finish` pre-fills the count, and answers the win question once the winner is picked: Yes for a tagged winner, No
  for an untagged one, and open when the winner is not known well enough or the count was changed by hand.
- `sr-queue` writes `sol`, `solWin` and one `{ sol: true }` event per tagged player to the queue entry.

## How to get to it (user POV)

- In a 4-player game with every commander named, tap `Options`, then `Turn 1 Sol Ring`.
- The answers show on the end screen, under `Turn 1 Sol Rings`.

## Driving it with the verify-edh-life harness

Preconditions:

- `await app.newGame({ players: 4, names: NAMES, first: 0, layout: 'ends', onSetup: () => app.$('setupPod').fill('Tuesday pod') })`.

- **Open.** `await app.openMenu(); await app.$('solRing').tap()`. `#toast` reads `Tap who had a turn 1 Sol Ring`, every panel has a `.solPick`, and `#pass`, `#undo` and `#menuBtn` are hidden.
- **Tag.** `await app.panel(1).locator('.solPick').tap()`. `(await app.game()).players[1].sol` is true and the button's `aria-pressed` is `true`.
- **Done.** `await app.$('dmgDone').tap()`. No `.solPick` is left, and `#solRing` reads `Turn 1 Sol Ring (1)`.
- **Finish.** Tap `#finishNow`: the lit button in `#sol` is the number of tags. `await app.seg('winner', 'Krenko, Mob Boss').tap()` lights `Yes` in `#solWin`.
- **Queue entry.** After `Save game`, `store.queue[0]` has `sol`, `solWin`, and `events` starting with the tagged players' `sol` entries.
- **Proof.** `evidence.shot('tagged-companion')`, `('minimal-ends-seat0')`, `('finish')`, `evidence.storeDump('after-save')`.

## Gotchas

- A sideways swipe does nothing while the panels are asking; it neither tags nor opens commander damage.
- `Done` is the same button commander damage uses (`#dmgDone`).
- With nobody tagged, the count starts at 0 and both questions are answered by hand, as `save-game` does.
