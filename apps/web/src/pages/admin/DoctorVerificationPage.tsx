import React, { useState, useEffect } from 'react';
import { ShieldCheck, ShieldAlert, Check, X, Award, MapPin } from 'lucide-react';
import { apiClient } from '../../api/client';
import { Doctor } from '../../types';

export const DoctorVerificationPage: React.FC = () => {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const fetchDoctors = () => {
    setLoading(true);
    apiClient
      .get('/doctors?limit=50')
      .then((res) => setDoctors(res.data.doctors || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDoctors();
  }, []);

  const handleToggleVerify = async (doctorId: string, currentStatus: boolean) => {
    setActionLoadingId(doctorId);
    try {
      await apiClient.patch(`/admin/doctors/${doctorId}/verify`, {
        verified: !currentStatus,
      });
      fetchDoctors();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update verification status');
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Doctor Credential Verification
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Review medical licensing board credentials and grant clinical practice verification.
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : doctors.length === 0 ? (
        <div className="py-12 text-center text-slate-500">No doctors registered yet.</div>
      ) : (
        <div className="space-y-4">
          {doctors.map((doc) => (
            <div
              key={doc.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-6"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-lg flex-shrink-0 border border-emerald-100">
                  {doc.name.replace('Dr. ', '').charAt(0)}
                </div>

                <div>
                  <div className="flex items-center gap-2.5 mb-1">
                    <h3 className="text-base font-bold text-slate-900">{doc.name}</h3>
                    {doc.verified ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <ShieldCheck className="w-3.5 h-3.5" /> Verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                        <ShieldAlert className="w-3.5 h-3.5" /> Unverified
                      </span>
                    )}
                  </div>

                  <p className="text-xs font-semibold text-emerald-700">{doc.specialization}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Qualifications: {doc.qualifications} • Board License:{' '}
                    <strong className="text-slate-800 font-mono">{doc.licenseNo}</strong>
                  </p>

                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-slate-400" />
                      {doc.experienceYears} Years Experience
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {doc.clinicAddress}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="self-start md:self-center">
                {doc.verified ? (
                  <button
                    disabled={actionLoadingId === doc.id}
                    onClick={() => handleToggleVerify(doc.id, true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold transition-all disabled:opacity-50"
                  >
                    <X className="w-4 h-4" /> Revoke Verification
                  </button>
                ) : (
                  <button
                    disabled={actionLoadingId === doc.id}
                    onClick={() => handleToggleVerify(doc.id, false)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm shadow-emerald-600/20 disabled:opacity-50"
                  >
                    <Check className="w-4 h-4" /> Approve & Verify Doctor
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
