# Project Overview — Technical

> Engineering-grade description of the Auto Search platform: what it is,
> how it's organised, what's running today, and where the wider
> architecture is heading next.

---

## 1. Product

Auto Search is a **pre-purchase car-inspection marketplace** that pairs
buyers of used cars with certified workshops and on-site inspectors in
the DACH region (DE / AT) and Ukraine. The buyer pastes a listing link
from one of the supported listing platforms (mobile.de, autoscout24,
kleinanzeigen and others). A workshop near the vehicle accepts the
job, performs a TÜV-style 60-point check, takes photos and videos,
and delivers a PDF report within 24 hours.

The reference implementation in this repository covers the first
foundational stages (authentication and geo-search) but is designed
to host the wider platform without architectural rework.

---

## 2. Surfaces

| Surface     | Audience                | Stack                                     |
|-------------|-------------------------|-------------------------------------------|
| Mobile app  | Buyers, inspectors      | Expo SDK 54, React Native 0.81, React 19  |
| Web app     | Buyers, providers (ops) | Vite 5, React 18, React Router 6          |
| Admin panel | Platform staff          | Vite 5, React 18, React Router 6          |
| Backend API | All clients             | FastAPI, Motor (async MongoDB), JWT       |
| Database    | —                       | MongoDB ≥ 5                               |

Each surface answers a different question:

* **Mobile** — “what am I doing right now?” (book an inspection, accept
  a job, take photos on site).
* **Web** — “how do I work with this in depth?” (multi-pane workspaces,
  reading reports, comparing cars).
* **Admin** — “how do I run the platform?” (governance, automation,
  audit, market control).
* **Backend** — “what is the source of truth?” (state of record, REST
  API, future WebSockets).

---

## 3. Backend

### 3.1 Module map

The repository ships a focused set of modules that cover Stages 1 & 2,
but the layout anticipates a much larger codebase. The directories
below are reserved names — future stages plug in without changing the
overall layout.

```
backend/app/
├── core/            primitives (config, db, security, utils, geo, …)
├── system/          system endpoints (auth, health, telemetry, …)
├── marketplace/     workshop catalogue, cities, providers, matching,
│                    zones, quick-request (planned)
├── customer/        booking flow, history, profile          (planned)
├── provider/        workshop workbench, earnings, calendar  (planned)
├── inspector/       inspector cabinet, jobs, media          (planned)
├── auto_requests/   car_request + inspection_job pipeline   (planned)
├── inspection/      report generator + 60-point checklist   (planned)
├── payments/        Stripe, payouts to providers            (planned)
├── chat/            buyer ↔ inspector messaging             (planned)
├── notifications/   push + e-mail                           (planned)
├── parsers/         mobile.de, autoscout24, kleinanzeigen, …(planned)
├── orchestrator/    governance loops, auto-actions          (planned)
└── intelligence/    draft engine, ML demand forecasting     (planned)
```

### 3.2 Layers (top-down)

```
┌────────────────────────────────────────────────────────────┐
│ Layer 0  config       backend/.env, app/core/config.py     │
│ Layer 1  utilities    app/core/{utils, geo, security}      │
│ Layer 2  data         app/core/db.py + Motor               │
│ Layer 3  domain       app/{system, marketplace, …}/*.py    │
│ Layer 4  composition  backend/server.py (include_router…)  │
└────────────────────────────────────────────────────────────┘
```

### 3.3 Middleware stack

```
CORS  →  observability  →  route handler  →  exception handlers
```

* **CORS** — origins from `CORS_ORIGINS`.
* **observability** — logs slow / non-2xx, adds `x-duration-ms`.
* **exception handlers** — uniform error envelope on any error path.

Future additions: rate-limit, idempotency cache, hard-gate on
admin paths.

### 3.4 API reference (Stages 1 & 2)

#### Authentication

```http
POST /api/auth/register
Body: {email, password, name, role: "user" | "provider"}
→ 200  {accessToken: "<JWT>", user: {id, email, name, role}}
→ 409  {error, code: "CONFLICT",   message: "User with this email already exists"}
→ 422  {error, code: "VALIDATION_ERROR", ...}

POST /api/auth/login
Body: {email, password}
→ 200  {accessToken: "<JWT>", user}
→ 401  {error, code: "UNAUTHORIZED", message: "Invalid email or password"}

GET /api/auth/me           Authorization: Bearer <JWT>
→ 200  {id, email, name, role}
→ 401  {error, code: "UNAUTHORIZED", message: "Invalid token"}

POST /api/auth/forgot-password
Body: {email}
→ 200  {status: "ok", message: "..." , demoCode?: "..."}

POST /api/auth/reset-password
Body: {email, resetCode, newPassword}
→ 200  {status: "ok"}
→ 400  {error, code: "BAD_REQUEST", message: "Invalid reset code"}
```

#### Cities

```http
GET /api/cities
→ 200  [{code, name, country, lat, lng, timezone, currency,
         providersCount, aliases: [...]}]

GET /api/cities/{code}
→ 200  {code, name, …, providersCount}
→ 404  {error, code: "NOT_FOUND", message: "city '<code>' not found"}
```

#### Marketplace providers

```http
GET /api/marketplace/providers
    ?lat=&lng=&radius=10&city=&q=&limit=20
→ 200  {providers: [
            {id, slug, name, city, address, description,
             ratingAvg, reviewsCount, priceFrom,
             isVerified, isOnline, serviceIds,
             lat, lng, distance, eta, score}
          ],
         total}

GET /api/marketplace/providers/{slug}
→ 200  ProviderOut
→ 404  {error, ...}
```

### 3.5 Persistence

MongoDB ≥ 5. The backend connects through Motor (async). On startup
it creates indexes and seeds the admin user + 8 demo workshops.

Collections currently used:

* `users` — credentials, role, optional reset code.
* `organizations` — workshop / inspector profile + GeoJSON Point.

Future collections used by later stages:

* `services` + `servicecategories`
* `bookings`, `car_requests`, `inspection_jobs`, `inspection_reports`
* `vehicles`, `reviews`, `zones`, `payments`, `notifications`
* `runtime_ledger` (append-only event log)
* `system_logs` (4xx / 5xx observability)

### 3.6 Security

* **Passwords** — bcrypt rounds=12.
* **Tokens** — JWT HS256, 7-day expiry, `JWT_SECRET` from `.env`.
* **Transport** — TLS terminated at the ingress (out of scope for the
  repo; assumed at deployment time).
* **CORS** — wildcard for dev, strict origins for prod.
* **Validation** — Pydantic schemas at every endpoint.
* **Roles** — single-source-of-truth in the JWT payload, enforced via
  `Depends(require_admin)` / `Depends(require_provider)`.

---

## 4. Mobile app

```
frontend/
├── app/                expo-router file-based routes
│   ├── _layout.tsx      <Stack> + Auth/City providers
│   ├── index.tsx        cold-start router
│   ├── login.tsx, register.tsx, forgot-password.tsx
│   ├── city-select.tsx
│   └── home.tsx
├── src/
│   ├── services/api.ts  axios + AsyncStorage JWT interceptor
│   └── context/
│       ├── AuthContext  token & user → AsyncStorage
│       └── CityContext  selected city → AsyncStorage
├── app.json             Expo manifest
├── package.json
└── tsconfig.json
```

* All screens use React Native primitives (`View`, `Text`,
  `TouchableOpacity`, `TextInput`), `SafeAreaView` and
  `KeyboardAvoidingView` where appropriate.
* Every interactive element has a `testID`.
* Persistent state lives in AsyncStorage, transient state in
  `useState`.

---

## 5. Web app

```
web-app/src/
├── main.tsx, App.tsx
├── pages/
│   ├── LoginPage.tsx     Stage 1
│   ├── RegisterPage.tsx  Stage 1
│   └── SearchPage.tsx    Stage 2 — paired list + map
├── components/LiveMap.tsx
└── services/api.ts
```

* Auth state lives in `localStorage` (`auth.token`, `auth.user`).
* Selected city lives in `localStorage` (`city.selected`).
* The map is an OpenStreetMap layer via `react-leaflet`; selecting a
  marker or hovering a card updates a shared `selected` slug.

---

## 6. Admin panel

```
admin/src/
├── main.tsx, App.tsx
├── pages/
│   ├── LoginPage.tsx
│   └── DashboardPage.tsx
└── services/api.ts
```

Routes are gated client-side by `localStorage.admin.user.role`. The
backend will refuse any privileged action without `role === "admin"`.

---

## 7. Configuration & environment

```
backend/.env
├── MONGO_URL        mongodb://localhost:27017
├── DB_NAME          auto_search
├── JWT_SECRET       <random>
├── ADMIN_EMAIL      admin@autosearch.local
├── ADMIN_PASSWORD   Admin123!
└── CORS_ORIGINS     *

frontend/.env       EXPO_PUBLIC_API_URL=http://localhost:8001
web-app/.env        VITE_API_URL=http://localhost:8001
admin/.env          VITE_API_URL=http://localhost:8001
```

Everything is loaded from `.env` files; no fallback values are baked
in to source code.

---

## 8. Run book

* **Start backend**: `uvicorn server:app --host 0.0.0.0 --port 8001 --reload`
* **Start mobile**: `yarn start` (Expo dev server)
* **Start web**: `yarn dev` (Vite at :5173)
* **Start admin**: `yarn dev` (Vite at :5174)
* **Build web bundles**: `yarn build` (output in each `dist/`)

The backend is the only stateful service; everything else can be
restarted at will.

---

## 9. Testing strategy

The current repository keeps the surface small and uses live `curl`
verification (see the audit documents). Adding a test suite is
straightforward — the codebase is built around pure functions
(`haversine`, scoring, schema validation) and stateless route
handlers.

Recommended next steps for tests:

* `pytest -k auth` against an ephemeral Mongo (Docker testcontainers).
* `pytest -k cities` to assert catalogue stability.
* Playwright smoke for web (login → search → marker click).
* Detox or Maestro for mobile (login → city-select → home).

---

## 10. Operational concerns

* **Logging** — stdlib `logging` to stdout; the platform of choice
  (CloudWatch, Loki, …) can be plugged in without code changes.
* **Metrics** — currently per-request `x-duration-ms` headers. The
  observability middleware is the natural place to push Prometheus
  counters.
* **Migrations** — Mongo is schemaless; index creation is idempotent
  in `init_db`. For data migrations (e.g. backfilling `city` on
  legacy organisations), `_ensure_city_field` is the template.
* **Deployment** — any container runtime works. The backend listens
  on `0.0.0.0:8001`; the three front-ends build to static `dist/`
  folders that any CDN can serve.

---

## 11. Roadmap

| Quarter | Theme                          | Status                |
|---------|--------------------------------|-----------------------|
| Q1 M1   | Auth + base structure          | ✅ Done                |
| Q1 M2   | Geo + search                   | ✅ Done                |
| Q1 M3   | Workshops + services + CRUD    | Catalogue ready       |
| Q2 M4   | Booking flow + real payments   | Designed              |
| Q2 M5   | Real-time chat + push          | Designed              |
| Q2 M6   | Live ops map + admin actions   | Designed              |
| Q3      | ML demand, surge, A/B          | Research              |
| Q4      | Expansion: CH, NL, PL          | Strategy              |
