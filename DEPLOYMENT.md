# MySupport4U separate deployment

This package is prepared for a new, independent GitHub repository and a new Render web service. It must not be pushed to or connected to the existing `mysupport4u-ai-marketing-agency` repository or its current Render service.

## Runtime

- Node.js 18 or newer.
- Build command: `npm install`
- Start command: `HOST=0.0.0.0 node agency-workspace/marketing-agency-dashboard/server.mjs`
- Suggested Render region: Frankfurt.
- Suggested service name: `mysupport4u-platform`.
- Public URL will be `https://mysupport4u-platform.onrender.com` if that Render service name is available.

## Required Render environment variables

Set these in the new Render service's Environment page. Never commit real values to GitHub.

- `HOST` = `0.0.0.0`
- `DASHBOARD_PASSWORD` = a long, unique password. The dashboard rejects non-local requests when this is missing.
- `GROQ_API_KEY` = your provider key, required for live AI execution. Without it, the dashboard can load but AI task execution is unavailable.
- `GROQ_MODEL` = `openai/gpt-oss-120b` (or a model supported by your provider account).
- `AGENCY_SHEETS_WEBAPP_URL` and `AGENCY_SHEETS_SHARED_SECRET` are optional and only needed if the Google Sheets integration is configured.

Do not add `.env` to the repository. Use Render's Environment page for secrets.

## Storage warning

The app writes task history and client profiles under `DATA_DIR` (default: the dashboard `data` directory). Render's local filesystem is ephemeral across deploys unless a persistent disk is attached. This deployment package does not configure a paid persistent disk. Treat the first online deployment as a live preview until persistent storage or an external ledger is configured.

## Security and scope

- HTTP Basic authentication is enforced by `DASHBOARD_PASSWORD`.
- No real API keys, task history, client profiles, employee run logs, or personal workspace deliverables are included in this package.
- The eight source employee roles remain available; personal employee workspaces are intentionally not copied. The dashboard will show them as setup pending until separately installed.
- Google Sheets and email are not represented as connected. Configure and verify them separately.
- Do not use the dashboard to publish, send customer messages, change live websites, or spend advertising budget without explicit human approval.

## Verification

Run the dashboard tests from the repository root:

```bash
node --test agency-workspace/marketing-agency-dashboard/tests/*.test.mjs
```

The uploaded source currently has two failing social-calendar completeness tests. Do not describe the test suite as fully passing until those are corrected and the tests are rerun.
