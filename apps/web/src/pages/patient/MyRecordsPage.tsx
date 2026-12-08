import React, { useState, useEffect } from 'react';
import { FileText, Pill, Calendar, Download, Printer, ShieldCheck, Stethoscope } from 'lucide-react';
import { format } from 'date-fns';
import { apiClient } from '../../api/client';
import { MedicalRecord, Prescription } from '../../types';

export const MyRecordsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'PRESCRIPTIONS' | 'RECORDS'>('PRESCRIPTIONS');
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get('/patients/me/records')
      .then((res) => {
        setMedicalRecords(res.data.medicalRecords || []);
        setPrescriptions(res.data.prescriptions || []);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            My Medical Records & Prescriptions
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Encrypted clinical documentation and doctor prescriptions issued during your visits.
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all shadow-sm"
        >
          <Printer className="w-4 h-4 text-slate-500" /> Print Summary
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab('PRESCRIPTIONS')}
          className={`flex items-center gap-2 pb-3 px-4 text-sm font-bold border-b-2 transition-all ${
            activeTab === 'PRESCRIPTIONS'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Pill className="w-4 h-4" />
          Digital Prescriptions ({prescriptions.length})
        </button>
        <button
          onClick={() => setActiveTab('RECORDS')}
          className={`flex items-center gap-2 pb-3 px-4 text-sm font-bold border-b-2 transition-all ${
            activeTab === 'RECORDS'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          Clinical Diagnoses & Notes ({medicalRecords.length})
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-40 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : activeTab === 'PRESCRIPTIONS' ? (
        prescriptions.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-3xl border border-dashed border-slate-200 p-8">
            <Pill className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            <h3 className="text-base font-bold text-slate-800">No prescriptions issued yet</h3>
            <p className="text-xs text-slate-500 mt-1">
              Prescriptions issued by your doctor after a consultation will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {prescriptions.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6"
              >
                <div className="flex flex-col sm:flex-row justify-between sm:items-center pb-4 border-b border-slate-100 gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                      <Stethoscope className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{p.doctor?.name}</h3>
                      <p className="text-xs font-semibold text-emerald-700">
                        {p.doctor?.specialization}
                      </p>
                    </div>
                  </div>

                  <span className="text-xs text-slate-500 flex items-center gap-1.5 font-medium">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    {format(new Date(p.createdAt), 'MMMM d, yyyy')}
                  </span>
                </div>

                {/* Medicines Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider">
                        <th className="pb-3">Medication Name</th>
                        <th className="pb-3">Dosage</th>
                        <th className="pb-3">Frequency</th>
                        <th className="pb-3">Duration</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {p.medicines.map((med, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="py-3 font-bold text-slate-900">{med.name}</td>
                          <td className="py-3 text-slate-600">{med.dosage}</td>
                          <td className="py-3 text-slate-600">{med.frequency}</td>
                          <td className="py-3 text-slate-600">{med.duration}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {p.instructions && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-700">
                    <span className="font-bold text-slate-900 block mb-1">
                      Doctor's Clinical Instructions:
                    </span>
                    <p className="leading-relaxed">{p.instructions}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      ) : medicalRecords.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-3xl border border-dashed border-slate-200 p-8">
          <FileText className="w-12 h-12 mx-auto text-slate-300 mb-3" />
          <h3 className="text-base font-bold text-slate-800">No clinical notes recorded yet</h3>
          <p className="text-xs text-slate-500 mt-1">
            Clinical findings and diagnoses recorded by your consulting doctor will be stored here.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {medicalRecords.map((r) => (
            <div
              key={r.id}
              className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-4"
            >
              <div className="flex flex-col sm:flex-row justify-between sm:items-center pb-4 border-b border-slate-100 gap-2">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Diagnosis</span>
                  <h3 className="text-lg font-bold text-slate-900 mt-0.5">{r.diagnosis}</h3>
                </div>

                <div className="text-xs text-slate-500 sm:text-right">
                  <p className="font-semibold text-slate-800">{r.doctor?.name}</p>
                  <p className="text-[11px] text-slate-400">
                    {format(new Date(r.createdAt), 'MMMM d, yyyy')}
                  </p>
                </div>
              </div>

              <div>
                <span className="text-xs font-bold text-slate-700 block mb-1">SOAP Clinical Notes</span>
                <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100">
                  {r.notes}
                </p>
              </div>

              {r.attachments && r.attachments.length > 0 && (
                <div className="pt-2">
                  <span className="text-xs font-bold text-slate-700 block mb-2">Attachments & Reports</span>
                  <div className="flex flex-wrap gap-2">
                    {r.attachments.map((url, i) => (
                      <a
                        key={i}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100 transition-colors border border-emerald-200"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Attachment #{i + 1}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
