import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ShieldCheck,
  Award,
  MapPin,
  Clock,
  Calendar,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { format } from 'date-fns';
import { apiClient } from '../../api/client';
import { Doctor, Slot } from '../../types';
import { SlotPicker } from '../../components/common/SlotPicker';
import { Modal } from '../../components/common/Modal';

export const DoctorProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState(false);

  useEffect(() => {
    if (!id) return;
    apiClient
      .get(`/doctors/${id}`)
      .then((res) => setDoctor(res.data))
      .catch((err) => console.error(err));
  }, [id]);

  const handleSlotSelect = (slot: Slot) => {
    setSelectedSlot(slot);
    setBookingError(null);
    setIsModalOpen(true);
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctor || !selectedSlot) return;

    setBookingLoading(true);
    setBookingError(null);

    try {
      await apiClient.post('/appointments', {
        doctorId: doctor.id,
        startAt: selectedSlot.startAt,
        reason: reason.trim() || undefined,
      });

      setBookingSuccess(true);
      setTimeout(() => {
        setIsModalOpen(false);
        navigate('/patient/appointments');
      }, 1500);
    } catch (err: any) {
      // Handles 409 Conflict slot taken or locked
      const msg =
        err.response?.data?.message ||
        'This slot is already reserved or currently locked by another patient. Please pick another slot.';
      setBookingError(msg);
    } finally {
      setBookingLoading(false);
    }
  };

  if (!doctor) {
    return (
      <div className="py-12 text-center text-slate-500 animate-pulse">
        Loading doctor profile...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Back button */}
      <Link
        to="/patient/doctors"
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Doctor Directory
      </Link>

      {/* Doctor Header Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row gap-6 items-start">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-extrabold text-3xl flex items-center justify-center shadow-lg shadow-emerald-500/20 flex-shrink-0">
          {doctor.name.replace('Dr. ', '').charAt(0)}
        </div>

        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {doctor.name}
            </h1>
            {doctor.verified ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> Medical Board Verified
              </span>
            ) : (
              <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                Pending Verification
              </span>
            )}
          </div>

          <p className="text-sm font-bold text-emerald-700">{doctor.specialization}</p>
          <p className="text-xs text-slate-500 font-medium">
            {doctor.qualifications} • License: {doctor.licenseNo}
          </p>

          <div className="pt-2 flex flex-wrap gap-4 text-xs text-slate-600">
            <span className="flex items-center gap-1.5 font-medium">
              <Award className="w-4 h-4 text-slate-400" />
              {doctor.experienceYears} Years Experience
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <MapPin className="w-4 h-4 text-slate-400" />
              {doctor.clinicAddress}
            </span>
          </div>
        </div>

        <div className="sm:text-right pt-4 sm:pt-0 border-t sm:border-t-0 border-slate-100 w-full sm:w-auto">
          <span className="text-xs uppercase font-bold text-slate-400 block">Consultation Fee</span>
          <span className="text-2xl font-black text-slate-900">${doctor.fee}</span>
          <span className="text-xs text-slate-400 block mt-0.5">per 30-min session</span>
        </div>
      </div>

      {/* Interactive Slot Picker Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm">
        <div className="mb-6">
          <h2 className="text-lg font-bold text-slate-900">Book an Appointment</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select a date below to view real-time available consultation slots.
          </p>
        </div>

        <SlotPicker
          doctorId={doctor.id}
          onSlotSelected={handleSlotSelect}
          selectedSlot={selectedSlot}
        />
      </div>

      {/* Booking Confirmation Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => !bookingLoading && setIsModalOpen(false)}
        title="Confirm Appointment Reservation"
      >
        {selectedSlot && (
          <form onSubmit={handleConfirmBooking} className="space-y-4">
            {bookingError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-500" />
                <span>{bookingError}</span>
              </div>
            )}

            {bookingSuccess && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-600" />
                <span>Slot reserved successfully! Redirecting to appointments...</span>
              </div>
            )}

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 font-medium">Doctor:</span>
                <span className="font-bold text-slate-800">{doctor.name}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 font-medium">Specialty:</span>
                <span className="font-semibold text-emerald-700">{doctor.specialization}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 font-medium">Date & Time:</span>
                <span className="font-bold text-slate-900">
                  {format(new Date(selectedSlot.startAt), 'EEEE, MMMM d, yyyy • hh:mm a')}
                </span>
              </div>
              <div className="flex justify-between text-xs pt-2 border-t border-slate-200">
                <span className="text-slate-500 font-medium">Consultation Fee:</span>
                <span className="font-black text-slate-900">${doctor.fee}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Reason for Consultation (Optional)
              </label>
              <textarea
                rows={3}
                placeholder="Briefly describe your symptoms or reason for visit..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-medium resize-none"
              />
            </div>

            <div className="text-[11px] text-slate-400 bg-slate-50 p-2.5 rounded-lg border border-slate-100 leading-relaxed">
              * Note: You may reschedule or cancel your appointment free of charge up to 2 hours before the start time.
            </div>

            <div className="pt-2 flex gap-3">
              <button
                type="button"
                disabled={bookingLoading}
                onClick={() => setIsModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={bookingLoading || bookingSuccess}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50"
              >
                {bookingLoading ? 'Reserving...' : 'Confirm Booking'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
