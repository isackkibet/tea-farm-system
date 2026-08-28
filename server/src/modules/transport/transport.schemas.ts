import { z } from 'zod';

export const createVehicleSchema = z.object({
  registration: z.string().min(2).max(20),
  vehicleType: z.string().max(50).default('LORRY'),
  capacityKg: z.coerce.number().positive().max(100000),
  companyName: z.string().max(100).optional(),
  phone: z.string().max(20).optional(),
  notes: z.string().max(500).optional(),
});

export const updateVehicleSchema = z.object({
  registration: z.string().min(2).max(20).optional(),
  vehicleType: z.string().max(50).optional(),
  capacityKg: z.coerce.number().positive().max(100000).optional(),
  companyName: z.string().max(100).optional(),
  phone: z.string().max(20).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'MAINTENANCE']).optional(),
  notes: z.string().max(500).optional(),
});

export const createDriverSchema = z.object({
  name: z.string().min(1).max(100),
  phone: z.string().min(5).max(20),
  licenseNumber: z.string().max(50).optional(),
  companyName: z.string().max(100).optional(),
  notes: z.string().max(500).optional(),
  userId: z.string().cuid().optional(),
});

export const updateDriverSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  phone: z.string().min(5).max(20).optional(),
  licenseNumber: z.string().max(50).optional(),
  companyName: z.string().max(100).optional(),
  notes: z.string().max(500).optional(),
});

export const createPickupSchema = z.object({
  farmId: z.string().cuid(),
  driverId: z.string().cuid().optional(),
  vehicleId: z.string().cuid().optional(),
  destination: z.string().min(1).max(200),
  expectedKg: z.coerce.number().positive().max(100000),
  pickupDate: z.coerce.date(),
  notes: z.string().max(500).optional(),
});

export const updatePickupStatusSchema = z.object({
  status: z.enum([
    'ASSIGNED', 'ACCEPTED', 'ON_THE_WAY', 'ARRIVED',
    'LOADING', 'LOADED', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED',
  ]),
  note: z.string().max(500).optional(),
  actualKg: z.coerce.number().min(0).max(100000).optional(),
});

export const assignDriverSchema = z.object({
  driverId: z.string().cuid(),
  vehicleId: z.string().cuid().optional(),
});

export const locationUpdateSchema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  speed: z.coerce.number().min(0).optional(),
  mode: z.enum(['DRIVING', 'STATIONARY']).default('DRIVING'),
});

export const updateLoadingRecordSchema = z.object({
  actualKg: z.coerce.number().min(0).max(100000).optional(),
  arrivalTime: z.coerce.date().optional(),
  loadingStartedAt: z.coerce.date().optional(),
  loadingFinishedAt: z.coerce.date().optional(),
  departureTime: z.coerce.date().optional(),
  deliveredAt: z.coerce.date().optional(),
  notes: z.string().max(500).optional(),
});

export type CreateVehicleInput = z.infer<typeof createVehicleSchema>;
export type UpdateVehicleInput = z.infer<typeof updateVehicleSchema>;
export type CreateDriverInput = z.infer<typeof createDriverSchema>;
export type UpdateDriverInput = z.infer<typeof updateDriverSchema>;
export type CreatePickupInput = z.infer<typeof createPickupSchema>;
export type UpdatePickupStatusInput = z.infer<typeof updatePickupStatusSchema>;
export type AssignDriverInput = z.infer<typeof assignDriverSchema>;
export type LocationUpdateInput = z.infer<typeof locationUpdateSchema>;
export type UpdateLoadingRecordInput = z.infer<typeof updateLoadingRecordSchema>;

// ── Routes ────────────────────────────────────────────────────────────────

export const routeStopSchema = z.object({
  farmId: z.string().cuid(),
  expectedKg: z.coerce.number().positive().max(100000),
  notes: z.string().max(500).optional(),
});

export const createRouteSchema = z.object({
  name: z.string().min(1).max(120),
  destination: z.string().min(1).max(200),
  routeDate: z.coerce.date(),
  driverId: z.string().cuid().optional(),
  vehicleId: z.string().cuid().optional(),
  notes: z.string().max(500).optional(),
  stops: z.array(routeStopSchema).min(1).max(50),
});

export const assignRouteSchema = z.object({
  driverId: z.string().cuid(),
  vehicleId: z.string().cuid().optional(),
});

export type CreateRouteInput = z.infer<typeof createRouteSchema>;
export type AssignRouteInput = z.infer<typeof assignRouteSchema>;
export type RouteStopInput = z.infer<typeof routeStopSchema>;
