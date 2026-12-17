# Aira worker

`src/agent.py` starts a LiveKit session with speech input, speech output and an OpenAI-compatible LLM. The read-only feedback tool updates the room's versioned synthetic results. `src/feedback.py` owns the fixtures and filter rules.

See [local setup](../START-HERE.md) for credentials and launch commands.

Windows 11 · PowerShell · `C:\Projects\aira\agent-py`

```powershell
uv run --no-sync ruff check .
uv run --no-sync pytest -q
```

The tests use synthetic data and a scripted LLM stream.
