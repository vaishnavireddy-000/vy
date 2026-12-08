import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Search,
  FileText,
  Clock,
  User,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { format } from 'date-fns';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Appointment } from '../../types';
import { Badge } from '../../components/common/Badge';

export const PatientDashboard: React.FC = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get('/appointments?limit=5')
      .then((res) => {
        setAppointments(res.data.items || []);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const upcomingAppt = appointments.find(
    (a) => a.status === 'BOOKED' || a.status === 'CONFIRMED' || a.status === 'RESCHEDULED',
  );

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-900 rounded-3xl p-8 text-white shadow-xl shadow-emerald-900/10 relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-emerald-200 text-xs font-semibold uppercase tracking-wider mb-3">
            <ShieldCheck className="w-3.5 h-3.5" /> Patient Health Portal
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight">
            Welcome back, {user?.name}!
          </h1>
          <p className="text-emerald-100 text-sm mt-2 leading-relaxed">
            Discover certified specialists, book consultation slots in real-time, and access your digital medical records safely.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/patient/doctors"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-emerald-800 font-bold text-sm shadow-md hover:bg-emerald-50 transition-all"
            >
              <Search className="w-4 h-4" />
              Find a Doctor
            </Link>
            <Link
              to="/patient/appointments"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600/60 hover:bg-emerald-600 border border-emerald-400/30 text-white font-bold text-sm transition-all"
            >
              <CalendarCheck className="w-4 h-4" />
              My Appointments
            </Link>
          </div>
        </div>
      </div>

      {/* Featured Upcoming Appointment Card */}
      {upcomingAppt && (
        <div className="bg-white rounded-2xl border border-emerald-200/80 p-6 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                Next Upcoming Consultation
              </h2>
            </div>
            <Badge status={upcomingAppt.status} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            <div>
              <p className="text-xs text-slate-400 font-medium">Doctor</p>
              <p className="text-base font-bold text-slate-900 mt-0.5">
                {upcomingAppt.doctor?.name}
              </p>
              <p className="text-xs text-emerald-700 font-semibold">
                {upcomingAppt.doctor?.specialization}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400 font-medium">Date & Time</p>
              <p className="text-base font-bold text-slate-900 mt-0.5">
                {format(new Date(upcomingAppt.startAt), 'EEEE, MMMM d, yyyy')}
              </p>
              <p className="text-xs text-slate-600 font-medium flex items-center gap-1 mt-0.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {format(new Date(upcomingAppt.startAt), 'hh:mm a')} (UTC)
              </p>
            </div>

            <div className="flex justify-start md:justify-end gap-2">
              <Link
                to="/patient/appointments"
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
              >
                Manage Booking
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <Link
          to="/patient/doctors"
          className="p-6 rounded-2xl bg-white border border-slate-200/80 hover:border-emerald-300 shadow-sm hover:shadow-md transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Search className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Explore Doctors</h3>
          <p className="text-xs text-slate-500 mt-1">
            Search top cardiologists, dermatologists, pediatricians, and more.
          </p>
          <div className="mt-4 flex items-center text-xs font-bold text-emerald-600 group-hover:translate-x-1 transition-transform">
            Browse Directory <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </div>
        </Link>

        <Link
          to="/patient/appointments"
          className="p-6 rounded-2xl bg-white border border-slate-200/80 hover:border-emerald-300 shadow-sm hover:shadow-md transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <CalendarCheck className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">My Appointments</h3>
          <p className="text-xs text-slate-500 mt-1">
            View booking status, cancel within SLA, or reschedule active slots.
          </p>
          <div className="mt-4 flex items-center text-xs font-bold text-teal-600 group-hover:translate-x-1 transition-transform">
            View Appointments <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </div>
        </Link>

        <Link
          to="/patient/records"
          className="p-6 rounded-2xl bg-white border border-slate-200/80 hover:border-emerald-300 shadow-sm hover:shadow-md transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <FileText className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Medical Records</h3>
          <p className="text-xs text-slate-500 mt-1">
            Access encrypted clinical diagnoses and digital prescriptions.
          </p>
          <div className="mt-4 flex items-center text-xs font-bold text-indigo-600 group-hover:translate-x-1 transition-transform">
            View Health Records <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </div>
        </Link>
      </div>
    </div>
  );
};
