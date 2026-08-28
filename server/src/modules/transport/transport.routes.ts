import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import {
  createVehicleSchema, updateVehicleSchema,
  createDriverSchema, updateDriverSchema,
  createPickupSchema, updatePickupStatusSchema,
  assignDriverSchema, locationUpdateSchema,
  updateLoadingRecordSchema,
  createRouteSchema, assignRouteSchema,
} from './transport.schemas.js';
import * as controller from './transport.controller.js';
import * as routesController from './transport-routes.controller.js';

const router = Router();

router.use(authenticate);

// ── Dashboard ─────────────────────────────────────────────────────────────
router.get('/stats', controller.getStats);

// ── Vehicles ──────────────────────────────────────────────────────────────
router.get('/vehicles', controller.listVehicles);
router.post('/vehicles', validate(createVehicleSchema), controller.createVehicle);
router.get('/vehicles/:id', controller.getVehicle);
router.patch('/vehicles/:id', validate(updateVehicleSchema), controller.updateVehicle);
router.delete('/vehicles/:id', controller.deleteVehicle);

// ── Drivers ───────────────────────────────────────────────────────────────
router.get('/drivers', controller.listDrivers);
router.post('/drivers', validate(createDriverSchema), controller.createDriver);
router.get('/drivers/:id', controller.getDriver);
router.patch('/drivers/:id', validate(updateDriverSchema), controller.updateDriver);
router.delete('/drivers/:id', controller.deleteDriver);

// ── Pickups ───────────────────────────────────────────────────────────────
router.get('/pickups', controller.listPickups);
router.post('/pickups', validate(createPickupSchema), controller.createPickup);
router.get('/pickups/:id', controller.getPickup);
router.patch('/pickups/:id/status', validate(updatePickupStatusSchema), controller.updatePickupStatus);
router.patch('/pickups/:id/assign', validate(assignDriverSchema), controller.assignDriver);

// ── Location Tracking ─────────────────────────────────────────────────────
router.post('/pickups/:id/location', validate(locationUpdateSchema), controller.updateLocation);
router.get('/pickups/:id/location', controller.getLatestLocation);
router.get('/pickups/:id/locations', controller.getLocations);

// ── Loading Records ───────────────────────────────────────────────────────
router.get('/pickups/:id/loading', controller.getLoadingRecord);
router.put('/pickups/:id/loading', validate(updateLoadingRecordSchema), controller.upsertLoadingRecord);

// ── Routes (manager groups multiple pickups) ─────────────────────────────
router.get('/routes', routesController.listRoutes);
router.post('/routes', validate(createRouteSchema), routesController.createRoute);
router.get('/routes/:id', routesController.getRoute);
router.patch('/routes/:id/assign', validate(assignRouteSchema), routesController.assignRoute);
router.post('/routes/:id/cancel', routesController.cancelRoute);

// ── Driver App (Expo-ready) ───────────────────────────────────────────────
router.get('/driver/pickups', controller.driverPickups);
router.get('/driver/pickups/:id', controller.driverPickupDetail);
router.patch('/driver/pickups/:id/status', validate(updatePickupStatusSchema), controller.updatePickupStatus);
router.post('/driver/pickups/:id/location', validate(locationUpdateSchema), controller.updateLocation);
router.put('/driver/pickups/:id/loading', validate(updateLoadingRecordSchema), controller.upsertLoadingRecord);
router.get('/driver/routes', routesController.driverRoutes);
router.post('/driver/routes/:id/accept', routesController.driverAcceptRoute);

export default router;
