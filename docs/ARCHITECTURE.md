# Architecture — Stages 1 & 2

This document describes the architecture of the **clean reference
implementation** in this repository, scoped to Q1 Months 1 & 2:
authentication and geo-search foundations.

---

## High-level surface diagram

```
┌──────────────────────────────────────────────────────────────────────┐
│                         CLIENT SURFACES                                │
├─────────────────────────┬─────────────────────┬──────────────────────┤
│  📱 Mobile (Expo / RN)    │  🌐 Web (Vite + React)│  🛡  Admin (Vite)     │
│  Stage 1: auth screens   │  Stage 1: auth pages │  Stage 1: admin login│
│  Stage 2: city-select    │  Stage 2: map+list   │  Stage 2: city grid +│
│            home (list)   │   (SearchPage.tsx)   │   providers table    │
└─────────┬────────────────┴──────────┬──────────┴──────────┬───────────┘
          │ axios + JWT (AsyncStorage)│ axios + JWT (localStorage)
          ▼                           ▼                     ▼
       ┌───────────────────────────────────────────────────────────┐
       │     🐍 BACKEND (FastAPI, async, /api/*)                    │
       │     server.py + app/{core, system, marketplace}            │
       └─────────────────────────────┬─────────────────────────────┘
                                     │
                                     ▼ Motor (async)
                            ┌────────────────────┐
                            │ 🍃 MongoDB           │
                            │ collections:         │
                            │  • users             │
                            │  • organizations     │ (location + city)
                            └────────────────────┘
```

---

## Backend layout

```
backend/
├── server.py          FastAPI entry (CORS, middleware, exception handlers,
│                      lifespan, include_router for each domain)
├── requirements.txt
├── .env.example
└── app/
    ├── core/
    │   ├── config.py    Loads .env → Settings(MONGO_URL, JWT_SECRET, …)
    │   ├── db.py        Motor client + indexes + seed_admin + seed_orgs
    │   ├── security.py  hash_pw, verify_pw, create_token, decode_token,
    │   │                get_current_user, require_admin, require_provider
    │   ├── utils.py     uid(), now_utc()
    │   └── geo.py       haversine(lat1, lon1, lat2, lon2) → km
    │
    ├── system/
    │   ├── auth.py      /api/auth/{login, register, me,
    │   │                forgot-password, reset-password}
    │   └── health.py    /api/health (ping Mongo)
    │
    └── marketplace/
        ├── cities.py    /api/cities, /api/cities/{code} + CITY_CATALOGUE
        └── providers.py /api/marketplace/providers (city filter, radius)
                         /api/marketplace/providers/{slug}
```

### Request lifecycle

```
HTTP request
  │
  ▼  CORS middleware  (Starlette CORSMiddleware)
  ▼  observability    (custom — logs slow / non-2xx, adds x-duration-ms)
  ▼  route handler    (Depends(get_current_user) when auth required)
  ▼  exception handlers
       ├─ StarletteHTTPException → {error, code, message}
       ├─ RequestValidationError → {error, code, message, details}
       └─ Exception              → 500 {error, code:'INTERNAL_ERROR', …}
  ▼
HTTP response (always JSON envelope on error)
```

### MongoDB documents

```javascript
// users
{
  _id: ObjectId(...), id: "uid",
  email: "alice@example.com", passwordHash: "$2b$12$…",
  name: "Alice", role: "user" | "provider" | "admin",
  createdAt: "2026-02-13T15:00:00Z",
  resetCode?: "ABCD1234", resetCodeExpiresAt?: "..."
}

// organizations  (workshops / inspectors)
{
  _id: ObjectId(...), id: "uid", slug: "berlin-auto-check",
  name: "Berlin Auto-Check",
  city: "berlin",                              // ← Stage 2 city tag
  address: "Berlin, Hauptstraße 1",
  description: "...",
  status: "active",
  type: "garage", isVerified: true, isOnline: true,
  ratingAvg: 4.9, reviewsCount: 24,
  avgResponseTimeMinutes: 12,
  priceFrom: 120,
  serviceIds: ["pre_purchase", "diagnostics", "test_drive"],
  location: {                                  // ← GeoJSON Point
    type: "Point",
    coordinates: [13.405, 52.52]               //   [lng, lat]
  },
  createdAt: "..."
}
```

Indexes created on first boot:

| Collection      | Index                     | Why                        |
|-----------------|---------------------------|----------------------------|
| `users`         | `{email: 1}` unique       | login lookup               |
| `organizations` | `{slug: 1}` unique        | deep-link to provider page |
| `organizations` | `{city: 1}`               | Stage 2 filter             |
| `organizations` | `{location: '2dsphere'}`  | future $geoNear queries    |

---

## Auth flow (Stage 1)

```
POST /api/auth/register {email, password, name, role}
            │
            ▼
  1. validate (pydantic, EmailStr, password ≥ 6)
  2. check email unique
  3. passwordHash = bcrypt(password, rounds=12)
  4. insert users doc, role ∈ {user, provider}
  5. JWT.encode({sub, email, role, iat, exp(7d)})
            │
            ▼ {accessToken, user}


POST /api/auth/login {email, password}
            │
            ▼
  1. users.find_one({email})
  2. bcrypt.checkpw(password, user.passwordHash)
  3. JWT.encode(...)
            │
            ▼ {accessToken, user}


GET /api/auth/me  + Authorization: Bearer <jwt>
            │
            ▼
  Depends(get_current_user):
     1. extract token
     2. jwt.decode → claims
     3. fetch user (omit passwordHash + _id)
            │
            ▼ {id, email, name, role}
```

JWT payload:

```json
{
  "sub": "<userId>",
  "email": "alice@example.com",
  "role": "user",
  "iat": 1778000000,
  "exp": 1778604800
}
```

---

## Geo flow (Stage 2)

```
GET /api/cities
   │
   ▼ ① _ensure_city_field(db) — tag any org missing `city`
   ▼ ② aggregate count of active orgs per `city`
   ▼ ③ merge with static CITY_CATALOGUE (25 cities)
   │
   ▼ [{code, name, country, lat, lng, …, providersCount}]


GET /api/marketplace/providers?lat=&lng=&radius=&city=&q=&limit=
   │
   ▼ ① mongo filter:
       {status: "active",
        + city: <code>           if city
        + $or: name/desc regex   if q}
   ▼ ② fetch up to limit*3 docs
   ▼ ③ for each org:
       dist = haversine(user, org)
       drop if dist > radius
       score = 0.40·distance_norm + 0.25·rating_norm
              + 0.20·response_norm + 0.15·availability
   ▼ ④ sort by -score, truncate to limit
   │
   ▼ {providers: [...], total}
```

The Haversine formula gives great-circle distance in km between two
(lat, lng) points. We don't use Mongo's `$geoNear` here on purpose —
in-process scoring lets us blend distance with rating, response time
and availability into a single rank.

---

## Client / surface architecture

### Mobile (Expo + expo-router)

```
frontend/
├── app/                expo-router file-based routes
│   ├── _layout.tsx      providers (Safe area, Auth, City) + <Stack>
│   ├── index.tsx        bootstrap → routes to login or home
│   ├── login.tsx        Stage 1
│   ├── register.tsx     Stage 1
│   ├── forgot-password  Stage 1
│   ├── city-select.tsx  Stage 2  (typeahead + flag grouping)
│   └── home.tsx         Stage 2  (provider list near selected city)
└── src/
    ├── services/api.ts  axios + AsyncStorage JWT interceptor
    └── context/
        ├── AuthContext  token & user, persisted in AsyncStorage
        └── CityContext  selected city, persisted in AsyncStorage
```

### Web (Vite + React Router)

```
web-app/src/
├── main.tsx, App.tsx
├── pages/
│   ├── LoginPage.tsx     Stage 1
│   ├── RegisterPage.tsx  Stage 1
│   └── SearchPage.tsx    Stage 2 (list + react-leaflet map)
├── components/LiveMap.tsx
└── services/api.ts       axios + localStorage JWT
```

`SearchPage` renders a two-pane grid: provider cards on the left, an
OpenStreetMap layer with markers on the right. Both views share a
`selected` slug, so hovering a card or clicking a marker highlights
the other side.

### Admin (Vite + React Router)

```
admin/src/
├── main.tsx, App.tsx
├── pages/
│   ├── LoginPage.tsx       (requires role==='admin')
│   └── DashboardPage.tsx   cities grid + providers table + filter
└── services/api.ts
```

Routes are gated client-side by reading `localStorage.admin.user`. The
backend enforces the actual permission with `Depends(require_admin)`
on any admin-only endpoints added later.

---

## Cross-cutting concerns

| Concern             | Implementation                                                |
|---------------------|---------------------------------------------------------------|
| Secrets             | `backend/.env` (never committed; `.env.example` ships defaults)|
| Password storage    | bcrypt rounds=12                                              |
| Session             | stateless JWT (7 days), validated on each request             |
| CORS                | wildcard for dev; lock down via `CORS_ORIGINS` for prod        |
| Error shape         | `{error: true, code: 'KEBAB_CODE', message, details?}`         |
| Validation          | Pydantic models (EmailStr, min/max length)                     |
| Logging             | stdlib `logging` (no external log shipper)                     |
| Indexes             | created on startup (idempotent)                                |
| Seed data           | admin user + 8 demo workshops if collections empty             |
