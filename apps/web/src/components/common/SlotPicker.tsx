import React, { useState, useEffect } from 'react';
import { format, addDays } from 'date-fns';
import { Clock, Calendar as CalendarIcon, CheckCircle2 } from 'lucide-react';
import { apiClient } from '../../api/client';
import { Slot } from '../../types';

interface SlotPickerProps {
  doctorId: string;
  onSlotSelected: (slot: Slot) => void;
  selectedSlot?: Slot | null;
}

export const SlotPicker: React.FC<SlotPickerProps> = ({
  doctorId,
  onSlotSelected,
  selectedSlot,
}) => {
  const [selectedDate, setSelectedDate] = useState<string>(
    format(new Date(), 'yyyy-MM-dd'),
  );
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Generate next 14 days for date selector tab
  const dateOptions = Array.from({ length: 14 }).map((_, i) => {
    const d = addDays(new Date(), i);
    return {
      dateStr: format(d, 'yyyy-MM-dd'),
      dayName: format(d, 'EEE'),
      dayNumber: format(d, 'd'),
      month: format(d, 'MMM'),
    };
  });

  useEffect(() => {
    if (!doctorId || !selectedDate) return;

    let isMounted = true;
    setLoading(true);
    setError(null);

    apiClient
      .get(`/doctors/${doctorId}/slots?date=${selectedDate}`)
      .then((res) => {
        if (isMounted) setSlots(res.data);
      })
      .catch((err) => {
        if (isMounted) setError(err.response?.data?.message || 'Failed to load slots');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [doctorId, selectedDate]);

  const morningSlots = slots.filter((s) => {
    const hours = new Date(s.startAt).getUTCHours();
    return hours < 13;
  });

  const afternoonSlots = slots.filter((s) => {
    const hours = new Date(s.startAt).getUTCHours();
    return hours >= 13;
  });

  const formatSlotTime = (iso: string) => {
    const d = new Date(iso);
    return format(d, 'hh:mm a');
  };

  return (
    <div className="space-y-6">
      {/* Date Carousel / Horizontal Selector */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
          Select Consultation Date
        </label>
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
          {dateOptions.map((opt) => {
            const isSelected = selectedDate === opt.dateStr;
            return (
              <button
                key={opt.dateStr}
                type="button"
                onClick={() => setSelectedDate(opt.dateStr)}
                className={`flex-shrink-0 flex flex-col items-center justify-center w-16 py-3 rounded-xl border text-center transition-all ${
                  isSelected
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20 ring-2 ring-emerald-600/30'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300 hover:bg-slate-50'
                }`}
              >
                <span className="text-[11px] font-medium uppercase opacity-80">
                  {opt.dayName}
                </span>
                <span className="text-lg font-bold my-0.5">{opt.dayNumber}</span>
                <span className="text-[10px] font-medium opacity-80">{opt.month}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Slots Section */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Available Time Slots ({format(new Date(selectedDate), 'EEEE, MMMM d')})
          </label>
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Free
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-200" /> Booked / Past
            </span>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 py-6">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-11 rounded-lg bg-slate-100 animate-pulse border border-slate-200"
              />
            ))}
          </div>
        ) : error ? (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        ) : slots.length === 0 ? (
          <div className="p-8 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-slate-500">
            <CalendarIcon className="w-8 h-8 mx-auto mb-2 text-slate-400" />
            <p className="text-sm font-medium">No consultation slots available on this day.</p>
            <p className="text-xs text-slate-400 mt-1">Doctor is off duty or all slots are booked.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {morningSlots.length > 0 && (
              <div>
                <span className="text-xs font-medium text-slate-400 mb-2 block">Morning Sessions</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {morningSlots.map((slot) => {
                    const isSelected = selectedSlot?.startAt === slot.startAt;
                    return (
                      <button
                        key={slot.startAt}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => onSlotSelected(slot)}
                        className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-semibold transition-all border ${
                          isSelected
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                            : slot.available
                            ? 'bg-white text-slate-800 border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/50'
                            : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        {formatSlotTime(slot.startAt)}
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5 ml-1" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {afternoonSlots.length > 0 && (
              <div>
                <span className="text-xs font-medium text-slate-400 mb-2 block">Afternoon Sessions</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {afternoonSlots.map((slot) => {
                    const isSelected = selectedSlot?.startAt === slot.startAt;
                    return (
                      <button
                        key={slot.startAt}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => onSlotSelected(slot)}
                        className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-semibold transition-all border ${
                          isSelected
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                            : slot.available
                            ? 'bg-white text-slate-800 border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/50'
                            : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        {formatSlotTime(slot.startAt)}
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5 ml-1" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
