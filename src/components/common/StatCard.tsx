import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: {
    text: string;
    isPositive?: boolean;
    isWarning?: boolean;
  };
  icon: React.ReactNode;
  iconBgColor?: string;
  onClick?: () => void;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  trend,
  icon,
  iconBgColor = 'bg-emerald-50 text-emerald-600',
  onClick,
  className = '',
}) => {
  return (
    <div
      onClick={onClick}
      className={`bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex items-start justify-between transition-all hover:border-slate-300 ${
        onClick ? 'cursor-pointer hover:shadow-sm' : ''
      } ${className}`}
    >
      <div className="space-y-2">
        <p className="text-xs font-medium text-slate-500">{title}</p>
        <h3 className="text-2xl font-bold tracking-tight text-slate-900">{value}</h3>
        {trend && (
          <div className="flex items-center gap-1.5 text-xs">
            <span
              className={`font-semibold ${
                trend.isWarning
                  ? 'text-amber-600'
                  : trend.isPositive
                  ? 'text-emerald-600'
                  : 'text-rose-600'
              }`}
            >
              {trend.text}
            </span>
          </div>
        )}
        {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
      </div>

      <div
        className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${iconBgColor}`}
      >
        {icon}
      </div>
    </div>
  );
};
