import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { RestaurantProvider, useRestaurant } from './context/RestaurantContext';
import { LoginView } from './features/auth/LoginView';
import { WaiterView } from './features/waiter/WaiterView';
import { KitchenView } from './features/kitchen/KitchenView';
import { BillingView } from './features/billing/BillingView';
import { AdminView } from './features/admin/AdminView';
import { ToastContainer } from './components/common/Toast';
import { UserRole } from './types';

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
  const { currentUser } = useRestaurant();

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  // If role is allowed (or admin can inspect any screen if desired, or strictly route to their dashboard)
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
  );
}
