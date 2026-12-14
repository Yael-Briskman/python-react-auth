# Technical Decisions

Decisions inferred from the code and commit history. When a reason is not stated in a code comment or commit message, it is marked *(inferred)*.

## Repository structure
- **Monorepo with `server/` and `client/` folders.** The assignment asked for one repository with separate client and server folders (`prompts.txt`).
- **The server is a few flat modules** (`main.py`, `models.py`, `schemas.py`, `security.py`, `database.py`) and every route is in `main.py`. *(inferred)* The project is small, so routers or packages would add structure without much benefit.

## Database
- **PostgreSQL via SQLAlchemy 2.x, using the `psycopg` (v3) driver.** `DATABASE_URL` uses the `postgresql+psycopg://` scheme. `requirements.txt` also lists `psycopg2-binary`, which the configured URL does not use.
- **Alembic handles schema changes.** `alembic/env.py` reads `DATABASE_URL` from `.env` and imports `models` so autogenerate can see every table. `create_db.py` (`Base.metadata.create_all`) is still in the repo as a simpler alternative.
- **Roles, task status and priority are plain `String` columns**, not DB enums. Allowed values are enforced only at the API level through Pydantic `Literal` types in `schemas.py`.
- **Soft "active" flag** (`users.is_active`). Inactive users are rejected in `get_current_user` and at `/refresh`.

## Authentication
- **JWT with PyJWT and bcrypt hashing.** `/login` uses FastAPI's `OAuth2PasswordRequestForm`, so the Swagger "Authorize" button works.
- **Access and refresh tokens** (commit `0ae9497`):
  - Access tokens are short-lived (15 min by default). Refresh tokens last 7 days.
  - Each token has a `type` claim, so a refresh token cannot be used as an access token.
  - `/refresh` returns a new pair of tokens each time it is called (rotation) and reads the role from the DB again, so a role change takes effect at the next refresh.
  - Refresh tokens carry a random `jti` (commit `bd9e8da`), so each refresh returns a different token even when two are issued in the same second.
- **The role is included in the access token** (`sub`, `name`, `role`). The client reads it to decide which buttons to show without another request (README, `security.py` docstring).
- **Authorization is done inline in each route** by checking `current_user.role`:
  - `admin` has full access.
  - `secretary` can only read.
  - `user` can only access their own rows.
- **`/register` always assigns `role="user"`.** *(inferred)* This prevents people from choosing a higher role when they sign up.

## Client
- **React + Vite + React Router + Axios** (commit `0aa6641`). The UI is RTL and in Hebrew (`<html lang="he" dir="rtl">`).
- **Every request goes through one Axios instance** (`api/axiosClient.js`):
  - Interceptors attach the JWT to each request.
  - When a request returns 401, the client sends a single shared `/refresh` request, even if several requests failed at once, and retries each failed request once.
  - A 401 that cannot be fixed by refreshing sends the user to `/401`. A 403 sends them to `/403`.
- **Tokens are stored in `localStorage`**, along with the last-activity time used by the 15-minute idle logout. This way all open tabs share the same login and the same idle timer (code comments in `tokenStorage.js` and `useIdleLogout.js`).
- **Client-side permissions** (`auth/permissions.js`) copy the server's rules. They only hide UI elements; the server still enforces every rule (comment in `permissions.js`).
- **CORS origins are set in configuration** through `CLIENT_ORIGINS` (commit `5fd1fff`), because the client (`:5173`) and the API (`:8000`) run on different origins.
