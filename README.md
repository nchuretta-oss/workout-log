# NickFit02

A workout-tracking app. People sign in, log workouts, and keep their history with their account. A developer account can add programs and courses. Coach-athlete linking is prepared in the data model and not built yet.

## Local development

```bash
npm install
env -u DATABASE_URL npm run dev
```

Without `DATABASE_URL`, the app stores data in local PGlite under `.pglite/`. Restart the dev server after adding a migration. Delete `.pglite/` if an old local schema is stuck.

The developer account is created or updated only when `NICKFIT_DEV_PASSWORD` is set. The published app reads that value from its app secret.

## Production

The published host sets `DATABASE_URL`. `npm run build` applies `migrations/` after the Next.js build.
