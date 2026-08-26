import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import authRoutes from './modules/auth/auth.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import notificationsRoutes from './modules/notifications/notifications.routes.js';
import paymentsRoutes from './modules/payments/payments.routes.js';
import farmersRoutes from './modules/farmers/farmers.routes.js';
import farmsRoutes from './modules/farms/farms.routes.js';
import teaRoutes from './modules/tea/tea.routes.js';
import collectionsRoutes from './modules/collections/collections.routes.js';
import pricesRoutes from './modules/prices/prices.routes.js';
import reportsRoutes from './modules/reports/reports.routes.js';
import pluckersRoutes from './modules/pluckers/pluckers.routes.js';
import jobsRoutes from './modules/jobs/jobs.routes.js';
import ratingsRoutes from './modules/ratings/ratings.routes.js';
import expensesRoutes from './modules/expenses/expenses.routes.js';
import walletRoutes from './modules/users/wallet.routes.js';
import auditRoutes from './modules/audit/audit.routes.js';
import requestsRoutes from './modules/requests/requests.routes.js';
import farmWorkersRoutes from './modules/farm-workers/farm-workers.routes.js';
import attendanceRoutes from './modules/attendance/attendance.routes.js';
import productionRoutes from './modules/production/production.routes.js';
import farmManagersRoutes from './modules/farm-managers/farm-managers.routes.js';
import farmFieldsRoutes from './modules/farm-fields/farm-fields.routes.js';
import farmActivitiesRoutes from './modules/farm-activities/farm-activities.routes.js';
import farmAnalyticsRoutes from './modules/farm-analytics/farm-analytics.routes.js';
import farmAiRoutes from './modules/farm-ai/farm-ai.routes.js';
import weatherRoutes from './modules/weather/weather.routes.js';
import farmReportsRoutes from './modules/reports/farm-reports.routes.js';
import eventsRoutes from './modules/events/events.routes.js';
import transportRoutes from './modules/transport/transport.routes.js';
import factoriesRoutes from './modules/factories/factories.routes.js';
import workerPaymentsRoutes from './modules/worker-payments/worker-payments.routes.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(','),
      credentials: true,
    }),
  );

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'tealink-api', timestamp: new Date().toISOString() });
  });

  app.use('/api/payments/webhook', express.raw({ type: '*/*', limit: '1mb' }));
  app.use(express.json({ limit: '1mb' }));

  app.use('/api/auth', authRoutes);
  app.use('/api/users', usersRoutes);
  app.use('/api/notifications', notificationsRoutes);
  app.use('/api/payments', paymentsRoutes);
  app.use('/api/farmers', farmersRoutes);
  app.use('/api/farms', farmsRoutes);
  app.use('/api/tea', teaRoutes);
  app.use('/api/collections', collectionsRoutes);
  app.use('/api/prices', pricesRoutes);
  app.use('/api/reports', reportsRoutes);
  app.use('/api/pluckers', pluckersRoutes);
  app.use('/api/jobs', jobsRoutes);
  app.use('/api/ratings', ratingsRoutes);
  app.use('/api/expenses', expensesRoutes);
  app.use('/api/users', walletRoutes);
  app.use('/api/audit', auditRoutes);
  app.use('/api/requests', requestsRoutes);
  app.use('/api/farm-workers', farmWorkersRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/production', productionRoutes);
  app.use('/api/farm-managers', farmManagersRoutes);
  app.use('/api/farm-fields', farmFieldsRoutes);
  app.use('/api/farm-activities', farmActivitiesRoutes);
  app.use('/api/farm-analytics', farmAnalyticsRoutes);
  app.use('/api/farm-ai', farmAiRoutes);
  app.use('/api/weather', weatherRoutes);
  app.use('/api/farm-reports', farmReportsRoutes);
  app.use('/api/events', eventsRoutes);
  app.use('/api/transport', transportRoutes);
  app.use('/api/factories', factoriesRoutes);
  app.use('/api/worker-payments', workerPaymentsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
