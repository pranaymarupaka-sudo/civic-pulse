import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from './components/layouts/AppLayout';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { LoadingSpinner } from './components/common';
import { useAuth } from './hooks/useAuth';
import { ROLES, ROLE_HOME } from './constants';

// Public pages
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { NotFoundPage } from './pages/NotFoundPage';

// Citizen pages
import { CitizenDashboard } from './pages/citizen/CitizenDashboard';
import { ReportIssuePage } from './pages/citizen/ReportIssuePage';
import { BookmarksPage } from './pages/citizen/BookmarksPage';

// Shared authenticated pages
import { ComplaintExplorerPage } from './pages/ComplaintExplorerPage';
import { ComplaintDetailPage } from './pages/ComplaintDetailPage';
import { CityMapPage } from './pages/CityMapPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SettingsPage } from './pages/SettingsPage';

// Admin pages
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminKanbanPage } from './pages/admin/AdminKanbanPage';

// Field Officer pages
import { OfficerDashboard } from './pages/officer/OfficerDashboard';
import { OfficerAssignmentsPage } from './pages/officer/OfficerAssignmentsPage';

// Lazy-loaded heavy analytics bundle (code splitting with React.lazy + Suspense)
const AnalyticsDashboard = lazy(() => import('./pages/admin/AnalyticsDashboard'));

function RoleRedirect() {
  const { isAuthenticated, role } = useAuth();
  if (!isAuthenticated) return <LandingPage />;
  return <Navigate to={ROLE_HOME[role] || '/dashboard'} replace />;
}

export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<RoleRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Authenticated shell */}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        {/* Citizen routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={[ROLES.CITIZEN]}>
              <CitizenDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/report"
          element={
            <ProtectedRoute allowedRoles={[ROLES.CITIZEN]}>
              <ReportIssuePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/bookmarks"
          element={
            <ProtectedRoute allowedRoles={[ROLES.CITIZEN]}>
              <BookmarksPage />
            </ProtectedRoute>
          }
        />

        {/* Administrator routes */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/kanban"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
              <AdminKanbanPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/analytics"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
              <Suspense fallback={<LoadingSpinner message="Loading analytics charts..." />}>
                <AnalyticsDashboard />
              </Suspense>
            </ProtectedRoute>
          }
        />

        {/* Field Officer routes */}
        <Route
          path="/officer/dashboard"
          element={
            <ProtectedRoute allowedRoles={[ROLES.OFFICER]}>
              <OfficerDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/officer/assignments"
          element={
            <ProtectedRoute allowedRoles={[ROLES.OFFICER]}>
              <OfficerAssignmentsPage />
            </ProtectedRoute>
          }
        />

        {/* Shared authenticated routes */}
        <Route path="/explore" element={<ComplaintExplorerPage />} />
        <Route path="/complaints/:id" element={<ComplaintDetailPage />} />
        <Route path="/map" element={<CityMapPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
