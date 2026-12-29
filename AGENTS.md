<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Product decisions

Before building a feature, answer these questions in the context of a real researcher task.

1. Does it help a researcher complete the work more quickly, with less effort or with more reliable evidence? Identify what the human must still decide.
2. Will the workflow work in another discipline or an industry setting? Keep field terminology, research methods, examples, evidence standards and data sources separate from orchestration.
3. Is the change worth using compared with the current process or a simpler alternative? What would you do differently if starting again?

Explore several possibilities, including a technique borrowed from another field. Compare them on the same task using time, human interventions, missed errors, false alarms, privacy and spending. Implement the smallest useful candidate and test it against a baseline. Describe what would make you reject it. Label scripted simulations clearly and reserve claims of user benefit for observed evidence.

Keep the private Mac workspace separate from signed-in or publicly hosted accounts. A theme or field choice never authorizes tools, changes access to data or grants permission to spend.

## Interface wording

Keep every screen concise. Prefer one clear label for each action. Remove subtitles, repeated descriptions and instructions that just restate a visible control. Add a short hint only when it changes the decision or helps someone recover. Keep privacy, payment, evidence limits and irreversible actions explicit. Keep Google and GitHub sign-in visible. If unavailable, explain briefly after a click. Review changes on desktop, tablet and phone.

## Everyday research

Start with a plain-language question. Let the crew handle repetitive work, screening and experiment checks. Show the finding, evidence limits and next decision first. Keep details available for inspection. Ask before changing definitions or assumptions. Let the researcher keep the baseline, approve a revision or continue exploring without losing the original.
