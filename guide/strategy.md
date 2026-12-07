# Strategy

Move a suite the way you would replace a bridge: build the new one beside the old one, and close the old one only when the new one carries the traffic.

## Principles

- **No big rewrite.** A suite rewritten in one go is untested for weeks, and the team stops trusting both versions.
- **Run both, side by side.** The old suite stays in CI until its replacement has been green for a while. A test is deleted from the old suite only after its new version has passed in CI for an agreed number of runs, for example ten nights in a row.
- **New tests go into Playwright from day one.** The old suite only shrinks.
- **Move by user flow, not by file.** A flow such as "sign in, add to cart, pay" is moved as a whole, with its data and helpers, so it can be compared with the old one.
- **Move the painful tests first.** Start with the flows that fail most often without a bug, or take the longest. That is where the gain shows first, and where the team learns the most.
- **Keep one source of test data.** If both suites create their own customers and products, compare them through the same API helpers or files, not two copies.

## What to measure

Measure these before you start and every week after, so the move is judged on numbers:

| Measure | Why it matters |
|---|---|
| Tests that failed without a real bug, per week | The main reason to move. It should fall. |
| Time of a full run in CI | It should not grow while both suites run. |
| Time from a failure to its cause | Traces and reports should shorten it. |
| Tests left in the old suite | The plan is done when it reaches zero. |

## When to stop

Stop and think again if, after the first few flows, failures without a bug have not fallen, or the team spends more time keeping two suites than it saves. A partial move, with the browser-specific tests left in Selenium, is a fine place to end.
