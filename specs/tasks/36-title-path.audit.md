# Audit sheet - 36 path to the title

## Must not have changed
- Bracket order, odds values, Coulda Been footers, LIVE · WATCH links; nothing traced until a team is picked.

## Failure modes this change invites
- Showing the latest round's score on every step (caught in tests: each step uses that round's game).
- Lighting the line out of a loss, or into the trophy for a team that's out.
- An open slot index that doesn't match the card index (games first, then open slots).
- A stale selection after a refresh naming a team no longer in the bracket.

## Real pass vs fake pass
- Real: hand-computable paths and chances; markup counts for on-path cards and lines; screenshots of a live and an eliminated trace.
- Not verified: tapping in a real browser (tests render static markup), and real ESPN playoff payloads.
