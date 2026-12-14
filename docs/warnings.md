# Warnings: Sensitive and Fragile Areas

Severity: **High** means a change can break security or every request. **Medium** means it can break features or data. **Low** means a known quirk.

## High

### JWT claims and token types (`server/security.py`)
- The client depends on the claim names `sub`, `name`, `role` and `type`:
  - `tokenStorage.js` decodes the token payload.
  - `AuthContext.jsx` and `permissions.js` read the role from it.
- If you rename or remove a claim, the server still works, but the client's UI permissions break silently.
- `get_current_user` accepts only `type == "access"`, and `/refresh` accepts only `type == "refresh"`. Removing these checks would let a 7-day refresh token work as an access token.
- `SECRET_KEY` comes only from `.env` and has no default. Changing it invalidates every issued token.

### Permission rules are duplicated
- Role checks exist in three places that must match:
  - inline in each route in `server/main.py`,
  - `client/src/auth/permissions.js`,
  - the permissions table in `README.md`.
- If you change one without the others, the UI will show buttons that the server rejects with 403, or hide actions the server allows.
- Only the server rules provide security.

### Refresh flow in `client/src/api/axiosClient.js`
- The refresh call uses a plain `axios.post`, not the `api` instance. This is deliberate: going through `api` could make a failed refresh trigger another refresh, and so on in a loop.
- `refreshPromise` makes sure only one refresh runs at a time.
- `_retry` makes sure each request is retried only once.
- Removing any of these can cause infinite loops, or rotation conflicts when several requests refresh at the same time.

## Medium

### Refresh tokens cannot be revoked
- `jti` is generated but never stored. A rotated (old) refresh token stays valid until it expires, and logging out only clears `localStorage`.
- Making tokens revocable would need server-side token storage.

### Tokens are stored in `localStorage`
- Any XSS in the client could read both tokens.
- Changing the storage mechanism affects how tabs share the login and the idle-logout timer.

### Deleting rows that have related data (`server/models.py`, `main.py`)
- Relationships have no `cascade` or `ondelete` settings.
- With SQLAlchemy's default behavior, deleting a parent row sets the foreign keys of its loaded children to NULL. That causes these problems:
  - Deleting a **task** that has comments fails, because `comments.task_id` is NOT NULL.
  - Deleting a **user** who has comments fails for the same reason (`comments.user_id`).
  - Deleting a **user** who has tasks leaves those tasks with `user_id = NULL`.
- Review this before changing the delete endpoints or the relationships.

### Schema changes
- Change `models.py` and then generate an Alembic revision.
- Do not use `create_db.py` on a database that Alembic manages: it creates tables without recording a revision.
- Only one migration exists (`e64bedea8d8d`), so the next revision must use it as its `down_revision`.

## Low

- **Login looks users up by `name`, not by email** (`main.py` `/login`), but `users.name` is not unique. If two users share a name, only the first one found can log in.
- **`status`, `priority` and `role` are plain strings in the database.** Only Pydantic validates them, so values written directly to the DB bypass validation.
- **`server/test_main.http`** is leftover scaffold: it calls `/` and `/hello/User`, which do not exist. No automated tests exist.
