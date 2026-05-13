"""Providers (workshops/inspectors) endpoints — Stage 2 geo + search."""
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from app.core.db import get_db
from app.core.geo import haversine

router = APIRouter(tags=["marketplace"])


class ProviderOut(BaseModel):
    id: str
    slug: str
    name: str
    city: str
    address: str
    description: str
    ratingAvg: float
    reviewsCount: int
    priceFrom: float
    isVerified: bool
    isOnline: bool
    serviceIds: List[str] = []
    lat: float
    lng: float
    distance: Optional[float] = None
    eta: Optional[int] = None
    score: Optional[float] = None


class ProvidersResponse(BaseModel):
    providers: List[ProviderOut]
    total: int


@router.get("/api/marketplace/providers", response_model=ProvidersResponse)
async def list_providers(
    lat: float = Query(52.5200, description="User latitude (default: Berlin)"),
    lng: float = Query(13.4050, description="User longitude"),
    radius: float = Query(10.0, ge=0.5, le=200.0, description="Radius in km"),
    city: Optional[str] = Query(None, description="Filter by city code"),
    q: Optional[str] = Query(None, description="Text search over name/description"),
    limit: int = Query(20, ge=1, le=100),
):
    db = get_db()
    org_filter = {"status": "active"}
    if city:
        org_filter["city"] = city
    if q and q.strip():
        safe = q.strip().replace("\\", "\\\\")
        org_filter["$or"] = [
            {"name":        {"$regex": safe, "$options": "i"}},
            {"description": {"$regex": safe, "$options": "i"}},
        ]

    raw = await db.organizations.find(org_filter, {"_id": 0, "passwordHash": 0}).to_list(limit * 3)

    results: List[ProviderOut] = []
    for o in raw:
        loc = o.get("location") or {}
        coords = loc.get("coordinates") or [0, 0]
        org_lng, org_lat = coords[0], coords[1]
        dist = haversine(lat, lng, org_lat, org_lng)
        if dist > radius:
            continue

        # Ranking: distance 40 % + rating 25 % + response 20 % + availability 15 %
        dist_s = max(0.0, 1.0 - dist / 10.0)
        rat_s  = max(0.0, min(1.0, (o.get("ratingAvg") or 0) / 5.0))
        rt     = o.get("avgResponseTimeMinutes") or 30
        rsp_s  = max(0.0, 1.0 - rt / 30.0)
        avl_s  = 1.0 if o.get("isOnline") else 0.3
        score  = round(dist_s * 0.4 + rat_s * 0.25 + rsp_s * 0.2 + avl_s * 0.15, 4)

        results.append(ProviderOut(
            id=o["id"], slug=o["slug"], name=o["name"], city=o.get("city", ""),
            address=o.get("address", ""), description=o.get("description", ""),
            ratingAvg=o.get("ratingAvg", 0), reviewsCount=o.get("reviewsCount", 0),
            priceFrom=o.get("priceFrom", 0), isVerified=bool(o.get("isVerified")),
            isOnline=bool(o.get("isOnline")), serviceIds=o.get("serviceIds", []),
            lat=org_lat, lng=org_lng,
            distance=round(dist, 2), eta=max(3, int(dist * 4)), score=score,
        ))

    results.sort(key=lambda p: -p.score)
    return ProvidersResponse(providers=results[:limit], total=len(results))


@router.get("/api/marketplace/providers/{slug}", response_model=ProviderOut)
async def get_provider(slug: str):
    db = get_db()
    o = await db.organizations.find_one({"slug": slug}, {"_id": 0})
    if not o:
        raise HTTPException(404, "Provider not found")
    loc = o.get("location") or {}
    coords = loc.get("coordinates") or [0, 0]
    return ProviderOut(
        id=o["id"], slug=o["slug"], name=o["name"], city=o.get("city", ""),
        address=o.get("address", ""), description=o.get("description", ""),
        ratingAvg=o.get("ratingAvg", 0), reviewsCount=o.get("reviewsCount", 0),
        priceFrom=o.get("priceFrom", 0), isVerified=bool(o.get("isVerified")),
        isOnline=bool(o.get("isOnline")), serviceIds=o.get("serviceIds", []),
        lat=coords[1], lng=coords[0],
    )
