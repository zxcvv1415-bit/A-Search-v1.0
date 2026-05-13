# Auto Search — маркетплейс предпокупочной инспекции автомобилей

> 🇷🇺 Документация на русском. English version: [`README.md`](README.md).
> Статус: ✅ Этапы 1 и 2 (Q1) выполнены на 100%.

Auto Search — это маркетплейс, который связывает людей, покупающих
подержанные автомобили в Германии, Австрии и Украине, с
**сертифицированными мастерскими и инспекторами**. Покупатель
вставляет ссылку на объявление (mobile.de, autoscout24, kleinanzeigen
и др.), а инспектор лично едет осмотреть машину и через 24 часа
присылает PDF-отчёт в TÜV-стиле с фото и видео.

Этот репозиторий содержит **чистую эталонную реализацию** первых двух
фундаментальных этапов:

- **Этап 1 — Авторизация и базовая структура** (вход, регистрация,
  роли, middleware, скелет API).
- **Этап 2 — География и поиск** (каталог городов, координаты СТО,
  поиск по радиусу, фильтр по городу, связка карта-список).

Платформа в целом (оркестратор, платежи, парсеры объявлений,
репутация, чат, ML-прогнозы спроса и т.д.) описана в
[`docs/PROJECT_OVERVIEW_TECHNICAL.md`](docs/PROJECT_OVERVIEW_TECHNICAL.md)
и [`docs/PROJECT_OVERVIEW_SIMPLE.md`](docs/PROJECT_OVERVIEW_SIMPLE.md)
(EN) либо [`docs/RU/`](docs/RU/) (RU).

---

## Структура репозитория

```
asearch/
├── backend/          API на FastAPI + MongoDB
├── frontend/         Мобильное приложение (Expo / React Native)
├── web-app/          Веб-сайт (Vite + React + Leaflet)
├── admin/            Админ-консоль (Vite + React)
└── docs/
    ├── ARCHITECTURE.md
    ├── STAGE_1_AUDIT.md
    ├── STAGE_2_AUDIT.md
    ├── PROJECT_OVERVIEW_TECHNICAL.md
    ├── PROJECT_OVERVIEW_SIMPLE.md
    └── RU/                          ← русскоязычная документация
        ├── ОБЗОР_ПРОЕКТА.md
        ├── ЛОГИКА_ПЛАТФОРМЫ.md
        ├── АУДИТ_ЭТАП_1.md
        └── АУДИТ_ЭТАП_2.md
```

---

## Быстрый старт

### Требования

- Python ≥ 3.10
- Node.js ≥ 18
- MongoDB ≥ 5

### 1. Backend

```bash
cd backend
cp .env.example .env
pip install -r requirements.txt
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

На первом запуске бэкенд автоматически:
1. создаёт индексы в MongoDB,
2. заводит **админа** (`admin@autosearch.local` / `Admin123!`),
3. наполняет **8 демо-СТО** в Берлине, Гамбурге, Мюнхене и Франкфурте.

### 2. Мобильное приложение (Expo)

```bash
cd frontend
yarn install
cp .env.example .env
yarn start
```

### 3. Веб-сайт

```bash
cd web-app
yarn install
cp .env.example .env
yarn dev    # → http://localhost:5173
```

### 4. Админ-панель

```bash
cd admin
yarn install
cp .env.example .env
yarn dev    # → http://localhost:5174
```

Вход: `admin@autosearch.local` / `Admin123!`.

---

## Документы на русском

| Файл                                 | О чём                                       |
|--------------------------------------|---------------------------------------------|
| `docs/RU/ОБЗОР_ПРОЕКТА.md`           | Что это за продукт, кому нужен, как работает|
| `docs/RU/ЛОГИКА_ПЛАТФОРМЫ.md`        | Подробное описание всей логики платформы   |
| `docs/RU/АУДИТ_ЭТАП_1.md`            | Что сделано в Месяце 1 (авторизация + роли) |
| `docs/RU/АУДИТ_ЭТАП_2.md`            | Что сделано в Месяце 2 (гео + поиск)        |

## Документы на английском

| File                                    | About                                        |
|-----------------------------------------|----------------------------------------------|
| `docs/ARCHITECTURE.md`                  | Architecture (diagrams, lifecycle, schemas)  |
| `docs/STAGE_1_AUDIT.md`                 | Month 1 audit (auth + base structure)        |
| `docs/STAGE_2_AUDIT.md`                 | Month 2 audit (geo + search)                 |
| `docs/PROJECT_OVERVIEW_TECHNICAL.md`    | Engineering overview                         |
| `docs/PROJECT_OVERVIEW_SIMPLE.md`       | Plain-language overview                      |

---

## Лицензия

MIT — см. [`LICENSE`](LICENSE).
