import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  CalendarCheck,
  Clock,
  CheckCircle,
  XCircle,
  FileEdit,
  AlertTriangle,
  Stethoscope,
  ArrowRight,
} from 'lucide-react';
import { format } from 'date-fns';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Appointment } from '../../types';
import { Badge } from '../../components/common/Badge';

export const DoctorDashboard: React.FC = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const fetchAppointments = () => {
    setLoading(true);
    apiClient
      .get('/appointments?limit=20')
      .then((res) => setAppointments(res.data.items || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const handleUpdateStatus = async (
    appointmentId: string,
    status: 'CONFIRMED' | 'COMPLETED' | 'NO_SHOW',
  ) => {
    setActionLoadingId(appointmentId);
    try {
      await apiClient.patch(`/appointments/${appointmentId}/status`, { status });
      fetchAppointments();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update appointment status');
    } finally {
      setActionLoadingId(null);
    }
  };

  const bookedCount = appointments.filter((a) => a.status === 'BOOKED').length;
  const confirmedCount = appointments.filter((a) => a.status === 'CONFIRMED').length;
  const completedCount = appointments.filter((a) => a.status === 'COMPLETED').length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 rounded-3xl p-8 text-white shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-emerald-300 text-xs font-semibold uppercase tracking-wider mb-3">
            <Stethoscope className="w-3.5 h-3.5" /> Clinical Practice Suite
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight">{user?.name}</h1>
          <p className="text-slate-300 text-sm mt-1">
            Manage your daily patient queue, confirm pending slots, and document consultations.
          </p>
        </div>

        <div className="flex gap-3">
          <Link
            to="/doctor/calendar"
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs transition-all"
          >
            Calendar View
          </Link>
          <Link
            to="/doctor/availability"
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/30 transition-all"
          >
            Manage Working Hours
          </Link>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs uppercase font-bold text-slate-400">Pending Confirmation</span>
            <h3 className="text-2xl font-black text-slate-900 mt-0.5">{bookedCount}</h3>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <CalendarCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs uppercase font-bold text-slate-400">Confirmed Queue</span>
            <h3 className="text-2xl font-black text-slate-900 mt-0.5">{confirmedCount}</h3>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs uppercase font-bold text-slate-400">Consultations Completed</span>
            <h3 className="text-2xl font-black text-slate-900 mt-0.5">{completedCount}</h3>
          </div>
        </div>
      </div>

      {/* Patient Appointments Queue */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex justify-between items-center pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Patient Appointments & Queue</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Appointments booked by patients for your practice
            </p>
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-20 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : appointments.length === 0 ? (
          <div className="py-12 text-center text-slate-500">
            No patient appointments found in your queue.
          </div>
        ) : (
          <div className="space-y-3">
            {appointments.map((appt) => (
              <div
                key={appt.id}
                className="p-5 rounded-2xl border border-slate-200/80 hover:border-emerald-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-base font-bold text-slate-900">{appt.patient?.name}</h3>
                    <Badge status={appt.status} size="sm" />
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 font-medium">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {format(new Date(appt.startAt), 'EEE, MMM d • hh:mm a')}
                    </span>
                    {appt.patient?.user?.phone && (
                      <span>Phone: {appt.patient.user.phone}</span>
                    )}
                  </div>

                  {appt.reason && (
                    <p className="text-xs text-slate-600 mt-2 bg-white p-2 rounded-lg border border-slate-100 inline-block">
                      <span className="font-semibold text-slate-700">Chief Complaint:</span> {appt.reason}
                    </p>
                  )}
                </div>

                {/* Doctor Action Controls */}
                <div className="flex flex-wrap items-center gap-2 self-start md:self-center">
                  {appt.status === 'BOOKED' && (
                    <button
                      disabled={actionLoadingId === appt.id}
                      onClick={() => handleUpdateStatus(appt.id, 'CONFIRMED')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm disabled:opacity-50"
                    >
                      Confirm Appointment
                    </button>
                  )}

                  {appt.status === 'CONFIRMED' && (
                    <>
                      <Link
                        to={`/doctor/consultation/${appt.id}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm"
                      >
                        <FileEdit className="w-3.5 h-3.5" />
                        Start Consultation
                      </Link>

                      <button
                        disabled={actionLoadingId === appt.id}
                        onClick={() => handleUpdateStatus(appt.id, 'NO_SHOW')}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold transition-all disabled:opacity-50"
                      >
                        Mark No-Show
                      </button>
                    </>
                  )}

                  {appt.status === 'COMPLETED' && (
                    <Link
                      to={`/doctor/consultation/${appt.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-50 text-purple-700 border border-purple-200 text-xs font-bold hover:bg-purple-100 transition-colors"
                    >
                      <FileEdit className="w-3.5 h-3.5" />
                      View Clinical Notes
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
