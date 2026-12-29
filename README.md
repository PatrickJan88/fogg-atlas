# Fogg Atlas

A local research framework for Human–Computer Interaction and Computer Science. Start with a question, inspect what the agents did, check the evidence and decide what to revise. The included web workspace is one way to use the framework.

| Pixel art | Minimal |
|---|---|
| ![Explore with an illustrated city](docs/pixel.png) | ![Explore with a quiet text layout](docs/minimal.png) |

## Install with your coding agent

Copy this request into a coding agent that can run commands on your computer.

> Install Fogg Atlas from https://github.com/PatrickJan88/fogg-atlas in a new local folder. Read the README and inspect the install scripts before running them. Check for Node.js 24 and npm. Run npm ci, npm run build and npm start. Keep the private server on 127.0.0.1 and open http://127.0.0.1:3440. Stop and ask if the folder or port is in use. Do not copy credentials, read research documents, enable paid services or deploy anything. Show me how to choose my own agents in Crew.

No Fogg Atlas account is required. The local workspace opens directly. For a first test, enter **Open a lab**. Only connect providers when you want live AI assistance.

## Try a plan without an account

Use Node.js 24. From the project directory, run the following command. This preview uses the same initial workflow selection and scheduling functions as the app. It prints roles, tasks and difficulty levels. It makes no model calls and performs no literature search.

```sh
node scripts/plan.mjs "Debate whether alerts affect reading comprehension."
```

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

1. Choose a research field and a workspace style in Settings. English and Simplified Chinese are available.
2. Enter **Open a lab** in Explore to try a local model. Inspect the inputs and approve a run. The numbers illustrate assumptions and require empirical validation.
3. For live automation, sign into your own Codex CLI and check Crew. Gemini via Antigravity and free OpenRouter specialists are optional. Check allowances and sharing permissions before submitting. Local installation does not make model inference local.
4. Review the plan, inspect cited passages and ask for changes. For a linked simulation, open **My tasks → Compare results** to check versions.

## Choose your agents

- **Codex** directs automated research using your own local CLI session.
- **Gemini via Antigravity CLI** can plan and review work. Install and sign in to the CLI separately. This adapter uses Gemini. Other models available in Antigravity are not automatically connected.
- **Crew → Other agents** contains optional OpenRouter free models, Grok, DeepSeek, Mistral and Kimi. OpenRouter is off by default. Review permissions and costs before use.
- **Add agent** connects a compatible API for a manual review. Choose a provider and enter a dedicated key. Connect requests the model list. Pick a model and approve each potential charge before sending text. Leaving the form clears the key. Custom agents cannot join unattended tasks.

For another trusted OpenAI-compatible provider, set `FOGG_CUSTOM_BASE_URL=https://your-provider.example/v1` in your local ignored `.env.local` and restart. Use a provider you trust with the key. Its API must support bearer authentication, GET /models and POST /chat/completions. Keep keys out of URLs and config committed to Git. Use the built-in OpenRouter connection for free-only routing.

## Adapt it

| Goal | Start here |
|---|---|
| Use a different front end | [Planning example](scripts/plan.mjs) and [workflow logic](lib/workflows.ts) |
| Change workspace defaults | [Public configuration](lib/framework.ts) |
| Adapt research rubrics and examples | [Fields](lib/fields.ts) and [study models](lib/studies) |
| Change the research team | [Role descriptions](lib/roles.ts), [agent profiles](lib/agents.ts) and [routing](lib/routing.ts) |
| Understand supervision and data sharing | [Consent checks](lib/preflight.ts) and [coordinator](lib/engine.ts) |

The planner supports Orchestrator, Maker-checker, Map-reduce, Handoff, Shared board and Debate. Live tasks can combine methods. The standalone preview only shows the initial plan. The full runtime still depends on the local server, storage and supported providers.

Read the [framework guide](FRAMEWORK.md), [researcher guide](GUIDE.md), [experiment methods](EXPERIMENT-LAB.md), [evaluation notes](RESEARCH-EVALUATION.md) and [account boundaries](ACCOUNT-SETUP.md). Run `npm run check:ci` in a clean checkout before sharing changes. Tests use synthetic inputs and mocked providers. They do not measure real-world research quality.

## License

Fogg Atlas is available under the [MIT License](LICENSE). Third-party dependencies and data retain their own terms. Map data comes from [Natural Earth](https://www.naturalearthdata.com/). Never publish a working directory containing account data, keys, research records or private documents.
