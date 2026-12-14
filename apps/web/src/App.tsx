import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { ToastProvider } from './components/ui';
import { AuthProvider, useAuth } from './context/AuthContext';
import { EmployeeAttendancePage } from './pages/EmployeeAttendancePage';
import { EmployeeHistoryPage } from './pages/EmployeeHistoryPage';
import { HrdDashboardPage } from './pages/HrdDashboardPage';
import { HrdEmployeesPage } from './pages/HrdEmployeesPage';
import { HrdMonitoringPage } from './pages/HrdMonitoringPage';
import { LoginPage } from './pages/LoginPage';
import { ProfilePage } from './pages/ProfilePage';
import { Role } from './types';

const RequireAuth: React.FC<{ allowedRoles?: Role[]; children: React.ReactNode }> = ({
  allowedRoles,
  children,
}) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Memuat sesi...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === 'HR_ADMIN' ? '/hrd/dashboard' : '/attendance'} replace />;
  }

  return <>{children}</>;
};

const HomeRedirect: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'HR_ADMIN' ? '/hrd/dashboard' : '/attendance'} replace />;
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<HomeRedirect />} />

            <Route
              element={
                <RequireAuth>
                  <AppLayout />
                </RequireAuth>
              }
            >
              <Route
                path="/attendance"
                element={
                  <RequireAuth allowedRoles={['EMPLOYEE']}>
                    <EmployeeAttendancePage />
                  </RequireAuth>
                }
              />
              <Route
                path="/attendance/history"
                element={
                  <RequireAuth allowedRoles={['EMPLOYEE']}>
                    <EmployeeHistoryPage />
                  </RequireAuth>
                }
              />

              <Route
                path="/hrd/dashboard"
                element={
                  <RequireAuth allowedRoles={['HR_ADMIN']}>
                    <HrdDashboardPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/hrd/monitoring"
                element={
                  <RequireAuth allowedRoles={['HR_ADMIN']}>
                    <HrdMonitoringPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/hrd/employees"
                element={
                  <RequireAuth allowedRoles={['HR_ADMIN']}>
                    <HrdEmployeesPage />
                  </RequireAuth>
                }
              />

              <Route path="/profile" element={<ProfilePage />} />
            </Route>

            <Route path="*" element={<HomeRedirect />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
};

export default App;
