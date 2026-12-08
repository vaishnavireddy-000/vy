import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  FileText,
  Pill,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  User,
  ShieldAlert,
} from 'lucide-react';
import { format } from 'date-fns';
import { apiClient } from '../../api/client';
import { Appointment, MedicineItem } from '../../types';

export const ConsultationPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(true);

  // Medical Record state
  const [diagnosis, setDiagnosis] = useState('');
  const [notes, setNotes] = useState('');

  // Prescription medicines repeater state
  const [medicines, setMedicines] = useState<MedicineItem[]>([
    { name: '', dosage: '1 tablet', frequency: 'Twice daily after meals', duration: '5 days' },
  ]);
  const [instructions, setInstructions] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!id) return;
    apiClient
      .get(`/appointments/${id}`)
      .then((res) => {
        setAppointment(res.data);
        if (res.data.medicalRecord) {
          setDiagnosis(res.data.medicalRecord.diagnosis);
          setNotes(res.data.medicalRecord.notes);
        }
        if (res.data.prescription) {
          try {
            setMedicines(JSON.parse(res.data.prescription.medicines));
            setInstructions(res.data.prescription.instructions || '');
          } catch (e) {}
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [id]);

  const handleAddMedicine = () => {
    setMedicines((prev) => [
      ...prev,
      { name: '', dosage: '1 tablet', frequency: 'Twice daily', duration: '5 days' },
    ]);
  };

  const handleRemoveMedicine = (index: number) => {
    setMedicines((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMedicineChange = (index: number, field: keyof MedicineItem, value: string) => {
    setMedicines((prev) => {
      const updated = [...prev];
      updated[index][field] = value;
      return updated;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;

    if (!diagnosis.trim() || !notes.trim()) {
      setError('Please provide diagnosis and SOAP clinical consultation notes.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      // 1. Submit Medical Record
      await apiClient.post(`/appointments/${id}/records`, {
        diagnosis: diagnosis.trim(),
        notes: notes.trim(),
      });

      // 2. Submit Prescription if any medicines provided
      const validMeds = medicines.filter((m) => m.name.trim().length > 0);
      if (validMeds.length > 0) {
        await apiClient.post(`/appointments/${id}/prescriptions`, {
          medicines: validMeds,
          instructions: instructions.trim() || undefined,
        });
      }

      setSuccess(true);
      setTimeout(() => {
        navigate('/doctor/dashboard');
      }, 1500);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to submit clinical records');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-slate-500 animate-pulse">
        Loading consultation session...
      </div>
    );
  }

  if (!appointment) {
    return <div className="py-12 text-center text-slate-500">Appointment not found</div>;
  }

  const isReadOnly = appointment.status === 'COMPLETED';

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Back button */}
      <Link
        to="/doctor/dashboard"
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Practice Dashboard
      </Link>

      {/* Patient Profile Banner */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-teal-50 text-teal-700 font-extrabold text-xl flex items-center justify-center border border-teal-100">
            {appointment.patient?.name.charAt(0)}
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">{appointment.patient?.name}</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Consultation Date:{' '}
              <strong className="text-slate-700">
                {format(new Date(appointment.startAt), 'MMMM d, yyyy • hh:mm a')}
              </strong>
            </p>
            {appointment.reason && (
              <p className="text-xs text-emerald-700 mt-1 font-semibold">
                Reason: {appointment.reason}
              </p>
            )}
          </div>
        </div>

        {isReadOnly && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-xs font-bold border border-purple-200">
            <CheckCircle2 className="w-4 h-4" /> Completed & Sealed
          </span>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-600" />
          <span>Consultation finalized and prescription issued! Returning to dashboard...</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Section 1: Clinical Notes & Diagnosis */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
            <FileText className="w-5 h-5 text-emerald-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Clinical Medical Record & Diagnosis
            </h2>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Clinical Diagnosis
            </label>
            <input
              type="text"
              required
              disabled={isReadOnly}
              placeholder="e.g. Essential Hypertension (Stage 1), Sinus Rhythm"
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-slate-50"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              SOAP Notes (Subjective, Objective, Assessment, Plan)
            </label>
            <textarea
              rows={4}
              required
              disabled={isReadOnly}
              placeholder="Record patient complaints, vital signs, physical exam findings, and clinical care plan..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-slate-50 resize-none leading-relaxed"
            />
          </div>
        </div>

        {/* Section 2: Structured Digital Prescription */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex justify-between items-center pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <Pill className="w-5 h-5 text-teal-600" />
              <h2 className="text-lg font-bold text-slate-900">
                Digital Medication Prescription
              </h2>
            </div>

            {!isReadOnly && (
              <button
                type="button"
                onClick={handleAddMedicine}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Add Medication
              </button>
            )}
          </div>

          <div className="space-y-3">
            {medicines.map((med, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
              >
                <div className="sm:col-span-4">
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
                    Medicine Name
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    placeholder="e.g. Amoxicillin 500mg"
                    value={med.name}
                    onChange={(e) => handleMedicineChange(idx, 'name', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold disabled:bg-slate-100"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
                    Dosage
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    placeholder="1 tablet"
                    value={med.dosage}
                    onChange={(e) => handleMedicineChange(idx, 'dosage', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium disabled:bg-slate-100"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
                    Frequency
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    placeholder="Twice daily after meals"
                    value={med.frequency}
                    onChange={(e) => handleMedicineChange(idx, 'frequency', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium disabled:bg-slate-100"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
                    Duration
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    placeholder="5 days"
                    value={med.duration}
                    onChange={(e) => handleMedicineChange(idx, 'duration', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium disabled:bg-slate-100"
                  />
                </div>

                {!isReadOnly && medicines.length > 1 && (
                  <div className="sm:col-span-1 text-center pt-3 sm:pt-0">
                    <button
                      type="button"
                      onClick={() => handleRemoveMedicine(idx)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Special Patient Instructions & Advice
            </label>
            <textarea
              rows={2}
              disabled={isReadOnly}
              placeholder="Dietary advice, warning signs, when to follow up..."
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium disabled:bg-slate-50 resize-none"
            />
          </div>
        </div>

        {/* Submit Actions */}
        {!isReadOnly && (
          <div className="flex justify-end gap-4">
            <Link
              to="/doctor/dashboard"
              className="px-5 py-3 rounded-xl border border-slate-200 font-bold text-xs text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting || success}
              className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/25 transition-all disabled:opacity-50"
            >
              {submitting ? 'Finalizing...' : 'Save & Mark Consultation Completed'}
            </button>
          </div>
        )}
      </form>
    </div>
  );
};
