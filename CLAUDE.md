# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Task manager monorepo (a course assignment): `server/` is a FastAPI + SQLAlchemy + PostgreSQL + Alembic API with JWT auth; `client/` is a React 19 + Vite + React Router + Axios SPA. UI strings, API error `detail` messages, code comments and docs are in Hebrew. The client is RTL. Keep new user-facing text in Hebrew to match.

`prompts.txt` (the prompts used to build the client) and organized commits are part of the assignment deliverable. Existing commit messages use a `server: …` / `client: …` / `docs: …` prefix.

## Commands

Server (run from `server/`, Windows venv):
```bash
python -m venv .venv && .venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env               # set DATABASE_URL (postgresql+psycopg://...) and SECRET_KEY
alembic upgrade head                 # apply migrations
alembic revision --autogenerate -m "msg"   # after changing models.py
python -m uvicorn main:app --reload  # http://127.0.0.1:8000, Swagger at /docs
```

Client (run from `client/`):
```bash
npm install
copy .env.example .env   # VITE_API_URL, VITE_IDLE_TIMEOUT_MINUTES
npm run dev              # http://localhost:5173
npm run build
```

There is no test suite and no linter configured for either side. `server/test_main.http` is stale scaffold (hits `/` and `/hello`, which don't exist). Verify server changes via Swagger at `/docs`.

## Architecture

### Server (flat modules, all imported by bare name, so run from `server/`)
- `database.py`: engine, `SessionLocal`, `Base`, `get_db` dependency. Loads `.env` via dotenv.
- `models.py`: `User`, `Project`, `Task`, `Comment`. `User.role` is a string: `admin` / `secretary` / `user`. Task `status` is `todo|in_progress|done`, `priority` is `low|medium|high`.
- `schemas.py`: Pydantic request/response models.
- `security.py`: bcrypt hashing, JWT creation and validation, `get_current_user` dependency.
- `main.py`: every route in one file. Authorization is done **inline in each route** by checking `current_user.role` (no decorators or dependencies per role). 403 is returned for forbidden actions, 404 for missing rows.
- Schema changes go through Alembic (`alembic/env.py` reads `DATABASE_URL` and imports `models` for autogenerate). `create_db.py` is a legacy `create_all` shortcut.

Role rules enforced in `main.py`: admin = everything; secretary = read-only on everything (every write raises 403); user = only rows where `user_id == current_user.id`, and projects only where they have a task. `/register` always creates `role="user"`; other roles must be set directly in the DB.

### Auth flow (spans both sides)
- `/login` takes **form-urlencoded** `username` (matched against `User.name`, not email) + `password` (`OAuth2PasswordRequestForm`) and returns `{access_token, refresh_token}`.
- Access token claims: `sub` (user id), `name`, `role`, `type: "access"`. Refresh token: `sub`, `type: "refresh"`, a unique `jti`. `get_current_user` rejects tokens whose `type` isn't `access`. `/refresh` rotates both tokens and re-reads the role from the DB.
- Client `api/axiosClient.js`: the request interceptor adds the Bearer header. On a 401, the response interceptor does a single shared `/refresh` (deduped via `refreshPromise`, using a plain axios call with no interceptors) and retries once. If the refresh fails it clears the tokens and goes to `/401`. A 403 goes to `/403` unless the request sets `skipForbiddenRedirect`. Navigation outside React comes from `setNavigator`, which `NavigatorBridge` in `App.jsx` wires up.
- `api/tokenStorage.js` keeps the tokens in localStorage, decodes the JWT payload (with no verification) and fires a `tokens-changed` event that `AuthContext` listens to. That is how the role reaches the UI.
- `auth/useIdleLogout.js` logs out after inactivity. The last-activity time is shared across tabs through localStorage.

### Permissions must stay in sync
`client/src/auth/permissions.js` (`can.*`) mirrors the role checks in `server/main.py`, and the README has a permissions table. When you change a rule on one side, update the other side and the README table. Client checks only hide UI; the server is the real enforcement. Role-restricted routes use `<ProtectedRoute roles={[...]}>` in `App.jsx`.

### Client API layer
`api/services.js` has one function per server endpoint. Pages call these, never axios directly. Use `getErrorMessage(error)` from `axiosClient.js` to show FastAPI `detail` errors. `labels.js` maps status and priority values to Hebrew.

## Config
- Server `.env`: `DATABASE_URL`, `SECRET_KEY`, `ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `REFRESH_TOKEN_EXPIRE_DAYS`, `CLIENT_ORIGINS` (comma-separated CORS origins).
- Client `.env`: `VITE_API_URL` (default `http://127.0.0.1:8000`), `VITE_IDLE_TIMEOUT_MINUTES`.
- `.env` files are gitignored. Only `.env.example` files are committed.
