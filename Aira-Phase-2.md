# Aira | Phase 2 field guide

Use this as an implementation brief for the Windows checkout. The source of truth is the local code, including changes after 41d7818. This document is a design recommendation based on the local report and external references. It is not a completed audit.

## Operating rules

Use the Windows 11 checkout and follow AGENTS.md. Use local Git with the project origin. No connectors for Git, no global changes or force pushes. Keep secrets, private endpoints, uploaded data, traces and raw exceptions out of Git and public responses. Inspect the entire outgoing history and tracked files before first push. Check staged changes on later pushes. Use the existing agent-py/.venv via uv and pinned frontend Corepack setup. Run memory-intensive jobs sequentially. Do not install another UI stack, database server or browser suite. Use the installed skills where useful and inspect local skill provenance. Never index env files, private content or dependency folders.

For each pass, inspect first, fix confirmed issues in small patches with regression tests and then review the diff for scope, privacy, UX and failure handling. Save a short summary in STATUS.md. Use ordinary local commits and push passing checkpoints after authentication. If authentication fails, keep commits locally, report that clearly and continue offline. Do not deploy to the VPS, change cloud settings or incur paid usage. Keep the production live token route closed until its release checks pass.

## Pass A — Review the actual source before adding features

Start by tracing one spoken turn, one typed correction and one failed request from UI to tool and back. List real filenames, key functions and evidence. Prioritise data exposure, wrong answers and stale responses over file layout. Fix verified high-impact defects first. Do not create extra services to match this guide.

| Boundary | Responsibility | Failure to test |
|---|---|---|
| Vercel landing and walkthrough | Static content, synthetic fixtures, accessible example interactions | No session token fetch, mic prompt, audio context, agent dispatch or inference on initial visit or guided example. |
| Next.js guest session endpoint | Authenticate or authorise guest, fresh isolated room and identity, fixed agent dispatch, short-lived least-privilege token, no caching | Reject invalid origin and arbitrary room, identity, metadata, grants and deployment overrides. Production must fail closed. |
| Browser workspace | Explicit start, captions, typed input, render current state, stop and reconnect | Denied mic still permits typing. Ignore outdated events, remove duplicate subscriptions, stop tracks and playback on exit. |
| LiveKit transport | Audio, text, low-rate state and explicit requests | No full records, secrets or per-token updates in participant attributes. Handle duplicate delivery and session changes. |
| Python worker on VPS | Own validated state per room, invoke model and constrained tools, cancel obsolete work | Two simultaneous rooms never share filters or history. A slow old answer cannot overwrite a correction. |
| Domain functions | Trusted filters, grouping, dates, counts and draft rules | Preserve strict greater-than 72 hours with timezone-aware times. Reject invalid filter values. Reset only the requested filter. |
| Storage when writes exist | Persist only necessary demo actions, keyed by session, with expiry and unique operation ID | No cross-visitor reads. Retry or double-click creates one receipt. Restart behaviour documented. |

**Request path.** Explicit Start authorises a session. Spoken input travels through transcription. Typed input bypasses transcription. Both enter one turn handler. The LLM proposes a narrow action. Validate parameters and session permissions. Domain logic queries synthetic records and returns authoritative counts and a small display result. Update the workspace immediately. Generate a brief spoken summary from that same result only if audio output is enabled. Do not ask the model to recount rows.

**Corrections.** Track the active session, turn and result revision. An interruption stops playback and marks the former turn obsolete. Drop late text, audio and state results. Cancellation after a confirmed action must check the receipt before retrying. Distinguish a user's quick “mm-hmm” from “stop”. Never execute a write during speculative generation or from partial speech.

**Recovery.** Bound provider calls. Retry transient read failures at most once if the turn is still current. Never blindly retry mutations. On model failure preserve the last result, identify stale data, offer Retry and the free walkthrough. Stop repeated connection attempts on quota errors. Record timing and error codes without names, prompts, tokens, endpoint strings or candidate details. Do not place personal data in routes, query strings or analytics.

**Evidence required.** Check existing tests before adding new ones. Reproduce 6 → 4 → 3 → 4, zero results, exact 72 hours, stale response after correction, denied mic, text-only mode, repeated connects, abrupt disconnect, two sessions with different departments, malformed tool arguments and timeout. Re-run Python tests, Ruff, frontend lint, type check and build. A production 403 is expected while the release gate is closed. A passing build does not verify audible voice.

## Pass B — Ship a dedicated homepage and a guided experience

**Visual direction.** Use a warm near-white canvas, near-black ink, one deep iris accent and one distinctive sound-wave motif made of tapered vertical strokes. Keep the waveform attached to the speaker or mic. Use a locally available sans, tabular numerals, 16–18 px body text and generous line spacing. Let the product interface carry the visual interest. Avoid mock customer logos, inflated claims, auto-playing narration, noisy gradients, fake testimonials and endless grids.

### / — First visit from a cold email

1. Compact wordmark, “See how it works”, “Open workspace”. No compulsory tour, sign-in or prompt for a mic.
2. Hero headline “Ask who’s waiting. See who to follow up with.” Supporting text “Aira turns a spoken HR question into a list you can check, edit and act on.” Primary action “Try the example” starts a local, hands-on sample immediately. Secondary action “Open workspace” opens /app. Mark the experience “Sample data · No emails sent”.
3. On the right, show a real result component with the line “Who still owes feedback after three days?” and four synthetic interview rows. Tap “Engineering only” to narrow to three. Then “Group by interviewer” to show two owners. Animate only the affected rows. Offer a clear Reset and “Try your own question”. This is the walkthrough. Do not also require a video, onboarding modal or separate example page.
4. Below the fold show Hiring, Onboarding and People insights as selectable stories, each with one example, a visible outcome and a Try action if implemented. Only Hiring is required at first. Show a second story when it works. Keep the eight-capability roadmap under one optional Explore disclosure with honest status labels. No dead CTAs.
5. A compact “How it works” section shows ask → check → confirm using the same sample. Explain the data boundary. End with “Open Aira” and a small independent prototype credit. A prerecorded demo can be added later with captions and a poster frame.
6. Mobile order is headline, example, next action, secondary content. Keep important controls visible at 360 px. Keep / independent of the LiveKit client bundle and prefetch behaviour. Use a shared presentational component for live and sample results. A visible label must distinguish modes. Do not silently swap simulated answers into a live conversation.

### /app — Live workspace

- Begin with “What needs attention?” plus three working examples and a persistent composer. Text entry is visible alongside “Talk to Aira”. Only initiate live mode on explicit input or a voice click. Never auto-request mic. If live mode is unavailable, offer the sample with a clear explanation.
- Desktop shows conversation and a larger result next to it once there is data. Mobile prioritises the result with a collapsible transcript and sticky composer. Preserve filters and draft text when switching input. Keyboard focus stays on the user's current control.
- Use explicit states “Connecting”, “Listening”, “Checking feedback”, “Speaking”, “Mic off”, “Reconnecting” and “Session ended”. Use a real speaking or listening signal plus a text label. Keep mic mute, speaker mute, Stop speaking and End distinct. Provide a visible recording indicator and stop all capture when ending.
- Say “Four interviews are overdue. Three are in Engineering.” Leave names and details on screen. Ask one clarification at a time. On a misunderstood name, offer a choice. Do not repeat acknowledgements on every turn. Show immediate local feedback. Use a brief task-specific spoken update only for genuinely slow work.
- Silent mode disables audio input and output at the session level. Confirm by measurement whether provider calls actually stop. Do not rely on the speaker volume. Measure last spoken input to first audible response separately from time to tool, time to result and connection time.
- Review panel after drafting exists only after Pass C. Preview recipients, scope, copy and delivery mode. “Send to demo inbox” must be explicit. No real delivery. Any edit requires renewed approval.

### /app/automations and /app/activity

Start with a sentence editor and a short vertical preview for event, condition, action and review. Show timezone and next run only if applicable. Keep one-off exclusions separate from permanent rules. Test on sample data and show the resulting recipients. “Save draft” and “Run test” are honest choices without a scheduler. A visual node canvas can wait.

Activity is a chronological list with a concise action, timestamp, status and expandable receipt. Distinguish draft, simulated, completed and failed. Filter by current session on the server. Omit navigation to empty unfinished pages until usable.

### Component shortlist

| Need | First choice | Reason |
|---|---|---|
| Mic, transcript, controls | Existing LiveKit Agents UI primitives | Already wired to the same session. |
| Voice visual | LiveKit Bar visualizer plus custom styling | Audio-responsive, simple, no additional voice backend. ElevenLabs UI is a visual reference only. |
| Composer, examples, confirmations | Existing local components styled using Vercel AI Elements patterns | Avoid a second chat state manager. |
| Dialog, sheet, tooltip and focus | Existing Radix or shadcn primitives | Reuse keyboard and focus handling. |
| Results | Native semantic table and responsive mobile rows | A few records need no grid library. |
| Motion | CSS for hover and focus, existing Motion for changed rows | 120–180 ms controls, 180–260 ms result transitions. Respect reduced motion and interruption. |

Aim for 44 px primary touch controls, visible focus, a live region for short status updates, no per-token screen-reader announcements and a keyboard alternative for every action. Check 360, 390, 768 and 1440 px widths. Test 200% zoom. Target p75 LCP ≤2.5 s, INP ≤200 ms and CLS ≤0.1 once there is enough field data. Distinguish lab checks from field performance.

## Pass C — Make follow-up real inside the demo

Group the three Engineering interviews into two owner-specific drafts. Edit, exclude one owner, review and confirm to a synthetic inbox. Require matching authorised session, pending action ID, current revision and unexpired approval. Persist one receipt per action. Sending a reminder leaves feedback pending. Then prepare a weekday draft rule that asks if the one-time exclusion should persist. No external email, auto-hiring decision or silent scheduling. Build the onboarding scenario next.

## Spend and launch checks

Run offline UI and regression tests with fixtures. Measure one short live call only after confirming credits. Start with a 3-minute live demo cap, warn before disconnecting an idle session, initially allow one active visitor, and keep local examples available. Enforce duration and admission on the server. An expired join token alone does not end an active call. Check dashboard usage before and after. Keep real LLM usage separate from speech provider costs.

Ship the landing and sample separately from guest voice if needed. For voice require isolated visitor identity, durable abuse limits across Vercel instances, fixed dispatch, no client-selected room config, no raw secrets or PII in telemetry, a kill switch and a tested fallback. Use Vercel Web Analytics and Speed Insights once per layout. Verify the protected production endpoint, restricted guest token issuance, real phone audio, two isolated sessions and rollback before sharing publicly.

## Research links

- [LiveKit limits](https://docs.livekit.io/deploy/admin/quotas-and-limits/) · [Inference pricing](https://livekit.com/pricing/inference) · [Voice benchmarking](https://docs.livekit.io/reference/agents/benchmarking/)
- [LiveKit UI](https://docs.livekit.io/reference/components/agents-ui/) · [Text and audio](https://docs.livekit.io/agents/multimodality/text/) · [Interruptions](https://docs.livekit.io/agents/logic/turns/adaptive-interruption-handling/) · [State limits](https://docs.livekit.io/transport/data/state/participant-attributes/)
- [Linear agent engineering](https://linear.app/now/how-we-built-linear-agent) · [Linear demo workspace](https://linear.app/docs/start-guide) · [NN/g homepage research](https://www.nngroup.com/articles/homepage-design-principles/)
- [ElevenLabs UI](https://ui.elevenlabs.io/) · [AI Elements confirmation](https://elements.ai-sdk.dev/components/confirmation) · [Google voice design](https://design.google/library/speaking-the-same-language-vui) · [OpenAI voice prompting](https://developers.openai.com/api/docs/guides/voice-prompting)
- [Vercel interaction guidelines](https://vercel.com/design/guidelines) · [Core Web Vitals](https://web.dev/articles/vitals) · [W3C target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
