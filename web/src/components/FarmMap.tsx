import { useEffect, useRef } from 'react';
import type { Farm, FarmField } from '../types';

interface FarmMapProps {
  farm: Farm;
  fields?: FarmField[];
  onFieldClick?: (field: FarmField) => void;
  height?: string;
}

export function FarmMap({ farm, fields = [], onFieldClick, height = '400px' }: FarmMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;
    if (!farm.latitude || !farm.longitude) return;

    let cancelled = false;

    import('leaflet').then((L) => {
      if (cancelled || !mapRef.current) return;

      const map = L.map(mapRef.current, {
        center: [farm.latitude!, farm.longitude!],
        zoom: 14,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);

      const farmIcon = L.divIcon({
        html: '<div style="background:#059669;color:white;border-radius:50%;width:32px;height:32px;display:flex;align-items:center;justify-content:center;font-size:18px;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.3);">🌿</div>',
        className: '',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      L.marker([farm.latitude!, farm.longitude!], { icon: farmIcon })
        .addTo(map)
        .bindPopup(`<b>${farm.name}</b><br>${farm.location ?? ''}`)
        .openPopup();

      fields.forEach((field) => {
        if (field.latitude && field.longitude) {
          const fieldIcon = L.divIcon({
            html: `<div style="background:#2563eb;color:white;border-radius:6px;padding:2px 6px;font-size:11px;font-weight:600;white-space:nowrap;border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.2);">${field.name}</div>`,
            className: '',
            iconSize: [0, 0],
            iconAnchor: [0, -10],
          });

          L.marker([field.latitude, field.longitude], { icon: fieldIcon })
            .addTo(map)
            .bindPopup(
              `<b>${field.name}</b>` +
              (field.areaAcres ? `<br>Area: ${field.areaAcres} acres` : '') +
              (field.teaVariety ? `<br>Variety: ${field.teaVariety}` : ''),
            )
            .on('click', () => onFieldClick?.(field));
        }
      });

      if (fields.length > 1) {
        const fieldCoords = fields
          .filter((f) => f.latitude && f.longitude)
          .map((f) => [f.latitude!, f.longitude!] as [number, number]);
        if (fieldCoords.length > 1) {
          map.fitBounds(fieldCoords, { padding: [40, 40] });
        }
      }

      mapInstanceRef.current = map;
    });

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [farm.latitude, farm.longitude, farm.name, farm.location, fields, onFieldClick]);

  if (!farm.latitude || !farm.longitude) {
    return (
      <div
        className="flex items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50"
        style={{ height }}
      >
        <div className="text-center">
          <p className="text-sm text-gray-500">📍 No GPS coordinates set</p>
          <p className="mt-1 text-xs text-gray-400">Add coordinates to farm to see it on the map</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mapRef}
      className="overflow-hidden rounded-xl border border-gray-200"
      style={{ height }}
    />
  );
}
