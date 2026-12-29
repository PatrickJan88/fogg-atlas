# Researcher guide

**Account preview** opens at [localhost:3446/login](http://localhost:3446/login). Try a fictional email and a unique test password. Choose Practice to check two claims against one passage without calling an AI. Signed-in accounts have their own drafts and library. Access to the Mac’s agents and keys stays disabled. See the [setup guide](ACCOUNT-SETUP.md) and [research evaluation](RESEARCH-EVALUATION.md).

## Experiment lab

Use **Settings → Display → Language** to switch between English (default) and 简体中文. The language is saved in this browser. New crew requests use the selected language. Existing records, paper titles, quotations and notes retain their original text.

On **Explore**, try “Create an experiment lab for interruptions during reading” or “创建一个实验室，对比两种通知方式对阅读时间的影响”. Start with an idea and answer the missing questions, or specify the comparison, outcome and constraints up front. Check the sharing prompt before sending anything. The private workspace asks for plan approval before the crew carries out its assignments. Inspect the proposal in **My tasks → Open simulator**. Check the baseline, units, assumptions and limits before **Approve & run**. Use **Request changes** to submit feedback as a new supervised task.

Use **Explore** for both tasks and experiments. For speech, choose **+ → Dictate idea**, read the browser audio notice and approve dictation. Check the transcript before submitting. If speech recognition is unavailable, use your device’s dictation or type.

* “Simulate a white cane, WeWALK and Glide in rain” prepares a private crew request. Review the inputs before sharing. After the review, choose **Open simulator**. A valid timing suggestion is optional and waits for **Test proposal**.
* “Open a mobility lab in rain” runs a local example without inference. “Open a lab” opens the general builder. Use **Let the crew decide** for a missing comparison or measure when creating an experiment.
* **My tasks** includes general research, Knowledge Club tasks, crew experiments and explicitly saved runs. The **Lab** label identifies experiments and saved runs. **Save run** in the private workspace stores the inputs locally. Export JSON to retain a versioned copy of the results. Hosted accounts can use local examples through the draft box and export their tab’s runs. They have no access to the Mac’s private history or agents.

See the [mobility case study and rules for future labs](EXPERIMENT-LAB.md#mobility-case-study).

## First voyage

1. Start on **Explore**. Click the balloon or vehicle in the background to open the **World map**. Choose the Americas, Europe, Africa, Asia, Oceania or Worldwide. The scope is a search and reasoning instruction. Verify the study setting in the original publication. Author affiliations alone do not establish participant location.

2. Select **Find open questions** or enter a question. Try “Compare evidence about interruptions and perceived control in human–AI writing tools. Separate qualitative findings from behavioral measures and identify conflicting evidence.”
3. Use **+** to attach up to five papers or select one expert. **Web on** permits a short topic search in public scholarly indexes. Switch this off for a closed reading of attached sources.
4. New profiles start in **Ask me first**. Existing preferences are preserved. Choose **Automatic** for the full run, **Ask me first** to approve the search and add guidance, or **Step by step** to approve every action. Use Pause before changing notes during an active run. Resume restarts the interrupted step.
5. A completed search can reveal a **Hidden gem** in its results. Open it to see why the crew chose the paper, inspect it or save it.
6. The **Activity** contains the plan and specialist results. Inspect citation numbers and source records. Open the **Evidence board** to include, exclude or annotate records, then save. Exclusions filter subsequent search results in this voyage. A manually attached record can still be read.
7. Ask a follow-up in the same voyage. Recent conclusions, saved notes and up to 20 included assessments accompany the request. Reattach source text for direct analysis. Export a voyage as JSON with the download icon. Select **Accept outcome** to record your decision or **Request revision** to specify changes. Choose **Revise answer** for a single Codex pass using existing evidence, excluding papers you marked for exclusion. Choose **Plan a new task** for a fresh crew run with up to five reattached records.

If a paper lacks text, choose **Attach PDF** or **Search online once**. The search sends the displayed DOI or title to scholarly indexes. Review the matching abstract before authorizing any model. An abstract can support a limited summary. Use the PDF for passage checks.

In **Crew → Other agents → OpenRouter → Manage**, **Test free model** checks a fixed prompt without research data. The test and specialist steps may try one other qualifying free model after a transient failure or incomplete response. Both attempts count toward the local cap. Rate limits and credit restrictions stop requests. Choose **Continue with Codex & Gemini** to finish using the current plans. The completed steps stay in task history.

## Task chat

Open **Task history** on any voyage or workshop. Each question and follow-up has its own transcript. Switch between them with the task selector. Select a step to inspect its assignment. **Received from** links to earlier contributions passed to that step. **Latest** follows new activity. Recorded messages appear as the agents finish. Earlier tasks may have only saved outputs.

During work, choose **Pause & guide** to interrupt and redirect the remaining steps. Resuming retries interrupted work. At a checkpoint you can edit the public query, add guidance, opt into confirmation before each remaining step, or skip a search or local audit. At the end you can accept or prepare a revision. The voyage export includes the activity log.

Numbered citation checks flag missing source numbers and metadata-only records. Read the underlying paper before relying on a finding. See [research notes](RESEARCH-EVALUATION.md) for the design and evaluation options.

### Supervising a literature debate

With online search and Gemini enabled, review each agent’s proposed primary and broader terms. A debate runs both queries per agent. Other searches can expand when results are thin. The initial seven places reserve up to two for relevant abstracts unique to the broader query. A debate can add up to three from less represented searches. The service checks up to 36 additional public identifiers per side for article availability and can add up to four relevant matches without dropping the previous selection. **Who found which papers?** shows failures, selected papers and up to twelve other relevant matches per side. Each side sees its own records before exchanging arguments. The app asks for direction if coverage is thin or the independent assessments conflict or remain uncertain.

For new web results, Fogg Atlas looks up public DOIs with Europe PMC and requests public XML from PMC Open Data or Europe PMC. It verifies the article DOI and stores up to nine selected body excerpts with their section, paragraph and retrieval time. Paragraph numbers count extracted body paragraphs, so use the text and heading to locate the passage. The selection favors methods and results and excludes references, figure captions and table data. It can miss relevant sections or later versions. For permitted, manually supplied PDFs, it ranks extracted passages with page numbers. No automatic uploads or searches of local files occur. The PDF reader is limited to 45 pages or approximately 59,000 characters, whichever comes first.

Open **Evidence checks** and **Read in context** to see a quoted passage. A supported rating combines a model judgment with a local text match. Claims checked only against an abstract are marked separately. The app flags missing or invalid matches and requires confirmation of unresolved limitations. Independent review still matters for numerical results and comparisons.

### Measuring coverage on a new question

Before running a public task, save its exact question and a set of independently chosen reference DOIs in a separate JSON file using the shape `{"question":"Your question","ids":["10.1234/example"]}`. Give the crew only the question. After completion, run the local evaluator from this project directory with the reference file and the task ID from the URL. The evaluator reads only the named task records and writes JSON to standard output. It does not use a model or network.

```sh
node --experimental-strip-types scripts/score-research.mjs /path/to/holdout.json TASK_ID
```

Scores distinguish retrieval, selection, citation and a matching quote from a Results section for each known DOI. Review the interpretation manually.

Expand **Evidence checks** to compare the answer with source passages. Each cited line can contribute several checks, including repeated references and recommendations. The score counts citation checks, not independent studies. An exact passage match verifies wording. The reviewer still has to interpret the evidence, and you decide whether to accept the result.

## One workspace

Explore and the Knowledge Club share the home screen. Type a topic and choose a quick start in the question box. Select it again to keep just your topic, or shuffle to see four more prompts. Edit the request before starting. The card below the map opens your latest task or offers an example if you have no tasks yet. While drafting, the card shows your search and approval settings. Use the four illustrated hubs to start a task with papers you already have. **My tasks** shows recent trips and workshop history. **Library → Papers** combines saved and returned papers. Long lists and documents scroll inside the workspace. Select a title to open its reader. Close the reader to return to the same selection.

**Settings → Appearance** defaults to **Follow system**. It follows the device’s light or dark appearance. **Light** and **Dark** stay fixed. **Settings → Home background** defaults to **Shuffle cities**. The eight cities rotate every three hours from local midnight in a new order each day. Refreshing or changing the theme keeps the current city. Choose a city to keep it through day and night. Each has its own transport and two palettes. Your background does not affect the research region, questions, sources or agents. Starting a task keeps your background preference.

## Bringing papers home

**Hidden gems** appear only for a completed search with an eligible paper nominated by the Director. Excluded and already saved papers are omitted.

Open **Papers** in the [Knowledge Club](http://127.0.0.1:3440/) to find records from completed voyages alongside your saved library. **Papers** omits records excluded on the voyage board. A separately saved copy can still appear. Open a hub, select one to five papers and choose **Review task**. **Methods lab** compares study designs. **Peer review** simulates reviewer feedback. **Theory studio** connects HCI constructs. **Debate hall** tests opposing arguments. Edit the question and choose the level of supervision before starting. Workshop tasks use supplied material with public literature search disabled. Attach full text when the record has only metadata.

## Evidence and privacy

- Clear public requests go to planning. A missing topic or unclear goal can trigger a local question with suggested choices and space for your own request. If the director finds a material ambiguity during planning, every mode pauses for your answer before delegation.
- Use **+ → Mark as sensitive** for any private input. Detection is heuristic and can miss sensitive details. Remove identifiers and secrets before typing or selecting material.
- Reading a selected PDF and loading one page of Zotero results require local confirmation. Sharing attached material, task notes, included assessments or detected private information with the named AI services requires separate permission for that request. Private requests disable online paper search. Go back to edit or cancel. Unused permission prompts expire after five minutes. Changes to protected inputs require fresh approval. Repeated steps in the same approved task can use the same material.


- Public searches use Crossref, OpenAlex and Europe PMC without API keys. Public DOIs can be sent to Europe PMC to fill missing abstracts. Unavailable indexes are logged. Search is exploratory. Results can include preprints and off-topic material. Always check the source, venue, methods, quotations and DOI. A metadata-only record establishes no empirical finding.
- **Library → Zotero** reads your local personal library, in pages of 30. Open the desktop client and allow other applications to communicate under Settings → Advanced. This integration reads metadata and abstracts. It does not write to Zotero. For full documents, attach a text PDF.
- PDF extraction is local. Files must be under 20 MB. The app extracts text from up to 45 pages or 60,000 characters, with page markers. Model calls use the first 10,500 characters per PDF and up to 2,400 characters per abstract. Scanned pages require prior OCR.
- The server binds to 127.0.0.1 only. Research history, source excerpts and notes are stored unencrypted in `.atlas/local.sqlite`. Stop the server before backing up the whole `.atlas` folder. Removing a saved paper does not remove a copy from a voyage. Browser preferences use local storage.
- AI inference is remote. Requests, notes, prior answers, included assessments and selected excerpts can leave your device for the enabled model provider. Online literature search sends a generated query to an index. Avoid confidential data, identifiable participant records and unpublished materials you lack permission to share.

## Evidence review

Before a public search, **Ask me first** shows editable keyword sets from each participating planner. The agents can propose a broader query using earlier vocabulary. Each plan is limited to one additional query when fewer than three plausible abstracts match or fewer than two indexes return results. Debates always use the broader query to check coverage. Each index can return up to 18–20 candidates per query. Exact DOIs and normalized titles are used to consolidate records. A short list of up to seven records per agent is chosen using keyword matches, abstract availability and index overlap. Counts are search signals, not study-quality ratings.

**Who found which papers?** lists the separate searches, index responses and the sources selected by each side. In two-provider public debates the two openings see their own records and any explicitly attached material. Neither sees the other search results, a merged summary or a peer's opening. The replies receive both openings. If a side has fewer than two matching abstracts or fewer than two productive indexes, the run pauses for direction. Divergent or uncertain positions prompt another decision before the Director's verdict. Choose a suggested direction or write your own.

**Evidence checks** compares cited lines in the final answer against the available text. A separate reviewer classifies support and supplies short passages. The server requires an exact match after normalizing whitespace before showing support. Missing, malformed or unmatched reviews are flagged. The reviewer may also identify uncited empirical statements. This cannot guarantee factual accuracy, complete citation coverage, independence of model training, or full-text verification. Revisions and simple edits retain the single-pass route. An additional confirmation is required to accept a result with known limits.

## Execution and cost

Open [Research crew](http://127.0.0.1:3440/#Crew) to see each agent and manage connections. **Specialists** lets you choose an expert. Codex is always the Director. It defines the scope and search brief, evaluates the evidence and returns the final outcome for your decision. With Gemini enabled, the Head of PM uses a separate Antigravity call to propose a workflow, assign tasks and set review criteria. The local scheduler enforces workflow constraints and workshop roles. **Ask me first** pauses after delegation, before the search or specialist work. **Step by step** also asks before planning and delegation. Open **How it works** on Explore or Crew. The six diagrams loop automatically. Open one to inspect a step. Reduced motion keeps the diagrams still. They run locally without calling an AI model. Click the method name on a task to see its selection and an example. Check the selected workflow in **Activity**. Workshop routes are specialized for their task.

| Workflow | How evaluation works |
| --- | --- |
| Orchestrator | Specialists follow separate briefs. The director compares their results. |
| Maker-checker | A critic tests the draft against the evidence and methods rubric. Up to three checks are allowed. Unresolved issues are flagged. |
| Map-reduce | Two readers use the same criteria on separate batches. They run concurrently unless you choose step-by-step approval. A critic reviews the batches before synthesis. |
| Handoff | Each specialist can choose the next role. Routing stops after three specialist turns or earlier if no new role is needed. |
| Shared board | Agents add findings and open questions to a shared record for later specialists. Your evidence assessments remain separate. |
| Debate | An advocate and critic form independent positions. Both see the original arguments for one reply each. The director judges competing claims against the evidence. |

The scheduler rates assignments within each workflow. A rating guides routing and review. It does not measure model quality.

| Level | Examples | Routing |
|---|---|---|
| 1 · Simple | Formatting or direct edits | Short edits skip staffing. Approved free formatting workers have a 600-token output cap. |
| 2 · Routine | Extracting counts or screening batches | Approved free workers have a 1,000-token cap. Eligible small inputs can use a listed lightweight Codex model. |
| 3 · Standard | Ordinary comparison and interpretation | Eligible free workers have a 1,500-token cap. Roles use their included-plan assignments when free routing is off. |
| 4 · Complex | Checking validity, merging evidence, assessing confounds | Protected work stays on the included plans. Explicit local reviews stay local. |
| 5 · Critical | Participant risk, safety decisions, ethics review | The crew must obtain researcher direction before final synthesis. |

These are upper bounds for OpenRouter outputs. The free route requires approval and stops at quota. A stopped request has no paid fallback. Check the actual provider, assignment level and handoffs in task history.

The scheduler can combine methods. The planner or project manager can request screening before the main analysis or a draft check after it. After search, the scheduler reassesses whether enough papers are available for two batches. It records changes in task chat. A mixed run can screen papers, debate a claim and check a draft. Workshop roles, optional API permissions and human checkpoints still apply. New shared board notes record the role, provider, time and cited record numbers. Older notes can lack timestamps. A citation means the worker referenced that record, not that the claim is verified.

For short, self-contained editing requests such as “Rewrite this sentence: We tested our prototype twice.” the scheduler prepares a local plan and uses one Codex call. The light route also handles short batches of abstracts. It chooses a listed Luna model from the local Codex catalog when available. With no suitable entry it uses the regular Codex CLI. Evidence judgments, full document analysis and ambiguous questions keep the standard crew. Researcher settings and provider quotas still apply. Different tasks can require different numbers of calls.

The default setup supplies no API keys. Your model allowances still apply. The number of calls varies by workflow. Calls time out after three minutes and errors pause for review. Up to two tasks may run at once.

**Optional local review** is off by default. If you have [Ollama](https://ollama.com/) running on this Mac with [Qwen3 8B](https://ollama.com/library/qwen3:8b) or [DeepSeek-R1 8B](https://ollama.com/library/deepseek-r1:8b), open **Settings → Accounts & usage → More options → Local reviewer**. Refresh the accounts and choose an installed model. The selector only appears when Ollama reports a supported local model. This adds one check before synthesis using limited excerpts from up to 12 sources and notes from up to three recent steps. The regular providers still receive their prompts. This local option is independent of the DeepSeek API.

### Optional API spending

In **Crew**, click **Refresh** to read the Codex plan windows and the lowest remaining Gemini allowance. These are account-wide percentages. The CLI providers do not supply exact remaining token counts here. The app checks included capacity before invoking either CLI. It stops if capacity is unavailable or exhausted, or if the Codex account reports an available credit balance or enabled additional usage. Gemini overage credits stay disabled. Resume stopped work after checking your allowance.

**OpenRouter** is an optional additional reviewer. In **Crew → Other agents → OpenRouter → Connect**, use a dedicated [OpenRouter key](https://openrouter.ai/keys). To allow free models to help with tasks, enable **Settings → Other agents → OpenRouter → Use OpenRouter for tasks** with Gemini collaboration enabled. On a completed task open **Optional AI checks → OpenRouter review**, check the content and choose **Review free request**. **Send free request** shares that preview with OpenRouter and its selected provider. The service uses [openrouter/free](https://openrouter.ai/docs/guides/routing/model-variants/free) alone, without any paid backup. The model can change. Direct keys for other services do not transfer. The app caps this route at 50 attempts in a rolling 24-hour window across sessions on this installation. Failed attempts count toward this internal safety cap. The interface only shows provider-reported token figures. [Provider limits](https://openrouter.ai/docs/faq) can differ and take effect sooner. A rate-limit response pauses requests until the supplied retry time, or for 24 hours if unavailable. An expired stop enables a manual retry only.

For Grok, DeepSeek, Mistral and Kimi, free API usage cannot be guaranteed from a connected key. Calls stay blocked until you choose **Review extra fees** and **Accept extra fees once** on the exact task. Choose **Keep stopped** to decline. The local estimate expires after five minutes. A new preview for the same provider replaces the previous one. The server checks the provider, billing choice, task and content again before sending. Errors require a new approval. No background paid retries occur.

The local usage ledger stores counters, limits and timestamps separately from session credentials. Token counts are displayed only if returned by the provider. A token rate limit is a short-term capacity measure and does not establish free credit. No remaining token count is inferred from a price or a percentage.

Estimates assume full output and roughly three input bytes per token plus instructions. They exclude discounts, tax and variable tool or cache fees. Provider prices can change and the app cannot verify free balances. An approval authorizes a request without a hard dollar cap. Do not approve if you need guaranteed zero spend and cannot verify free coverage.

### Grok Scout

Go to [Crew → Agents](http://127.0.0.1:3440/#Crew) → **Other agents** and click **Connect** in the Grok 4.7 row. Enter a key from [Grok Console](https://console.x.ai/team/default/api-keys) in the masked field. This checks model access without starting a search. You can also manage Grok under **Settings → Accounts & usage**. The server keeps this key in memory for up to eight hours. Restarting the server or disconnecting clears it.

Start a voyage with **Web on**. At a checkpoint, while paused, or after completion under **Other reviewers**, choose **Grok Scout** in the research conversation. Review the public topic and select **Web** for scholarly discovery or **X** for public discussions. Fogg Atlas sends the approved topic and fixed Scout instructions to Grok. It never automatically attaches the transcript, files or notes. A generated topic can contain personal details, so edit it before approval.

Each task can save one Scout result. A single approved request can involve multiple billable searches. Fogg Atlas sets a limit of two tool turns and 1,600 output tokens and disables stored responses. Provider audit retention may still apply. Review [Grok pricing](https://docs.grok.com/developers/pricing) and [data retention](https://docs.grok.com/developers/faq/security) before use.

Review the returned links in Task Chat. The results are discovery leads. Verify publication details and evidence before citing them. **Add to draft guidance** or **Draft a follow-up** prepares text you can edit before submitting. Club workshops and Web-off voyages keep public discovery disabled.

### Other optional reviewers

**Optional API reviews** are off by default. In **Crew → Other agents** or **Settings → Other agents**, choose **Connect** next to DeepSeek Flash for an evidence audit, Mistral Small for methods feedback or [Kimi K3](https://platform.kimi.ai/docs/guide/kimi-k3-quickstart) for comparing findings and identifying possible gaps in the supplied literature. Use a separate [Kimi API key](https://platform.kimi.ai/console/api-keys) for Kimi. You can also use **Settings → Accounts & usage**. Enter a fresh key directly in the masked field. The preferred Google address is a reminder. Confirm the account in the provider's console. Connecting checks model access with the provider. The key stays in local server memory for up to eight hours or until you disconnect or stop the server. An opaque browser cookie identifies the session.

After a run, open **Other reviewers** and select **DeepSeek review**, **Mistral review** or **Kimi review** on the latest outcome. Inspect the preview. It contains the question, outcome and up to six short excerpts. The outcome itself may mention excluded papers. Only confirm if the material can be shared. Each confirmation can incur charges. Kimi uses low reasoning effort and a limit of 2,048 output tokens including reasoning. The other reviewers have a 600-token output limit. A saved review stays with the voyage and is included in exports. A review does not change the Director’s conclusion. Use **Request revision** to specify any changes you want.

**Settings** shows Gemini collaboration, autonomy and online search. Open **Accounts & usage** to check sign-ins and Gemini quota. If signed out, choose **Connect** on the Codex or Gemini row and complete authorization in the provider's browser window.

Gemini collaboration starts enabled when the Antigravity CLI is installed unless you switch it off. Gemini also takes the Critic role when scheduled or the Librarian role in Theory studio. On this Mac a local fingerprint in `.atlas/google-account.sha256` checks the selected Google sign-in. The CLI reports quota but does not confirm student status. Fogg Atlas sets `useG1Credits` to false for Gemini calls and pauses if the quota check fails or the included allowance runs out. Use **Finish with Codex** if Gemini planning or review fails if you prefer. See [Antigravity credit settings](https://antigravity.google/docs/cli/credits/).

## Map and artwork

The five selectable regions group North and South America together and omit Antarctica. The mosaic uses simplified [Natural Earth 1:110m country polygons](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson), [public domain](https://www.naturalearthdata.com/about/terms-of-use/). Earlier voyage artwork remains available for history. The map is an exploration guide. It does not show the geographic distribution of papers.

## Development

Use Node 24 with node:sqlite. Build in a fresh directory, since a running preview depends on its existing .next files.

- `npm ci` restores dependencies from the lock file.
- `npm run dev` starts the local development server. Stop the production server first.
- `npm run check` checks TypeScript. `npm run art` regenerates original pixel assets.
- `npm run build` then `npm start` builds and serves the production version.
- `npm run test:pilot` replays a single fictional reading and notifications question with Codex only (A), Codex and Gemini (B), and both plus free OpenRouter workers (C). All provider responses are mocked. Two overlapping searches have four distinct records. Only the second search returns the fourth record. A simulated Results passage supports one quotation and a fabricated second quotation must stay unverified. These checks measure routing, deduplication and review gates. They cannot establish research quality, cost savings or model speed.
- `npm run test:simulation` runs offline with fictional records, a temporary database and mock provider responses. It exercises all six workflows, the four Club activities, the eight quick starts, hybrid scheduling, evidence checks, supervision and free-only quota stops. It does not validate live model quality or provider availability.
- `npm test` checks the six workflows, delegation, simulated API reviews, geography, artwork, approvals and workshop settings against the running server. It creates and removes its own temporary records.

The UI and API are separated under app and app/api. lib/engine.ts handles coordination, process execution and SQLite. lib/workflows.ts defines the six workflows. lib/sources.ts handles discovery and extraction. The local service expects a single process.

Run `npm run check:ci` in a separate clean checkout. It includes a production build, mocked workflow tests, field scenarios and a disposable two-account check. Keep the private server and its storage off public networks. See [account setup](ACCOUNT-SETUP.md) before considering hosting.

Linked experiment revisions share a My tasks row. Open Compare results to switch versions or check matched results. Library → Papers includes online search results saved in this workspace. Open a paper to remove its search record. Zotero reads one page after approval.
