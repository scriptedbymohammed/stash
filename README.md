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

## Included

- Project dashboard with progress, task counts, and project colors
- Project task list and board views, filters, sorting, quick-add, checklists, due dates, priorities, and tags
- Project and standalone code snippets with syntax highlighting, copy action, explanations, tags, and source URLs
- Global searchable notes library with project, language, and tag filters
- Libraries and reference catalog for tracking packages, versions, links, notes, and project associations; one resource can be reused across multiple projects
- Light/dark theme toggle (system preference by default)
- Responsive desktop sidebar and mobile navigation
