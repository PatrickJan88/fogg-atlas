# Experiment lab and routing evaluation

## Decision

Adopt the task brief, guarded routing and verification patterns. Keep Fogg Atlas in control of consent, source handling, provider access and charges. The [TriBody repository](https://github.com/AFangTeam/TriBody-Agents/tree/7817a1216ed43b407e0509d401cee493eec67c97) is a useful reference for supervising work. I inspected the source and exercised the separate simulator supplied by the researcher. I did not install TriBody, run its agents or measure its billing. I found no evidence that the specific mobility simulator ships in the repository.

| Evidence inspected | What transfers to Fogg Atlas | Boundary |
|---|---|---|
| [Hub, executor and advisor](https://github.com/AFangTeam/TriBody-Agents/blob/7817a1216ed43b407e0509d401cee493eec67c97/docs/ARCHITECTURE.md#L3-L13) and [brief](https://github.com/AFangTeam/TriBody-Agents/blob/7817a1216ed43b407e0509d401cee493eec67c97/templates/TASK_BRIEF.md#L1-L18) | Codex defines scope. Gemini names the goal, deliverable and difficulty for each assignment. Workers get their own job and shared criteria. Codex sees the full plan. | Roles describe responsibilities. They do not prove independent evidence or successful completion. |
| [Quota logic](https://github.com/AFangTeam/TriBody-Agents/blob/7817a1216ed43b407e0509d401cee493eec67c97/tribody/routing.py#L26-L124) and [routing profiles](https://github.com/AFangTeam/TriBody-Agents/blob/7817a1216ed43b407e0509d401cee493eec67c97/tribody/routing.py#L129-L194) | Assign work according to its difficulty and provider permissions. Verify included-plan eligibility before use. | TriBody's rolling advisor budget counts reservations. An override can bypass its automatic quota gate. Fogg Atlas keeps the hard stop. A reservation is insufficient evidence of an answer or of cost. |
| [Executor](https://github.com/AFangTeam/TriBody-Agents/blob/7817a1216ed43b407e0509d401cee493eec67c97/tribody/executor.py#L166-L224) and [verification](https://github.com/AFangTeam/TriBody-Agents/blob/7817a1216ed43b407e0509d401cee493eec67c97/tribody/verify.py#L103-L154) | Separate output, checks and researcher acceptance. The lab records input assumptions and generated results. | Passing a software check establishes behavior under its inputs. Device performance and user experience require other evidence. No model-generated shell commands run here. |
| [Decision UI](https://github.com/AFangTeam/TriBody-Agents/blob/7817a1216ed43b407e0509d401cee493eec67c97/web/cockpit.js#L265-L283), [storage](https://github.com/AFangTeam/TriBody-Agents/blob/7817a1216ed43b407e0509d401cee493eec67c97/tribody/store.py#L249-L283) and [demo](https://github.com/AFangTeam/TriBody-Agents/blob/7817a1216ed43b407e0509d401cee493eec67c97/tribody/demo.py#L1-L42) | Timestamp a choice with free-form feedback, retain a snapshot and allow a revised run. | Demo activity and quota displays cannot establish model reliability or token savings. |

## What now happens

* Calculations, route generation, charts and exports run in the browser with zero model calls. Synthetic data stays separate from human evidence.
* A first request such as “Summarize this abstract” with one short supplied abstract, search off and automatic role selection takes a direct path. The scheduler skips staffing. Codex summarizes, then Gemini checks citations if enabled. Otherwise Codex performs a separate check. An available lightweight Codex model is preferred for the summary. PDF, multiple papers, follow-ups, mixed goals and specialized requests retain planning.
* For other tasks the six workflows still apply. The PM can suggest difficulty and an output for each role. Protected steps include checking a draft, merging screening results, judging the outcome and verifying evidence. Those steps and explicit complex assignments stay on the included plans. Routine screening and ordinary specialist work can use approved free models. Free eligibility requires Gemini collaboration, the OpenRouter setting, a connection and permission. A request can try one replacement for transient failure. The app stops on a quota restriction, with no paid fallback. A third party's free endpoint can still receive the content you approve.
* Task history records routing and results. The lab sends an editable scenario and researcher's decision through a permission gate, with online search off. The researcher then reviews the plan before further work. Signing into a hosted account does not grant access to local agents.

## Test of overhead

The same one-abstract prompt and simulated replies went through the full workflow and the direct path. The test recorded six versus two CLI calls and 16,713 versus 5,072 UTF-8 bytes of prompt input, a 69.7% reduction in input bytes in that fixture. Both required sharing consent and retained an evidence check and final human decision. This excludes output tokens, hidden provider overhead, latency and billing. The mock cannot test whether the summary improved. The separate live study tested synthesis before these changes. It found no speed advantage from adding a PM in that one case.

Reject the shortcut if it bypasses a requested check, misses a source, increases corrections or reduces claim support. For a live evaluation, randomize equivalent tasks across paths and record verified claims, false alarms, missed errors, active supervision minutes and provider-reported usage. Compare against a human-only baseline before claiming time saved.

## What the simulator taught us

In the reference simulator I tried English and Chinese, four presets, the clear control, overhang selection, route playback, 30 and 100 runs, a changed and restored seed, calibration, human-trial mode and its post-trial form. The winter table repeated with identical settings. Changing language preserved the numeric output. A questionnaire opened even at zero distance. I did not save trial data. Any future human-trial module should distinguish an incomplete practice session from an eligible response, obtain consent and provide a nonvisual interaction path.

## Start with an idea

1. Use Explore to type an idea or choose **+ → Dictate idea**. Speech recognition starts only after confirmation and leaves the text editable. [Browser speech recognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) may send audio to the browser provider. Device dictation and typing remain alternatives.
2. Try “Create an experiment lab for interruptions during reading”. If the comparison or measure is unclear, supply a detail or choose **Let the crew decide**. Permission to share and approval of the research plan remain separate decisions.
3. The general builder supports two to five conditions, one varying input, one to four numerical factors and a single numerical outcome. The app checks names, relevant ranges, operators, unsafe denominators and numeric limits. These checks cover arithmetic and structure. Assess the suitability of the model separately.
4. Save a run to return to its inputs in **My tasks** in the private workspace. Local runs are recomputed by the installed version. Export JSON before upgrading for an exact snapshot. In the hosted account preview, unsent examples stay in the current tab.

## Mobility case study

**Question.** How sensitive are simulated travel time and encounters on a 100 m pavement to different warning distances, response pauses and movement strategies? The intended use is study planning. The simulator has no evidence about how a particular blind or low-vision person walks, feels or chooses a device. No participants or device telemetry contributed to these scores.

### Reproduce the comparison

1. In Explore, enter “Open a mobility lab in rain” for local playback, or “Simulate a white cane, WeWALK Smart Cane 2 and Glide in a crowded street” for the supervised crew flow. A local parser sets the weather, street preset and an explicit pace in m/s when recognized. Other details remain in the question for review. Check the controls against your idea, especially if you specify several weather conditions. This version models one weather setting per run.
2. For the reference run choose Rush hour, Clear, 1.25 m/s, seed 42, 30 routes and Device profiles. The street has four ground obstacles, three overhead obstacles and ten potential pedestrian encounters. Watch route 1 in 2D. Switch to 3D to inspect the same clock, device and street. Click an entry in **Review pedestrian contacts** to revisit the event in 2D. The animation rate changes viewing speed only.
3. Compare **Equal settings** against **Device profiles**. Then vary a single parameter. Use **Save run** on each scenario you want to keep. Avoid changing both weather and device assumptions together when interpreting a difference.
4. **Ask crew** sends the question, assumptions, calculated summaries, decision and feedback for review after consent. Search is off. Codex supervises the brief. If enabled and available, Gemini proposes assignments. The requested perspectives are methods, interaction design and criticism. Inspect Task history for the agents that actually ran. A valid proposed change to warning distances and pauses can be tried with **Test proposal**. **Original** restores the submitted conditions. Without a valid proposal the original run remains available. A suggestion supplies no new empirical evidence.

### What informed the model

| Source | What it informs | Limits |
|---|---|---|
| Researcher’s original simulator and screenshot | One clock, adjustable scenarios, paired runs, reproducible seeds and side-by-side views | The reference tunnel was disconnected during this revision. No reference scores or code were imported. |
| [WeWALK Smart Cane 2](https://wewalk.io/en/product/) | Conventional ground contact plus above-ground audio or vibration cues | Product descriptions supply no calibrated response times for this test. |
| [Glidance Glide](https://www.glidance.io/) | Physical steering and obstacle avoidance motivate longer advance planning as a hypothesis | No computer vision software, camera frames, proprietary steering or measured sensor accuracy are reproduced. |
| [Karamouzas, Skinner and Guy on pedestrian interactions](https://arxiv.org/abs/1412.1082) | Project motion forward to assess conflicts | Fogg Atlas uses its own sampled proximity checks. It does not implement or validate the paper’s power law. |
| [Glasserman and Yao on common random numbers](https://business.columbia.edu/sites/default/files-efs/pubfiles/4261/glasserman_yao_guidelines.pdf) | Compare alternatives under the same generated conditions | A shared random stream controls one source of variation. It cannot remove model bias. |
| [Morris, White and Crowther on simulation studies](https://pubmed.ncbi.nlm.nih.gov/30652356/) | The ADEMP structure informs the reusable checklist below | Applied here as a planning framework for a scenario model. |

### Model contract for paired-route-v2

All numerical values below are illustrative. No model name or provider determines a score. A shared deterministic function in [routes.ts](lib/routes.ts) computes the outcomes before either display renders. The crew can propose new assumptions. The researcher decides whether to apply them.

| Profile | Ground / overhead / pedestrian lead in m | Response pause in s |
|---|---|---|
| White cane | 1.2 / 0 / 1.2 | 0.8 |
| WeWALK Smart Cane 2 | 1.2 / 2.5 / 2.5 | 0.8 |
| Glide | 4 / 4 / 4 | 0.3 |

- **Street.** Seed and route number determine distinct anchors at odd metres 5–95. A pedestrian has one scheduled path, sampled from eight heading groups with a small angular variation and a nominal speed between 0.8 and 1.6 m/s. Position depends on elapsed time. The pedestrian may have left by the time a traveller reaches the anchor. The three travellers occupy separate copies of the street.
- **Warning.** Each event receives one uniform random draw shared by all three profiles. A draw below the assumed miss percentage removes that cue. The default is 20% for available channels. A zero lead is always a missing cue. Potential missed cues include people who would never make contact. Count actual geometric contacts separately.
- **Weather.** Clear, rain, fog and snow scale walking pace by 1, 0.85, 0.90 and 0.70 respectively. They multiply the portion of a lead beyond 1.2 m by 1, 0.8, 0.55 and 0.7. These assumptions can change arrival order at crossings. Pedestrian schedules stay fixed, so a lower contact count in snow can simply mean fewer simultaneous encounters.
- **Travel.** At 0.25 m forward intervals, combine smooth left bypasses around static obstacles with candidate pedestrian manoeuvres. For a missed fixed cue the model assumes late recovery and still moves around the obstacle. Ground impacts, falls and overhead injuries are outside the model.
- **Conflicts.** Check forecast separation within the available warning distance. A gap under 0.92 m triggers an attempted response. If lead minus adjusted pace times pause leaves at least 1.35 m, test a lateral bypass on either side while preserving fixture clearance. Otherwise model waiting for a gap. A chosen response can fail. The planner uses scripted future positions and can overestimate real predictive ability.
- **Contact.** Sample separation during movement and stops at intervals up to 0.05 seconds. Centres closer than 0.60 m count once per pedestrian. Add a recovery pause after a contact segment. The default is two seconds. No injury probability or impact force is estimated.
- **Time.** Sum the Euclidean path segments, divide by the weather-adjusted pace, then add all pauses. Time is in seconds. The arrival clock stops at 100 m of forward progress. Table values are means across paired streets. SD is the sample standard deviation over synthetic routes. The time difference uses the same street’s cane baseline. No confidence interval for real people follows from these numbers.

### Results from the local test

Each cell gives mean seconds / mean pedestrian contacts per 100 m. Seed 42 and 30 paired streets were used except where specified. These are outputs of the selected assumptions.

| Scenario | White cane | WeWALK | Glide |
|---|---:|---:|---:|
| Clear, rush hour | 103.38 / 1.87 | 98.39 / 1.47 | 93.33 / 0.97 |
| Clear, rush hour, 100 routes | 103.12 / 1.76 | 98.07 / 1.40 | 93.29 / 1.17 |
| Rain | 117.29 / 1.43 | 112.39 / 0.93 | 106.54 / 0.70 |
| Fog | 112.19 / 1.67 | 108.04 / 1.43 | 102.17 / 1.10 |
| Snow | 137.35 / 0.93 | 132.10 / 0.63 | 126.51 / 0.47 |
| Empty street | 80.00 / 0 | 80.00 / 0 | 80.00 / 0 |
| Equal settings | 99.48 / 2.00 | 99.48 / 2.00 | 99.48 / 2.00 |
| Exchange cane and Glide inputs | 93.33 / 0.97 | 98.39 / 1.47 | 103.38 / 1.87 |

The clear-weather difference follows the assigned profiles. Identical settings tie and the exchanged settings reverse the ordering. Real comparisons require independent calibration and participant evaluation. Keep perception, stigma, independence, trust, fatigue and familiarity for accessible co-design and consented studies. A visual filter cannot represent lived experience.

### Checklist for future labs

| Step | Record before building | Reject or revise when |
|---|---|---|
| Aim | Researcher’s question, decision and what remains human | A generated metric substitutes for a participant response. |
| Data generation | Scenario units, plausible bounds, random streams, provenance and version | An animation drives the environment, a new seed changes only one condition, or an input silently changes scope. |
| Estimand | Precisely what is compared, including the denominator, time origin and stopping rule | A potential event is reported as an observed collision or a model trace is called a participant. |
| Methods | A common solver, profiles with explicit assumptions, review criteria and permission checks | A label predetermines a winner, repeated sampling changes a past result, or the renderer calculates another outcome. |
| Performance | Empty, equal, swapped, extreme and malformed inputs, independent benchmarks, timing, revisions and cost | Controls fail, the application silently uses a paid fallback, or a proposed revision cannot be traced to its source. |

Before adding another model, run the invariant tests in [check-experiment.mjs](scripts/check-experiment.mjs) and adapt them to the new units. Include tests for skipped or refused permission, reload, language switching, input boundaries and unavailable graphics. Check that the direct task and multi-agent route answer the same question. Record active researcher minutes, revision count, verified errors, missed errors and API use before claiming productivity gains.

For example, a computing lab can replay the same timed request stream against two queue policies. An empty queue gives zero waiting time. Swapping policy parameters should swap outcomes. Product research can replay synthetic checkout sequences while leaving user comprehension and preference to people. The same review, export and evidence rules apply.

## Review and recovery

For each new run, Task history → Run details shows the completion criteria, model steps, control actions and elapsed time. Model steps may include provider retries. Elapsed time includes approval waits. Neither count measures attention time or token usage.

The private CLI uses workspace-only Antigravity profiles atlas-planner, atlas-reviewer and atlas-evidence. Fogg Atlas starts the profiles directly with an empty tool list, sandboxing and credit overages disabled. It keeps provider checks and human gates outside the agent. OpenRouter remains optional. No swarm or SDK access is required.

The checker identifies a specific SOURCE, UNITS, ASSUMPTION, SCOPE or FORMAT defect. An identical structured defect on the next round asks the researcher for direction. Otherwise the three-check cap still applies. An independent reviewer can request correction while the researcher retains acceptance authority.

The lab recomputes affected chart curves locally. It checks factor bounds one at a time, equal conditions, swapped parameters and 101 points across the input range. It can miss interactions and changes between samples. Changing the measure or formula requires a fresh review. PDF passage selection can reuse the same private task’s prior reading only for an identical question, source identity, title and PDF text after permission. Claim checks run again. A new experiment brief still receives a fresh plan.

The regression library lives in scripts/check-quality.mjs, scripts/check-workflows.mjs and scripts/check-evidence.mjs. Record a minimal synthetic example when adding a failure. Never copy a researcher’s private documents into the suite.

### Comparing versions

Use Request changes from an existing model to carry its definitions forward. A separate Explore task has no linked baseline. Compare versions shows changes to the outcome, units, inputs, conditions, assumptions, limits and equation. A numerical match checks sampled points with added inputs at zero. It cannot establish that the assumptions reflect real people. Review the proposed changes before adopting them. Keep baseline retains the earlier model.
