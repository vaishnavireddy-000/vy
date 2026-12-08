import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, User, FileEdit } from 'lucide-react';
import { format, addDays, startOfWeek, endOfWeek } from 'date-fns';
import { apiClient } from '../../api/client';
import { Appointment } from '../../types';
import { Badge } from '../../components/common/Badge';

export const DoctorCalendarPage: React.FC = () => {
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 }); // Monday
  const weekEnd = endOfWeek(currentDate, { weekStartsOn: 1 });     // Sunday

  const weekDays = Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i));

  useEffect(() => {
    setLoading(true);
    apiClient
      .get('/doctors/me/calendar', {
        params: {
          from: weekStart.toISOString(),
          to: weekEnd.toISOString(),
        },
      })
      .then((res) => {
        setAppointments(res.data.appointments || []);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [currentDate]);

  const nextWeek = () => setCurrentDate((d) => addDays(d, 7));
  const prevWeek = () => setCurrentDate((d) => addDays(d, -7));
  const today = () => setCurrentDate(new Date());

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Weekly Consultation Schedule
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {format(weekStart, 'MMMM d')} - {format(weekEnd, 'MMMM d, yyyy')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={today}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors"
          >
            Today
          </button>
          <button
            onClick={prevWeek}
            className="p-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={nextWeek}
            className="p-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Week Grid */}
      <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
        {weekDays.map((day) => {
          const dayDateStr = format(day, 'yyyy-MM-dd');
          const isToday = format(new Date(), 'yyyy-MM-dd') === dayDateStr;

          const dayAppts = appointments.filter((a) => {
            return format(new Date(a.startAt), 'yyyy-MM-dd') === dayDateStr;
          });

          return (
            <div
              key={dayDateStr}
              className={`rounded-2xl border p-3 flex flex-col min-h-[360px] ${
                isToday
                  ? 'bg-emerald-50/40 border-emerald-300 ring-2 ring-emerald-500/10'
                  : 'bg-white border-slate-200/80'
              }`}
            >
              <div className="text-center pb-2.5 border-b border-slate-100 mb-2">
                <span className="text-[11px] font-bold uppercase text-slate-400 block">
                  {format(day, 'EEE')}
                </span>
                <span
                  className={`inline-block text-sm font-extrabold px-2 py-0.5 rounded-full mt-0.5 ${
                    isToday ? 'bg-emerald-600 text-white' : 'text-slate-800'
                  }`}
                >
                  {format(day, 'd')}
                </span>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto">
                {dayAppts.length === 0 ? (
                  <div className="text-center py-6 text-[11px] text-slate-400">
                    No bookings
                  </div>
                ) : (
                  dayAppts.map((appt) => (
                    <div
                      key={appt.id}
                      className="p-2.5 rounded-xl bg-white border border-slate-200/80 shadow-xs hover:border-emerald-300 transition-all text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {format(new Date(appt.startAt), 'hh:mm a')}
                        </span>
                        <Badge status={appt.status} size="sm" />
                      </div>

                      <p className="font-semibold text-slate-900 truncate">
                        {appt.patient?.name}
                      </p>

                      <div className="pt-1 flex justify-end">
                        <Link
                          to={`/doctor/consultation/${appt.id}`}
                          className="text-[11px] text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1"
                        >
                          <FileEdit className="w-3 h-3" /> Details
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
