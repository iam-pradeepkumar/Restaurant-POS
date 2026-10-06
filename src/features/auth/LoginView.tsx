import React, { useState, useEffect } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import { useNavigate } from 'react-router-dom';
import { UserRole } from '../../types';
import { User, Lock, Eye, EyeOff, Sparkles, Sprout, ArrowRight, ShieldCheck } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { BrandLogo } from '../../components/common/BrandLogo';

export const LoginView: React.FC = () => {
  const { login, staff, settings, refreshServerSync } = useRestaurant();
  const navigate = useNavigate();

  // Refresh server sync immediately when opening login screen and poll periodically
  useEffect(() => {
    refreshServerSync();
    const interval = setInterval(() => {
      refreshServerSync();
    }, 2000);
    return () => clearInterval(interval);
  }, [refreshServerSync]);

  const [employeeId, setEmployeeId] = useState(() => staff[0]?.employeeId || 'EMP-401');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCredentials, setShowCredentials] = useState(true);
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<'all' | UserRole>('all');

  const roleRoutes: Record<UserRole, string> = {
    waiter: '/waiter',
    kitchen: '/kitchen',
    cashier: '/billing',
    admin: '/admin',
  };

  const handleSelectStaff = (s: typeof staff[0]) => {
    setEmployeeId(s.employeeId);
    setPassword(s.password || 'password123');
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const foundStaff = staff.find(
      (s) => s.employeeId.toLowerCase() === employeeId.trim().toLowerCase()
    );

    if (foundStaff && foundStaff.role !== 'admin' && foundStaff.authorized === false) {
      setError(
        'Shift Not Authorized: The Admin has not authorized your shift for today yet. Staff access is blocked until morning authorization. Please request Admin to authorize staff in Staff Management.'
      );
      return;
    }

    const loggedInUser = login(employeeId, password);
    if (loggedInUser) {
      navigate(roleRoutes[loggedInUser.role] || '/waiter');
    } else {
      setError('Invalid Employee ID or Password. Please check demo credentials or ask Admin to register your account.');
    }
  };

  const filteredStaff = selectedRoleFilter === 'all'
    ? staff
    : staff.filter((s) => s.role === selectedRoleFilter);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#EDF7F2] via-[#F3FAF6] to-white flex flex-col justify-center items-center p-4 selection:bg-emerald-100">
      <div className="w-full max-w-sm mx-auto">
        {/* Restaurant Header */}
        <div className="flex flex-col items-center mb-6 text-center">
          <BrandLogo
            logoUrl={settings.logoUrl}
            alt={settings.restaurantName || 'Logo'}
            className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-600 shadow-sm shadow-emerald-500/10 mb-3 overflow-hidden"
            fallbackIcon={<Sprout className="w-9 h-9 text-emerald-600" />}
          />
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{settings.restaurantName}</h1>
          <p className="text-xs font-medium text-emerald-700 mt-0.5 tracking-wide">
            {settings.tagline || 'Good Food • Happy People'}
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-2xl p-6 sm:p-7 shadow-xl shadow-emerald-950/5 border border-slate-200/80">
          <div className="mb-5 text-center">
            <h2 className="text-xl font-bold text-slate-900">Welcome Back!</h2>
            <p className="text-xs text-slate-500 mt-1">Enter your Employee ID to access your dashboard</p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs leading-relaxed">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Username / Employee ID
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  placeholder="e.g. EMP-101, EMP-201..."
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all uppercase"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full py-3 text-sm font-semibold rounded-xl mt-2"
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Login to POS
            </Button>
          </form>

          {/* Secure badge */}
          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-center text-slate-400 text-[11px] gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Role-protected secure restaurant terminal</span>
          </div>
        </div>

        {/* Demo Credentials Quick-Select */}
        <div className="mt-4 bg-white/80 backdrop-blur-xs rounded-2xl p-4 border border-slate-200 text-xs shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-800">Quick Staff Account Select</span>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Sync Active
              </span>
            </div>
            <button
              onClick={() => setShowCredentials(!showCredentials)}
              className="text-emerald-700 hover:text-emerald-800 font-bold underline cursor-pointer text-[11px]"
            >
              {showCredentials ? 'Hide' : 'Show'}
            </button>
          </div>

          {showCredentials && (
            <div className="space-y-2.5">
              {/* Role filter buttons */}
              <div className="flex flex-wrap gap-1 p-1 bg-slate-100/80 rounded-xl">
                {[
                  { id: 'all', label: 'All Roles' },
                  { id: 'waiter', label: 'Waiters' },
                  { id: 'kitchen', label: 'Kitchen' },
                  { id: 'cashier', label: 'Cashier' },
                  { id: 'admin', label: 'Admin' },
                ].map((rf) => (
                  <button
                    key={rf.id}
                    type="button"
                    onClick={() => setSelectedRoleFilter(rf.id as any)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                      selectedRoleFilter === rf.id
                        ? 'bg-white text-emerald-800 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {rf.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {filteredStaff.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSelectStaff(s)}
                    className={`p-2 rounded-xl text-left border transition-all cursor-pointer ${
                      employeeId.toUpperCase() === s.employeeId.toUpperCase()
                        ? 'bg-emerald-50/90 border-emerald-400 text-emerald-950 ring-2 ring-emerald-400/30'
                        : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <p className="font-bold text-[11px] truncate">{s.name}</p>
                      {s.role !== 'admin' && (
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full shrink-0 ${
                            s.authorized !== false
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {s.authorized !== false ? 'Active' : 'Off-Duty'}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 capitalize mt-0.5">
                      {s.role} • <span className="font-mono font-bold text-slate-700">{s.employeeId}</span>
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
