# Stash — Personal project manager

A responsive Next.js App Router app for organizing projects, tasks, code snippets, and learning notes. Everything is stored locally in the current browser.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Storage

All data persistence is isolated in `lib/storage.ts`. Replace `loadAppData` and `saveAppData` with database-backed functions (such as Supabase or Prisma) while keeping the UI and data types unchanged. Stash retains the `orbit-project-manager:v1` localStorage key so existing browser data remains available after the rebrand. It also continues to import existing Orbit JSON backups.

## Import a project from Markdown

The dashboard's **Import Markdown** action sends an uploaded `.md` or `.markdown` brief to a server-side OpenAI-compatible chat-completions API. The AI response is validated, reviewed and editable before the user confirms; confirmation appends the project, tasks, snippets and resources to this browser's local data. The review shows exact Markdown excerpts and line numbers when task titles match the uploaded brief. It warns about an existing project with the same normalized name, and the most recent import can be undone from the app shell. Projects also support optional GitHub repository and live demo links; imported Markdown can provide them, or add/edit them in the project form. A generic starter is available at `/project-import-template.md`.

Protect this personal site through Vercel. In **Project → Settings → Deployment Protection**, choose **All Deployments** and enable **Vercel Authentication** for Production (and Preview if you use it). All Deployments protects the production domain as well as generated Vercel deployment URLs; Standard Protection does not protect the production domain. Only your Vercel account with access to this project should be authorized. Do not create public deployment exceptions or shareable links.

Copy `.env.example` to `.env.local` if you do not already have a local env file, then set:

- `AI_BASE_URL`: the provider's API base URL, including its version path if required (for example, ending in `/v1`; Stash appends `/chat/completions`).
- `AI_API_KEY`: the provider key. Keep it server-side; do not use a `NEXT_PUBLIC_` prefix.
- `AI_MODEL`: the model name accepted by that endpoint (the example uses `gpt-oss-20b`). For quicker imports, select a low-latency model your provider supports with JSON Schema structured output, then update this variable in Vercel and redeploy.
- `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`: credentials for a server-side Upstash Redis database. Stash uses a shared sliding-window limit of five AI import requests per client IP per minute using Vercel's `x-forwarded-for` header. The IP is HMAC-hashed with the server-side Redis token before storage; import fails closed if Redis is missing or unavailable.

Keep every credential in server-only environment variables; never add secrets to `.env.example`, source control, or `NEXT_PUBLIC_` variables. The app does not collect an access password or issue its own authentication cookie; Vercel manages sign-in and access to the deployment. Remove the obsolete `CLOUDFLARE_ACCESS_TEAM_DOMAIN`, `CLOUDFLARE_ACCESS_AUD`, and `AI_IMPORT_ACCESS_TOKEN` variables from Vercel's environment settings; the app no longer reads them. Do not use a Vercel automation-bypass secret for normal browsing: it bypasses Vercel Authentication. Local development is not protected by Vercel Deployment Protection, so do not expose the dev server publicly. Review the AI provider's data policy before importing sensitive content, and configure provider-side usage limits as an additional cost safeguard.

Import validation and mocked provider tests run with `npm test`. Imported data and its last-import undo receipt are stored in the current browser's localStorage; they are not shared across browsers or users.

## Included

- Project dashboard with progress, task counts, and project colors
- Markdown project import with AI extraction, review, editing, and confirmation
- Project task list and board views, filters, sorting, quick-add, checklists, due dates, priorities, and tags
- Project and standalone code snippets with syntax highlighting, copy action, explanations, tags, and source URLs
- Global searchable notes library with project, language, and tag filters
- Libraries and reference catalog for tracking packages, versions, links, notes, and project associations; one resource can be reused across multiple projects
- Light/dark theme toggle (system preference by default)
- Responsive desktop sidebar and mobile navigation
