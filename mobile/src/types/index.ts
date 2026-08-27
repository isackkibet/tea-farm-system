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
  status: string;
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
