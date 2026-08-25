import { useState } from 'react';

interface MapMarker {
  id: string;
  name: string;
  subtitle: string;
  distance?: number | null;
  latitude: number | null;
  longitude: number | null;
  icon: string;
  color: string;
  verified?: boolean;
  selected?: boolean;
}

interface NearbyMapProps {
  markers: MapMarker[];
  onSelect?: (marker: MapMarker) => void;
  center?: { lat: number; lng: number };
  loading?: boolean;
}

function normalizeMarkers(markers: MapMarker[], center?: { lat: number; lng: number }) {
  if (!center) return markers.map((m) => ({ ...m, x: 50, y: 50 }));
  const coords = markers
    .filter((m) => m.latitude != null && m.longitude != null)
    .map((m) => ({ lat: m.latitude!, lng: m.longitude! }));
  if (coords.length === 0) return markers.map((m) => ({ ...m, x: 50, y: 50 }));

  const minLat = Math.min(center.lat, ...coords.map((c) => c.lat));
  const maxLat = Math.max(center.lat, ...coords.map((c) => c.lat));
  const minLng = Math.min(center.lng, ...coords.map((c) => c.lng));
  const maxLng = Math.max(center.lng, ...coords.map((c) => c.lng));

  const latRange = Math.max(maxLat - minLat, 0.01);
  const lngRange = Math.max(maxLng - minLng, 0.01);

  const pad = 10;
  return markers.map((m) => {
    if (m.latitude == null || m.longitude == null) return { ...m, x: 50, y: 50 };
    return {
      ...m,
      x: pad + ((m.longitude - minLng) / lngRange) * (100 - 2 * pad),
      y: pad + (1 - (m.latitude - minLat) / latRange) * (100 - 2 * pad),
    };
  });
}

export function NearbyMap({ markers, onSelect, center, loading }: NearbyMapProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-gray-200 bg-gray-50">
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-tea-600 border-t-transparent" />
          Loading map...
        </div>
      </div>
    );
  }

  if (markers.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50">
        <div className="text-center">
          <span className="text-3xl">🗺️</span>
          <p className="mt-2 text-sm text-gray-500">No locations to display</p>
        </div>
      </div>
    );
  }

  const positioned = normalizeMarkers(markers, center);

  return (
    <div className="relative overflow-hidden rounded-xl border border-gray-200 bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50">
      {/* Map grid lines */}
      <svg className="absolute inset-0 h-full w-full opacity-10" xmlns="http://www.w3.org/2000/svg">
        {Array.from({ length: 11 }).map((_, i) => (
          <line key={`h${i}`} x1="0" y1={`${i * 10}%`} x2="100%" y2={`${i * 10}%`} stroke="#999" strokeWidth="0.5" />
        ))}
        {Array.from({ length: 11 }).map((_, i) => (
          <line key={`v${i}`} x1={`${i * 10}%`} y1="0" x2={`${i * 10}%`} y2="100%" stroke="#999" strokeWidth="0.5" />
        ))}
      </svg>

      {/* Center marker (you) */}
      {center && (
        <div
          className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
          style={{ left: '50%', top: '50%' }}
        >
          <div className="flex flex-col items-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-lg text-white shadow-lg ring-4 ring-blue-200">
              📍
            </div>
            <span className="mt-1 rounded-md bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white shadow">
              YOU
            </span>
          </div>
        </div>
      )}

      {/* Markers */}
      {positioned.map((m) => (
        <div
          key={m.id}
          className="absolute z-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-transform hover:z-30 hover:scale-110"
          style={{ left: `${m.x}%`, top: `${m.y}%` }}
          onMouseEnter={() => setHoveredId(m.id)}
          onMouseLeave={() => setHoveredId(null)}
          onClick={() => onSelect?.(m)}
        >
          <div className="flex flex-col items-center">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-full text-sm shadow-lg transition-all ${
                hoveredId === m.id || m.selected ? 'scale-125 ring-2 ring-white' : ''
              }`}
              style={{ backgroundColor: m.color }}
            >
              {m.icon}
            </div>
            {m.distance != null && (
              <span
                className={`mt-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold text-white shadow ${
                  hoveredId === m.id ? 'opacity-100' : 'opacity-80'
                }`}
                style={{ backgroundColor: m.color }}
              >
                {m.distance.toFixed(1)} KM
              </span>
            )}
          </div>

          {/* Tooltip on hover */}
          {hoveredId === m.id && (
            <div className="absolute left-1/2 top-full z-40 mt-1 w-48 -translate-x-1/2 rounded-lg border border-gray-200 bg-white p-3 shadow-xl">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold">{m.name}</span>
                {m.verified && <span className="text-[10px] text-green-600">✓</span>}
              </div>
              <p className="mt-0.5 text-xs text-gray-500">{m.subtitle}</p>
              {m.distance != null && (
                <p className="mt-1 text-xs font-semibold text-tea-600">📍 {m.distance.toFixed(1)} km away</p>
              )}
            </div>
          )}
        </div>
      ))}

      {/* Map label */}
      <div className="absolute right-3 top-3 rounded-lg bg-white/90 px-3 py-1.5 text-xs font-semibold text-gray-600 shadow-sm backdrop-blur">
        🗺️ Nearby View
      </div>

      {/* Legend */}
      <div className="absolute bottom-3 left-3 rounded-lg bg-white/90 px-3 py-2 text-[10px] font-medium text-gray-600 shadow-sm backdrop-blur">
        {center ? '📍 Your location' : '🗺️ Set location for nearby view'}
      </div>
    </div>
  );
}

export type { MapMarker };
