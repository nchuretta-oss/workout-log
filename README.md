# Workout Log

A public workout-tracking app. Visitors can log a workout, review past sessions, and edit or delete them. Workouts stay with the same browser through an anonymous visitor cookie and a Postgres database. There is no login.

This first version is the core log only. The data model already separates visitors, workouts, exercises, and sets so later work can add accounts, charts, plans, and device sync.

## Local development

```bash
npm install
env -u DATABASE_URL npm run dev
```

Without `DATABASE_URL`, the app stores data in local PGlite under `.pglite/`.

## Production

The published host sets `DATABASE_URL`. `npm run build` applies `migrations/` after the Next.js build.
