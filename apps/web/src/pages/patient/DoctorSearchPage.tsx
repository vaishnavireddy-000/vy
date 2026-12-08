import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  Award,
  ShieldCheck,
  Calendar,
  Sparkles,
  DollarSign,
  ChevronRight,
  Filter,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { Doctor } from '../../types';

export const DoctorSearchPage: React.FC = () => {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [search, setSearch] = useState('');
  const [selectedSpec, setSelectedSpec] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const specializations = [
    'All Specialties',
    'Cardiology',
    'Dermatology',
    'Pediatrics',
    'Orthopedics',
    'Neurology',
  ];

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    const params: any = {};
    if (search.trim()) params.search = search.trim();
    if (selectedSpec && selectedSpec !== 'All Specialties') params.specialization = selectedSpec;
    if (verifiedOnly) params.verified = true;

    apiClient
      .get('/doctors', { params })
      .then((res) => {
        if (isMounted) setDoctors(res.data.doctors || []);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [search, selectedSpec, verifiedOnly]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Find Your Healthcare Specialist
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Search certified doctors, view verified qualifications, and book instant appointment slots.
        </p>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search doctor by name, qualification, or clinic..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-sm font-medium"
            />
          </div>

          <label className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 cursor-pointer text-xs font-semibold text-slate-700 select-none">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Verified Doctors Only
          </label>
        </div>

        {/* Specialization Filter Pills */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
          {specializations.map((spec) => {
            const isSelected =
              spec === 'All Specialties' ? !selectedSpec : selectedSpec === spec;
            return (
              <button
                key={spec}
                type="button"
                onClick={() => setSelectedSpec(spec === 'All Specialties' ? '' : spec)}
                className={`flex-shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  isSelected
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {spec}
              </button>
            );
          })}
        </div>
      </div>

      {/* Doctors Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 rounded-2xl bg-white border border-slate-200 p-6 animate-pulse" />
          ))}
        </div>
      ) : doctors.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-slate-200 p-8">
          <Search className="w-10 h-10 mx-auto text-slate-400 mb-2" />
          <h3 className="text-base font-bold text-slate-800">No doctors matched your search</h3>
          <p className="text-xs text-slate-500 mt-1">Try relaxing filters or search terms.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {doctors.map((doc) => (
            <div
              key={doc.id}
              className="bg-white rounded-2xl border border-slate-200/80 hover:border-emerald-300 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-100 to-teal-50 text-emerald-700 flex items-center justify-center font-bold text-lg border border-emerald-200/50">
                    {doc.name.replace('Dr. ', '').charAt(0)}
                  </div>
                  {doc.verified ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <ShieldCheck className="w-3.5 h-3.5" /> Verified
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                      Pending Review
                    </span>
                  )}
                </div>

                <h3 className="text-lg font-bold text-slate-900">{doc.name}</h3>
                <p className="text-xs font-semibold text-emerald-600 mt-0.5">
                  {doc.specialization}
                </p>
                <p className="text-xs text-slate-500 mt-1">{doc.qualifications}</p>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <p className="flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-slate-400" />
                    <span>{doc.experienceYears} Years Clinical Experience</span>
                  </p>
                  <p className="flex items-center gap-1.5 truncate">
                    <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0" />
                    <span className="truncate">{doc.clinicAddress}</span>
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Consultation Fee</span>
                  <span className="text-base font-extrabold text-slate-900">${doc.fee}</span>
                </div>

                <Link
                  to={`/patient/doctors/${doc.id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm shadow-emerald-600/20 transition-all"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  View Slots
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
