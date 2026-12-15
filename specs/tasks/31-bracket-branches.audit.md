# Audit sheet - 31 bracket branches

## Must not have changed

- Bracket data other than order: scores, winners, states, open slots, champion, consolation grouping.

## Failure modes this change invites

- Missing seeds making every key `Infinity` and the sort unstable: ties must fall back to seed then id.
- A team absent from the previous round (data gap) sorting first instead of last.
- Unequal slot heights (headers of different height, padding) breaking the line alignment between columns.
- Join lines drawn for an odd last card with no partner.

## Real pass vs fake pass

- Real: a schedule whose ESPN order is scrambled still comes back in bracket order, for a later round too.
- Fake: tests whose input is already in bracket order.
