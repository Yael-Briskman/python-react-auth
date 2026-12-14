# Changelog

Based on `git log` and `server/alembic/versions/`. Dates are commit dates, except for the migration, which uses its Alembic `Create Date`.

## 2026-12-08: Client added and connected to the server

### Docs
- `93b791a` README explaining setup, the client–server auth flow, where each assignment requirement is implemented, and the permissions table. Also added `prompts.txt`.

### Client
- `0e4d5a6` 404, 401 and 403 pages. Defined the app's routes, including a role-restricted `/users` route.
- `a828358` Pages:
  - login and register,
  - task list and task details,
  - projects and users.
  Buttons are shown according to the user's permissions. Also added `TaskForm`, `Layout` (with the logout button), `IdleWarning` and the Hebrew labels.
- `6e6c43d` `AuthContext`, role-based permissions read from the JWT, `ProtectedRoute`, and automatic logout after 15 minutes of inactivity.
- `49963f8` API layer:
  - an Axios client that adds the JWT header to each request,
  - automatic refresh after a 401,
  - redirects to the 401 and 403 pages,
  - `services.js` and `tokenStorage.js`.
- `0aa6641` React + Vite scaffold (RTL, Hebrew, base styles) and `.env.example`.

### Server
- `bd9e8da` Refresh tokens get a unique `jti`, so rotation always returns a new token.
- `5fd1fff`
  - CORS enabled for the React client, with origins set through `CLIENT_ORIGINS`.
  - `server/.env.example` added.
  - `requirements.txt` converted from UTF-16 to UTF-8.
- `0ae9497`
  - `/login` now returns an `access_token` and a `refresh_token`.
  - New endpoints: `POST /refresh` (token rotation; reads the role from the DB again) and `GET /me`.
  - The access token now includes `name`, `role` and `type`.
  - The default access-token lifetime changed from 30 to 15 minutes.

## 2026-12-08: Initial commit
- `76fd22e` Existing FastAPI task-manager server added under `server/`:
  - models, schemas, JWT auth with roles,
  - CRUD for users, projects, tasks and comments,
  - Alembic setup.

## Database schema

| Revision | Date | Change |
|----------|------|--------|
| `e64bedea8d8d` "initial tables" | 2026-11-30 | Created tables `users`, `projects`, `tasks` and `comments`, with primary keys, foreign keys (`tasks` → `users`/`projects`, `comments` → `tasks`/`users`), a unique index on `users.email`, and `server_default`s for `created_at`, `users.role` (`'user'`) and `users.is_active` (`true`). |

No schema changes have been made since the initial migration: the later commits changed only the auth logic and the client.
