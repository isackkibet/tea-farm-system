import { useEffect, useRef } from 'react';
import type { TransportPickup, TransportLocation } from '../types';

interface LiveTrackingMapProps {
  pickup: TransportPickup;
  locations: TransportLocation[];
  latestLocation: TransportLocation | null;
}

export function LiveTrackingMap({ pickup, locations, latestLocation }: LiveTrackingMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const polylineRef = useRef<any>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    let cancelled = false;

    const init = async () => {
      const L = await import('leaflet');
      if (cancelled || !mapRef.current) return;

      const farmLat = pickup.farm?.latitude ?? pickup.farmLatitude;
      const farmLng = pickup.farm?.longitude ?? pickup.farmLongitude;

      const center: [number, number] = farmLat && farmLng
        ? [farmLat, farmLng]
        : latestLocation
          ? [latestLocation.latitude, latestLocation.longitude]
          : [-1.2921, 36.8219];

      const map = L.map(mapRef.current, {
        center,
        zoom: farmLat && farmLng ? 12 : 5,
        zoomControl: true,
        attributionControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      mapInstanceRef.current = map;
    };

    init();

    return () => {
      cancelled = true;
      mapInstanceRef.current?.remove();
      mapInstanceRef.current = null;
    };
  }, [pickup.id]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    let cancelled = false;

    const update = async () => {
      const L = await import('leaflet');
      if (cancelled) return;

      // Clear old markers
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      polylineRef.current?.remove();

      // Farm marker
      const farmLat = pickup.farm?.latitude ?? pickup.farmLatitude;
      const farmLng = pickup.farm?.longitude ?? pickup.farmLongitude;
      if (farmLat && farmLng) {
        const farmIcon = L.divIcon({
          html: '<div style="background:#16a34a;width:12px;height:12px;border-radius:50%;border:2px solid white;box-shadow:0 1px 3px rgba(0,0,0,0.3)"></div>',
          className: '',
          iconSize: [12, 12],
          iconAnchor: [6, 6],
        });
        const farmMarker = L.marker([farmLat, farmLng], { icon: farmIcon })
          .addTo(map)
          .bindPopup(`<b>${pickup.farm?.name ?? 'Farm'}</b><br/>Pickup point`);
        markersRef.current.push(farmMarker);
      }

      // Destination marker (if coordinates available)
      if (pickup.destLatitude && pickup.destLongitude) {
        const destIcon = L.divIcon({
          html: '<div style="background:#7c3aed;width:12px;height:12px;border-radius:50%;border:2px solid white;box-shadow:0 1px 3px rgba(0,0,0,0.3)"></div>',
          className: '',
          iconSize: [12, 12],
          iconAnchor: [6, 6],
        });
        const destMarker = L.marker([pickup.destLatitude, pickup.destLongitude], { icon: destIcon })
          .addTo(map)
          .bindPopup(`<b>Destination</b><br/>${pickup.destination}`);
        markersRef.current.push(destMarker);
      }

      // GPS track polyline
      if (locations.length > 1) {
        const latLngs = locations.map((l) => [l.latitude, l.longitude] as [number, number]);
        polylineRef.current = L.polyline(latLngs, { color: '#16a34a', weight: 3, opacity: 0.7 }).addTo(map);
      }

      // Driver location marker (latest)
      if (latestLocation) {
        const isDriving = latestLocation.mode === 'DRIVING';
        const driverIcon = L.divIcon({
          html: `<div style="background:${isDriving ? '#f59e0b' : '#6b7280'};width:16px;height:16px;border-radius:50%;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center">
            <span style="color:white;font-size:8px;font-weight:bold">T</span>
          </div>`,
          className: '',
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });
        const driverMarker = L.marker(
          [latestLocation.latitude, latestLocation.longitude],
          { icon: driverIcon },
        )
          .addTo(map)
          .bindPopup(
            `<b>Tea Lorry</b><br/>` +
            `Status: ${isDriving ? 'Driving' : 'Stationary'}<br/>` +
            (latestLocation.speed ? `Speed: ${latestLocation.speed.toFixed(1)} km/h<br/>` : '') +
            `Updated: ${new Date(latestLocation.recordedAt).toLocaleTimeString()}`
          );
        markersRef.current.push(driverMarker);
      }

      // Fit bounds
      const allPoints: [number, number][] = [];
      if (farmLat && farmLng) allPoints.push([farmLat, farmLng]);
      if (pickup.destLatitude && pickup.destLongitude) allPoints.push([pickup.destLatitude, pickup.destLongitude]);
      if (latestLocation) allPoints.push([latestLocation.latitude, latestLocation.longitude]);
      locations.forEach((l) => allPoints.push([l.latitude, l.longitude]));

      if (allPoints.length > 1) {
        map.fitBounds(allPoints, { padding: [40, 40] });
      }
    };

    update();

    return () => { cancelled = true; };
  }, [pickup, locations, latestLocation]);

  return (
    <div
      ref={mapRef}
      className="h-full w-full rounded-b-lg"
      style={{ minHeight: '300px' }}
    />
  );
}
