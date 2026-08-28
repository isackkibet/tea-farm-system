export type Role = 'FARMER' | 'BUYER' | 'PLUCKER' | 'ADMIN' | 'MANAGER';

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
  initiatorId: string;
  recipientUserId: string | null;
  teaCollectionId: string | null;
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
  initiator?: { id: string; name: string };
  recipientUser?: { id: string; name: string };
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
  latitude?: number | null;
  longitude?: number | null;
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

export interface Receipt {
  receiptNumber: string;
  reference: string;
  date: string;
  type: 'INCOMING' | 'OUTGOING';
  amount: number;
  currency: string;
  from: { name: string; email: string; phone?: string };
  to: { name: string; email: string; phone?: string };
  collection: {
    weightKg: number;
    pricePerKg: number;
    total: number;
    date: string;
    farmer?: string;
    buyer?: string;
  } | null;
  provider: string;
  method: string;
  status: string;
}

export interface PaymentSummary {
  status: string;
  count: number;
  totalAmount: number;
}

export interface PluckerProfile {
  id: string;
  userId: string;
  experienceYears: number;
  dailyCapacityKg: string;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  available: boolean;
  rating: number;
  verified: boolean;
  mpesaPhone: string | null;
}

export interface PluckerSchedule {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  active: boolean;
}

export interface PluckingJob {
  id: string;
  farmerId: string;
  buyerId: string | null;
  title: string;
  description: string | null;
  farmName: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  workersNeeded: number;
  expectedDate: string;
  estimatedKg: string | null;
  payPerKg: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  createdAt: string;
  farmer?: { id: string; name: string; phone?: string };
  buyer?: { id: string; name: string; phone?: string };
  applications?: JobApplication[];
  applicationCount?: number;
  acceptedCount?: number;
  distanceKm?: number | null;
}

export interface JobApplication {
  id: string;
  jobId: string;
  pluckerId: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'COMPLETED';
  message: string | null;
  appliedAt: string;
  decidedAt: string | null;
  plucker?: { id: string; name: string; phone: string; pluckerProfile?: { experienceYears: number; dailyCapacityKg: string; rating: number } | null };
  job?: PluckingJob;
}

export interface Rating {
  id: string;
  fromUserId: string;
  toUserId: string;
  rating: number;
  comment: string | null;
  jobId: string | null;
  collectionId: string | null;
  createdAt: string;
  fromUser?: { id: string; name: string };
  toUser?: { id: string; name: string };
}

export interface WalletEntry {
  id: string;
  direction: 'CREDIT' | 'DEBIT';
  amount: string;
  reference: string | null;
  description: string | null;
  createdAt: string;
}

export interface FarmWorker {
  id: string;
  farmId: string;
  name: string;
  phone: string | null;
  role: string;
  payPerKg: string;
  dailyRate: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'TERMINATED';
  joinedAt: string;
  _count?: { attendance: number; productions: number };
}

export interface Attendance {
  id: string;
  workerId: string;
  worker?: { id: string; name: string; role: string };
  fieldId?: string | null;
  field?: { id: string; name: string } | null;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'LEAVE';
  checkInTime: string | null;
  checkOutTime: string | null;
  hoursWorked: string | null;
  checkInLat?: number | null;
  checkInLng?: number | null;
  checkOutLat?: number | null;
  checkOutLng?: number | null;
  distanceM?: number | null;
  notes: string | null;
}

export interface ProductionRecord {
  id: string;
  workerId: string;
  worker?: { id: string; name: string; role: string };
  fieldId?: string | null;
  field?: { id: string; name: string } | null;
  factoryId?: string | null;
  factory?: { id: string; name: string } | null;
  lorryId?: string | null;
  lorry?: { id: string; registration: string } | null;
  date: string;
  weightKg: string;
  payPerKg: string;
  factoryPricePerKg?: string | null;
  bonusPerKg?: string | null;
  totalPay: string;
  totalBonus?: string | null;
  destination?: string | null;
  notes: string | null;
}

export interface PaymentApproval {
  id: string;
  workerId: string;
  worker?: { id: string; name: string; phone: string | null };
  amount: string;
  period: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'PAID';
  approvedBy: string | null;
  approvedAt: string | null;
  paidAt: string | null;
  notes: string | null;
  createdAt: string;
}

export interface FarmManager {
  id: string;
  farmId: string;
  userId: string;
  canManageWorkers: boolean;
  canManageAttendance: boolean;
  canManageProduction: boolean;
  canViewReports: boolean;
  canManagePayments: boolean;
  canManageSettings: boolean;
  canInviteManagers: boolean;
  createdAt: string;
  user?: { id: string; name: string; email: string; phone: string };
  farm?: { id: string; name: string; location?: string | null };
}

export interface FarmInvitation {
  id: string;
  farmId: string;
  senderId: string;
  recipientId: string | null;
  recipientEmail: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | 'CANCELLED';
  canManageWorkers: boolean;
  canManageAttendance: boolean;
  canManageProduction: boolean;
  canViewReports: boolean;
  canManagePayments: boolean;
  canManageSettings: boolean;
  canInviteManagers: boolean;
  createdAt: string;
  expiresAt: string;
  farm?: { id: string; name: string; location?: string | null; sizeAcres?: string | null };
  sender?: { id: string; name: string };
}

export interface FarmField {
  id: string;
  farmId: string;
  name: string;
  areaAcres: string | null;
  teaVariety: string | null;
  latitude: number | null;
  longitude: number | null;
  notes: string | null;
  createdAt: string;
  _count?: { activities: number; productions: number; attendance: number };
}

export type FarmActivityType =
  | 'FERTILIZER' | 'SPRAYING' | 'WEEDING' | 'PRUNING' | 'PLANTING'
  | 'HARVESTING' | 'SOIL_TREATMENT' | 'MAINTENANCE' | 'OTHER';

export interface FarmActivity {
  id: string;
  farmId: string;
  fieldId: string | null;
  activityType: FarmActivityType;
  description: string | null;
  date: string;
  cost: string | null;
  recordedById: string | null;
  createdAt: string;
  field?: { id: string; name: string } | null;
  workers?: Array<{ id: string; worker: { id: string; name: string; role: string } }>;
  recordedBy?: { id: string; name: string } | null;
}

export interface NotificationPreferences {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
  pushEnabled: boolean;
  quietStartHour: number | null;
  quietEndHour: number | null;
}

//  Phase 6J: Transport & Lorry Tracking 

export type VehicleStatus = 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE';
export type PickupStatusType =
  | 'ASSIGNED' | 'ACCEPTED' | 'ON_THE_WAY' | 'ARRIVED'
  | 'LOADING' | 'LOADED' | 'IN_TRANSIT' | 'DELIVERED' | 'CANCELLED';
export type RouteStatusType =
  | 'PENDING' | 'ASSIGNED' | 'ACCEPTED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type TrackingMode = 'DRIVING' | 'STATIONARY';

export interface TransportVehicle {
  id: string;
  ownerId: string;
  registration: string;
  vehicleType: string;
  capacityKg: string;
  companyName: string | null;
  phone: string | null;
  status: VehicleStatus;
  notes: string | null;
  createdAt: string;
  _count?: { pickups: number };
}

export interface TransportDriver {
  id: string;
  ownerId: string;
  name: string;
  phone: string;
  licenseNumber: string | null;
  companyName: string | null;
  notes: string | null;
  createdAt: string;
  _count?: { pickups: number };
  pickups?: TransportPickup[];
}

export interface TransportStatusLog {
  id: string;
  pickupId: string;
  status: PickupStatusType;
  note: string | null;
  timestamp: string;
}

export interface TransportLocation {
  id: string;
  pickupId: string;
  latitude: number;
  longitude: number;
  speed: number | null;
  mode: TrackingMode;
  recordedAt: string;
}

export interface TransportLoadingRecord {
  id: string;
  pickupId: string;
  expectedKg: string;
  actualKg: string | null;
  arrivalTime: string | null;
  loadingStartedAt: string | null;
  loadingFinishedAt: string | null;
  departureTime: string | null;
  deliveredAt: string | null;
  notes: string | null;
}

export interface TransportPickup {
  id: string;
  farmId: string;
  createdById: string;
  driverId: string | null;
  vehicleId: string | null;
  destination: string;
  expectedKg: string;
  pickupDate: string;
  status: PickupStatusType;
  notes: string | null;
  farmLatitude: number | null;
  farmLongitude: number | null;
  destLatitude: number | null;
  destLongitude: number | null;
  createdAt: string;
  farm?: { id: string; name: string; location?: string | null; latitude?: number | null; longitude?: number | null };
  createdBy?: { id: string; name: string; phone?: string };
  driver?: TransportDriver | null;
  vehicle?: TransportVehicle | null;
  routeId?: string | null;
  route?: TransportRoute | null;
  statusLogs?: TransportStatusLog[];
  locations?: TransportLocation[];
  loadingRecord?: TransportLoadingRecord | null;
  _count?: { pickups: number };
}

export interface TransportRoute {
  id: string;
  createdById: string;
  name: string;
  destination: string;
  routeDate: string;
  driverId: string | null;
  vehicleId: string | null;
  status: RouteStatusType;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  expectedKg: number;
  loadedKg: number;
  remainingKg: number | null;
  capacityKg: number | null;
  full: boolean;
  stopsCount: number;
  doneStops: number;
  driver?: TransportDriver | null;
  vehicle?: TransportVehicle | null;
  pickups?: (TransportPickup & { farm?: { id: string; name: string; location?: string | null } })[];
}

export interface TransportStats {
  totalVehicles: number;
  totalDrivers: number;
  activePickups: number;
  todayPickups: number;
  completedToday: number;
  activePickupList: TransportPickup[];
}

export interface Factory {
  id: string;
  farmId: string;
  name: string;
  location: string | null;
  pluckingPricePerKg: string;
  factoryPricePerKg: string;
  notes: string | null;
  active: boolean;
  createdAt: string;
  _count?: { productions: number };
  farm?: { id: string; name: string };
}

export interface WorkerPayment {
  id: string;
  workerId: string;
  worker?: { id: string; name: string; phone: string | null };
  farmId: string;
  farm?: { id: string; name: string };
  amount: string;
  bonus: string;
  period: string | null;
  description: string | null;
  paidAt: string;
  createdAt: string;
}

export interface WorkerPaymentSummary {
  id: string;
  name: string;
  phone: string | null;
  totalPlucked: number;
  totalEarned: number;
  totalBonusEarned: number;
  totalPaid: number;
  totalBonusPaid: number;
  balance: number;
  bonusBalance: number;
  daysWorked: number;
  lastWorked: string | null;
}
