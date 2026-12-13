# Listify

Listify is a full-stack task management application for planning work by date, organizing tasks into lists, setting reminders, and scheduling recurring tasks.

## Features

- Register and log in with secure, HttpOnly session cookies
- Create, edit, complete, and delete tasks
- Filter tasks by date or custom list
- Organize tasks with color labels and task lists
- Schedule daily, weekly, and monthly recurring tasks
- Set reminders with browser notifications
- Search-free, paginated task loading
- Responsive dashboard with light and dark themes
- CSRF protection, request limits, secure headers, and input validation

## Tech Stack

### Client

- React 19
- Vite 8
- React Router 7
- TanStack Query 5
- Axios
- Tailwind CSS 3
- Lucide React

### Server

- Node.js
- Express 5
- MongoDB and Mongoose 9
- JWT-based authentication
- bcrypt password hashing
- CSRF double-submit protection
- Helmet and CORS

## Project Structure

```text
Listify/
├── client/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── pages/
│       ├── queries/
│       ├── routes/
│       ├── services/
│       └── utils/
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── services/
│   └── test/
└── package.json
```

## Prerequisites

- Node.js 20 or newer
- npm
- MongoDB Community Server or an accessible MongoDB deployment

## Local Setup

1. Clone the repository and enter the project directory:

   ```powershell
   git clone <repository-url>
   cd Listify
   ```

2. Install the root, client, and server dependencies:

   ```powershell
   npm install
   npm install --prefix client
   npm install --prefix server
   ```

3. Create the server environment file:

   ```powershell
   Copy-Item server\.env.example server\.env
   ```

4. Start MongoDB. The example configuration expects MongoDB at:

   ```text
   mongodb://127.0.0.1:27017/listify
   ```

5. Update `server/.env` for your local environment. The development defaults are:

   ```dotenv
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/listify
   JWT_SECRET=development-only-change-before-production
   CSRF_SECRET=development-csrf-only-change-before-production
   CLIENT_URL=http://localhost:5173
   NODE_ENV=development
   SEED_DEMO_USER=false
   ```

   Use private, random values for `JWT_SECRET` and `CSRF_SECRET`. Demo-user seeding is disabled by default and is only allowed in development.

6. Start the client and server together:

   ```powershell
   npm run dev
   ```

7. Open `http://localhost:5173`.

The Vite development server proxies `/api` requests to `http://localhost:5000`.

## Available Commands

Run commands from the project root.

| Command | Description |
| --- | --- |
| `npm run dev` | Start the client and API with concurrent watch processes |
| `npm run dev:client` | Start only the Vite client |
| `npm run dev:server` | Start only the API in watch mode |
| `npm start` | Start the API in production mode |

From `client/`:

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite |
| `npm run build` | Create a production build in `client/dist` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run Oxlint |

From `server/`:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the API with Node watch mode |
| `npm start` | Start the API |
| `npm test` | Run the Node test suite |

## API Overview

All task and list operations require authentication. State-changing requests require the CSRF token returned by `/api/csrf-token`.

| Endpoint | Purpose |
| --- | --- |
| `GET /api/health` | API liveness check |
| `GET /api/csrf-token` | Initialize CSRF cookies and return a token |
| `POST /api/auth/register` | Register a user |
| `POST /api/auth/login` | Log in |
| `GET /api/auth/me` | Get the current user |
| `POST /api/auth/logout` | End the session |
| `GET /api/tasks` | Fetch tasks, optionally by date or list |
| `GET /api/tasks/summary` | Fetch task totals for a date |
| `GET /api/tasks/reminders` | Fetch reminders in an interval |
| `GET /api/tasks/:id` | Fetch a task |
| `POST /api/tasks` | Create a task |
| `PATCH /api/tasks/:id` | Update a task |
| `DELETE /api/tasks/:id` | Delete a task |
| `GET /api/lists` | Fetch task lists |
| `POST /api/lists` | Create a task list |

Task reads support cursor-based pagination. Completed recurring tasks create their next occurrence according to its daily, weekly, or monthly schedule.

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `5000` | API listen port |
| `MONGO_URI` | Yes | None | MongoDB connection string |
| `JWT_SECRET` | Yes | None | Secret used to sign authentication tokens |
| `CSRF_SECRET` | Production only | None | CSRF secret with at least 32 characters |
| `CLIENT_URL` | Production only | None | Exact allowed frontend origin |
| `NODE_ENV` | No | `development` | Runtime environment |
| `SEED_DEMO_USER` | No | `false` | Seed a demo account in development |
| `DEMO_USER_NAME` | No | `Listify Demo` | Demo account display name |
| `DEMO_USER_EMAIL` | No | `demo@listify.local` | Demo account email |
| `DEMO_USER_PASSWORD` | No | Example value in `.env.example` | Demo account password |

The client reads `VITE_API_URL` as its API base URL. `/api` uses the Vite development proxy locally. For the deployed frontend, configure Vercel's `VITE_API_URL` build environment variable as `https://listify-api-6fc1.onrender.com/api`; configure the backend's `CLIENT_URL` as the exact frontend origin.

## Reminders

Tasks can store both a reminder instant and an IANA time zone. The browser polls reminder endpoints and uses notification APIs to surface upcoming tasks. Notification delivery while the app is open or in the background depends on browser notification support and permission.

Browsers do not guarantee notification delivery after every Listify tab is closed. Closed-browser push delivery requires a separate Web Push service and subscription infrastructure that is not included in this project.

## Production Notes

- Set strong values for `JWT_SECRET` and `CSRF_SECRET`.
- Set `NODE_ENV=production`.
- Set `CLIENT_URL` to the exact frontend origin.
- Use HTTPS and route `/api` through the same origin as the frontend.
- Direct cross-origin requests use `Secure; SameSite=None` auth and CSRF cookies. Some browsers block third-party cookies regardless, so a same-origin `/api` proxy is the most reliable deployment.
- Keep MongoDB credentials private and restrict database network access.
- Do not use the example demo credentials or development secrets outside local testing.
- Build the client with `npm run build --prefix client` and serve `client/dist` from a static host or reverse proxy.
- Run the API with `npm start`.

## Testing

Run the server tests:

```powershell
npm test --prefix server
```

The tests cover recurrence behavior, reminder filtering, and authentication cookie handling.
