# Aira on Windows 11

Use Node 24, Corepack with pnpm 12.29.0, and uv-managed Python 3.12. The frontend and worker use separate terminals. The worker uses `agent-py/.venv`.

## Install from the lockfiles

Windows 11 · PowerShell · `C:\Projects\aira`

```powershell
uv --directory agent-py sync --python 3.12 --managed-python --frozen
```

Windows 11 · PowerShell · `C:\Projects\aira\frontend`

```powershell
corepack.cmd pnpm --version
corepack.cmd pnpm install --frozen-lockfile
corepack.cmd pnpm dev
```

Open [the local workspace](http://localhost:3000) and choose **Try sample data** for the offline walkthrough. Select **Overdue**, **Engineering only**, **Group by interviewer**, then **All departments**.

## Enable a live test

Use a dedicated LiveKit test project with observability disabled. Fill the local files in your editor. Copy the corresponding `.env.example` only if the file is absent. Keep both files private.

| File | Values |
|---|---|
| `frontend/.env.local` | `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` from the dedicated LiveKit project. Use `AGENT_NAME=agent-py` and leave `AGENT_DEPLOYMENT=` empty. |
| `agent-py/.env.local` | The same three LiveKit values, plus `OPENAI_BASE_URL`, `OPENAI_API_KEY`, and `OPENAI_MODEL` for the OpenAI-compatible endpoint. Enter the API root with its version path, without the chat completions path. |

Windows 11 · PowerShell · `C:\Projects\aira\agent-py`

```powershell
uv run --no-sync python src/agent.py start
```

Start the worker only when ready to use live services. In the browser, choose **Connect to Aira**. Type to start silently, or turn on the microphone for voice. Ask who owes feedback after three days, then type **Engineering only** and **Show all departments again**. Expect 4 → 3 → 4 rows. Check microphone denial and interruption. End the session and stop both terminals with Ctrl+C.

The production build keeps live token issuance disabled. See [release checks](SHIP-CHECKS.md) before any deployment.
