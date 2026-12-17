# Aira status

Phase 1 was verified offline and committed as `48e43ec`. Its first push was blocked by Git authentication. Phase 1.5 adds a bounded model benchmark, tighter session cleanup, fewer duplicate animation effects and dependency declarations, local skill guidance, and the planned product routes.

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
