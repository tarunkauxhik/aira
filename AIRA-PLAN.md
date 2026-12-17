# Aira | What HR needs to finish today

A busy HR operations partner wants to find who needs attention, understand why, prepare a response and avoid chasing the same work tomorrow. Design for one HR persona, an Indian office, Asia/Kolkata time and synthetic data. This is an independent demo. No claims about the company's actual systems.

## Future product routes

| Route | Purpose |
|---|---|
| / | Dedicated premium marketing landing page |
| /app | Interactive voice and text workspace |
| /app/automations | Workflow management |
| /app/activity | Action history |

The landing page will include interactive examples, a voice visualisation, a guided walkthrough, professional animations, and clear calls to action. Show eight capabilities with honest availability labels. Cover the morning brief, hiring feedback, onboarding readiness, people lookup, leave coverage, learning completion, people trends, and policy help. Build the landing page in a later milestone. Keep the current demo entry point during Phase 1.5.

## Milestone 1 • A working conversation

Keep the LiveKit agent, room, interruption handling, transcript and microphone controls. Use the OpenAI-compatible LLM adapter with the server variables in START-HERE. Test streamed tool calling and follow-up turns offline. Keep the existing speech providers.

Start with one read-only tool, list_pending_feedback. Keep session-specific synthetic records in Python. Let the model identify intent and parameters. Code performs filters, counts and permission checks. Never execute generated code or arbitrary SQL. If tool calls fail, test a constrained JSON intent with strict validation for read-only requests. Fail clearly on unknown actions.

Use a small versioned view descriptor for feedback results. Avoid sending entire files or private records through room attributes. Reuse the session for typing and speaking. Keep keyboard-only start independent of microphone permission and keep a deterministic walkthrough independent of a live connection.

Pass when a spoken query returns four overdue items, a typed follow-up narrows to three, and a correction restores the original result. Changing a filter updates the existing workspace.

## Milestone 2 • From interview to follow-up

Freeze a reproducible session clock in tests. Seed six interviews awaiting feedback including four older than 72 hours, three of those in Engineering. Two Engineering interviewers own the three items, split two and one. Include one recently completed scorecard outside the six. Add exact-boundary and cancelled fixtures. Group by stable interviewer ID. Do not send candidates internal feedback reminders.

1. “Who still owes interview feedback after three days?” Show four, including interview date, role, owner and age.
2. “Only engineering.” Show three. “Draft a friendly reminder for each interviewer.” Show two grouped, editable drafts.
3. “Skip the person with only one interview today.” Show one draft, two feedback items. An edit invalidates approval.
4. “Send to demo inbox” opens a final review showing recipients, scope and message. Confirm once. Save a receipt in session history. Never mark feedback complete merely because a reminder was sent.
5. “Do this weekdays at ten.” Ask AM/PM if unclear, whether the one-off exclusion persists and whether to keep the department filter. Show next run in IST. Set a review step. Save and test the rule against tomorrow's sample data. Clearly say “Saved for testing” until a scheduler exists.
6. Simulate one feedback submission, rerun the preview and show that person's completed interview disappears. Do not duplicate sends on double-click, replay or reconnect.

Use a LiveKit RPC for pending action approval. Validate session, recipient set, revision, expiry and unique action ID server-side. Never end the call after approval. Use isolated in-memory state for the first run. Add SQLite for rules, actions and receipts only if persistence is required, with session identity, expiry, cleanup and unique idempotency constraints.

## Milestone 3 • Monday readiness and source data

Make a second end-to-end workflow with different owners. “Is everyone ready for Monday?” Show three joiners, one ready, one missing documentation and one without equipment. Each row has a blocker, owner, due date, next step and source. Draft different follow-ups for the joiner and IT. “The laptop has arrived” asks which person if ambiguous. After confirmation, update the demo record, leave the other issue open and recalculate readiness. Group emails without disclosing another employee’s information.

Use the supplied fictional CSV template. In the public demo prefer “Load sample spreadsheet” with preview, column mapping, row errors and explicit import. Optional private local mode accepts a small CSV with the same schema. For the built-in example replace the template dates with next Monday at seed time. Preserve ISO dates on file import. Reject missing IDs, conflicting duplicates, unknown statuses, invalid dates and oversized files. Show added, updated, unchanged and rejected counts. Never silently overwrite. Do not send whole files to the LLM. No uploads of identity documents, payslips or real CVs on the public link.

| Day-to-day task | Source | Result | Timing |
|---|---|---|---|
| Morning brief | Interviews, onboarding tasks, reminders | Three priorities with source rows | First release |
| Hiring follow-up | ATS export or sample interview rows | Owner-grouped drafts and receipts | First release |
| Onboarding | HR roster and checklist | Missing items, owner, due date | First release |
| People lookup | Employee roster | Team, manager, work location | Reuse list after core |
| Leave coverage | Approved absence dates | Available team count without personal reasons | Reuse list |
| Learning | LMS course completion export | Incomplete training grouped by manager | Reuse list |
| People trends | Dated hires and departures | Period, comparison, numbers and chart | Add when history exists |
| Policy help | Approved handbook with version and effective date | Source section, quotation and unresolved case | Stretch |
| Exit checklist | Offboarding event and asset records | Assigned tasks for review | Roadmap |
| Payroll, access removal and employment decisions | Restricted systems | Human-owned actions outside demo | Roadmap |

For policy help start with two short fictional policies as versioned text. Respond only from retrieved passages and link the exact section. If unknown, offer a case draft. A future private admin uploads approved PDFs once, checks extracted text, assigns audience and effective date and publishes a version. Employee documents go to a secure HR system. Aira needs status and owner only. Later connectors refresh HRIS, ATS and LMS data. Show last sync time and flag stale data before any action.

## Milestone 4 • Design and delivery

One opening screen. Use the real counts from the demo dataset. Suggested copy “Four interviews need feedback. Two Monday joiners need help.” Three interactive examples, visible typing, prominent voice and an optional captioned 45-second tour. No forced tutorial. “Explore” shows only supported tasks. Distinguish previews. Keep History and Saved rules accessible without a landing-page detour.

The workspace should use one active result at a time. Reuse list, summary, draft and rule cards. Show what changed after corrections. Short spoken summaries and full visual evidence. Avoid auto-reading sensitive details. Offer “Stop speaking”, mute, keyboard, undo draft edit and reset. Keep the mic visibly active only while capturing. Use focus-visible controls, accessible status labels, no hover-only actions, tap-friendly targets and reduced motion. Try 150 ms controls, 220 ms card changes and 300 ms workspace transitions, interruptible at all times. Desktop uses a conversation column and result panel. Mobile shows results above a sticky composer with an expandable transcript. Reuse existing design skills and components.

[Greenhouse reminders](https://support.greenhouse.io/hc/en-us/articles/360047691292-Configure-a-scorecard-reminder-notification) · [SAP onboarding](https://help.sap.com/docs/successfactors-onboarding/manage-onboarding-initiated-from-recruiting-test-script/complete-onboarding-tasks-for-new-hire) · [Zoho imports](https://help.zoho.com/portal/en/kb/people/administrator-guide/settings/manage-accounts/articles/manage-accounts-zoho-people) · [Workday service delivery](https://www.workday.com/en-in/products/human-capital-management/hr-service-delivery.html) · [Interaction design](https://vercel.com/design/guidelines)
