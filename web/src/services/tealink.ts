import { api, download } from '../api/client';
import type {
  Collection, FarmerProfile, Farm, Payment, PluckerProfile, PluckerSchedule,
  PluckingJob, JobApplication, Receipt, ReportSummary, TeaAvailability, Rating,
  WalletEntry, FarmWorker, Attendance, ProductionRecord, PaymentApproval,
  FarmManager, FarmInvitation, FarmField, FarmActivity, FarmActivityType,
  NotificationPreferences,
  TransportVehicle, TransportDriver, TransportPickup, TransportStats,
  TransportRoute,
  TransportLocation, TransportLoadingRecord,
  Factory, WorkerPayment, WorkerPaymentSummary,
} from '../types';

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

export const paymentService = {
  initiateStk: (payload: { amount: number; phone: string; purpose?: string; teaCollectionId?: string }) =>
    api<{ payment: Payment; chargeStatus: string; displayText: string; message: string }>('/payments/stk', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  list: (params?: { status?: string; direction?: string; page?: number }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.direction) qs.set('direction', params.direction);
    if (params?.page) qs.set('page', String(params.page));
    const suffix = qs.toString() ? `?${qs}` : '';
    return api<{
      items: Payment[];
      summary: { byStatus: Array<{ status: string; count: number; totalAmount: number }> };
      pagination: { page: number; total: number; pages: number };
    }>(`/payments${suffix}`);
  },

  get: (id: string) => api<{ payment: Payment }>(`/payments/${id}`),

  verify: (id: string) => api<{ payment: Payment }>(`/payments/${id}/verify`),

  retry: (id: string) => api<{ payment: Payment; message: string }>(`/payments/${id}/retry`, {
    method: 'POST',
  }),

  receipt: (id: string) => api<{ receipt: Receipt }>(`/payments/${id}/receipt`),

  payFarmer: (teaCollectionId: string) =>
    api<{ payment: Payment; transferCode: string }>('/payments/farmer', {
      method: 'POST',
      body: JSON.stringify({ teaCollectionId }),
    }),
};

export const pluckerService = {
  getMyProfile: () => api<{ profile: PluckerProfile | null }>('/pluckers/me/profile'),

  updateMyProfile: (payload: Partial<{
    experienceYears: number;
    dailyCapacityKg: number;
    location: string;
    latitude: number;
    longitude: number;
    mpesaPhone: string;
    available: boolean;
  }>) =>
    api<{ profile: PluckerProfile }>('/pluckers/me/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getMySchedule: () => api<{ schedule: PluckerSchedule[] }>('/pluckers/me/schedule'),

  addScheduleSlot: (payload: { dayOfWeek: number; startTime: string; endTime: string }) =>
    api<{ slot: PluckerSchedule }>('/pluckers/me/schedule', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  removeScheduleSlot: (slotId: string) =>
    api<{ deleted: boolean }>(`/pluckers/me/schedule/${slotId}`, { method: 'DELETE' }),

  list: (params?: { search?: string; lat?: number; lng?: number; radiusKm?: number; available?: boolean }) => {
    const qs = new URLSearchParams({ limit: '50' });
    if (params?.search) qs.set('search', params.search);
    if (params?.lat !== undefined) qs.set('lat', String(params.lat));
    if (params?.lng !== undefined) qs.set('lng', String(params.lng));
    if (params?.radiusKm) qs.set('radiusKm', String(params.radiusKm));
    if (params?.available !== undefined) qs.set('available', String(params.available));
    return api<{ items: Array<PluckerProfile & { id: string; name: string; phone: string; distanceKm?: number | null }> }>(
      `/pluckers?${qs}`,
    );
  },

  get: (id: string) => api<{ plucker: any }>(`/pluckers/${id}`),
};

export const jobService = {
  create: (payload: {
    title: string; description?: string; farmName: string; location: string;
    latitude?: number; longitude?: number; workersNeeded: number;
    expectedDate: string; estimatedKg?: number; payPerKg: number;
  }) =>
    api<{ job: PluckingJob }>('/jobs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  list: (params?: { status?: string; search?: string; lat?: number; lng?: number }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    if (params?.lat !== undefined) qs.set('lat', String(params.lat));
    if (params?.lng !== undefined) qs.set('lng', String(params.lng));
    const suffix = qs.toString() ? `?${qs}` : '';
    return api<{ items: PluckingJob[]; pagination: { page: number; total: number; pages: number } }>(`/jobs${suffix}`);
  },

  get: (id: string) => api<{ job: PluckingJob }>(`/jobs/${id}`),

  updateStatus: (id: string, status: string) =>
    api<{ job: PluckingJob }>(`/jobs/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  complete: (id: string) =>
    api<{ job: PluckingJob }>(`/jobs/${id}/complete`, { method: 'PATCH' }),

  apply: (id: string, message?: string) =>
    api<{ application: JobApplication }>(`/jobs/${id}/apply`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),

  decideApplication: (jobId: string, appId: string, status: 'ACCEPTED' | 'REJECTED') =>
    api<{ application: JobApplication }>(`/jobs/${jobId}/applications/${appId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  myApplications: () => api<{ applications: JobApplication[] }>('/jobs/my-applications'),
};

export const ratingService = {
  rate: (payload: { toUserId: string; rating: number; comment?: string; jobId?: string; collectionId?: string }) =>
    api<{ rating: Rating }>('/ratings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  list: (userId?: string) => {
    const qs = userId ? `?userId=${userId}` : '';
    return api<{ items: Rating[]; pagination: { total: number } }>(`/ratings${qs}`);
  },
};

export const walletService = {
  list: () => api<{ entries: WalletEntry[] }>('/users/me/wallet'),
};

export const collectionRequestService = {
  list: (params?: { status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    const suffix = qs.toString() ? `?${qs}` : '';
    return api<{ items: Array<{
      id: string; estimatedKg: string; requestedDate: string; status: string;
      location: string | null; createdAt: string;
      farmer: { id: string; name: string; phone: string; farmerProfile?: { farmName: string | null; location: string | null } | null };
      buyer: { id: string; name: string; phone: string };
    }> }>(`/requests${suffix}`);
  },

  create: (payload: { buyerId: string; estimatedKg: number; requestedDate: string; location?: string }) =>
    api<{ request: any }>('/requests', { method: 'POST', body: JSON.stringify(payload) }),

  updateStatus: (id: string, status: string) =>
    api<{ request: any }>(`/requests/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  cancel: (id: string) =>
    api<{ request: any }>(`/requests/${id}/cancel`, { method: 'PATCH' }),
};

export const farmWorkerService = {
  list: (farmId: string) =>
    api<{ workers: FarmWorker[] }>(`/farm-workers?farmId=${farmId}`),

  get: (id: string) =>
    api<{ worker: FarmWorker; stats: any; recentAttendance: Attendance[] }>(`/farm-workers/${id}`),

  create: (payload: { farmId: string; name: string; phone?: string; role?: string; payPerKg?: number; dailyRate?: number }) =>
    api<{ worker: FarmWorker }>('/farm-workers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id: string, payload: Partial<{ name: string; phone: string; role: string; payPerKg: number; dailyRate: number; status: string }>) =>
    api<{ worker: FarmWorker }>(`/farm-workers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  remove: (id: string) =>
    api<{ deleted: boolean }>(`/farm-workers/${id}`, { method: 'DELETE' }),
};

export const attendanceService = {
  list: (params: { farmId: string; date?: string; from?: string; to?: string; fieldId?: string }) => {
    const qs = new URLSearchParams({ farmId: params.farmId });
    if (params.date) qs.set('date', params.date);
    if (params.from) qs.set('from', params.from);
    if (params.to) qs.set('to', params.to);
    if (params.fieldId) qs.set('fieldId', params.fieldId);
    return api<{ attendance: Attendance[] }>(`/attendance?${qs}`);
  },

  checkIn: (workerId: string, date?: string, status?: string, fieldId?: string, gps?: { lat: number; lng: number }) =>
    api<{ attendance: Attendance; distanceM: number | null }>('/attendance/check-in', {
      method: 'POST',
      body: JSON.stringify({ workerId, date, status, fieldId, ...gps }),
    }),

  checkOut: (workerId: string, date?: string, gps?: { lat: number; lng: number }) =>
    api<{ attendance: Attendance }>('/attendance/check-out', {
      method: 'POST',
      body: JSON.stringify({ workerId, date, ...gps }),
    }),

  bulkCheckIn: (workerIds: string[], date?: string, status?: string, fieldId?: string) =>
    api<{ attendance: Attendance[]; count: number }>('/attendance/bulk', {
      method: 'POST',
      body: JSON.stringify({ workerIds, date, status, fieldId }),
    }),
};

export const productionService = {
  list: (params: { farmId?: string; workerId?: string; date?: string; from?: string; to?: string }) => {
    const qs = new URLSearchParams();
    if (params.farmId) qs.set('farmId', params.farmId);
    if (params.workerId) qs.set('workerId', params.workerId);
    if (params.date) qs.set('date', params.date);
    if (params.from) qs.set('from', params.from);
    if (params.to) qs.set('to', params.to);
    return api<{ records: ProductionRecord[]; totals: { kg: number; pay: number; count: number } }>(`/production?${qs}`);
  },

  summary: (farmId: string, from?: string, to?: string) => {
    const qs = new URLSearchParams({ farmId });
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    return api<any>(`/production/summary?${qs}`);
  },

  record: (payload: { workerId: string; date?: string; weightKg: number; payPerKg?: number; notes?: string; fieldId?: string; factoryId?: string; lorryId?: string; destination?: string }) =>
    api<{ record: ProductionRecord }>('/production', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  bulkRecord: (records: Array<{ workerId: string; weightKg: number; payPerKg?: number; notes?: string; fieldId?: string }>, date?: string) =>
    api<{ records: ProductionRecord[]; count: number }>('/production/bulk', {
      method: 'POST',
      body: JSON.stringify({ records, date }),
    }),

  approvals: (farmId: string, status?: string) => {
    const qs = new URLSearchParams({ farmId });
    if (status) qs.set('status', status);
    return api<{ approvals: PaymentApproval[] }>(`/production/approvals?${qs}`);
  },

  createApproval: (payload: { workerId: string; amount: number; period?: string; notes?: string }) =>
    api<{ approval: PaymentApproval }>('/production/approvals', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateApproval: (id: string, status: string) =>
    api<{ approval: PaymentApproval }>(`/production/approvals/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};

export const farmManagerService = {
  invite: (payload: {
    farmId: string; email: string;
    canManageWorkers?: boolean; canManageAttendance?: boolean;
    canManageProduction?: boolean; canViewReports?: boolean;
    canManagePayments?: boolean; canManageSettings?: boolean; canInviteManagers?: boolean;
  }) =>
    api<{ invitation: FarmInvitation }>('/farm-managers/invite', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  list: (farmId?: string) => {
    const qs = farmId ? `?farmId=${farmId}` : '';
    return api<{ managers: FarmManager[] }>(`/farm-managers${qs}`);
  },

  updatePermissions: (id: string, payload: Partial<{
    canManageWorkers: boolean; canManageAttendance: boolean;
    canManageProduction: boolean; canViewReports: boolean;
    canManagePayments: boolean; canManageSettings: boolean; canInviteManagers: boolean;
  }>) =>
    api<{ manager: FarmManager }>(`/farm-managers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  revoke: (id: string) =>
    api<{ deleted: boolean }>(`/farm-managers/${id}`, { method: 'DELETE' }),

  acceptInvitation: (invitationId: string) =>
    api<{ manager: FarmManager }>('/farm-managers/accept', {
      method: 'POST',
      body: JSON.stringify({ invitationId }),
    }),

  rejectInvitation: (invitationId: string) =>
    api<{ rejected: boolean }>('/farm-managers/reject', {
      method: 'POST',
      body: JSON.stringify({ invitationId }),
    }),

  myInvitations: () =>
    api<{ invitations: FarmInvitation[] }>('/farm-managers/invitations'),

  myManagedFarms: () =>
    api<{ farms: Array<FarmManager & { farm: Farm & { _count: { workers: number } } }> }>('/farm-managers/my-farms'),
};

export const farmFieldService = {
  list: (farmId: string) =>
    api<{ fields: FarmField[] }>(`/farm-fields?farmId=${farmId}`),

  get: (id: string) =>
    api<{ field: FarmField & { farm: Farm } }>(`/farm-fields/${id}`),

  create: (payload: { farmId: string; name: string; areaAcres?: number; teaVariety?: string; latitude?: number; longitude?: number; notes?: string }) =>
    api<{ field: FarmField }>('/farm-fields', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id: string, payload: Partial<{ name: string; areaAcres: number; teaVariety: string; latitude: number; longitude: number; notes: string }>) =>
    api<{ field: FarmField }>(`/farm-fields/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  remove: (id: string) =>
    api<{ deleted: boolean }>(`/farm-fields/${id}`, { method: 'DELETE' }),

  stats: (farmId: string) =>
    api<{ fields: FarmField[]; totalFields: number; totalArea: number }>(`/farm-fields/stats?farmId=${farmId}`),
};

export const farmActivityService = {
  list: (params: { farmId: string; fieldId?: string; activityType?: string; from?: string; to?: string; page?: number }) => {
    const qs = new URLSearchParams({ farmId: params.farmId });
    if (params.fieldId) qs.set('fieldId', params.fieldId);
    if (params.activityType) qs.set('activityType', params.activityType);
    if (params.from) qs.set('from', params.from);
    if (params.to) qs.set('to', params.to);
    if (params.page) qs.set('page', String(params.page));
    return api<{ activities: FarmActivity[]; pagination: { page: number; total: number; pages: number } }>(`/farm-activities?${qs}`);
  },

  get: (id: string) =>
    api<{ activity: FarmActivity }>(`/farm-activities/${id}`),

  create: (payload: { farmId: string; fieldId?: string; activityType: FarmActivityType; description?: string; date: string; cost?: number; workerIds?: string[] }) =>
    api<{ activity: FarmActivity }>('/farm-activities', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id: string, payload: Partial<{ fieldId: string | null; activityType: FarmActivityType; description: string; date: string; cost: number; workerIds: string[] }>) =>
    api<{ activity: FarmActivity }>(`/farm-activities/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  remove: (id: string) =>
    api<{ deleted: boolean }>(`/farm-activities/${id}`, { method: 'DELETE' }),

  summary: (farmId: string, from?: string, to?: string) => {
    const qs = new URLSearchParams({ farmId });
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    return api<{ totalActivities: number; totalCost: number; byType: Record<string, { count: number; totalCost: number }> }>(`/farm-activities/summary?${qs}`);
  },
};

export const farmAnalyticsService = {
  dashboard: (farmId: string, from?: string, to?: string) => {
    const qs = new URLSearchParams({ farmId });
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    return api<any>(`/farm-analytics/dashboard?${qs}`);
  },

  fieldComparison: (farmId: string, from?: string, to?: string) => {
    const qs = new URLSearchParams({ farmId });
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    return api<any>(`/farm-analytics/fields?${qs}`);
  },

  workerRankings: (farmId: string, from?: string, to?: string) => {
    const qs = new URLSearchParams({ farmId });
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    return api<any>(`/farm-analytics/workers?${qs}`);
  },
};

export const farmAiService = {
  chat: (farmId: string, message: string) =>
    api<{ response: string; intent: string; period: string }>('/farm-ai/chat', {
      method: 'POST',
      body: JSON.stringify({ farmId, message }),
    }),
};

export const weatherService = {
  forecast: (lat: number, lon: number, days = 7) =>
    api<{ daily: any[]; alerts: any[]; advice: string[] }>(`/weather/forecast?lat=${lat}&lon=${lon}&days=${days}`),

  today: (lat: number, lon: number) =>
    api<any>(`/weather/today?lat=${lat}&lon=${lon}`),

  historical: (lat: number, lon: number, startDate: string, endDate: string) =>
    api<{ daily: any[] }>(`/weather/historical?lat=${lat}&lon=${lon}&start_date=${startDate}&end_date=${endDate}`),
};

const dateStamp = () => new Date().toISOString().slice(0, 10);

export const notificationService = {
  getPreferences: () =>
    api<{ prefs: NotificationPreferences; deliveries: any[] }>('/notifications/preferences'),

  updatePreferences: (data: Partial<NotificationPreferences>) =>
    api<{ prefs: NotificationPreferences }>('/notifications/preferences', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};

export const farmReportService = {
  production: (farmId: string, from?: string, to?: string) => {
    const qs = new URLSearchParams({ farmId });
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    return download(`/farm-reports/production?${qs}`, `production-${dateStamp()}.csv`);
  },

  attendance: (farmId: string, from?: string, to?: string) => {
    const qs = new URLSearchParams({ farmId });
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    return download(`/farm-reports/attendance?${qs}`, `attendance-${dateStamp()}.csv`);
  },

  workers: (farmId: string, from?: string, to?: string) => {
    const qs = new URLSearchParams({ farmId });
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    return download(`/farm-reports/workers?${qs}`, `workers-${dateStamp()}.csv`);
  },

  expenses: (farmId: string, from?: string, to?: string) => {
    const qs = new URLSearchParams({ farmId });
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    return download(`/farm-reports/expenses?${qs}`, `expenses-${dateStamp()}.csv`);
  },

  full: (farmId: string, from?: string, to?: string) => {
    const qs = new URLSearchParams({ farmId });
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    return download(`/farm-reports/full?${qs}`, `farm-report-${dateStamp()}.txt`);
  },
};

//  Phase 6J: Transport & Lorry Tracking 

export const vehicleService = {
  list: () => api<{ vehicles: TransportVehicle[] }>('/transport/vehicles'),

  create: (payload: {
    registration: string; vehicleType?: string; capacityKg: number;
    companyName?: string; phone?: string; notes?: string;
  }) =>
    api<{ vehicle: TransportVehicle }>('/transport/vehicles', {
      method: 'POST', body: JSON.stringify(payload),
    }),

  get: (id: string) => api<{ vehicle: TransportVehicle & { pickups: TransportPickup[] } }>(`/transport/vehicles/${id}`),

  update: (id: string, payload: Partial<{
    registration: string; vehicleType: string; capacityKg: number;
    companyName: string; phone: string; status: string; notes: string;
  }>) =>
    api<{ vehicle: TransportVehicle }>(`/transport/vehicles/${id}`, {
      method: 'PATCH', body: JSON.stringify(payload),
    }),

  remove: (id: string) => api<{ deleted: boolean }>(`/transport/vehicles/${id}`, { method: 'DELETE' }),
};

export const driverService = {
  list: () => api<{ drivers: TransportDriver[] }>('/transport/drivers'),

  create: (payload: {
    name: string; phone: string; licenseNumber?: string;
    companyName?: string; notes?: string;
  }) =>
    api<{ driver: TransportDriver }>('/transport/drivers', {
      method: 'POST', body: JSON.stringify(payload),
    }),

  get: (id: string) =>
    api<{ driver: TransportDriver & { pickups: TransportPickup[] } }>(`/transport/drivers/${id}`),

  update: (id: string, payload: Partial<{
    name: string; phone: string; licenseNumber: string;
    companyName: string; notes: string;
  }>) =>
    api<{ driver: TransportDriver }>(`/transport/drivers/${id}`, {
      method: 'PATCH', body: JSON.stringify(payload),
    }),

  remove: (id: string) => api<{ deleted: boolean }>(`/transport/drivers/${id}`, { method: 'DELETE' }),
};

export const pickupService = {
  list: (params?: { status?: string; farmId?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.farmId) qs.set('farmId', params.farmId);
    const suffix = qs.toString() ? `?${qs}` : '';
    return api<{ pickups: TransportPickup[] }>(`/transport/pickups${suffix}`);
  },

  create: (payload: {
    farmId: string; driverId?: string; vehicleId?: string;
    destination: string; expectedKg: number; pickupDate: string; notes?: string;
  }) =>
    api<{ pickup: TransportPickup }>('/transport/pickups', {
      method: 'POST', body: JSON.stringify(payload),
    }),

  get: (id: string) => api<{ pickup: TransportPickup }>(`/transport/pickups/${id}`),

  updateStatus: (id: string, status: string, note?: string) =>
    api<{ pickup: TransportPickup }>(`/transport/pickups/${id}/status`, {
      method: 'PATCH', body: JSON.stringify({ status, note }),
    }),

  assignDriver: (id: string, driverId: string, vehicleId?: string) =>
    api<{ pickup: TransportPickup }>(`/transport/pickups/${id}/assign`, {
      method: 'PATCH', body: JSON.stringify({ driverId, vehicleId }),
    }),
};

export const routeService = {
  list: () => api<{ routes: TransportRoute[] }>('/transport/routes'),

  get: (id: string) => api<{ route: TransportRoute }>(`/transport/routes/${id}`),

  create: (payload: {
    name: string; destination: string; routeDate: string;
    driverId?: string; vehicleId?: string; notes?: string;
    stops: { farmId: string; expectedKg: number; notes?: string }[];
  }) =>
    api<{ route: TransportRoute }>('/transport/routes', {
      method: 'POST', body: JSON.stringify(payload),
    }),

  assignDriver: (id: string, driverId: string, vehicleId?: string) =>
    api<{ route: TransportRoute }>(`/transport/routes/${id}/assign`, {
      method: 'PATCH', body: JSON.stringify({ driverId, vehicleId }),
    }),

  cancel: (id: string) =>
    api<{ route: TransportRoute }>(`/transport/routes/${id}/cancel`, { method: 'POST' }),
};

export const trackingService = {
  getLatest: (pickupId: string) =>
    api<{ location: TransportLocation | null }>(`/transport/pickups/${pickupId}/location`),

  getHistory: (pickupId: string) =>
    api<{ locations: TransportLocation[] }>(`/transport/pickups/${pickupId}/locations`),

  postLocation: (pickupId: string, payload: {
    latitude: number; longitude: number; speed?: number; mode?: string;
  }) =>
    api<{ received: boolean }>(`/transport/pickups/${pickupId}/location`, {
      method: 'POST', body: JSON.stringify(payload),
    }),
};

export const loadingService = {
  get: (pickupId: string) =>
    api<{ record: TransportLoadingRecord | null }>(`/transport/pickups/${pickupId}/loading`),

  upsert: (pickupId: string, payload: Partial<{
    actualKg: number; arrivalTime: string; loadingStartedAt: string;
    loadingFinishedAt: string; departureTime: string; deliveredAt: string; notes: string;
  }>) =>
    api<{ record: TransportLoadingRecord }>(`/transport/pickups/${pickupId}/loading`, {
      method: 'PUT', body: JSON.stringify(payload),
    }),
};

export const transportService = {
  stats: () => api<TransportStats>('/transport/stats'),
};

//  Factory Prices 

export const factoryService = {
  list: (farmId?: string) => {
    const qs = farmId ? `?farmId=${farmId}` : '';
    return api<{ factories: Factory[] }>(`/factories${qs}`);
  },

  create: (payload: {
    farmId: string; name: string; location?: string;
    pluckingPricePerKg: number; factoryPricePerKg: number; notes?: string;
  }) =>
    api<{ factory: Factory }>('/factories', { method: 'POST', body: JSON.stringify(payload) }),

  get: (id: string) => api<{ factory: Factory }>(`/factories/${id}`),

  update: (id: string, payload: Partial<{
    name: string; location: string; pluckingPricePerKg: number;
    factoryPricePerKg: number; notes: string; active: boolean;
  }>) =>
    api<{ factory: Factory }>(`/factories/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),

  remove: (id: string) => api<{ deleted: boolean }>(`/factories/${id}`, { method: 'DELETE' }),
};

//  Worker Payments 

export const workerPaymentService = {
  list: (params?: { farmId?: string; workerId?: string; from?: string; to?: string }) => {
    const qs = new URLSearchParams();
    if (params?.farmId) qs.set('farmId', params.farmId);
    if (params?.workerId) qs.set('workerId', params.workerId);
    if (params?.from) qs.set('from', params.from);
    if (params?.to) qs.set('to', params.to);
    const suffix = qs.toString() ? `?${qs}` : '';
    return api<{ items: WorkerPayment[]; totals: { totalAmount: number; totalBonus: number; count: number } }>(`/worker-payments${suffix}`);
  },

  create: (payload: {
    workerId: string; farmId: string; amount: number;
    bonus?: number; period?: string; description?: string;
  }) =>
    api<{ payment: WorkerPayment }>('/worker-payments', { method: 'POST', body: JSON.stringify(payload) }),

  summary: (farmId: string) =>
    api<{ workers: WorkerPaymentSummary[] }>(`/worker-payments/summary?farmId=${farmId}`),

  remove: (id: string) => api<{ deleted: boolean }>(`/worker-payments/${id}`, { method: 'DELETE' }),
};

//  Enhanced Production 

export const productionDashboardService = {
  get: (farmId: string) =>
    api<any>(`/production/dashboard?farmId=${farmId}`),
};
