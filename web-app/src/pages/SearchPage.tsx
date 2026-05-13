import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listCities, listProviders, type CityDTO, type ProviderDTO } from '../services/api';
import LiveMap from '../components/LiveMap';

export default function SearchPage() {
  const nav = useNavigate();
  const [cities, setCities] = useState<CityDTO[]>([]);
  const [city, setCity] = useState<CityDTO | null>(null);
  const [providers, setProviders] = useState<ProviderDTO[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [q, setQ] = useState('');

  useEffect(() => {
    listCities().then((cs) => {
      setCities(cs);
      const saved = localStorage.getItem('city.selected');
      const initial = saved ? JSON.parse(saved) : cs.find((c) => c.code === 'berlin') || cs[0];
      setCity(initial);
    });
  }, []);

  useEffect(() => {
    if (!city) return;
    listProviders({ lat: city.lat, lng: city.lng, radius: 30, city: city.code, q: q || undefined }).then((r) => setProviders(r.providers));
  }, [city?.code, q]);

  const center: [number, number] = useMemo(() => (city ? [city.lat, city.lng] : [52.52, 13.405]), [city]);

  const logout = () => {
    localStorage.removeItem('auth.token');
    localStorage.removeItem('auth.user');
    nav('/login', { replace: true });
  };

  if (!city) return <div style={{ padding: 24 }}>Loading…</div>;

  return (
    <div data-testid="search-page" style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 24px', borderBottom: '1px solid #eee' }}>
        <h2 style={{ fontSize: 18 }}>Auto Search</h2>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <select data-testid="city-selector" value={city.code} onChange={(e) => {
            const c = cities.find((x) => x.code === e.target.value)!;
            setCity(c);
            localStorage.setItem('city.selected', JSON.stringify(c));
          }} style={{ padding: 8, borderRadius: 6, border: '1px solid #ddd' }}>
            {cities.map((c) => <option key={c.code} value={c.code}>{c.country} · {c.name} ({c.providersCount})</option>)}
          </select>
          <input data-testid="search-input" placeholder="Search workshops…" value={q} onChange={(e) => setQ(e.target.value)} style={{ padding: 8, borderRadius: 6, border: '1px solid #ddd', width: 200 }} />
          <button data-testid="logout-btn" onClick={logout} style={{ padding: '8px 12px', background: '#0b0b0b', color: '#fff', border: 0, borderRadius: 6, cursor: 'pointer' }}>Sign out</button>
        </div>
      </header>

      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '420px 1fr', overflow: 'hidden' }}>
        <aside data-testid="providers-list" style={{ overflowY: 'auto', borderRight: '1px solid #eee', padding: 16 }}>
          <p style={{ fontSize: 13, color: '#666', marginBottom: 12 }}>{providers.length} workshops near {city.name}</p>
          {providers.map((p) => (
            <div key={p.slug} data-testid={`provider-card-${p.slug}`}
              onMouseEnter={() => setSelected(p.slug)} onClick={() => setSelected(p.slug)}
              style={{ padding: 12, marginBottom: 8, borderRadius: 8, border: `1px solid ${selected === p.slug ? '#0b0b0b' : '#eee'}`, cursor: 'pointer', background: selected === p.slug ? '#fafafa' : '#fff' }}>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{p.name}{p.isVerified ? ' ✓' : ''}</div>
              <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>⭐ {p.ratingAvg.toFixed(1)} · {p.distance?.toFixed(1)} km · ~{p.eta}min</div>
              <div style={{ fontSize: 13, fontWeight: 600, marginTop: 6 }}>from €{p.priceFrom}</div>
            </div>
          ))}
        </aside>
        <main data-testid="map-container" style={{ position: 'relative' }}>
          <LiveMap providers={providers} center={center} selectedId={selected} onSelect={setSelected} />
        </main>
      </div>
    </div>
  );
}
