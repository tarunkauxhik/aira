# Aira worker rules

- Follow the root AGENTS.md and START-HERE.md for setup. Use uv-managed Python 3.12 in this project's `.venv`.
- Keep `src/agent.py` as the worker entry point and `agent-py` as the LiveKit dispatch name.
- Keep the OpenAI-compatible endpoint configuration in server-only environment variables. Never log or show credentials, endpoint details, transcripts, or raw provider errors.
- Keep feedback data synthetic. Validate every tool argument and keep filters isolated to each session. Update focused tests before changing tool behavior.
- Use mocked providers in automated tests. Start a credentialed worker only when a live test is authorised.
- Check the [LiveKit Agents documentation](https://docs.livekit.io/agents/) before changing SDK integration.
