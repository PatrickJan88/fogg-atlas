// Plan only. No UI, provider, files from the user or account state.
import { chooseFlow, schedule, difficulty } from "../lib/workflows.ts";
import { roles } from "../lib/roles.ts";
const question =
  process.argv.slice(2).join(" ").trim() ||
  "Peer review a study of reading interruptions.";
const draft = {
  question,
  steps: [],
  target: "Auto",
  sources: [],
  reviewer: true,
};
draft.workflow = chooseFlow(draft);
schedule(draft, ["Librarian", "Methodologist"], roles);
console.log(
  JSON.stringify(
    {
      preview: true,
      workflow: draft.workflow,
      steps: draft.steps.map((step) => ({ ...step, level: difficulty(step) })),
    },
    null,
    2,
  ),
);
