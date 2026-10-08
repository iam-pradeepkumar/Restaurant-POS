import React, { Component, ErrorInfo } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { RestaurantProvider, useRestaurant } from './context/RestaurantContext';
import { LoginView } from './features/auth/LoginView';
import { WaiterView } from './features/waiter/WaiterView';
import { KitchenView } from './features/kitchen/KitchenView';
import { BillingView } from './features/billing/BillingView';
import { AdminView } from './features/admin/AdminView';
import { ToastContainer } from './components/common/Toast';
import { UserRole } from './types';
import { ShieldAlert, LogOut, RefreshCw } from 'lucide-react';

// Error Boundary for runtime fault tolerance
interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[React ErrorBoundary caught error]:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl p-6 sm:p-8 text-center space-y-4 shadow-2xl">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-black text-slate-900">Application Error</h2>
            <p className="text-xs text-slate-500">
              A temporary display error occurred. Your database records remain securely saved on the server.
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false });
                window.location.reload();
              }}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-md"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reload Terminal</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Role route mappings
const ROLE_PATHS: Record<UserRole, string> = {
  waiter: '/waiter',
  kitchen: '/kitchen',
  cashier: '/billing',
  admin: '/admin',
};

// Protected Route Guard
const ProtectedRoute: React.FC<{
  allowedRoles: UserRole[];
  children: React.ReactNode;
}> = ({ allowedRoles, children }) => {
  const { currentUser, staff, logout } = useRestaurant();

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  // Check live authorization for non-admin staff
  if (currentUser.role !== 'admin') {
    const liveStaff = staff.find((s) => s.id === currentUser.id);
    const isAuthorized = liveStaff ? liveStaff.authorized !== false : currentUser.authorized !== false;

    if (!isAuthorized) {
      return (
        <div className="min-h-screen bg-slate-900/95 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl p-6 sm:p-8 text-center space-y-4 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto shadow-sm">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900">Shift Authorization Required</h2>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Your daily shift access is currently closed or has not yet been authorized by the Admin.
                Please contact management or request your Admin to grant shift authorization in Staff Management.
              </p>
            </div>
            <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200/80 text-[11px] text-amber-900 font-semibold">
              Logged in as: <strong className="text-slate-900">{currentUser.name}</strong> ({currentUser.role.toUpperCase()})
            </div>
            <button
              onClick={logout}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out &amp; Return to Login</span>
            </button>
          </div>
        </div>
      );
    }
  }

  // If role is allowed (or admin can inspect any screen)
  if (!allowedRoles.includes(currentUser.role) && currentUser.role !== 'admin') {
    return <Navigate to={ROLE_PATHS[currentUser.role] || '/login'} replace />;
  }

  return <>{children}</>;
};

// Root redirect based on active user
const RootRedirect: React.FC = () => {
  const { currentUser } = useRestaurant();

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={ROLE_PATHS[currentUser.role] || '/login'} replace />;
};

export default function App() {
  return (
    <ErrorBoundary>
      <RestaurantProvider>
        <BrowserRouter>
          <div className="min-h-screen bg-[#F3FAF6] text-slate-800 font-sans relative antialiased selection:bg-emerald-100 selection:text-emerald-900">
            <ToastContainer />
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/login" element={<LoginView />} />

              <Route
                path="/waiter"
                element={
                  <ProtectedRoute allowedRoles={['waiter']}>
                    <WaiterView />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/kitchen"
                element={
                  <ProtectedRoute allowedRoles={['kitchen']}>
                    <KitchenView />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/billing"
                element={
                  <ProtectedRoute allowedRoles={['cashier']}>
                    <BillingView />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminView />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </BrowserRouter>
      </RestaurantProvider>
    </ErrorBoundary>
  );
}
