# Does Fogg Atlas help?

## What is worth testing first?

Pick a decision a researcher actually has to make. In the Practice tab, the fictional study measures how long it takes to return to reading after an alert. The draft also claims a 30% drop in comprehension. Only the delay has support. Someone reviewing the draft should be able to spot why and keep just that finding.

Three alternatives address mistakes differently. A second reviewer adds another judgment and a model call. More approval prompts add human checks and interruptions. An approach borrowed from auditing puts exceptions first and keeps every original record accessible. We implemented the third option for the evidence view. It adds no model calls.

In a five-check fixture, two flagged entries moved from positions four and five to one and two. The original source numbers and stored order remained intact. The numerical check compares a single-source claim with its quoted text. It can miss misleading interpretations or flag a number such as a year. A matching quotation alone cannot establish that the claim follows from the study.

## What did the simulation show?

One scripted task asked whether interrupted reading implies lower comprehension. Both collaborative runs received a second search with a fourth paper by design. Scripted workers did not discover it independently.

| Simulated crew | Distinct records | Human checkpoints | CLI calls | OpenRouter calls |
| --- | ---: | ---: | ---: | ---: |
| Codex | 3 | 1 | 7 | 0 |
| Codex and Gemini | 4 | 2 | 8 | 0 |
| Codex, Gemini and OpenRouter | 4 | 2 | 4 | 4 |

The extra workers changed who did the work. They added no records in this fixture. Calls cannot tell us token cost, researcher effort or accuracy. The offline checks used no live inference.

## What can transfer?

The six collaboration patterns share task assignment, permission checks, review and revision. Ten scripted cases cover Human–Computer Interaction and Computer Science. They check that field instructions reach the workers. Domain expertise still needs evaluation.

For a new field, change the example, evidence requirements and decision criteria in `lib/fields.ts`. Check the literature sources and evaluation set with a practitioner. For example, an education reviewer should distinguish learner engagement from retention. An industry reviewer should distinguish a public benchmark from evidence about a company's customers. The current academic indexes and article extraction have limited coverage.

## How to decide whether to keep it

1. **Researcher value.** Give novices and experienced researchers matched tasks. Randomize the order of ordinary citation review and prioritized review. Use a held-out answer key with unsupported numbers, plausible misinterpretations and unflagged controls. Record active review time, correct decisions, missed errors and false alarms. Check whether people can explain their decisions from the original passages.
2. **Transfer.** Repeat with a second discipline and an industry decision. Have domain reviewers assess evidence and usability independently. Report each field separately.
3. **Value over alternatives.** Compare manual search, Codex, Codex with Gemini, and the optional full crew. Hold source access, supervision level and budgets constant. Blind reviewers to the run configuration. Measure verified source coverage, unsupported claims accepted, time including corrections, intervention count, tokens and actual fees. Only run external arms with explicit permission for data and cost.

Keep prioritization only if it reduces review effort without more missed errors, including errors that were never flagged. Prefer the smallest crew meeting the evidence standard. If gains disappear under matched search access, improve retrieval before adding reviewers. No real participant or live model outcomes are implied by these tests.

Run the offline comparisons with `npm run test:pilot` and `npm run test:personas` in a clean checkout. Use `npm run check:ci` for the whole suite.
