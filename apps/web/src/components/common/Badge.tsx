import React from 'react';
import { AppointmentStatus } from '../../types';

interface BadgeProps {
  status: AppointmentStatus | string;
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({ status, size = 'md' }) => {
  const getStyles = () => {
    switch (status) {
      case 'BOOKED':
        return 'bg-blue-50 text-blue-700 border-blue-200 ring-blue-600/10';
      case 'CONFIRMED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-600/10';
      case 'RESCHEDULED':
        return 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-600/10';
      case 'COMPLETED':
        return 'bg-purple-50 text-purple-700 border-purple-200 ring-purple-600/10';
      case 'CANCELLED':
        return 'bg-rose-50 text-rose-700 border-rose-200 ring-rose-600/10';
      case 'NO_SHOW':
        return 'bg-slate-100 text-slate-700 border-slate-200 ring-slate-600/10';
      case 'ACTIVE':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-600/10';
      case 'SUSPENDED':
        return 'bg-rose-50 text-rose-700 border-rose-200 ring-rose-600/10';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200 ring-slate-600/10';
    }
  };

  const pad = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs font-semibold';

  return (
    <span
      className={`inline-flex items-center rounded-full border ring-1 ring-inset ${pad} ${getStyles()}`}
    >
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-70" />
      {status}
    </span>
  );
};
