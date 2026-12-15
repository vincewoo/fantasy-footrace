# Audit sheet - 32 win-or-go-home

## Must not have changed
- Regular-season and consolation races: identical markup (no `data-finish`, no card).
- Avatar markup when `finish` is undefined.

## Failure modes this change invites
- Showing the finish while the week is still live (must need `liveT >= 1`, not just a scrub to the end).
- A poll dropping `playoff` because a helper rebuilds the slate without spreading it (`withEvents`, `withBenchPoints`,
  `withOdds`, `withGameStatus` all spread).
- Declaring a winner on a tie, or for consolation.
- The fallen runner's transform fighting the `left` transition.

## Real pass vs fake pass
- Real: renders at t = 1 through the stored playback state, and counts both sides' finish flags.
