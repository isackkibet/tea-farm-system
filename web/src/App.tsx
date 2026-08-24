import { Navigate, Route, Routes } from 'react-router';
import { AuthProvider, useAuth } from './context/auth-context';
import { RequireAuth, dashboardPathForRole } from './components/RequireAuth';
import { DashboardLayout } from './layouts/DashboardLayout';
import { PlaceholderPage } from './components/PlaceholderPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { BuyerDashboard } from './pages/buyer/BuyerDashboard';
import { BuyerFindTeaPage } from './pages/buyer/BuyerFindTeaPage';
import { BuyerCollectionsPage } from './pages/buyer/BuyerCollectionsPage';
import { BuyerReportsPage } from './pages/buyer/BuyerReportsPage';
import { FarmerDashboard } from './pages/farmer/FarmerDashboard';
import { FarmerProfilePage } from './pages/farmer/FarmerProfilePage';
import { FarmerFarmsPage } from './pages/farmer/FarmerFarmsPage';
import { FarmerAvailabilityPage } from './pages/farmer/FarmerAvailabilityPage';
import { FarmerCollectionsPage } from './pages/farmer/FarmerCollectionsPage';
import { PluckerDashboard } from './pages/plucker/PluckerDashboard';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminVerificationsPage } from './pages/admin/AdminVerificationsPage';

function RootRedirect() {
  return (
    <RequireAuth>
      <RedirectToDashboard />
    </RequireAuth>
  );
}

function RedirectToDashboard() {
  const { user } = useAuth();
  if (!user) return null;
  return <Navigate to={dashboardPathForRole(user.role)} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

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
          <Route path="*" element={<PlaceholderPage title="Farmer section" phase={3} />} />
        </Route>

        <Route
          path="/buyer"
          element={
            <RequireAuth roles={['BUYER']}>
              <DashboardLayout />
            </RequireAuth>
          }
        >
          <Route index element={<BuyerDashboard />} />
          <Route path="find-tea" element={<BuyerFindTeaPage />} />
          <Route path="collections" element={<BuyerCollectionsPage />} />
          <Route path="reports" element={<BuyerReportsPage />} />
          <Route path="*" element={<PlaceholderPage title="Buyer section" phase={4} />} />
        </Route>

        <Route
          path="/plucker"
          element={
            <RequireAuth roles={['PLUCKER']}>
              <DashboardLayout />
            </RequireAuth>
          }
        >
          <Route index element={<PluckerDashboard />} />
          <Route path="*" element={<PlaceholderPage title="Plucker section" phase={5} />} />
        </Route>

        <Route
          path="/admin"
          element={
            <RequireAuth roles={['ADMIN']}>
              <DashboardLayout />
            </RequireAuth>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="verifications" element={<AdminVerificationsPage />} />
          <Route path="*" element={<PlaceholderPage title="Admin section" phase={5} />} />
        </Route>

        <Route path="/" element={<RootRedirect />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
