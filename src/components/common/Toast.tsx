import React from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useRestaurant();

  if (toasts.length === 0) return null;

  // Show only the latest 2 toasts max to prevent screen clutter on mobile
  const visibleToasts = toasts.slice(-2);

  return (
    <aside
      aria-label="Notifications"
      className="fixed top-3 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-4 z-50 flex flex-col gap-1.5 w-[92%] sm:w-auto sm:max-w-sm pointer-events-none"
    >
      {visibleToasts.map((toast) => {
        const icons = {
          success: <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />,
          error: <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />,
          warning: <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />,
          info: <Info className="w-4 h-4 text-blue-600 shrink-0" />,
        };

        const borders = {
          success: 'border-emerald-200 bg-white/95 text-emerald-950 shadow-md shadow-emerald-900/10',
          error: 'border-rose-200 bg-white/95 text-rose-950 shadow-md shadow-rose-900/10',
          warning: 'border-amber-200 bg-white/95 text-amber-950 shadow-md shadow-amber-900/10',
          info: 'border-blue-200 bg-white/95 text-blue-950 shadow-md shadow-blue-900/10',
        };

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-center justify-between gap-2.5 px-3.5 py-2 rounded-xl border backdrop-blur-xs transition-all animate-in fade-in slide-in-from-top-2 duration-200 ${
              borders[toast.type]
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {icons[toast.type]}
              <div className="truncate">
                <span className="text-xs font-bold block truncate">{toast.title}</span>
                {toast.message && (
                  <span className="text-[10px] text-slate-500 block truncate">{toast.message}</span>
                )}
              </div>
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-slate-400 hover:text-slate-700 p-1 rounded-md transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </aside>
  );
};
