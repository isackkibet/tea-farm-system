export type Role = 'FARMER' | 'BUYER' | 'PLUCKER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  status: string;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  type: string | null;
  read: boolean;
  createdAt: string;
}

export interface Payment {
  id: string;
  direction: 'INCOMING' | 'OUTGOING';
  amount: string;
  currency: string;
  method: string;
  providerReference: string;
  purpose: string | null;
  status: 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';
  failureReason: string | null;
  initiatedAt: string;
  completedAt: string | null;
}

export interface FarmerProfile {
  id: string;
  userId: string;
  nationalId: string | null;
  farmName: string | null;
  farmSizeAcres: string | null;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  teaVariety: string | null;
  mpesaPhone: string | null;
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
}

export interface Farm {
  id: string;
  name: string;
  sizeAcres: string | null;
  location: string;
  latitude: number | null;
  longitude: number | null;
  teaVariety: string | null;
}

export interface TeaAvailability {
  id: string;
  farmerId: string;
  farmerName?: string;
  farmName?: string | null;
  location?: string | null;
  verified?: boolean;
  estimatedKg: number;
  availableDate: string;
  status: 'AVAILABLE' | 'RESERVED' | 'COLLECTED' | 'EXPIRED';
  distanceKm?: number | null;
}

export interface Collection {
  id: string;
  farmerId: string;
  buyerId: string;
  collectionDate: string;
  weightKg: string;
  pricePerKg: string;
  grossAmount: string;
  paymentStatus: 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';
  collectionStatus: 'RECORDED' | 'CONFIRMED' | 'DISPUTED' | 'CANCELLED';
  notes: string | null;
  farmer: { id: string; name: string; phone: string; farmerProfile?: { farmName: string | null } | null };
  buyer: { id: string; name: string };
}

export interface ReportSummary {
  from: string | null;
  to: string | null;
  kg: number;
  amountKes: number;
  collections: number;
  farmers: number;
  pendingKes: number;
}
