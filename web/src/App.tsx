import { Navigate, Route, Routes } from 'react-router';
import { AuthProvider, useAuth } from './context/auth-context';
import { RequireAuth, dashboardPathForRole } from './components/RequireAuth';
import { DashboardLayout } from './layouts/DashboardLayout';
import { PlaceholderPage } from './components/PlaceholderPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { BuyerDashboard } from './pages/buyer/BuyerDashboard';
import { FarmerDashboard } from './pages/farmer/FarmerDashboard';
import { PluckerDashboard } from './pages/plucker/PluckerDashboard';
import { AdminDashboard } from './pages/admin/AdminDashboard';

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
          <Route path="*" element={<PlaceholderPage title="Farmer section" phase={2} />} />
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
          <Route path="*" element={<PlaceholderPage title="Buyer section" phase={3} />} />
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
          <Route path="*" element={<PlaceholderPage title="Admin section" phase={5} />} />
        </Route>

        <Route path="/" element={<RootRedirect />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
