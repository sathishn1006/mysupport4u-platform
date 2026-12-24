# MySupport4U AI Marketing Agency dashboard

This local dashboard reads the existing AI Employee configurations, employee run records, the GTM task board, and project reports. It does not replace the instruction based employee system. Its app owned task submission log lives in `data/tasks.jsonl`.

## Start on Windows

Open PowerShell at the repository root and run:

```powershell
node .\agency-workspace\marketing-agency-dashboard\server.mjs
```

Then open `http://127.0.0.1:4173`. Stop the server with Ctrl+C. Node.js 18 or newer is required. Set `AGENCY_DASHBOARD_PORT` to choose another local port. By default, the server binds only to `127.0.0.1`.

Every request, including dashboard pages and API routes, is checked by the same access guard. When `DASHBOARD_PASSWORD` is set, requests must use the existing HTTP Basic authentication mechanism. When it is not set, only loopback clients are allowed and requests from other network addresses receive HTTP 401. To expose the service on another interface, set `HOST` explicitly and configure `DASHBOARD_PASSWORD` in the server's secure environment before exposing it. The dashboard itself serves HTTP, so put a trusted TLS-terminating reverse proxy in front of it for non-loopback access. Do not put the password in source files or browser code.

## Google Sheets task logging

The server talks to the Apps Script web app. Browser code never receives the web app URL or shared secret. Set these variables in the PowerShell process that starts the server:

- `AGENCY_SHEETS_WEBAPP_URL`: deployed Apps Script `/exec` URL.
- `AGENCY_SHEETS_SHARED_SECRET`: the same long random value stored in Apps Script Script Properties as `SHARED_SECRET`.

The Apps Script also reads `SPREADSHEET_ID` and `SHEET_TAB` from Script Properties. Set them to the supplied spreadsheet ID and `Task Ledger`. The Apps Script source to paste is `apps-script/TaskLedger.gs`.

Use Integrations, then Check configuration to perform a read only validation of the endpoint, target tab, and first four headers. It does not edit the spreadsheet. AI execution can proceed when Sheets is not configured or is unavailable. When connected, the server creates or reuses a `Running` row and updates it with the final execution status. A sync error remains separate from AI execution and is retried by the server when possible. Stable UUID task IDs prevent retries from adding duplicate rows.

The four visible columns remain `Timestamp`, `Agent Name`, `Task Performed`, and `Output Status`. The Apps Script initializes and hides column E as `Internal Task ID` on the first actual task after the read only preflight succeeds. It refuses to write if the visible headers are wrong or column E contains unrelated data. Final task statuses include `Completed`, `Partially completed`, `Failed`, and `Blocked`.

## Client profiles and task review

The task form can use a saved client profile, collect one for a single task, or work from the task description alone. A generic demonstration profile is available for testing and is never selected by default. Its details are marked as unverified.

Saved profiles are stored in `data/client-profiles.json` under the dashboard data directory. When `DATA_DIR` is configured, the same directory holds profiles and the dashboard task log. The profile file is ignored by Git because it can contain client business information. Creating a client profile does not edit employee workspaces or deliverables.

Task intake first asks the Project Manager to review client context, desired outcome, essential unknowns, assumptions, and the proposed specialist or team. A task with essential unanswered questions is saved as `Awaiting clarification` and cannot start. A ready plan is shown for review. If it contains assumptions, the user must explicitly confirm them before starting. Google Sheets sync status is separate from AI execution and does not block or change a successful execution.

Task status uses one lifecycle: `Pending`, `Awaiting clarification`, `Awaiting approval`, `Running`, `Partially completed`, `Completed`, and `Failed`. Tasks that request sending, publishing, live website edits, or advertising spend wait for a named human approval. Recording approval moves the task to `Pending` and only authorizes draft preparation. It never performs the external action. Each status transition and the approver name and timestamp are stored in the task history. Older status labels remain visible as `legacyStatus` when normalized.

Approved plans retain every specialist assignment. All specialists run with the same client context and their own responsibility. My Results shows each contribution, status and error, plus a Project Manager consolidated report. If some specialists fail after others succeed, the task remains `Partially completed`; retry runs only failed specialists and then asks the Project Manager to review the retained outputs again. A task is `Completed` only after all assigned specialists and the final review succeed.

Run the mocked planning and execution scenarios from the repository root with `node --test agency-workspace/marketing-agency-dashboard/tests/task-planning.test.mjs agency-workspace/marketing-agency-dashboard/tests/task-execution.test.mjs`. These tests do not call Groq.

The current Groq task runner has no web research, employee workspace execution, account access, publishing, customer contact, or advertising spend tools. Outputs are therefore reviewable drafts and plans. The Project Manager review separates information supplied for the task, assumptions, recommendations and unknowns. An automatic final review removes unsupported budget and product claim lines, and labels supplied supporting details as unverified. It cannot independently verify broad factual accuracy without a research tool.

Each specialist response and the consolidated report are checked for unsupported sources and URLs, quantitative market or performance claims, competitor findings, customer feedback, unsupported product claims, and claims that external actions were completed. The output shows Verified facts, Information supplied by the client, Assumptions, Recommendations, Unknown information, and Work product separately. This is a conservative text review, not a substitute for independent research or human fact checking. Potential cross-specialist contradictions and specialist failures are disclosed in the consolidated report.


## Course demo: Boss Command Center

The Boss Chat module reads the current dashboard snapshot and saved Google Sheets task records. It supports factual questions about running tasks, blocked/failed work, weekly completions, sales-related task records, social-media records, and employee workspace activity. It deliberately reports unavailable structured metrics instead of estimating leads or published posts. Chat history is stored in `data/chat-history.jsonl`.

A chat request beginning with `Assign`, `Create`, or `Give` is routed through the same Project Manager planning workflow as the task form. A ready task without assumptions starts immediately; tasks needing clarification or approval remain pending for review. Reviewable outputs do not publish posts, contact leads, or spend advertising budget.

### Google Sheets full task ledger

The updated `apps-script/TaskLedger.gs` keeps the four existing visible columns and adds hidden columns E (Internal Task ID) and F (Task Snapshot). The snapshot stores assignment details, priority/deadline fields when present, employee outputs, status history, and Project Manager review data. This enables dashboard recovery and factual chat after a Render restart. Deploy this updated file to the existing Apps Script web app before expecting full snapshot recovery; the Node application cannot update a separately deployed Apps Script project automatically.

### Daily email evidence

1. In the existing Apps Script project, replace the source with the updated `apps-script/TaskLedger.gs` and deploy a new web-app version.
2. In **Project Settings → Script properties**, add `BOSS_EMAIL` with the Boss's recipient email. Optionally add `DAILY_EMAIL_HOUR` as an hour from 0 to 23 in the script's timezone (default 8).
3. In the Apps Script editor, run `installDailyEmailTrigger` once. Then run `sendDailyAgencySummary` manually once and approve the Google Sheets, Apps Script trigger, and email permissions. This both verifies delivery and authorizes the daily trigger.
4. Use **Integrations → Check configuration** in the hosted dashboard. Daily email reports are marked configured only when the endpoint confirms both recipient and trigger.
5. Keep the service and trigger active on three separate days and retain the three received messages as assignment evidence.

The daily email reads actual ledger rows and summarizes their statuses. It does not fabricate employee KPI data when no structured records exist.

### Exports and chat

- Reports includes a CSV export of the saved task register.
- Individual employee and consolidated task PDFs are generated from saved outputs.
- Boss Chat stores conversation history and grounds supported answers in task/employee records. Sales lead counts and published-post counts remain unavailable until the system has structured lead and publication records; draft generation is not treated as publication.

## Current boundaries

- The eight source kits and their routine instruction files are included under `employees/<slug>`. The dashboard uses these files to route and prepare on-demand tasks through the configured Groq model.
- The dashboard reads personal employee workspaces from their named project folders only when a valid `.installed.json` matches the employee slug. A source kit in `employees/` does not prove that a personal workspace is installed or running.
- The AI Employees' declared capability connections are configuration only until the member connects and verifies the relevant provider accounts.
- The dashboard's on-demand task history is stored separately from employee run logs and is synced to Google Sheets when the integration is connected.
- The Apps Script source is included in this repository, but its deployment and Script Properties are managed separately.
- This repository contains no Gmail daily email sender or trigger implementation. The dashboard daily email view is a preview, not proof of an automated email delivery. Verify any separate Apps Script project and its trigger in the owner's Google account.

Do not put credentials in source files or browser code.
