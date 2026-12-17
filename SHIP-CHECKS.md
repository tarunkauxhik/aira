# Release checklist | Public demo with synthetic data

Run checks at each milestone, then on a staging hostname before public release. Record command, commit, result and any untested dependency in STATUS.md. Do not claim untested checks passed.

## Automated gates

Windows PowerShell at C:\Projects\aira. Run from the project root after dependencies are installed. Add Playwright as a frontend dev dependency, install the browsers and create tests before the final two commands. Mock external speech and model calls in repeatable tests. Keep credentialed tests separate from offline tests.

```powershell
uv --directory agent-py run --no-sync ruff check .
uv --directory agent-py run --no-sync pytest -q tests/test_tools.py
uv --directory agent-py run --no-sync pytest -q
corepack.cmd pnpm --dir frontend lint
corepack.cmd pnpm --dir frontend exec tsc --noEmit
corepack.cmd pnpm --dir frontend exec next build --webpack
corepack.cmd pnpm --dir frontend exec playwright install chromium webkit
corepack.cmd pnpm --dir frontend exec playwright test
```

- [ ] Freeze IST clock. Test over 72 hours, exactly 72, completed, cancelled, Friday rollover, a month boundary and missing owners.
- [ ] Verify six pending, four overdue, three Engineering, two recipients, then one recipient. Exclude unrelated candidates. Fresh feedback updates results.
- [ ] Typed and spoken turns share context. Reject unknown tool arguments. Imported text cannot issue commands. No hallucinated figures or action success.
- [ ] Editing a draft invalidates the earlier confirmation. Replayed approval and reconnect do not send twice. Only the demo inbox receives messages.
- [ ] Load sample spreadsheet, reimport, preview a bad row, reject duplicate IDs and test a reset. Three Monday joiners become two ready after laptop receipt. No arbitrary public documents.
- [ ] Browser tests cover guided tour, silent mode, denied mic, voice interruption with fixtures, keyboard navigation, mobile viewport, reduced motion, no console errors, stale state, provider timeout and two isolated sessions.
- [ ] Verify token endpoint rejects arbitrary rooms, impersonation, expired sessions and excess requests. Verify no secrets in JS bundles, repository, screenshots, logs or errors.

## Live checks

Perform at least ten real voice turns with each shortlisted speech configuration. Measure time from speech end to first audible response, transcription accuracy for names, successful task completion, interruptions and recovery. Aim for median below 1.5 seconds and investigate pauses above 3 seconds. Do not trade correct actions for speed. Check English, Indian names and a Hinglish correction before promising multilingual support. Test phone and laptop, headset and speakers, incognito and a weak connection. Use a physical device for microphone testing. Keep a captioned backup recording. The sample walkthrough must work even when inference credits are exhausted.

## Vercel frontend and Oracle VPS worker

- Browser · Vercel dashboard. After local tests, personal Git push and authorisation, import the repo with Root Directory frontend, Next.js defaults and an available vercel.app domain. No Vercel CLI. Keep inference keys off Vercel. Set server-only LiveKit URL, key and secret, AGENT_NAME=agent-py and AGENT_DEPLOYMENT empty for the standard worker. Check the deployment default explicitly if the dashboard omits empty variables. Do not grant preview deployments production secrets.
- Windows Codex · frontend. Add @vercel/analytics and @vercel/speed-insights locally during UI work only. Render Analytics from @vercel/analytics/next and SpeedInsights from @vercel/speed-insights/next once in app/layout.tsx. Enable both in the Vercel dashboard after checking plan limits. Verify on production. No HR details in URLs, page titles, custom events or query strings.
- Before any public deployment replace frontend/app/api/token/route.ts development guard with server-controlled guest access, fixed dispatch, random room and identity, signed short sessions, durable rate limiting and a cost cap. Reject arbitrary room configuration. Never simply remove the guard. Disable live mode if protection is unavailable. Keep the sample tour usable.
- VPS · Ubuntu ARM64, proposed isolated folder ~/apps/aira. First run read-only checks on architecture, memory, disk and current services. No frontend, inbound worker port or new public hostname needed for LiveKit-only transport. Use a separate Linux agent-py/.venv managed by uv, pinned Python 3.12 and a supervised worker with its own private credentials, writable SQLite location and restricted logs. No Windows binaries or copied venv. Never expose worker health or secrets publicly. Begin with zero idle workers, one admitted call and limited duration. Measure the actual load. If the frontend later needs a direct backend API, plan authentication and secure routing separately.
- Stop laptop worker before switching the project to VPS. Check production dispatch, guest isolation, interruption, real keyboard-only access, resets and fallback on an external phone. Keep the previous Vercel release and matching worker revision for rollback. On failure disable new sessions and restore that pair. Use only synthetic data throughout this public demo.
