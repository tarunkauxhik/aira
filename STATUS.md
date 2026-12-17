# Aira status

Phase 1 was verified offline and committed as `48e43ec`. Local Git verified that the Phase 1.5 commit `41d7818` is already on origin/main. Phase 1.5 adds a bounded model benchmark, tighter session cleanup, fewer duplicate animation effects and dependency declarations, local skill guidance, and the planned product routes.

## Phase 1.5 verification

- Python Ruff and all 15 offline tests passed. Tests cover strict age boundaries, grouping, scope corrections, isolated sessions, and complete streamed tool arguments.
- Frontend lint passed with zero warnings. TypeScript and the production webpack build passed. The production token endpoint returned HTTP 403. Configured private values did not match the client bundles.
- The local worker registered with LiveKit. Headless Edge verified development token issuance (HTTP 200), dispatch, denied microphone with typing available, text transcript, tool-driven updates of 4 → 3 → 4, and session close. The test processes were stopped.
- Verified the upstream skill copies locally. See [AGENTS.md](AGENTS.md) for revisions and usage. pstack uses Cursor’s plugin runtime.

## Model benchmark

Both finalists passed 3 initial and 3 retest cases. Medians in milliseconds are first token / first useful tool call / total response.

| Alias | Initial | Retest |
|---|---:|---:|
| DeepSeek-1 | 1256 / 1674 / 1687 | 1696 / 2323 / 2326 |
| MiniMax-1 | 1355 / 1842 / 1912 | 1407 / 1407 / 1970 |

MiniMax-2 was listed but returned HTTP 404 on the first request. MiniMax-1 won on median useful-tool latency after correctness checks and was written only to the ignored backend environment file.

Windows 11 · PowerShell · `C:\Projects\aira\agent-py`

```powershell
uv run --no-sync python scripts/benchmark_models.py
```

## Pending

Follow [START-HERE.md](START-HERE.md) to reopen [the local workspace](http://127.0.0.1:3000). Confirm included LiveKit Inference allowance before testing speech recognition, playback and interruption with a physical microphone. No speech inference, billing change, VPS connection, or deployment was made.


## Phase 2A architecture review

| Flow | Verified source and finding |
|---|---|
| Voice | `Conversation.toggleVoice` in [feedback-workspace.tsx](frontend/components/app/feedback-workspace.tsx) controls capture and calls the worker’s `set_voice` RPC. `run_aira` now starts both SDK audio gates off, accepts voice changes only from the linked participant, and starts no SDK recording. |
| Typed | `Conversation.submit` uses LiveKit’s session-message hook and its text stream. The SDK enters the same agent turn as completed speech, with the audio gates still off in a keyboard-only session. |
| Tool | `Aira.llm_node` in [agent.py](agent-py/src/agent.py) previously let the model restate counts and emit multiple proposals. It now allows one feedback proposal and generates the reply from the tool result without another model call. |
| Workspace | `list_pending_feedback` validates filters and publishes only the current synthetic result. `useFeedback` validates the room attribute before rendering the memoized table. Publication has a deadline. |
| Correction | Each worker owns its `FeedbackScope`. A query interrupted while waiting for the lock cannot publish or change scope. A published result can remain visible until a correction succeeds. |
| Termination | `App.connect` fetches one ticket per explicit attempt. `LiveFeedback` owns one room and disposes it on cancel, disconnect, or exit. The worker closes when its application guest leaves, including departures the SDK does not close by default. |
| Failures | Model generation has a 12-second deadline and no automatic model retries. Aira returns fixed recovery text and keeps the last table. Connection and tool timing contain only event labels and elapsed milliseconds. |

The fix sequence was to secure token issuance and authoritative results, isolate live startup and shutdown from the offline sample, then verify cancellation, failure handling, and privacy separately. [POST](frontend/app/api/token/route.ts) requires the actual loopback Origin and Host in development, accepts no client settings, restricts publishing to the microphone, and returns HTTP 403 in production.

The headless Edge loopback smoke verified keyboard navigation, 6 → 4 → 3 → 4 sample results, zero token requests in the preview, one ticket per explicit attempt, and preserved results across cancellation or connection failure. Only dummy local transport settings were used. Physical speech, playback, and interruption still require a credentialed test with included allowance.


### Phase 2A verification

Windows 11 · PowerShell · `C:\Projects\aira`

- Worker suite passed 20 tests and Ruff passed. Frontend suite passed 5 token tests. Frontend lint, TypeScript, and the production webpack build passed.
- The built home page returned HTTP 200 and the production token route returned HTTP 403. Configured private values did not match any browser bundle.
- Reviewed the final diff separately. Dependency lockfiles are unchanged. Logical workspace size decreased by about 5 MiB after the build.


## Phase 2A.1

[CI](.github/workflows/ci.yml) keeps the frontend and agent-py check names. A short change-routing job runs on every eligible PR or main push so a documentation change does not leave required checks pending. It skips unrelated stack checks, runs both for shared configuration, and falls back to both if the diff base is unavailable. The Ubuntu jobs cancel superseded runs and cache pnpm and uv downloads. Run **CI** manually for both stacks and the production build. Routine CI runs the offline checks and generates route types. There was no root Docker job.

Windows 11 · PowerShell · `C:\Projects\aira`

- Workflow YAML, Bash syntax, and 14 cases against temporary Git histories passed. Local change routing took about 0.23 s, including Git Bash startup.
- Backend checks took 8.2 s with warm local dependencies. All 22 Python tests and Ruff passed.
- Frontend checks took 63.5 s with warm local dependencies. All 5 token tests, lint, route type generation, and TypeScript passed. The manual webpack build passed in 21.6 s.
- Hosted checkout, cache overhead, wall time, and billable minutes were not measured. Expected execution is one routing job for docs, routing plus the affected stack for single-stack changes, and a production build only on manual CI.

### Final direct model comparison

The provider listed the four benchmarked IDs. The current selection is MiniMax M3.1 Flash. Screening used three identical synthetic HR turns per model. Retests interleaved four turns per finalist, including group context and an invalid action. Timing medians below are first token / valid tool / total in milliseconds.

| Alias | Screen | Retest | Retest valid-tool range |
|---|---|---|---|
| Current · MiniMax M3.1 Flash | 3/3 · 1230 / 1644 / 1655 | 4/4 · 1288 / 1320 / 1411 | 1230–1477 |
| MiniMax M3 | 3/3 · 1226 / 1227 / 1230 | 4/4 · 1196 / 1095 / 1509 | 1000–1913 |
| DeepSeek Flash | 3/3 · 1457 / 1735 / 2007 | 4/4 · 1618 / 1639 / 2123 | 1151–3326 |
| MiniMax M4 | 3/3 · 1764 / 4391 / 4391 | — | — |

MiniMax M3 had a faster median tool call and a slower observed tail. The incumbent met every case and remained selected. All requests were direct to the private OpenAI-compatible endpoint with synthetic prompts.

The reviewed [Phase 2 field guide](Aira-Phase-2.md) is suitable for Git. Private configuration, generated files, and temporary benchmark data are excluded. Dependency manifests and lockfiles are unchanged.
