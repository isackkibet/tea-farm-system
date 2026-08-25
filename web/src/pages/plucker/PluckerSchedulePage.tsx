import { useEffect, useState } from 'react';
import { pluckerService } from '../../services/tealink';
import type { PluckerSchedule } from '../../types';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function PluckerSchedulePage() {
  const [schedule, setSchedule] = useState<PluckerSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ dayOfWeek: 1, startTime: '08:00', endTime: '17:00' });
  const [adding, setAdding] = useState(false);

  const load = () => {
    pluckerService.getMySchedule().then((res) => {
      setSchedule(res.schedule);
      setLoading(false);
    });
  };

  useEffect(load, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    try {
      await pluckerService.addScheduleSlot(form);
      load();
    } catch { /* */ } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (id: string) => {
    await pluckerService.removeScheduleSlot(id);
    setSchedule((s) => s.filter((x) => x.id !== id));
  };

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold">My Schedule</h1>
      <p className="mt-1 text-sm text-gray-500">Set your weekly availability for plucking jobs.</p>

      <form onSubmit={handleAdd} className="mt-6 flex items-end gap-3 rounded-xl border border-gray-200 bg-white p-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-700">Day</label>
          <select value={form.dayOfWeek} onChange={(e) => setForm({ ...form, dayOfWeek: +e.target.value })}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
            {DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-700">Start</label>
          <input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-700">End</label>
          <input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        </div>
        <button type="submit" disabled={adding}
          className="rounded-lg bg-tea-600 px-4 py-2 text-sm font-semibold text-white hover:bg-tea-700 disabled:opacity-60">
          Add
        </button>
      </form>

      {loading ? (
        <p className="mt-6 text-sm text-gray-400">Loading...</p>
      ) : schedule.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center">
          <p className="text-sm text-gray-500">No schedule set. Add your available time slots above.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-2">
          {schedule.map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3">
              <div>
                <span className="font-semibold text-gray-900">{DAYS[s.dayOfWeek]}</span>
                <span className="ml-3 text-sm text-gray-500">{s.startTime} - {s.endTime}</span>
              </div>
              <button onClick={() => handleRemove(s.id)} className="text-xs font-semibold text-red-500 hover:underline">
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
