# Fogg Atlas

Fogg Atlas is an open-source, local-first research framework for **Human–Computer Interaction** and **Computer Science**. Describe a task in plain language, review the crew’s plan and inspect the evidence behind its answers. Use the included web workspace or adapt the workflow engine for your own research tools.

| Pixel art | Minimal |
|---|---|
| ![Explore with an illustrated city](docs/pixel.png) | ![Explore with a quiet text layout](docs/minimal.png) |

## Install with your coding agent

Copy this request into a coding agent that can run commands on your computer.

> Install Fogg Atlas from https://github.com/PatrickJan88/fogg-atlas in a new local folder. Read the README and inspect the install scripts before running them. Check for Node.js 24 and npm. Run npm ci, npm run build and npm start. Keep the private server on 127.0.0.1 and open http://127.0.0.1:3440. Stop and ask if the folder or port is in use. Do not copy credentials, read research documents, enable paid services or deploy anything. Show me how to choose my own agents in Crew.

No Fogg Atlas account is required. The local workspace opens directly. For a first test, choose **Lab → Open lab** to run the example. Only connect providers when you want live AI assistance.

## Run the workspace

Use Node.js 24 and npm on a Mac. Other platforms may need changes to the local CLI adapters.

```sh
git clone https://github.com/PatrickJan88/fogg-atlas.git
cd fogg-atlas
npm ci
npm run build
npm start
```

Open [Fogg Atlas](http://127.0.0.1:3440). For development, run `npm run dev` instead of starting the production build. Keep the private server on loopback. Anyone with access to this single-user workspace could use its connected tools.

Click the **avatar** in the top right to open Settings. Choose English or Simplified Chinese, switch between the pixel art and minimal layouts, and set how often the crew asks for approval.

## Try it

| Start in | Example | What to expect |
|---|---|---|
| Explore → Tasks | “Find studies on how phone notifications affect reading comprehension. Flag claims supported only by abstracts.” | Review the plan, inspect sources and request a revision. Live research requires a connected agent. |
| Explore → Lab | Compare barcode scanning with a touchscreen menu. Measure checkout time in seconds. | The crew proposes a hypothesis and assumptions for review. Adjust the inputs and compare linked versions in My tasks. |
| Explore → Lab | Compare three white cane designs. Measure trust and perceived stigma. | The workspace uses local templates to draft ten editable agreement items. Preview the scale and export a blank survey. |
| Explore → Lab → Open lab | Try the built-in white cane comparison. | Change weather, pedestrian traffic and walking pace. Inspect the same route in 2D or 3D without calling a model. |

**Research limits.** Simulations explore hypothetical assumptions. They do not measure device safety or predict lived experience. Survey ratings run from 0 (strongly disagree) through 5 (neutral) to 10 (strongly agree). Preview scores are discarded. Review and pilot the questions before collecting participant responses.

**My tasks** groups related experiment versions. Open a task to inspect assignments, evidence checks and decisions. **Library → Papers** shows saved items. **Search history** keeps past results separate. **Zotero** loads records from a running local Zotero library with local access enabled.

## Choose your agents

- **Codex** directs automated research. Sign in to your local Codex CLI, then check its status in Crew.
- **Gemini via Antigravity CLI** can plan and review work. Install and sign in to the CLI separately. This adapter uses Gemini. Other models available in Antigravity are not automatically connected.
- **Crew → Other agents** contains Grok and Mistral. Use **Crew → Specialists** to assign each role to Codex, Gemini or a connected provider. Review permissions and costs before use.
- **Other agents → Add agent** connects an OpenAI-compatible provider. Type the provider name and enter a dedicated key. Connect requests the model list. Pick a model and choose **Add to crew** to keep it connected in local server memory for up to eight hours. Disconnect it from Other agents. Each external step pauses for permission before sharing research data or incurring a potential charge.

For another trusted OpenAI-compatible provider, set `FOGG_CUSTOM_BASE_URL=https://your-provider.example/v1` in your local ignored `.env.local` and restart. Use a provider you trust with the key. Its API must support bearer authentication, GET /models and POST /chat/completions. Keep keys out of URLs and config committed to Git.

**Costs and privacy.** Local installation does not make inference local. Connected providers may receive prompts and selected excerpts. Review the provider, data and potential fees before approving a request. Subscription allowances and API billing are separate. You can decline a paid step and finish with Codex if your plan allows it.

## Try a plan without an account

Use Node.js 24. From the project directory, run the following command. This preview uses the same initial workflow selection and scheduling functions as the app. It prints roles, tasks and difficulty levels. It makes no model calls and performs no literature search.

```sh
node scripts/plan.mjs "Debate whether alerts affect reading comprehension."
```

## Adapt it

| Goal | Start here |
|---|---|
| Use a different front end | [Planning example](scripts/plan.mjs) and [workflow logic](lib/workflows.ts) |
| Change workspace defaults | [Public configuration](lib/framework.ts) |
| Adapt research rubrics and examples | [Fields](lib/fields.ts) and [study models](lib/studies) |
| Change the research team | [Role descriptions](lib/roles.ts), [agent profiles](lib/agents.ts) and [routing](lib/routing.ts) |
| Customize survey items | [Survey templates and scale](app/Survey.tsx) |
| Understand supervision and data sharing | [Consent checks](lib/preflight.ts) and [coordinator](lib/engine.ts) |

The planner supports Orchestrator, Maker-checker, Map-reduce, Handoff, Shared board and Debate. Live tasks can combine methods. The standalone preview only shows the initial plan. The full runtime still depends on the local server, storage and supported providers.

Read the [framework guide](FRAMEWORK.md), [researcher guide](GUIDE.md), [experiment methods](EXPERIMENT-LAB.md), [evaluation notes](RESEARCH-EVALUATION.md) and [account boundaries](ACCOUNT-SETUP.md). Run `npm run check:ci` in a clean checkout before sharing changes. Tests use synthetic inputs and mocked providers. They do not measure real-world research quality.

## License

Fogg Atlas is available under the [MIT License](LICENSE). Third-party dependencies and data retain their own terms. Map data comes from [Natural Earth](https://www.naturalearthdata.com/). Never publish a working directory containing account data, keys, research records or private documents.
