# Audit sheet - 28 game ticker

## Must not have changed

- `statusesByTeam`, `gameLabel`, `withGameStatus`, `fetchScoreboard`, and every existing test.
- Page components (`ScoreboardPage`, `MatchupPage`, `MnfPage`) and their markup.
- App behavior other than the added `games` state and the ticker element: polling, replay, routing.

## Failure modes this change invites

- A rAF loop that keeps running while paused or after unmount (leak): check the cleanup and the paused dependency.
- Stale-closure loop: the loop reading `paused` from the first render, so the toggle does nothing. Read how paused is
  consulted inside the frame callback.
- Manual scroll fighting the auto-scroll: after the user scrolls, the loop must not overwrite `scrollLeft` while paused,
  and when resumed it must continue from the current `scrollLeft`, not from a stored position.
- Order: sorting by label or id instead of `date`; unstable sort dropping ESPN order for ties.
- `Number(score)` giving `NaN` for missing scores (must be 0), or reading the wrong competitor's score because home/away is not
  the array order (the fixture lists home first).
- Ticker rendering in replay, or an empty bar rendering a visible box when there are no games.
- `window`/`matchMedia` used unguarded and crashing static render tests.
- Poll reset: `setGames([])` on the same tick as a live poll would flash the ticker empty; resets belong only where `setStatuses({})` is.

## Real pass vs fake pass

- Real: the fixture-based `gamesOf` test asserts chronological order across all 16 events; `tickerStep` wrap and
  zero-width cases tested with exact numbers; markup test checks item order and the `@` pre-game format.
- Fake: tests that only count items, or never exercise `post`/`in` labels.
- If you can, run `pnpm dev`, confirm the bar scrolls, the toggle stops it, wheel/drag scrolls it by hand; say whether you did.

## Prior art

- `statusesByTeam`/`gameLabel` in `src/espn/scoreboard.ts`; LCD panel styling in `src/ui/ScoreboardPage.tsx` (`LCD_PANEL`).
- `fixtures/scoreboard-week3-sun-am.json` is the only scoreboard fixture.
