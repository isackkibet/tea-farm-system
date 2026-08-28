import { Navigate, Route, Routes } from 'react-router';
import { AuthProvider, useAuth } from './context/auth-context';
import { RequireAuth, dashboardPathForRole } from './components/RequireAuth';
import { DashboardLayout } from './layouts/DashboardLayout';
import { PlaceholderPage } from './components/PlaceholderPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { BuyerDashboard } from './pages/buyer/BuyerDashboard';
import { BuyerFindTeaPage } from './pages/buyer/BuyerFindTeaPage';
import { BuyerCollectionsPage } from './pages/buyer/BuyerCollectionsPage';
import { BuyerReportsPage } from './pages/buyer/BuyerReportsPage';
import { BuyerPaymentsPage } from './pages/buyer/BuyerPaymentsPage';
import { BuyerFarmersPage } from './pages/buyer/BuyerFarmersPage';
import { BuyerExpensesPage } from './pages/buyer/BuyerExpensesPage';
import { BuyerNearbyMapPage } from './pages/buyer/BuyerNearbyMapPage';
import { BuyerCollectionRequestsPage } from './pages/buyer/BuyerCollectionRequestsPage';
import { BuyerStkPushPage } from './pages/buyer/BuyerStkPushPage';
import { FarmerCollectionRequestsPage } from './pages/farmer/FarmerCollectionRequestsPage';
import { ReceiptPage } from './pages/shared/ReceiptPage';
import { JobDetailPage } from './pages/shared/JobDetailPage';
import { NotificationsPage } from './pages/shared/NotificationsPage';
import { NotificationSettingsPage } from './pages/shared/NotificationSettingsPage';
import { FarmerDashboard } from './pages/farmer/FarmerDashboard';
import { FarmerProfilePage } from './pages/farmer/FarmerProfilePage';
import { FarmerFarmsPage } from './pages/farmer/FarmerFarmsPage';
import { FarmerAvailabilityPage } from './pages/farmer/FarmerAvailabilityPage';
import { FarmerCollectionsPage } from './pages/farmer/FarmerCollectionsPage';
import { FarmerPaymentsPage } from './pages/farmer/FarmerPaymentsPage';
import { FarmerJobsPage } from './pages/farmer/FarmerJobsPage';
import { FarmerPluckersPage } from './pages/farmer/FarmerPluckersPage';
import { FarmerManagersPage } from './pages/farmer/FarmerManagersPage';
import { FarmOperationsPage } from './pages/farmer/FarmOperationsPage';
import { FarmWorkersPage } from './pages/farmer/FarmWorkersPage';
import { FarmAttendancePage } from './pages/farmer/FarmAttendancePage';
import { FarmProductionPage } from './pages/farmer/FarmProductionPage';
import { FactoriesPage } from './pages/farmer/FactoriesPage';
import { WorkerPaymentsPage } from './pages/farmer/WorkerPaymentsPage';
import { FarmFieldsPage } from './pages/farmer/FarmFieldsPage';
import { FarmActivitiesPage } from './pages/farmer/FarmActivitiesPage';
import { FarmerAnalyticsPage } from './pages/farmer/FarmerAnalyticsPage';
import { ManagerDashboard } from './pages/manager/ManagerDashboard';
import { ManagerFarmsPage } from './pages/manager/ManagerFarmsPage';
import { ManagerWorkersPage } from './pages/manager/ManagerWorkersPage';
import { ManagerAttendancePage } from './pages/manager/ManagerAttendancePage';
import { ManagerProductionPage } from './pages/manager/ManagerProductionPage';
import { ManagerInvitationsPage } from './pages/manager/ManagerInvitationsPage';
import { ManagerAnalyticsPage } from './pages/manager/ManagerAnalyticsPage';
import { PluckerDashboard } from './pages/plucker/PluckerDashboard';
import { PluckerJobsPage } from './pages/plucker/PluckerJobsPage';
import { PluckerApplicationsPage } from './pages/plucker/PluckerApplicationsPage';
import { PluckerProfilePage } from './pages/plucker/PluckerProfilePage';
import { PluckerSchedulePage } from './pages/plucker/PluckerSchedulePage';
import { PluckerEarningsPage } from './pages/plucker/PluckerEarningsPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminVerificationsPage } from './pages/admin/AdminVerificationsPage';
import { AdminPaymentsPage } from './pages/admin/AdminPaymentsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminAuditLogsPage } from './pages/admin/AdminAuditLogsPage';
import { TransportDashboard } from './pages/buyer/transport/TransportDashboard';
import { TransportVehiclesPage } from './pages/buyer/transport/TransportVehiclesPage';
import { TransportDriversPage } from './pages/buyer/transport/TransportDriversPage';
import { TransportPickupsPage } from './pages/buyer/transport/TransportPickupsPage';
import { TransportRoutesPage } from './pages/buyer/transport/TransportRoutesPage';
import { TransportTrackingPage } from './pages/buyer/transport/TransportTrackingPage';
import { TransportLiveMapPage } from './pages/buyer/transport/TransportLiveMapPage';

/**
 * "/" - show landing page to guests; redirect logged-in users to their dashboard.
 * No auth required to view the landing page.
 */
function HomeRoute() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to={dashboardPathForRole(user.role)} replace />;
  return <LandingPage />;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/*  Public  */}
        <Route path="/" element={<HomeRoute />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/*  Farmer  */}
        <Route
          path="/farmer"
          element={
            <RequireAuth roles={['FARMER']}>
              <DashboardLayout />
            </RequireAuth>
          }
        >
          <Route index element={<FarmerDashboard />} />
          <Route path="profile" element={<FarmerProfilePage />} />
          <Route path="farms" element={<FarmerFarmsPage />} />
          <Route path="availability" element={<FarmerAvailabilityPage />} />
          <Route path="collections" element={<FarmerCollectionsPage />} />
          <Route path="payments" element={<FarmerPaymentsPage />} />
          <Route path="payments/:id/receipt" element={<ReceiptPage />} />
          <Route path="jobs" element={<FarmerJobsPage />} />
          <Route path="jobs/:id" element={<JobDetailPage />} />
          <Route path="pluckers" element={<FarmerPluckersPage />} />
          <Route path="requests" element={<FarmerCollectionRequestsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="notifications/settings" element={<NotificationSettingsPage />} />
          <Route path="operations" element={<FarmOperationsPage />} />
          <Route path="workers" element={<FarmWorkersPage />} />
          <Route path="attendance" element={<FarmAttendancePage />} />
          <Route path="production" element={<FarmProductionPage />} />
          <Route path="factories" element={<FactoriesPage />} />
          <Route path="worker-payments" element={<WorkerPaymentsPage />} />
          <Route path="fields" element={<FarmFieldsPage />} />
          <Route path="activities" element={<FarmActivitiesPage />} />
          <Route path="managers" element={<FarmerManagersPage />} />
          <Route path="analytics" element={<FarmerAnalyticsPage />} />
          <Route path="*" element={<PlaceholderPage title="Farmer section" phase={3} />} />
        </Route>

        {/*  Manager  */}
        <Route
          path="/manager"
          element={
            <RequireAuth roles={['MANAGER']}>
              <DashboardLayout />
            </RequireAuth>
          }
        >
          <Route index element={<ManagerDashboard />} />
          <Route path="farms" element={<ManagerFarmsPage />} />
          <Route path="workers" element={<ManagerWorkersPage />} />
          <Route path="attendance" element={<ManagerAttendancePage />} />
          <Route path="production" element={<ManagerProductionPage />} />
          <Route path="factories" element={<FactoriesPage />} />
          <Route path="worker-payments" element={<WorkerPaymentsPage />} />
          <Route path="invitations" element={<ManagerInvitationsPage />} />
          <Route path="analytics" element={<ManagerAnalyticsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="notifications/settings" element={<NotificationSettingsPage />} />
          <Route path="*" element={<PlaceholderPage title="Manager section" phase={6} />} />
        </Route>

        {/*  Buyer  */}
        <Route
          path="/buyer"
          element={
            <RequireAuth roles={['BUYER']}>
              <DashboardLayout />
            </RequireAuth>
          }
        >
          <Route index element={<BuyerDashboard />} />
          <Route path="nearby-map" element={<BuyerNearbyMapPage />} />
          <Route path="find-tea" element={<BuyerFindTeaPage />} />
          <Route path="farmers" element={<BuyerFarmersPage />} />
          <Route path="collections" element={<BuyerCollectionsPage />} />
          <Route path="payments" element={<BuyerPaymentsPage />} />
          <Route path="payments/:id/receipt" element={<ReceiptPage />} />
          <Route path="reports" element={<BuyerReportsPage />} />
          <Route path="expenses" element={<BuyerExpensesPage />} />
          <Route path="requests" element={<BuyerCollectionRequestsPage />} />
          <Route path="stk" element={<BuyerStkPushPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="notifications/settings" element={<NotificationSettingsPage />} />
          <Route path="transport" element={<TransportDashboard />} />
          <Route path="transport/vehicles" element={<TransportVehiclesPage />} />
          <Route path="transport/drivers" element={<TransportDriversPage />} />
          <Route path="transport/pickups" element={<TransportPickupsPage />} />
          <Route path="transport/routes" element={<TransportRoutesPage />} />
          <Route path="transport/tracking" element={<TransportLiveMapPage />} />
          <Route path="transport/tracking/:id" element={<TransportTrackingPage />} />
          <Route path="*" element={<PlaceholderPage title="Buyer section" phase={4} />} />
        </Route>

        {/*  Plucker  */}
        <Route
          path="/plucker"
          element={
            <RequireAuth roles={['PLUCKER']}>
              <DashboardLayout />
            </RequireAuth>
          }
        >
          <Route index element={<PluckerDashboard />} />
          <Route path="find-jobs" element={<PluckerJobsPage />} />
          <Route path="jobs/:id" element={<JobDetailPage />} />
          <Route path="applications" element={<PluckerApplicationsPage />} />
          <Route path="profile" element={<PluckerProfilePage />} />
          <Route path="schedule" element={<PluckerSchedulePage />} />
          <Route path="earnings" element={<PluckerEarningsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="notifications/settings" element={<NotificationSettingsPage />} />
          <Route path="*" element={<PlaceholderPage title="Plucker section" phase={5} />} />
        </Route>

        {/*  Admin  */}
        <Route
          path="/admin"
          element={
            <RequireAuth roles={['ADMIN']}>
              <DashboardLayout />
            </RequireAuth>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="verifications" element={<AdminVerificationsPage />} />
          <Route path="payments" element={<AdminPaymentsPage />} />
          <Route path="audit-logs" element={<AdminAuditLogsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="notifications/settings" element={<NotificationSettingsPage />} />
          <Route path="*" element={<PlaceholderPage title="Admin section" phase={5} />} />
        </Route>

        {/*  Fallback  */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
