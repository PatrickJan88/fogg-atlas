# Building a research workflow

## Start with a decision

For a reading study, ask whether the evidence justifies testing a different notification schedule. Give the librarian a screening rule, the methodologist a definition of comprehension and the critic a reason to challenge the comparison. The researcher decides whether the evidence warrants a pilot.

## Reuse the planner

With Node 24, save this example as `example.mjs` at the repository root and run `node example.mjs`. It can also supply structured steps to your own interface.

```js
import { chooseFlow, schedule, difficulty } from "./lib/workflows.ts";
import { roles } from "./lib/roles.ts";

const draft = {
  question: "Peer review my study of interruptions during reading.",
  sources: [], steps: [], target: "Auto", reviewer: true
};
draft.workflow = chooseFlow(draft);
schedule(draft, ["Methodologist", "Librarian"], roles);
console.table(draft.steps.map(step => ({
  role: step.role, assignment: step.kind, level: difficulty(step)
})));
```

Use a fresh draft for each preview. Scheduling appends steps. Preview levels are initial estimates. The running coordinator adds context, checks consent, applies provider limits and adjusts the plan after review. A plan alone grants no permission to execute a tool.

## Customize one layer at a time

1. Set the private workspace name, default field and style in `lib/framework.ts`. Saved preferences take priority. For a text-first home screen use `style: "minimal"`. Small role avatars remain. Change the scoped styles in `app/screen.css` to fit a lab identity.
2. Edit the criteria in `lib/fields.ts` and the starter in `lib/studies`. Keep outcome, units, range and limitations explicit. Test the smallest input, largest input and a known example. A subject change must never expand permissions.
3. Adapt a role description in `lib/roles.ts`. Workflow-specific instructions in `lib/workflows.ts` may override general descriptions. Check both the printed plan and the relevant mocked task. A role is a responsibility, not a separate subscription.
4. For a new provider, inspect `lib/accounts.ts`, `lib/cloud-review.ts`, `lib/routing.ts` and `lib/engine.ts`. There is no universal plug-in switch. Keep credentials server-side. Require consent before external sharing, handle unknown cost as a stop, and test quota exhaustion and cancellation with a fake adapter.
5. For a full replacement UI, start with the plan preview. The private server uses stateful requests, origin checks, consent tokens and task cursors. Keep those protections in place. Do not expose the private API as a public service.

## Evaluate a change

Freeze the question and a set of independently selected papers. Compare one agent and a team on the same inputs. Count unsupported claims, relevant papers missed, human corrections, active researcher time and provider usage. Record failures and uncertainty. For an experiment, preserve the original model and compare the same conditions before enabling a new parameter. Treat a faster answer with worse evidence as a failed improvement.
