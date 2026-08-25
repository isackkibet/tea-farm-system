import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { farmManagerService, farmWorkerService, attendanceService } from '../../services/tealink';
import type { FarmWorker, Attendance } from '../../types';

interface ManagedFarm {
  id: string;
  name: string;
}

export function ManagerAttendancePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [farms, setFarms] = useState<ManagedFarm[]>([]);
  const [selectedFarmId, setSelectedFarmId] = useState(searchParams.get('farmId') || '');
  const [workers, setWorkers] = useState<FarmWorker[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState<string | null>(null);

  useEffect(() => {
    farmManagerService
      .myManagedFarms()
      .then((res) => {
        const farmList = res.farms.map((f) => ({ id: f.farm.id, name: f.farm.name }));
        setFarms(farmList);
        const paramFarmId = searchParams.get('farmId');
        if (paramFarmId && farmList.some((f) => f.id === paramFarmId)) {
          setSelectedFarmId(paramFarmId);
        } else if (farmList.length > 0) {
          setSelectedFarmId(farmList[0].id);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedFarmId) return;
    setLoading(true);
    Promise.all([
      farmWorkerService.list(selectedFarmId).then((r) => setWorkers(r.workers)),
      attendanceService.list({ farmId: selectedFarmId, date: selectedDate }).then((r) => setAttendance(r.attendance)),
    ])
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [selectedFarmId, selectedDate]);

  const selectFarm = (farmId: string) => {
    setSelectedFarmId(farmId);
    setSearchParams({ farmId });
  };

  const getAttendance = (workerId: string) => attendance.find((a) => a.workerId === workerId);

  const checkIn = async (workerId: string, status: string) => {
    setCheckingIn(workerId);
    try {
      const res = await attendanceService.checkIn(workerId, selectedDate, status);
      setAttendance((prev) => {
        const existing = prev.findIndex((a) => a.workerId === workerId);
        if (existing >= 0) {
          const updated = [...prev];
          updated[existing] = res.attendance;
          return updated;
        }
        return [...prev, res.attendance];
      });
    } catch {
      // silent
    } finally {
      setCheckingIn(null);
    }
  };

  const checkOut = async (workerId: string) => {
    setCheckingIn(workerId);
    try {
      const res = await attendanceService.checkOut(workerId, selectedDate);
      setAttendance((prev) => prev.map((a) => (a.workerId === workerId ? res.attendance : a)));
    } catch {
      // silent
    } finally {
      setCheckingIn(null);
    }
  };

  const bulkCheckIn = async (status: string) => {
    const unchecked = workers
      .filter((w) => w.status === 'ACTIVE' && !getAttendance(w.id))
      .map((w) => w.id);
    if (unchecked.length === 0) return;
    try {
      const res = await attendanceService.bulkCheckIn(unchecked, selectedDate, status);
      setAttendance((prev) => [...prev, ...res.attendance]);
    } catch {
      // silent
    }
  };

  const presentCount = attendance.filter((a) => a.status === 'PRESENT').length;
  const absentCount = attendance.filter((a) => a.status === 'ABSENT').length;
  const halfDayCount = attendance.filter((a) => a.status === 'HALF_DAY').length;

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">📋 Daily Attendance</h1>
          <p className="mt-1 text-sm text-gray-500">Track worker check-ins and attendance</p>
        </div>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
        />
      </div>

      {farms.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {farms.map((f) => (
            <button
              key={f.id}
              onClick={() => selectFarm(f.id)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                selectedFarmId === f.id ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {f.name}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className="rounded-xl bg-green-50 p-4 text-center">
          <p className="text-xl sm:text-2xl font-bold text-green-700">{presentCount}</p>
          <p className="text-xs text-green-600">Present</p>
        </div>
        <div className="rounded-xl bg-red-50 p-4 text-center">
          <p className="text-xl sm:text-2xl font-bold text-red-700">{absentCount}</p>
          <p className="text-xs text-red-600">Absent</p>
        </div>
        <div className="rounded-xl bg-amber-50 p-4 text-center">
          <p className="text-xl sm:text-2xl font-bold text-amber-700">{halfDayCount}</p>
          <p className="text-xs text-amber-600">Half Day</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => bulkCheckIn('PRESENT')} variant="secondary" size="sm">
          ✅ Mark all present
        </Button>
        <Button onClick={() => bulkCheckIn('ABSENT')} variant="secondary" size="sm">
          ❌ Mark all absent
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-gray-100" />
          ))}
        </div>
      ) : workers.length === 0 ? (
        <EmptyState icon="👷" title="No workers" description="Add workers first to track attendance." />
      ) : (
        <Card>
          <CardHeader title="Workers" subtitle={`${workers.filter((w) => w.status === 'ACTIVE').length} active`} />
          <div className="mt-4 space-y-2">
            {workers
              .filter((w) => w.status === 'ACTIVE')
              .map((w) => {
                const att = getAttendance(w.id);
                return (
                  <div key={w.id} className="flex items-center justify-between rounded-lg border border-gray-100 px-4 py-3">
                    <div>
                      <p className="text-sm font-medium">{w.name}</p>
                      <p className="text-xs text-gray-400">{w.role}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {att ? (
                        <>
                          <Badge
                            variant={
                              att.status === 'PRESENT'
                                ? 'green'
                                : att.status === 'ABSENT'
                                  ? 'red'
                                  : att.status === 'HALF_DAY'
                                    ? 'amber'
                                    : 'gray'
                            }
                          >
                            {att.status}
                          </Badge>
                          {att.checkInTime && (
                            <span className="text-[10px] text-gray-400">
                              In: {new Date(att.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          )}
                          {att.checkInTime && !att.checkOutTime && (
                            <button
                              onClick={() => checkOut(w.id)}
                              disabled={checkingIn === w.id}
                              className="rounded border border-gray-200 px-2 py-1 text-[10px] font-medium text-gray-600 hover:bg-gray-50"
                            >
                              Check out
                            </button>
                          )}
                        </>
                      ) : (
                        <div className="flex gap-1">
                          <button
                            onClick={() => checkIn(w.id, 'PRESENT')}
                            disabled={checkingIn === w.id}
                            className="rounded bg-green-100 px-2 py-1 text-[10px] font-semibold text-green-700 hover:bg-green-200"
                          >
                            ✅ Present
                          </button>
                          <button
                            onClick={() => checkIn(w.id, 'HALF_DAY')}
                            disabled={checkingIn === w.id}
                            className="rounded bg-amber-100 px-2 py-1 text-[10px] font-semibold text-amber-700 hover:bg-amber-200"
                          >
                            ⏰ Half
                          </button>
                          <button
                            onClick={() => checkIn(w.id, 'ABSENT')}
                            disabled={checkingIn === w.id}
                            className="rounded bg-red-100 px-2 py-1 text-[10px] font-semibold text-red-700 hover:bg-red-200"
                          >
                            ❌ Absent
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </Card>
      )}
    </div>
  );
}
