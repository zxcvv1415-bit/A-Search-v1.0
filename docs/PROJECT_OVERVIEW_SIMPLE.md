# Project Overview — In Plain Words

> For everyone who isn't writing the code: founders, designers,
> investors, support, marketing.

---

## 🚗 What does Auto Search do?

Buying a used car blind is risky. A vehicle that looks great in
photographs can hide accident damage, mechanical defects, rolled-back
mileage, a criminal past, or unpaid loans. Most buyers don't have the
time, money or expertise to drive across the country and inspect every
candidate themselves.

**Auto Search solves this in three steps:**

1. The buyer pastes the listing link into our mobile app or website.
2. A certified workshop near the seller accepts the job and visits the
   car in person within 24 hours.
3. The buyer receives a TÜV-style PDF report with photos, videos and a
   60-point checklist, plus a clear recommendation: **buy / negotiate
   / walk away.**

That is the entire product, and it works the same way on a mobile
phone, a laptop, and through our internal operations console.

---

## 👥 Who uses it?

* **Buyer** — wants to buy a specific car, needs reassurance.
* **Inspector / workshop** — earns money by performing inspections in
  their city.
* **Admin** — keeps the platform healthy: quality control, pricing,
  coverage, disputes.
* **Operator** *(future role)* — watches the live feed of requests and
  inspectors and helps when traffic spikes.

---

## 🏙 Where does it work today?

* 🇩🇪 **Germany** — 20 cities (Berlin, Hamburg, München, Köln,
  Frankfurt am Main, Stuttgart, Düsseldorf, Leipzig, Dortmund, Essen,
  Bremen, Dresden, Hannover, Nürnberg, Duisburg, Bochum, Wuppertal,
  Bielefeld, Bonn, Münster).
* 🇦🇹 **Austria** — Wien and Salzburg.
* 🇺🇦 **Ukraine** — Київ, Львів, Одеса (legacy markets).

That's a catalogue of **25 cities** out of the box. Adding more is one
line in the city catalogue.

---

## 📱 What products exist?

| Product       | Audience              | When it shines                          |
|---------------|-----------------------|-----------------------------------------|
| Mobile app    | Buyers, inspectors    | On the go, taking photos, urgent jobs   |
| Web site      | Buyers, providers     | Reading reports, comparing cars         |
| Admin console | Platform staff        | Catalogue health, ops, audit            |

All three talk to the same backend, so anything that exists in one
place is instantly visible everywhere else.

---

## ✅ What is finished right now?

### Foundation — Month 1

* Sign-up and sign-in for everyone (buyers, workshops, admin).
* Bcrypt-hashed passwords, JWT sessions, password reset flow.
* Three roles: `user`, `provider`, `admin`.
* All three surfaces (mobile, web, admin) have polished auth screens.

### Geography — Month 2

* 25-city catalogue ready to filter by country and region.
* Workshops have real coordinates and city tags.
* Search returns workshops within a radius, sorted by a blend of
  distance, rating, response time, and availability.
* The mobile app lets the buyer pick a city and remembers the choice.
* The web app shows a paired view: cards on the left, an OpenStreetMap
  map on the right, click a marker and the corresponding card lights
  up.
* The admin console shows coverage per city and a filterable list of
  workshops.

### Demo data

* The admin user is created automatically (`admin@autosearch.local` /
  `Admin123!`).
* Eight demo workshops are seeded across Berlin, Hamburg, Munich,
  Frankfurt so the search results aren't empty on first run.

---

## 🧠 What makes us different?

* **Speed** — a 24-hour turnaround vs. 3 – 7 days at traditional
  inspection bureaus.
* **Price** — a flat fee from €120 instead of €300 – €500 plus
  travel.
* **Quality** — every job includes photos, videos, GPS metadata and a
  60-point checklist. There's no “take my word for it.”
* **Transparency** — each inspector has a public rating and audit
  trail. Bad actors lose visibility fast.
* **Sharing** — multi-inspection packs let car enthusiasts and small
  dealerships share a credit pool with friends or colleagues.

---

## 💰 How does the platform earn?

* A **commission** on every completed inspection.
* **Packs** (1 / 3 / 5 credits) for buyers who plan to inspect several
  cars before committing.
* Optional **boost** for workshops who want more visibility (capped to
  preserve fairness).
* **Subscriptions** for B2B clients (dealers, leasing companies) with
  priority support.

---

## 📊 Quick numbers from the live dev environment

* 25 cities in catalogue.
* 8 demo workshops seeded in 4 cities.
* 11 API endpoints currently exposed (covering Stages 1 & 2).
* Three roles, with admin elevated by JWT claim.

---

## 🎯 Where do we go from here?

| Next stage | What it adds                                       |
|------------|----------------------------------------------------|
| Q1 · M3    | Workshop services catalogue + filtering by service |
| Q2 · M4    | Full booking flow with online payments             |
| Q2 · M5    | Real-time chat between buyer and inspector         |
| Q2 · M6    | Live ops map and admin governance actions          |
| Q3         | Machine-learning demand forecasts and surge pricing|
| Q4         | Expansion: Switzerland, Netherlands, Poland        |

---

## ❓ Frequently asked questions

**How is this different from Carfax-style services?**
Those tell you the recorded history of a car. We tell you its
**current condition** by physically inspecting it.

**What if the inspector cheats?**
Every report has photos, videos, GPS and timestamps. Complaints feed
straight into the reputation engine.

**Can I keep using the platform after I buy the car?**
Yes — the “Vehicle Memory” feature (future stage) keeps track of the
VIN and notifies you about new listings or service history.

**How much does it cost?**
From €120 per inspection in Tier 1 cities. The price varies with car
type and zone.

---

## 🔗 Where to learn more

* `README.md` — quick start for developers.
* `docs/ARCHITECTURE.md` — diagrams of what calls what.
* `docs/STAGE_1_AUDIT.md` / `STAGE_2_AUDIT.md` — proof that the
  current stages are complete.
* `docs/PROJECT_OVERVIEW_TECHNICAL.md` — technical deep-dive on the
  whole platform, today and tomorrow.
