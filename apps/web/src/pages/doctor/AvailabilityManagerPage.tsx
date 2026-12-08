import React, { useState, useEffect } from 'react';
import { Clock, Calendar, Plus, Trash2, ShieldCheck, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { apiClient } from '../../api/client';
import { AvailabilityRule, AvailabilityException } from '../../types';
import { Modal } from '../../components/common/Modal';

export const AvailabilityManagerPage: React.FC = () => {
  const [rules, setRules] = useState<AvailabilityRule[]>([]);
  const [exceptions, setExceptions] = useState<AvailabilityException[]>([]);
  const [loading, setLoading] = useState(true);

  // Add Rule Modal
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [ruleWeekday, setRuleWeekday] = useState(1);
  const [ruleStart, setRuleStart] = useState('09:00');
  const [ruleEnd, setRuleEnd] = useState('17:00');
  const [ruleSlotMin, setRuleSlotMin] = useState(30);

  // Add Exception Modal
  const [isExceptionModalOpen, setIsExceptionModalOpen] = useState(false);
  const [exceptionDate, setExceptionDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [isBlocked, setIsBlocked] = useState(true);

  const weekdays = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ];

  const fetchAvailability = () => {
    setLoading(true);
    apiClient
      .get('/doctors/me/availability')
      .then((res) => {
        setRules(res.data.rules || []);
        setExceptions(res.data.exceptions || []);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchAvailability();
  }, []);

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/doctors/me/availability/rules', {
        weekday: Number(ruleWeekday),
        startTime: ruleStart,
        endTime: ruleEnd,
        slotMinutes: Number(ruleSlotMin),
      });
      setIsRuleModalOpen(false);
      fetchAvailability();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to add rule');
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    if (!confirm('Are you sure you want to remove this schedule rule?')) return;
    try {
      await apiClient.delete(`/doctors/me/availability/rules/${ruleId}`);
      fetchAvailability();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete rule');
    }
  };

  const handleCreateException = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/doctors/me/availability/exceptions', {
        date: exceptionDate,
        isBlocked,
      });
      setIsExceptionModalOpen(false);
      fetchAvailability();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to add exception');
    }
  };

  const handleDeleteException = async (exId: string) => {
    if (!confirm('Are you sure you want to remove this exception?')) return;
    try {
      await apiClient.delete(`/doctors/me/availability/exceptions/${exId}`);
      fetchAvailability();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete exception');
    }
  };

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Manage Practice Availability
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Define recurring weekly working hours and block off holiday leaves.
        </p>
      </div>

      {/* Weekly Schedule Section */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Weekly Working Rules</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Available hours automatically divided into consultation slots
            </p>
          </div>

          <button
            onClick={() => setIsRuleModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add Working Day Rule
          </button>
        </div>

        {rules.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs">
            No active weekly rules configured. Add working hours above.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="p-4 rounded-2xl bg-slate-50/60 border border-slate-200/80 flex items-center justify-between"
              >
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{weekdays[rule.weekday]}</h3>
                  <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 font-medium">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {rule.startTime} - {rule.endTime} ({rule.slotMinutes || 30} min slots)
                  </p>
                </div>

                <button
                  onClick={() => handleDeleteRule(rule.id)}
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Blocked Dates / Exceptions Section */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Blocked Dates & Leave Exceptions</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Dates when you are unavailable or on leave
            </p>
          </div>

          <button
            onClick={() => setIsExceptionModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" /> Block a Date / Leave
          </button>
        </div>

        {exceptions.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs">
            No blocked dates. You are available on all configured working days.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {exceptions.map((ex) => (
              <div
                key={ex.id}
                className="p-4 rounded-2xl bg-rose-50/40 border border-rose-200/80 flex items-center justify-between"
              >
                <div>
                  <span className="text-xs font-bold text-rose-800">
                    {format(new Date(ex.date), 'EEEE, MMMM d, yyyy')}
                  </span>
                  <p className="text-xs text-rose-600 font-medium mt-0.5">
                    {ex.isBlocked ? 'Full Day Blocked (On Leave)' : 'Custom Hours Override'}
                  </p>
                </div>

                <button
                  onClick={() => handleDeleteException(ex.id)}
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Rule Modal */}
      <Modal
        isOpen={isRuleModalOpen}
        onClose={() => setIsRuleModalOpen(false)}
        title="Add Working Day Schedule"
      >
        <form onSubmit={handleCreateRule} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Weekday
            </label>
            <select
              value={ruleWeekday}
              onChange={(e) => setRuleWeekday(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium"
            >
              {weekdays.map((name, idx) => (
                <option key={idx} value={idx}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Start Time (HH:mm)
              </label>
              <input
                type="text"
                required
                value={ruleStart}
                onChange={(e) => setRuleStart(e.target.value)}
                placeholder="09:00"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                End Time (HH:mm)
              </label>
              <input
                type="text"
                required
                value={ruleEnd}
                onChange={(e) => setRuleEnd(e.target.value)}
                placeholder="17:00"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Slot Duration (Minutes)
            </label>
            <select
              value={ruleSlotMin}
              onChange={(e) => setRuleSlotMin(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium"
            >
              <option value={15}>15 Minutes</option>
              <option value={30}>30 Minutes</option>
              <option value={45}>45 Minutes</option>
              <option value={60}>60 Minutes</option>
            </select>
          </div>

          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={() => setIsRuleModalOpen(false)}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20"
            >
              Save Schedule Rule
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Exception Modal */}
      <Modal
        isOpen={isExceptionModalOpen}
        onClose={() => setIsExceptionModalOpen(false)}
        title="Block Date or Leave Exception"
      >
        <form onSubmit={handleCreateException} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Select Date (YYYY-MM-DD)
            </label>
            <input
              type="date"
              required
              value={exceptionDate}
              onChange={(e) => setExceptionDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium"
            />
          </div>

          <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={isBlocked}
              onChange={(e) => setIsBlocked(e.target.checked)}
              className="rounded text-rose-600 focus:ring-rose-500"
            />
            Block entire day (mark as doctor leave)
          </label>

          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={() => setIsExceptionModalOpen(false)}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/20"
            >
              Save Blocked Date
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
