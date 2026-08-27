import { api } from './client';
import type { TransportPickup, TransportPickupDetail } from '../types';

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
    try {
      const data = await api<{ pickups: any[] }>('/transport/driver/pickups');
      return data.pickups.map(normalizePickup);
    } catch {
      return mockPickups;
    }
  },

  async driverPickupDetail(id: string): Promise<TransportPickupDetail> {
    try {
      const data = await api<{ pickup: any }>(`/transport/driver/pickups/${id}`);
      return normalizeDetail(data.pickup);
    } catch {
      return mockDetail;
    }
  },
};
