import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listCitiesAdmin, listProvidersAdmin } from '../services/api';

type CityRow = { code: string; name: string; country: string; providersCount: number };
type ProviderRow = { slug: string; name: string; city: string; ratingAvg: number; isVerified: boolean; isOnline: boolean; priceFrom: number };

export default function DashboardPage() {
  const nav = useNavigate();
  const [cities, setCities] = useState<CityRow[]>([]);
  const [providers, setProviders] = useState<ProviderRow[]>([]);
  const [filter, setFilter] = useState<string>('');

  useEffect(() => {
    listCitiesAdmin().then(setCities);
    listProvidersAdmin().then((r) => setProviders(r.providers));
  }, []);

  useEffect(() => {
    listProvidersAdmin(filter || undefined).then((r) => setProviders(r.providers));
  }, [filter]);

  const logout = () => {
    localStorage.removeItem('admin.token'); localStorage.removeItem('admin.user');
    nav('/login', { replace: true });
  };

  return (
    <div data-testid="admin-dashboard" style={{ padding: 24, maxWidth: 1200, margin: '0 auto' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <h1 style={{ fontSize: 22 }}>Admin Dashboard</h1>
        <button data-testid="admin-logout-btn" onClick={logout} style={{ padding: '8px 14px', background: '#0b0b0b', color: '#fff', border: 0, borderRadius: 6, cursor: 'pointer' }}>Sign out</button>
      </header>

      <section style={{ marginBottom: 40 }}>
        <h2 style={{ fontSize: 16, marginBottom: 12 }}>Cities · Coverage</h2>
        <div data-testid="cities-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12 }}>
          {cities.map((c) => (
            <div key={c.code} data-testid={`city-card-${c.code}`} style={{ padding: 14, border: '1px solid #eee', borderRadius: 8, background: '#fafafa' }}>
              <div style={{ fontSize: 12, color: '#888' }}>{c.country}</div>
              <div style={{ fontWeight: 700, marginTop: 2 }}>{c.name}</div>
              <div style={{ marginTop: 8, fontSize: 13, color: '#0b0b0b' }}>{c.providersCount} workshops</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2 style={{ fontSize: 16 }}>Providers · Catalog</h2>
          <select data-testid="filter-city" value={filter} onChange={(e) => setFilter(e.target.value)} style={{ padding: 6, border: '1px solid #ddd', borderRadius: 6 }}>
            <option value="">All cities</option>
            {cities.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </div>
        <table data-testid="providers-table" style={{ width: '100%', borderCollapse: 'collapse', background: '#fff', border: '1px solid #eee', borderRadius: 8, overflow: 'hidden' }}>
          <thead style={{ background: '#fafafa', textAlign: 'left' }}>
            <tr><th style={th}>Name</th><th style={th}>City</th><th style={th}>Rating</th><th style={th}>Verified</th><th style={th}>Online</th><th style={th}>Price from</th></tr>
          </thead>
          <tbody>
            {providers.map((p) => (
              <tr key={p.slug} data-testid={`provider-row-${p.slug}`}>
                <td style={td}>{p.name}</td>
                <td style={td}>{p.city}</td>
                <td style={td}>⭐ {p.ratingAvg.toFixed(1)}</td>
                <td style={td}>{p.isVerified ? '✓' : '—'}</td>
                <td style={td}>{p.isOnline ? '🟢' : '⚪'}</td>
                <td style={td}>€{p.priceFrom}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
const th: React.CSSProperties = { padding: 10, fontSize: 12, fontWeight: 700, color: '#666', borderBottom: '1px solid #eee' };
const td: React.CSSProperties = { padding: 10, fontSize: 14, borderBottom: '1px solid #f4f4f4' };
