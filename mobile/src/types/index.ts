export type Role = 'FARMER' | 'BUYER' | 'PLUCKER' | 'ADMIN' | 'MANAGER';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  status: 'ACTIVE' | 'SUSPENDED';
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface TransportDriver {
  id: string;
  name: string;
  phone: string;
  licenseNumber?: string | null;
  companyName?: string | null;
  status?: string;
}

export interface TransportPickup {
  id: string;
  driverId: string | null;
  vehicleId: string | null;
  destination: string;
  expectedKg: number;
  pickupDate: string;
  status: PickupStatus;
  notes?: string | null;
  farm: {
    id: string;
    name: string;
    location: string | null;
    latitude: number | null;
    longitude: number | null;
  };
  vehicle?: {
    id: string;
    registration: string;
    vehicleType?: string | null;
    capacityKg: number;
  } | null;
  loadingRecord?: {
    id: string;
    actualKg?: number | null;
    arrivalTime?: string | null;
    departureTime?: string | null;
  } | null;
}

export type PickupStatus =
  | 'ASSIGNED'
  | 'ACCEPTED'
  | 'ON_THE_WAY'
  | 'ARRIVED'
  | 'LOADING'
  | 'LOADED'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'CANCELLED';

export type RouteStatus =
  | 'PENDING'
  | 'ASSIGNED'
  | 'ACCEPTED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export interface TransportRoute {
  id: string;
  name: string;
  destination: string;
  routeDate: string;
  status: RouteStatus;
  notes?: string | null;
  driverId: string | null;
  expectedKg: number;
  loadedKg: number;
  remainingKg: number | null;
  capacityKg: number | null;
  full: boolean;
  stopsCount: number;
  doneStops: number;
  vehicle?: {
    id: string;
    registration: string;
    capacityKg: number;
  } | null;
  pickups?: TransportPickup[];
}

export interface TransportVehicleFull {
  id: string;
  registration: string;
  vehicleType?: string | null;
  capacityKg: number;
  status?: string;
}

export interface TransportLoadingRecord {
  id: string;
  pickupId: string;
  expectedKg: number;
  actualKg?: number | null;
  arrivalTime?: string | null;
  loadingStartedAt?: string | null;
  loadingFinishedAt?: string | null;
  departureTime?: string | null;
  deliveredAt?: string | null;
  notes?: string | null;
}

export interface PickupStatusLog {
  id: string;
  pickupId: string;
  status: PickupStatus;
  note?: string | null;
  timestamp: string;
}

export interface TransportPickupDetail {
  id: string;
  destination: string;
  expectedKg: number;
  pickupDate: string;
  status: PickupStatus;
  notes?: string | null;
  farmLatitude?: number | null;
  farmLongitude?: number | null;
  farm: {
    id: string;
    name: string;
    location: string | null;
    latitude: number | null;
    longitude: number | null;
  };
  vehicle?: TransportVehicleFull | null;
  loadingRecord?: TransportLoadingRecord | null;
  statusLogs?: PickupStatusLog[];
}
