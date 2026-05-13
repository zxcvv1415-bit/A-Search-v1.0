# Auto Search — Pre-Purchase Car Inspection Marketplace

> **Status:** Q1 Months 1 & 2 — ✅ 100 % complete.

Auto Search is a multi-surface marketplace that connects people buying
used cars (DE / AT / UA) with **certified workshops and inspectors**.
The buyer pastes a listing link (mobile.de, autoscout24, kleinanzeigen, …)
and an inspector verifies the vehicle in person, then delivers a
TÜV-style PDF report with photos and videos within 24 hours.

This repository contains the **clean reference implementation** of the
first two foundation stages of the platform:

* **Stage 1 — Authentication & base structure** (login / register / roles /
  middleware / API skeleton).
* **Stage 2 — Geography & search** (city catalogue, geo-located workshops,
  radius search, city filter, map/list pairing).

The wider platform (orchestrator, payments, parsers, reputation, chat,
intelligence engine, ML demand forecasting, etc.) is documented in
[`docs/PROJECT_OVERVIEW_TECHNICAL.md`](docs/PROJECT_OVERVIEW_TECHNICAL.md)
and [`docs/PROJECT_OVERVIEW_SIMPLE.md`](docs/PROJECT_OVERVIEW_SIMPLE.md).

---

## Repository layout

```
asearch/
├── backend/         FastAPI + MongoDB API
│   ├── server.py
│   ├── requirements.txt
│   ├── .env.example
│   └── app/
│       ├── core/        config, db, security, utils, geo
│       ├── system/      auth, health
│       └── marketplace/ cities, providers
│
├── frontend/        Expo (React Native) mobile app
│   ├── app/             expo-router screens
│   │   ├── _layout.tsx, index.tsx
│   │   ├── login.tsx, register.tsx, forgot-password.tsx
│   │   ├── city-select.tsx
│   │   └── home.tsx
│   └── src/
│       ├── services/api.ts
│       └── context/{Auth,City}Context.tsx
│
├── web-app/         Vite + React (web ops surface)
│   └── src/
│       ├── pages/{Login,Register,Search}Page.tsx
│       ├── components/LiveMap.tsx  (react-leaflet)
│       └── services/api.ts
│
├── admin/           Vite + React (admin console)
│   └── src/
│       ├── pages/{Login,Dashboard}Page.tsx
│       └── services/api.ts
│
└── docs/
    ├── ARCHITECTURE.md
    ├── STAGE_1_AUDIT.md
    ├── STAGE_2_AUDIT.md
    ├── PROJECT_OVERVIEW_TECHNICAL.md
    └── PROJECT_OVERVIEW_SIMPLE.md
```

---

## Quick start

### Prerequisites

* Python ≥ 3.10, Node ≥ 18, Yarn (or npm), MongoDB ≥ 5.

### 1. Backend

```bash
cd backend
cp .env.example .env
# edit JWT_SECRET, ADMIN_PASSWORD if needed
pip install -r requirements.txt
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

On first boot the backend:

1. creates indexes (`users.email`, `organizations.slug`, `2dsphere`, `city`),
2. seeds the **admin user** (`admin@autosearch.local` / `Admin123!`),
3. seeds **8 demo workshops** across Berlin, Hamburg, Munich, Frankfurt.

Verify:

```bash
curl http://localhost:8001/api/health
# {"status":"ok","db":"connected","timestamp":"..."}

curl http://localhost:8001/api/cities | head
# 25 cities (DE/AT/UA) with providersCount

curl "http://localhost:8001/api/marketplace/providers?city=berlin&lat=52.52&lng=13.405"
# {"providers":[…],"total":3}
```

### 2. Mobile app (Expo)

```bash
cd frontend
yarn install
cp .env.example .env   # point EXPO_PUBLIC_API_URL at backend
yarn start             # opens Expo dev server (Metro)
```

Open it on a physical device (Expo Go) or `iOS / Android` simulator.

### 3. Web app

```bash
cd web-app
yarn install
cp .env.example .env   # VITE_API_URL=http://localhost:8001
yarn dev               # → http://localhost:5173
```

### 4. Admin console

```bash
cd admin
yarn install
cp .env.example .env
yarn dev               # → http://localhost:5174
```

Login with `admin@autosearch.local` / `Admin123!`.

---

## API surface

| Method | Path                                | Auth     | Stage |
|--------|-------------------------------------|----------|-------|
| GET    | `/api/health`                       | public   | —     |
| POST   | `/api/auth/register`                | public   | 1     |
| POST   | `/api/auth/login`                   | public   | 1     |
| GET    | `/api/auth/me`                      | Bearer   | 1     |
| POST   | `/api/auth/forgot-password`         | public   | 1     |
| POST   | `/api/auth/reset-password`          | public   | 1     |
| GET    | `/api/cities`                       | public   | 2     |
| GET    | `/api/cities/{code}`                | public   | 2     |
| GET    | `/api/marketplace/providers`        | public   | 2     |
| GET    | `/api/marketplace/providers/{slug}` | public   | 2     |

Full request / response schemas live in
[`docs/PROJECT_OVERVIEW_TECHNICAL.md`](docs/PROJECT_OVERVIEW_TECHNICAL.md#api-reference).

---

## Roles

| Role       | Capabilities                                         |
|------------|------------------------------------------------------|
| `user`     | book inspections, browse workshops                   |
| `provider` | own a workshop profile, accept jobs, deliver reports |
| `admin`    | manage catalogue, view ops dashboard, audit          |

Roles are stored in `users.role` and carried in the JWT payload. Routes
that require elevated permission use `Depends(require_admin)` or
`Depends(require_provider)` in FastAPI.

---

## Configuration cheat-sheet

| File                     | Purpose                                |
|--------------------------|----------------------------------------|
| `backend/.env`           | Mongo URL, JWT secret, admin seed      |
| `frontend/.env`          | `EXPO_PUBLIC_API_URL`                  |
| `web-app/.env`           | `VITE_API_URL`                         |
| `admin/.env`             | `VITE_API_URL`                         |

---

## License

MIT — see [`LICENSE`](LICENSE).
