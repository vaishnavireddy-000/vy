import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  CalendarCheck,
  FileText,
  Clock,
  Calendar,
  ShieldCheck,
  Users,
  ScrollText,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const Sidebar: React.FC = () => {
  const { role } = useAuth();

  const getNavLinks = () => {
    switch (role) {
      case 'PATIENT':
        return [
          { to: '/patient/dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { to: '/patient/doctors', label: 'Find Doctors', icon: Search },
          { to: '/patient/appointments', label: 'My Appointments', icon: CalendarCheck },
          { to: '/patient/records', label: 'Medical Records', icon: FileText },
        ];
      case 'DOCTOR':
        return [
          { to: '/doctor/dashboard', label: 'Practice Overview', icon: LayoutDashboard },
          { to: '/doctor/calendar', label: 'Calendar Schedule', icon: Calendar },
          { to: '/doctor/availability', label: 'Working Hours', icon: Clock },
        ];
      case 'ADMIN':
        return [
          { to: '/admin/doctors', label: 'Doctor Verification', icon: ShieldCheck },
          { to: '/admin/users', label: 'User Management', icon: Users },
          { to: '/admin/audit-logs', label: 'System Audit Logs', icon: ScrollText },
        ];
      default:
        return [];
    }
  };

  const links = getNavLinks();

  return (
    <aside className="w-64 flex-shrink-0 bg-white border-r border-slate-200/80 min-h-[calc(100vh-4rem)] p-4 flex flex-col justify-between">
      <nav className="space-y-1.5">
        <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          {role} Workspace
        </div>
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700 font-bold border border-emerald-100 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              {link.label}
            </NavLink>
          );
        })}
      </nav>

      {/* DPDP Act Compliance Footnote */}
      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-500">
        <p className="font-semibold text-slate-700 mb-0.5">DPDP Act Compliant</p>
        <p className="leading-relaxed">Patient clinical data is encrypted in transit and at rest.</p>
      </div>
    </aside>
  );
};
