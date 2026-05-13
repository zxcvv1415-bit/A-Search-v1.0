"""MongoDB connection (Motor)."""
from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings

_client: AsyncIOMotorClient = None
db = None


async def init_db():
    global _client, db
    _client = AsyncIOMotorClient(settings.MONGO_URL)
    db = _client[settings.DB_NAME]

    # Indexes
    await db.users.create_index("email", unique=True)
    await db.organizations.create_index("slug", unique=True)
    await db.organizations.create_index([("location", "2dsphere")])
    await db.organizations.create_index("city")

    # Seed admin user if missing
    from app.core.security import hash_pw
    from app.core.utils import uid, now_utc
    existing = await db.users.find_one({"email": settings.ADMIN_EMAIL})
    if not existing:
        await db.users.insert_one({
            "id": uid(),
            "email": settings.ADMIN_EMAIL,
            "passwordHash": hash_pw(settings.ADMIN_PASSWORD),
            "name": "Platform Admin",
            "role": "admin",
            "createdAt": now_utc().isoformat(),
        })

    # Seed demo organizations
    if await db.organizations.count_documents({}) == 0:
        await _seed_orgs()


async def _seed_orgs():
    """Seed demo workshops across 4 German cities."""
    from app.core.utils import uid, now_utc

    seeds = [
        # Berlin
        {"city": "berlin",  "slug": "berlin-auto-check",    "name": "Berlin Auto-Check",    "lat": 52.5200, "lng": 13.4050, "rating": 4.9},
        {"city": "berlin",  "slug": "hauptstadt-inspector", "name": "Hauptstadt Inspector", "lat": 52.5180, "lng": 13.4090, "rating": 4.7},
        {"city": "berlin",  "slug": "mitte-tuv-pros",       "name": "Mitte TÜV Pros",       "lat": 52.5300, "lng": 13.4000, "rating": 4.8},
        # Hamburg
        {"city": "hamburg", "slug": "hafen-auto-service",   "name": "Hafen Auto Service",   "lat": 53.5511, "lng":  9.9937, "rating": 4.6},
        {"city": "hamburg", "slug": "nord-kfz-express",     "name": "Nord KFZ Express",     "lat": 53.5680, "lng":  9.9870, "rating": 4.5},
        # Munich
        {"city": "munich",  "slug": "autozentrum-muenchen", "name": "AutoZentrum München",  "lat": 48.1351, "lng": 11.5820, "rating": 4.7},
        {"city": "munich",  "slug": "bayern-werkstatt",     "name": "Bayern Werkstatt",     "lat": 48.1400, "lng": 11.5650, "rating": 4.4},
        # Frankfurt
        {"city": "frankfurt", "slug": "frankfurt-auto-pro", "name": "Frankfurt Auto Pro",   "lat": 50.1109, "lng":  8.6821, "rating": 4.6},
    ]
    docs = []
    for s in seeds:
        docs.append({
            "id": uid(),
            "name": s["name"],
            "slug": s["slug"],
            "city": s["city"],
            "address": f"{s['city'].title()}, Hauptstraße 1",
            "description": f"{s['name']} — verified pre-purchase inspection workshop in {s['city'].title()}.",
            "status": "active",
            "type": "garage",
            "isVerified": True,
            "isOnline": True,
            "ratingAvg": s["rating"],
            "reviewsCount": 24,
            "avgResponseTimeMinutes": 12,
            "priceFrom": 120,
            "serviceIds": ["pre_purchase", "diagnostics", "test_drive"],
            "location": {"type": "Point", "coordinates": [s["lng"], s["lat"]]},
            "createdAt": now_utc().isoformat(),
        })
    if docs:
        await db.organizations.insert_many(docs)


def get_db():
    return db


async def close_db():
    global _client
    if _client:
        _client.close()
