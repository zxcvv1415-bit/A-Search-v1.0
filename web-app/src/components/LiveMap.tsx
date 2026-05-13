import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { useEffect } from 'react';
import L from 'leaflet';
import type { ProviderDTO } from '../services/api';

// Fix default icon path for Vite
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function RecenterOnChange({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => { map.flyTo(center, 12); }, [center, map]);
  return null;
}

export default function LiveMap({ providers, center, selectedId, onSelect }: {
  providers: ProviderDTO[]; center: [number, number]; selectedId: string | null; onSelect: (slug: string) => void;
}) {
  return (
    <MapContainer center={center} zoom={12} style={{ height: '100%', width: '100%' }}>
      <RecenterOnChange center={center} />
      <TileLayer attribution='© OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {providers.map((p) => (
        <Marker key={p.slug} position={[p.lat, p.lng]} eventHandlers={{ click: () => onSelect(p.slug) }}>
          <Popup>
            <strong>{p.name}</strong><br />
            ⭐ {p.ratingAvg.toFixed(1)} · {p.distance?.toFixed(1)} km<br />
            from €{p.priceFrom}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
