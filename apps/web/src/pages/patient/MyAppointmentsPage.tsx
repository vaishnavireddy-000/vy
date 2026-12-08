import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Clock,
  Calendar,
  AlertCircle,
  FileText,
  XCircle,
  RotateCw,
  Search,
} from 'lucide-react';
import { format } from 'date-fns';
import { apiClient } from '../../api/client';
import { Appointment, Slot } from '../../types';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { SlotPicker } from '../../components/common/SlotPicker';

export const MyAppointmentsPage: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('ALL');

  // Cancel Modal State
  const [cancelModalAppt, setCancelModalAppt] = useState<Appointment | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Reschedule Modal State
  const [rescheduleModalAppt, setRescheduleModalAppt] = useState<Appointment | null>(null);
  const [selectedNewSlot, setSelectedNewSlot] = useState<Slot | null>(null);
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);

  const fetchAppointments = () => {
    setLoading(true);
    const params = filter !== 'ALL' ? { status: filter } : {};
    apiClient
      .get('/appointments', { params })
      .then((res) => setAppointments(res.data.items || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchAppointments();
  }, [filter]);

  const handleCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelModalAppt) return;

    setActionLoading(true);
    setCancelError(null);

    try {
      await apiClient.patch(`/appointments/${cancelModalAppt.id}/cancel`, {
        reason: cancelReason.trim() || 'Patient requested cancellation',
      });
      setCancelModalAppt(null);
      setCancelReason('');
      fetchAppointments();
    } catch (err: any) {
      setCancelError(err.response?.data?.message || 'Failed to cancel appointment');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleModalAppt || !selectedNewSlot) return;

    setActionLoading(true);
    setRescheduleError(null);

    try {
      await apiClient.patch(`/appointments/${rescheduleModalAppt.id}/reschedule`, {
        newStartAt: selectedNewSlot.startAt,
        reason: rescheduleReason.trim() || undefined,
      });
      setRescheduleModalAppt(null);
      setSelectedNewSlot(null);
      setRescheduleReason('');
      fetchAppointments();
    } catch (err: any) {
      setRescheduleError(
        err.response?.data?.message ||
          'Failed to reschedule. The slot may be taken or the cutoff window has closed.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const statusFilters = ['ALL', 'BOOKED', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            My Consultation Appointments
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            View booking status, change timings, or access completed consultation prescriptions.
          </p>
        </div>

        <Link
          to="/patient/doctors"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm shadow-emerald-600/20 transition-all"
        >
          <Search className="w-4 h-4" /> Book New Consultation
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
        {statusFilters.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              filter === s
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Appointment Cards */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : appointments.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-3xl border border-dashed border-slate-200 p-8">
          <CalendarCheck className="w-12 h-12 mx-auto text-slate-300 mb-3" />
          <h3 className="text-base font-bold text-slate-800">No appointments found</h3>
          <p className="text-xs text-slate-500 mt-1">
            You don't have any appointments matching the current filter.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {appointments.map((appt) => {
            const canModify =
              appt.status === 'BOOKED' ||
              appt.status === 'CONFIRMED' ||
              appt.status === 'RESCHEDULED';

            return (
              <div
                key={appt.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-6"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-lg flex-shrink-0 border border-emerald-100">
                    {appt.doctor?.name.replace('Dr. ', '').charAt(0) || 'D'}
                  </div>

                  <div>
                    <div className="flex items-center gap-2.5 mb-1">
                      <h3 className="text-base font-bold text-slate-900">{appt.doctor?.name}</h3>
                      <Badge status={appt.status} size="sm" />
                    </div>

                    <p className="text-xs font-semibold text-emerald-700">
                      {appt.doctor?.specialization}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 font-medium">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {format(new Date(appt.startAt), 'EEE, MMM d, yyyy')}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {format(new Date(appt.startAt), 'hh:mm a')} -{' '}
                        {format(new Date(appt.endAt), 'hh:mm a')}
                      </span>
                    </div>

                    {appt.reason && (
                      <p className="mt-2 text-xs text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100 inline-block">
                        <span className="font-semibold text-slate-700">Reason:</span> {appt.reason}
                      </p>
                    )}

                    {appt.status === 'CANCELLED' && appt.cancelReason && (
                      <p className="mt-1 text-xs text-rose-600">
                        <span className="font-semibold">Cancellation note:</span> {appt.cancelReason}
                      </p>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 self-start md:self-center">
                  {canModify && (
                    <>
                      <button
                        onClick={() => {
                          setRescheduleModalAppt(appt);
                          setRescheduleError(null);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        <RotateCw className="w-3.5 h-3.5 text-slate-500" />
                        Reschedule
                      </button>

                      <button
                        onClick={() => {
                          setCancelModalAppt(appt);
                          setCancelError(null);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                    </>
                  )}

                  {appt.status === 'COMPLETED' && (
                    <Link
                      to="/patient/records"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-50 text-purple-700 border border-purple-200 text-xs font-bold hover:bg-purple-100 transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      View Records & Prescription
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Cancellation Modal */}
      <Modal
        isOpen={!!cancelModalAppt}
        onClose={() => setCancelModalAppt(null)}
        title="Cancel Appointment"
      >
        <form onSubmit={handleCancelSubmit} className="space-y-4">
          {cancelError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{cancelError}</span>
            </div>
          )}

          <p className="text-xs text-slate-600">
            Are you sure you want to cancel your consultation with{' '}
            <strong className="text-slate-800">{cancelModalAppt?.doctor?.name}</strong> scheduled for{' '}
            <strong>
              {cancelModalAppt &&
                format(new Date(cancelModalAppt.startAt), 'MMM d, yyyy • hh:mm a')}
            </strong>
            ?
          </p>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Cancellation Reason
            </label>
            <textarea
              required
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Please provide a brief reason for cancellation..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 font-medium resize-none"
            />
          </div>

          <div className="text-[11px] text-amber-700 bg-amber-50 p-2.5 rounded-lg border border-amber-200 leading-relaxed">
            * Note: Cancellations are permitted up to 2 hours before the start time.
          </div>

          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={() => setCancelModalAppt(null)}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Keep Appointment
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/20 transition-all disabled:opacity-50"
            >
              {actionLoading ? 'Cancelling...' : 'Confirm Cancellation'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        isOpen={!!rescheduleModalAppt}
        onClose={() => setRescheduleModalAppt(null)}
        title="Reschedule Appointment"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleRescheduleSubmit} className="space-y-4">
          {rescheduleError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{rescheduleError}</span>
            </div>
          )}

          {rescheduleModalAppt?.doctorId && (
            <SlotPicker
              doctorId={rescheduleModalAppt.doctorId}
              onSlotSelected={(slot) => setSelectedNewSlot(slot)}
              selectedSlot={selectedNewSlot}
            />
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Reason for Rescheduling
            </label>
            <input
              type="text"
              value={rescheduleReason}
              onChange={(e) => setRescheduleReason(e.target.value)}
              placeholder="e.g. Schedule conflict"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-medium"
            />
          </div>

          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={() => setRescheduleModalAppt(null)}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={!selectedNewSlot || actionLoading}
              className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50"
            >
              {actionLoading ? 'Updating Slot...' : 'Confirm Reschedule'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
