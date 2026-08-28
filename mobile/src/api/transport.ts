import { api } from './client';
import type { TransportPickup, TransportPickupDetail, PickupStatus, TransportRoute, RouteStatus } from '../types';

function nowIso(): string {
  return new Date().toISOString();
}

const mockPickups: TransportPickup[] = [
  {
    id: 'mock-pickup-1',
    driverId: 'test-user',
    vehicleId: null,
    destination: 'Kapsoit Tea Factory',
    expectedKg: 4500,
    pickupDate: nowIso(),
    status: 'ON_THE_WAY',
    notes: 'Farm gate on the main road. Call ahead.',
    farm: {
      id: 'farm-1',
      name: 'John Kiptoo Farm',
      location: 'Kericho, Roret',
      latitude: -0.3686,
      longitude: 35.2833,
    },
    vehicle: {
      id: 'vehicle-1',
      registration: 'KDA 321X',
      vehicleType: 'LORRY',
      capacityKg: 8000,
    },
    loadingRecord: null,
  },
  {
    id: 'mock-pickup-2',
    driverId: 'test-user',
    vehicleId: null,
    destination: 'Tegat Tea Factory',
    expectedKg: 3200,
    pickupDate: nowIso(),
    status: 'ASSIGNED',
    notes: null,
    farm: {
      id: 'farm-2',
      name: 'Chepkoilel Farm',
      location: 'Kericho, Chepkoilel',
      latitude: -0.3915,
      longitude: 35.3121,
    },
    vehicle: {
      id: 'vehicle-2',
      registration: 'KCY 789B',
      vehicleType: 'LORRY',
      capacityKg: 6000,
    },
    loadingRecord: null,
  },
];

const mockDetail: TransportPickupDetail = {
  id: 'mock-pickup-1',
  destination: 'Kapsoit Tea Factory',
  expectedKg: 4500,
  pickupDate: nowIso(),
  status: 'ON_THE_WAY',
  notes: 'Farm gate on the main road. Call ahead.',
  farmLatitude: -0.3686,
  farmLongitude: 35.2833,
  farm: {
    id: 'farm-1',
    name: 'John Kiptoo Farm',
    location: 'Kericho, Roret',
    latitude: -0.3686,
    longitude: 35.2833,
  },
  vehicle: {
    id: 'vehicle-1',
    registration: 'KDA 321X',
    vehicleType: 'LORRY',
    capacityKg: 8000,
  },
  loadingRecord: {
    id: 'loading-1',
    pickupId: 'mock-pickup-1',
    expectedKg: 4500,
    actualKg: 4280,
    notes: '4 bags short due to rain',
  },
  statusLogs: [
    { id: 's3', pickupId: 'mock-pickup-1', status: 'ON_THE_WAY', note: 'Left depot', timestamp: nowIso() },
    { id: 's2', pickupId: 'mock-pickup-1', status: 'ACCEPTED', note: null, timestamp: nowIso() },
    { id: 's1', pickupId: 'mock-pickup-1', status: 'ASSIGNED', note: null, timestamp: nowIso() },
  ],
};

function normalizePickup(p: any): TransportPickup {
  return {
    ...p,
    expectedKg: Number(p.expectedKg ?? 0),
    vehicle: p.vehicle
      ? { ...p.vehicle, capacityKg: Number(p.vehicle.capacityKg ?? 0) }
      : p.vehicle,
  };
}

function normalizeDetail(p: any): TransportPickupDetail {
  return {
    ...p,
    expectedKg: Number(p.expectedKg ?? 0),
    vehicle: p.vehicle
      ? { ...p.vehicle, capacityKg: Number(p.vehicle.capacityKg ?? 0) }
      : p.vehicle,
    loadingRecord: p.loadingRecord
      ? {
          ...p.loadingRecord,
          expectedKg: Number(p.loadingRecord.expectedKg ?? 0),
          actualKg: p.loadingRecord.actualKg != null ? Number(p.loadingRecord.actualKg) : null,
        }
      : p.loadingRecord,
  };
}

export const transportService = {
  async driverPickups(): Promise<TransportPickup[]> {
    const data = await api<{ pickups: any[] }>('/transport/driver/pickups');
    return data.pickups.map(normalizePickup);
  },

  async driverPickupDetail(id: string): Promise<TransportPickupDetail> {
    const data = await api<{ pickup: any }>(`/transport/driver/pickups/${id}`);
    return normalizeDetail(data.pickup);
  },

  async updatePickupStatus(id: string, status: PickupStatus, note?: string, actualKg?: number): Promise<TransportPickupDetail> {
    const data = await api<{ pickup: any }>(`/transport/driver/pickups/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note, actualKg }),
    });
    return normalizeDetail(data.pickup);
  },

  async updateLocation(
    pickupId: string,
    latitude: number,
    longitude: number,
    speed?: number,
    mode: 'DRIVING' | 'STATIONARY' = 'DRIVING'
  ): Promise<{ received: boolean }> {
    return api(`/transport/driver/pickups/${pickupId}/location`, {
      method: 'POST',
      body: JSON.stringify({ latitude, longitude, speed, mode }),
    });
  },

  async updateLoadingRecord(
    pickupId: string,
    input: {
      actualKg?: number;
      arrivalTime?: string;
      loadingStartedAt?: string;
      loadingFinishedAt?: string;
      departureTime?: string;
      notes?: string;
    }
  ): Promise<{ record: any }> {
    return api(`/transport/driver/pickups/${pickupId}/loading`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  },

  async driverRoutes(): Promise<TransportRoute[]> {
    const data = await api<{ routes: any[] }>('/transport/driver/routes');
    return data.routes.map((r) => ({
      ...r,
      expectedKg: Number(r.expectedKg ?? 0),
      loadedKg: Number(r.loadedKg ?? 0),
      remainingKg: r.remainingKg != null ? Number(r.remainingKg) : null,
      capacityKg: r.capacityKg != null ? Number(r.capacityKg) : null,
      full: Boolean(r.full),
      stopsCount: Number(r.stopsCount ?? 0),
      doneStops: Number(r.doneStops ?? 0),
      vehicle: r.vehicle
        ? { id: r.vehicle.id, registration: r.vehicle.registration, capacityKg: Number(r.vehicle.capacityKg ?? 0) }
        : r.vehicle,
      pickups: (r.pickups ?? []).map(normalizePickup),
    }));
  },

  async driverAcceptRoute(id: string): Promise<TransportRoute> {
    const data = await api<{ route: any }>(`/transport/driver/routes/${id}/accept`, {
      method: 'POST',
    });
    return {
      ...data.route,
      expectedKg: Number(data.route.expectedKg ?? 0),
      loadedKg: Number(data.route.loadedKg ?? 0),
      remainingKg: data.route.remainingKg != null ? Number(data.route.remainingKg) : null,
      capacityKg: data.route.capacityKg != null ? Number(data.route.capacityKg) : null,
      full: Boolean(data.route.full),
      stopsCount: Number(data.route.stopsCount ?? 0),
      doneStops: Number(data.route.doneStops ?? 0),
      vehicle: data.route.vehicle
        ? { id: data.route.vehicle.id, registration: data.route.vehicle.registration, capacityKg: Number(data.route.vehicle.capacityKg ?? 0) }
        : data.route.vehicle,
      pickups: (data.route.pickups ?? []).map(normalizePickup),
    };
  },
};
