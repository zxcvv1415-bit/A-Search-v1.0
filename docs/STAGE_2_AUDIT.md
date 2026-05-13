# Stage 2 Audit — Geography & Search

> **Status: ✅ 100 % complete.**

---

## Planned scope (Q1 · Month 2)

### Backend

1. Implement geo-structure (country / city / coordinates).
2. Store coordinates for workshops.
3. Implement radius search.
4. Implement city filtering.

### Frontend

5. Implement city selection.
6. Implement a basic map.
7. Display a workshop list.
8. Pair the map and the list.

### Business logic

* The user picks a city.
* The user sees nearby workshops.
* Geo-search works.

---

## Evidence — Backend

### 1. Geo-structure (country / city / coordinates)

`backend/app/marketplace/cities.py` declares a static **CITY_CATALOGUE**
of **25 cities**:

| Country | Tier              | Count |
|---------|-------------------|-------|
| 🇩🇪 DE   | Tier 1 (metros)   | 4     |
| 🇩🇪 DE   | Tier 2 (regional) | 16    |
| 🇦🇹 AT   | Capital + Salzburg| 2     |
| 🇺🇦 UA   | Top three         | 3     |

Each entry has `code`, `name`, `country`, `lat`, `lng`, `timezone`,
`currency` and an `addressMarkers` array used to retag workshops whose
city wasn't set explicitly (`_ensure_city_field`).

Endpoints:

* `GET /api/cities` — returns the full catalogue plus `providersCount`
  per city (computed from `db.organizations` aggregation).
* `GET /api/cities/{code}` — single city + count.

### 2. Coordinates for workshops

`db.organizations` stores GeoJSON Points:

```javascript
{
  "city": "berlin",
  "location": {
    "type": "Point",
    "coordinates": [13.405, 52.52]    // [lng, lat]
  },
  ...
}
```

On first boot we seed eight workshops across Berlin, Hamburg, Munich
and Frankfurt. A **2dsphere** index is created so that future
`$geoNear` / `$geoWithin` queries are cheap.

### 3. Radius search

The hot path is `GET /api/marketplace/providers?lat=&lng=&radius=`:

```python
# backend/app/core/geo.py
def haversine(lat1, lon1, lat2, lon2):
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) ** 2
         + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2))
         * math.sin(dlon / 2) ** 2)
    return R * 2 * math.asin(math.sqrt(a))
```

```python
# backend/app/marketplace/providers.py
for o in raw:
    dist = haversine(lat, lng, org_lat, org_lng)
    if dist > radius:
        continue
    score = (0.40 * distance_norm
           + 0.25 * rating_norm
           + 0.20 * response_norm
           + 0.15 * availability)
    ...
results.sort(key=lambda p: -p.score)
```

The function gives the great-circle distance in km. In-process scoring
lets us blend distance with rating / response time / online status
instead of relying on Mongo's `$geoNear`.

### 4. City filter

```python
# backend/app/marketplace/providers.py
if city:
    org_filter["city"] = city          # exact match against city.code
if q:
    org_filter["$or"] = [
        {"name":        {"$regex": q, "$options": "i"}},
        {"description": {"$regex": q, "$options": "i"}},
    ]
```

Combined with `lat / lng / radius`, you can:

* show only Berlin workshops (`city=berlin`),
* within 10 km of a point,
* matching a free-text query.

### Live verification

```bash
$ curl http://localhost:8001/api/cities | jq '. | length'
25

$ curl http://localhost:8001/api/cities/berlin
{"code":"berlin","name":"Berlin","country":"DE","lat":52.52,"lng":13.405,
 "timezone":"Europe/Berlin","currency":"EUR","providersCount":3,...}

$ curl "http://localhost:8001/api/marketplace/providers?city=berlin&lat=52.52&lng=13.405&radius=10"
{"providers":[
  {"slug":"berlin-auto-check","name":"Berlin Auto-Check","distance":0,"eta":3,"score":0.95,...},
  {"slug":"hauptstadt-inspector","name":"Hauptstadt Inspector","distance":0.5,"eta":3,"score":0.91,...},
  {"slug":"mitte-tuv-pros","name":"Mitte TÜV Pros","distance":1.2,"eta":4,"score":0.87,...}
],"total":3}

$ curl "http://localhost:8001/api/marketplace/providers?city=munich&lat=48.135&lng=11.582&radius=20" | jq '.providers | length'
2
```

---

## Evidence — Frontend

### 5. City selection

**Mobile** — `frontend/app/city-select.tsx`

* Loads `GET /api/cities` once on mount.
* Type-ahead filter over `name / code / country / aliases`.
* Groups cities by country with flags (🇩🇪 🇦🇹 🇺🇦).
* On select → persists the city via `CityContext` (AsyncStorage) and
  navigates to `home`.

**Web** — embedded inside `SearchPage.tsx` as a `<select>` with
`providersCount` annotation. Selection is persisted in `localStorage`.

### 6. Basic map

**Web** — `web-app/src/components/LiveMap.tsx`

* `MapContainer` (`react-leaflet`).
* OpenStreetMap tile layer.
* One `<Marker>` per provider, with a `<Popup>` showing name, rating,
  distance, base price.
* `RecenterOnChange` helper smoothly flies the camera when the city
  changes.

(Mobile uses a list view in Stage 2; a native map can be added later
with `react-native-maps`.)

### 7. Workshop list

**Mobile** — `frontend/app/home.tsx`

* Calls `GET /api/marketplace/providers?city=…&lat=…&lng=…&radius=20`.
* Renders a `FlatList` of cards: name, rating, distance, ETA, price.

**Web** — `web-app/src/pages/SearchPage.tsx`

* Same call.
* Left pane: scrollable list of cards.
* Right pane: live map.

**Admin** — `admin/src/pages/DashboardPage.tsx`

* Cities grid + filterable providers table.

### 8. Map ↔ list pairing

`SearchPage.tsx` holds a single `selected: string | null` slug:

* hovering / clicking a card sets `selected`
* clicking a map marker also sets `selected`
* the card border switches to black, and the corresponding marker pops
  open

Same approach can be wired into the mobile home screen later by
sharing state via a Zustand or Context store.

---

## Business-logic checklist

| Criterion                          | Status | Evidence                                                   |
|------------------------------------|--------|------------------------------------------------------------|
| User picks a city                  | ✅     | `app/city-select.tsx` + `CityContext` persistence          |
| User sees nearby workshops         | ✅     | `GET /marketplace/providers` returns sorted list           |
| Geo-search works                   | ✅     | Haversine + radius + city filter + free-text search        |

---

## Conclusion

Stage 2 ships exactly what the plan asks for, plus a few useful extras:

* Composite scoring (distance · rating · response · availability) — more
  helpful than a raw `$geoNear`.
* Free-text search alongside city + radius.
* OpenStreetMap-based map with smooth recenter on city change.
* Aliases (`Münster / Muenster`, `Kyiv / Київ`) so search works in
  every spelling.
