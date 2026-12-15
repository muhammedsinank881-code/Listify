# Listify API

## Local setup

1. Copy `.env.example` to `.env` and set `MONGO_URI` to a development or test database.
2. Set `JWT_SECRET` to a private development secret. In production, also configure a private `CSRF_SECRET` of at least 32 characters and the exact frontend origin in `CLIENT_URL`.
3. Install dependencies with `npm install`, then start the API with `npm run dev`.
4. The Vite client proxies `/api` to `http://localhost:5000`; run it from the project root with `npm run dev`.

The server creates the declared model indexes after connecting. Demo-account seeding is disabled by default; enable `SEED_DEMO_USER=true` only in development and set the `DEMO_USER_*` values. Do not use the example credentials or secrets outside local testing.

For production, route the frontend's same-origin `/api` path to this server with a reverse proxy so the HttpOnly session cookie and CSRF cookies remain first-party. Direct cross-origin requests require `CLIENT_URL` to exactly match the frontend origin; production auth and CSRF cookies use `Secure` and `SameSite=None`. Some browsers block third-party cookies regardless, so the same-origin proxy is the most reliable option.

## API

- `GET /api/health` — liveness check.
- `GET /api/csrf-token` — initializes CSRF cookies and returns a token for the client.
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`.
- `GET /api/tasks?date=YYYY-MM-DD` — tasks for a date; `GET /api/tasks?listId=...` filters by list. Responses use a cursor for loading additional pages.
- `GET /api/tasks/summary?date=YYYY-MM-DD` — task totals for a date.
- `GET /api/tasks/:id`, `POST /api/tasks`, `PATCH /api/tasks/:id`, `DELETE /api/tasks/:id`.
- `GET /api/lists`, `POST /api/lists`.

All task and list endpoints require an authenticated session. Unsafe requests also require the CSRF token in `x-csrf-token`.

Tasks may optionally store a reminder instant and an IANA time zone. Authenticated `GET /api/tasks/reminders?from=<ISO>&to=<ISO>` returns up to 500 incomplete reminders in the requested interval. The browser polls this endpoint and schedules Web Notifications in an installed service worker; reminders can fire while a Listify tab is backgrounded, provided Chrome remains open and notification permission is granted. Browsers do not run page timers after every Listify tab is closed; closed-browser delivery requires a separately configured Web Push subscription and server push service, which this project does not currently include.

## Data and query design

Mongoose schemas enforce field types, length/range limits, enums, and list-array constraints. Task indexes support owner/date ordering and owner/list/date ordering; list names are unique per owner. Task reads project only response fields and use lean documents. Summary and list-count endpoints use bounded aggregation pipelines with owner matching before grouping. Auth sessions have an expiry-time TTL index; MongoDB removes expired records asynchronously.

Recurring tasks are stored as one template and their matching occurrences are calculated when a date is requested. Daily tasks appear every day, weekly tasks appear on each selected weekday, and monthly tasks keep the same day-of-month while skipping months where that date does not exist. Completed occurrences are stored as exceptions; cancelled occurrences are stored as tombstones so they do not reappear. A unique series/date index keeps persisted exceptions and tombstones unambiguous.
