import { api } from '../api/client';
import type { Collection, FarmerProfile, Farm, ReportSummary, TeaAvailability } from '../types';

export interface FarmPayload {
  name: string;
  location: string;
  sizeAcres?: number;
  latitude?: number;
  longitude?: number;
  teaVariety?: string;
}

export const farmerService = {
  getMyProfile: () =>
    api<{ profile: FarmerProfile | null }>('/farmers/me/profile'),

  updateMyProfile: (payload: Partial<{
    nationalId: string;
    farmName: string;
    farmSizeAcres: number;
    location: string;
    latitude: number;
    longitude: number;
    teaVariety: string;
    mpesaPhone: string;
  }>) =>
    api<{ profile: FarmerProfile }>('/farmers/me/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  listPending: () =>
    api<{ farmers: Array<FarmerProfile & { id: string; name: string; phone: string }> }>(
      '/farmers?verification=PENDING&limit=50',
    ),

  listFarmers: (search?: string) => {
    const qs = new URLSearchParams({ limit: '100' });
    if (search) qs.set('search', search);
    return api<{ farmers: Array<{ id: string; name: string }> }>(`/farmers?${qs}`);
  },

  setVerification: (farmerId: string, status: 'VERIFIED' | 'REJECTED') =>
    api<{ profile: FarmerProfile }>(`/farmers/${farmerId}/verification`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};

export const farmService = {
  list: () => api<{ farms: Farm[] }>('/farms'),
  create: (payload: FarmPayload) =>
    api<{ farm: Farm }>('/farms', { method: 'POST', body: JSON.stringify(payload) }),
  remove: (id: string) => api<{ deleted: boolean }>(`/farms/${id}`, { method: 'DELETE' }),
};

export const teaService = {
  declareAvailability: (payload: { estimatedKg: number; availableDate: string }) =>
    api<{ availability: TeaAvailability }>('/tea', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  myAvailability: () => api<{ availability: TeaAvailability[] }>('/tea/me'),

  markCollected: (id: string) =>
    api<{ availability: TeaAvailability }>(`/tea/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'COLLECTED' }),
    }),

  availableTea: (params?: { lat?: number; lng?: number; radiusKm?: number }) => {
    const qs = new URLSearchParams();
    if (params?.lat !== undefined) qs.set('lat', String(params.lat));
    if (params?.lng !== undefined) qs.set('lng', String(params.lng));
    if (params?.radiusKm) qs.set('radiusKm', String(params.radiusKm));
    const suffix = qs.toString() ? `?${qs}` : '';
    return api<{ items: TeaAvailability[] }>(`/tea/available${suffix}`);
  },
};

export const collectionService = {
  create: (payload: { farmerId: string; weightKg: number; pricePerKg: number; collectionDate?: string }) =>
    api<{ collection: Collection }>('/collections', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  list: (params?: { from?: string; to?: string; farmerId?: string }) => {
    const qs = new URLSearchParams();
    if (params?.from) qs.set('from', params.from);
    if (params?.to) qs.set('to', params.to);
    if (params?.farmerId) qs.set('farmerId', params.farmerId);
    const suffix = qs.toString() ? `?${qs}` : '';
    return api<{ items: Collection[]; totals: { weightKg: number; grossAmount: number } }>(`/collections${suffix}`);
  },

  cancel: (id: string) =>
    api<{ collection: Collection }>(`/collections/${id}`, { method: 'DELETE' }),
};

export const priceService = {
  setMine: (pricePerKg: number) =>
    api<{ price: { id: string; pricePerKg: string } }>('/prices', {
      method: 'POST',
      body: JSON.stringify({ pricePerKg }),
    }),
  getMine: () => api<{ current: { pricePerKg: string } | null }>('/prices/me'),
};

export const reportService = {
  range: (from?: string, to?: string) => {
    const qs = new URLSearchParams();
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    const suffix = qs.toString() ? `?${qs}` : '';
    return api<ReportSummary>(`/reports/range${suffix}`);
  },
};
