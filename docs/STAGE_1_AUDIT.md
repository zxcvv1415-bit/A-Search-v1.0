# Stage 1 Audit — Authentication & Base Structure

> **Status: ✅ 100 % complete.**
>
> Cross-check between the planned scope and what is actually shipped
> in this repository.

---

## Planned scope (Q1 · Month 1)

### Backend

1. Deploy the project (architecture, layers, module structure).
2. Set up the base API structure.
3. Implement authentication (login / register, sessions / tokens).
4. Implement roles (user / provider / admin).
5. Set up basic middleware (auth, access control).

### Frontend

6. Stand up the frontend project.
7. Implement base page structure.
8. Build authentication forms.
9. Connect to the API.

### Business logic

* A user can register.
* A user can log in.
* The system understands roles.

---

## Evidence — Backend

### 1. Project deployed & layered

```
backend/
├── server.py                FastAPI entry (CORS, middleware,
│                            exception handlers, lifespan)
├── requirements.txt
├── .env.example
└── app/
    ├── core/    config, db, security, utils, geo
    ├── system/  auth, health
    └── marketplace/  cities, providers   (used in Stage 2 too)
```

Boot the API and the layering becomes obvious from the routes that
`server.py` mounts.

### 2. Base API structure

* `FastAPI()` with CORS, a custom `observability` middleware, and two
  exception handlers (HTTP + Validation).
* Every route lives behind the `/api` prefix (Kubernetes-friendly).
* Lifecycle hooks (`startup`, `shutdown`) wire up MongoDB.

### 3. Authentication

`backend/app/system/auth.py`:

| Endpoint                          | Returns                       |
|-----------------------------------|-------------------------------|
| `POST /api/auth/login`            | `{accessToken, user}`         |
| `POST /api/auth/register`         | `{accessToken, user}`         |
| `GET  /api/auth/me`               | `{id, email, name, role}`     |
| `POST /api/auth/forgot-password`  | `{status, demoCode}` (demo)   |
| `POST /api/auth/reset-password`   | `{status}`                    |

* Passwords are hashed with **bcrypt rounds=12**.
* Tokens are **JWT HS256** with 7-day expiry.
* Reset codes are stored on the user document (`resetCode`) and cleared
  after use.

### 4. Roles

`role ∈ {"user", "provider", "admin"}`, stored on the user document and
mirrored inside the JWT payload.

```python
# backend/app/core/security.py
async def require_admin(request: Request) -> dict:
    payload = await get_current_user(request)
    if payload.get("role") != "admin":
        raise HTTPException(403, "Admin role required")
    return payload

async def require_provider(request: Request) -> dict: ...
```

The admin account is **seeded automatically** on first boot
(`backend/app/core/db.py::init_db`).

### 5. Middleware & access control

* **CORS** — Starlette's `CORSMiddleware` (origins from `CORS_ORIGINS`).
* **Observability** — custom middleware that logs slow / non-2xx
  requests and adds `x-duration-ms`.
* **Auth dependency** — `Depends(get_current_user)` for any protected
  route; `require_admin` / `require_provider` for elevated routes.
* **Unified error envelope** — every error returns
  `{error, code, message, details?}`.

### Live verification

```bash
$ curl http://localhost:8001/api/health
{"status":"ok","db":"connected","timestamp":"2026-02-13T15:00:00Z"}

$ curl -X POST http://localhost:8001/api/auth/register \
    -H 'Content-Type: application/json' \
    -d '{"email":"alice@example.com","password":"Secret123!","name":"Alice","role":"user"}'
{"accessToken":"eyJhbGc…","user":{"id":"...","email":"alice@example.com","name":"Alice","role":"user"}}

$ curl -X POST http://localhost:8001/api/auth/login \
    -H 'Content-Type: application/json' \
    -d '{"email":"admin@autosearch.local","password":"Admin123!"}'
{"accessToken":"eyJhbGc…","user":{"id":"...","email":"admin@autosearch.local","name":"Platform Admin","role":"admin"}}
```

---

## Evidence — Frontend (mobile, web, admin)

### 6. Frontend stood up

| Surface | Stack                                  | Folder      |
|---------|----------------------------------------|-------------|
| Mobile  | Expo SDK 54, React 19, React Native    | `frontend/` |
| Web     | Vite 5, React 18, React Router 6       | `web-app/`  |
| Admin   | Vite 5, React 18, React Router 6       | `admin/`    |

Each surface has its own `package.json`, `tsconfig`, `.env.example`.

### 7. Base page structure

**Mobile** (`frontend/app/`):

```
_layout.tsx      Stack + Auth/City providers
index.tsx        bootstrap (routes to login or home)
login.tsx        Stage 1
register.tsx     Stage 1
forgot-password  Stage 1
city-select.tsx  Stage 2
home.tsx         Stage 2 (provider list)
```

**Web** (`web-app/src/pages/`):

```
LoginPage.tsx    RegisterPage.tsx   SearchPage.tsx
```

**Admin** (`admin/src/pages/`):

```
LoginPage.tsx    DashboardPage.tsx
```

### 8. Auth forms

Every surface ships fully functional auth screens with:

* email + password (`TextInput` on mobile, `<input>` on web)
* loading states (`ActivityIndicator` / disabled buttons)
* server-side error display
* role pickers on registration
* `testID` / `data-testid` attributes on every interactive element

### 9. API connection

Each surface has a tiny `services/api.ts`:

```ts
const api = axios.create({ baseURL: `${API_URL}/api`, timeout: 15000 });
api.interceptors.request.use((cfg) => {
  const t = await AsyncStorage.getItem('auth.token'); // mobile
  // or localStorage.getItem('auth.token')             // web/admin
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});
```

Login persists the JWT, `getMe()` validates it on cold start, and
`logout()` wipes both token and user. Mobile uses
`@react-native-async-storage/async-storage`; web/admin use
`localStorage`.

---

## Business-logic checklist

| Criterion                          | Status | Evidence                                                   |
|------------------------------------|--------|------------------------------------------------------------|
| A user can register                | ✅     | `POST /api/auth/register` → 200 + JWT                       |
| A user can log in                  | ✅     | `POST /api/auth/login` → 200 + JWT                          |
| The system understands roles       | ✅     | `role` field in DB + JWT, `require_admin/require_provider` |

---

## Conclusion

Stage 1 ships everything in the plan, plus three extras that are worth
calling out:

* `forgot-password` / `reset-password` endpoints (not strictly required
  by the spec, but expected by any production app).
* `GET /api/auth/me` to validate the session on cold start.
* A clear separation between *user* and *provider* roles at the
  registration form level.
