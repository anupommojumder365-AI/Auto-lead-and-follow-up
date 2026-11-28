# Advance B2B Lead and Follow-up System

A custom, single-owner operations dashboard for an n8n lead-automation system. The interface uses olive green, ivory, copper, DM Sans and Instrument Serif. Responsive layouts cover desktop and mobile widths.

## Connected workflows

- Lead automation workflow, configured with `N8N_MAIN_WORKFLOW_ID`
- Global error handler, configured with `N8N_ERROR_WORKFLOW_ID`
- n8n instance, configured with `N8N_BASE_URL`

These workflows were published in n8n before this dashboard was packaged.

## Features

- Password-protected workspace with signed, HttpOnly, eight-hour sessions
- Workflow and global-handler publish/pause controls with confirmation
- Recent execution journal and lead qualification register
- Lead search, tier filters, detail panel and live intake form
- Local and global incident details with execution links
- Sales recipient, Slack channel, Calendly URL and daily-report-hour settings
- Independent global email, Slack and Sheet notification switches and recipient settings
- Loading, empty, stale-data and error feedback
- Links to the full lead and error audit sheets

The register reads the latest 30 executions per workflow and details for the newest 20 combined. Counts describe this sample. Full historical logs are available through the audit-sheet links. Detailed node editing, credential management and execution replay open the n8n editor.

## Local setup

Use Node.js 22 or newer.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Set these server environment variables.

| Variable | Value |
| --- | --- |
| `N8N_BASE_URL` | Your n8n instance base URL |
| `N8N_API_KEY` | An n8n public API key with workflow read/update/activate/deactivate and execution read access |
| `N8N_MAIN_WORKFLOW_ID` | Lead-automation workflow ID |
| `N8N_ERROR_WORKFLOW_ID` | Global error-handler workflow ID |
| `LEAD_AUDIT_SHEET_URL` | Full lead-audit sheet URL |
| `ERROR_AUDIT_SHEET_URL` | Full error-audit sheet URL |
| `DASHBOARD_PASSWORD` | A strong private password of at least 16 characters |
| `SESSION_SECRET` | At least 32 random characters used to sign login sessions |

Create the API key in the n8n instance's API settings. Keep it in the server environment. Generate a random session secret locally with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

## Vercel deployment

1. Extract this source and commit it to your own repository.
2. Import the repository into Vercel and select the Next.js framework preset.
3. Add the four variables above to the desired deployment environments.
4. Deploy with the included `npm run build` command.
5. Sign in and refresh. Verify live workflow state before using a control.

The app uses the Node.js runtime and requires server-side hosting. It uses Vercel's standard Next.js detection. Global error handling continues to run in n8n independently of the dashboard.

## Operational behavior

A lead submission calls the published `b2b-lead-intake` webhook. Successful acceptance can trigger customer emails and CRM writes. The form asks for confirmation. If the request times out, inspect executions before submitting again.

Saving preferences briefly deactivates an active workflow, writes its updated configuration and activates it again. If an upstream call fails, the dashboard reports an uncertain or paused state and requests a refresh. Avoid concurrent settings edits in n8n and this dashboard.

Changing the sales recipient affects the main workflow's sales, local error and daily-report emails. Global error notification recipients are configured separately.

The dashboard uses the existing workflow's authentication and business rules. The current intake webhook accepts unauthenticated requests at its n8n URL. The dashboard login protects dashboard controls, while direct webhook access follows the webhook's own configuration.

## Verification

The production build and TypeScript compilation passed. Thirteen HTTP smoke checks passed against a local mock n8n API, using the actual workflow shapes. They covered authentication, origin rejection, signed cookies, workflow targeting, pause-state confirmation, settings round-trip, alert preferences, lead validation and submission, server credential isolation, and logout.

Dashboard requests against the live public n8n API require `N8N_API_KEY`. Keep all environment values outside source control. Browser visual and interactive QA was unavailable in the original build environment.

Earlier workflow tests independently verified live Gmail sends, Slack posts, HubSpot records and both Google audit sheets. Those workflow tests do not verify this dashboard's public API connection.
