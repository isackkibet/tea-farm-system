import { useEffect, useState } from 'react';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { farmService, farmWorkerService, attendanceService } from '../../services/tealink';
import type { Farm, FarmWorker, Attendance } from '../../types';

export function FarmAttendancePage() {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [selectedFarm, setSelectedFarm] = useState<Farm | null>(null);
  const [workers, setWorkers] = useState<FarmWorker[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState<string | null>(null);
  const [gpsEnabled, setGpsEnabled] = useState(true);
  const [gpsPos, setGpsPos] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsError, setGpsError] = useState('');
  const [fenceError, setFenceError] = useState('');

  useEffect(() => {
    farmService.list()
      .then((res) => {
        setFarms(res.farms);
        if (res.farms.length > 0) setSelectedFarm(res.farms[0]);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedFarm) return;
    setLoading(true);
    Promise.all([
      farmWorkerService.list(selectedFarm.id).then((r) => setWorkers(r.workers)),
      attendanceService.list({ farmId: selectedFarm.id, date: selectedDate }).then((r) => setAttendance(r.attendance)),
    ])
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [selectedFarm, selectedDate]);

  useEffect(() => {
    if (!gpsEnabled || gpsPos || gpsError) return;
    if (!('geolocation' in navigator)) {
      setGpsError('Geolocation not supported on this device');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setGpsPos({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setGpsError('Location permission denied or unavailable'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }, [gpsEnabled, gpsPos, gpsError]);

  const getAttendance = (workerId: string) =>
    attendance.find((a) => a.workerId === workerId);

  const checkIn = async (workerId: string, status: string) => {
    setCheckingIn(workerId);
    setFenceError('');
    try {
      const res = await attendanceService.checkIn(workerId, selectedDate, status, undefined, gpsEnabled && gpsPos ? gpsPos : undefined);
      setAttendance((prev) => {
        const existing = prev.findIndex((a) => a.workerId === workerId);
        if (existing >= 0) {
          const updated = [...prev];
          updated[existing] = res.attendance;
          return updated;
        }
        return [...prev, res.attendance];
      });
      if (res.distanceM != null) {
        setFenceError('');
      }
    } catch (err: any) {
      const data = err?.data ?? {};
      if (data?.code === 'GEOFENCE_OUT_OF_RANGE') {
        setFenceError(data.error ?? 'Too far from the farm to check in');
      }
    } finally {
      setCheckingIn(null);
    }
  };

  const checkOut = async (workerId: string) => {
    setCheckingIn(workerId);
    try {
      const res = await attendanceService.checkOut(workerId, selectedDate, gpsEnabled && gpsPos ? gpsPos : undefined);
      setAttendance((prev) =>
        prev.map((a) => (a.workerId === workerId ? res.attendance : a))
      );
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
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
          />
        </div>
      </div>

      {/* GPS check-in status */}
      <div className={`flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 ${
        gpsEnabled && gpsPos ? 'border-green-200 bg-green-50' : gpsEnabled ? 'border-amber-200 bg-amber-50' : 'border-gray-200 bg-gray-50'
      }`}>
        <span className="text-lg">📍</span>
        <div className="min-w-0 flex-1">
          {gpsEnabled && gpsPos && (
            <>
              <p className="text-sm font-semibold text-green-800">GPS verification active</p>
              <p className="text-xs text-green-700">
                Check-ins are verified against the farm location (500m radius).
              </p>
            </>
          )}
          {gpsEnabled && !gpsPos && !gpsError && (
            <p className="text-sm text-amber-700">Acquiring your location…</p>
          )}
          {gpsEnabled && gpsError && <p className="text-sm text-amber-700">{gpsError}</p>}
          {!gpsEnabled && (
            <p className="text-sm text-gray-500">GPS verification off — check-ins won't be location-checked.</p>
          )}
        </div>
        {fenceError && <p className="w-full text-xs font-semibold text-red-600">⚠️ {fenceError}</p>}
        <button
          onClick={() => {
            setGpsEnabled(!gpsEnabled);
            setGpsError('');
            if (gpsEnabled) setGpsPos(null);
          }}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${gpsEnabled ? 'bg-tea-600' : 'bg-gray-300'}`}
          aria-label="Toggle GPS verification"
        >
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${gpsEnabled ? 'left-[22px]' : 'left-0.5'}`} />
        </button>
      </div>

      {/* Farm selector */}
      {farms.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {farms.map((f) => (
            <button
              key={f.id}
              onClick={() => setSelectedFarm(f)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                selectedFarm?.id === f.id ? 'bg-tea-600 text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {f.name}
            </button>
          ))}
        </div>
      )}

      {/* Stats */}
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

      {/* Quick actions */}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => bulkCheckIn('PRESENT')} variant="secondary" size="sm">
          ✅ Mark all present
        </Button>
        <Button onClick={() => bulkCheckIn('ABSENT')} variant="secondary" size="sm">
          ❌ Mark all absent
        </Button>
      </div>

      {/* Workers attendance */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-gray-100" />)}
        </div>
      ) : workers.length === 0 ? (
        <EmptyState icon="👷" title="No workers" description="Add workers first to track attendance." />
      ) : (
        <Card>
          <CardHeader title="Workers" subtitle={`${workers.filter((w) => w.status === 'ACTIVE').length} active`} />
          <div className="mt-4 space-y-2">
            {workers.filter((w) => w.status === 'ACTIVE').map((w) => {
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
                        <Badge variant={
                          att.status === 'PRESENT' ? 'green' :
                          att.status === 'ABSENT' ? 'red' :
                          att.status === 'HALF_DAY' ? 'amber' : 'gray'
                        }>
                          {att.status}
                        </Badge>
                        {att.checkInTime && (
                          <span className="text-[10px] text-gray-400">
                            In: {new Date(att.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                        {att.distanceM != null && (
                          <span className="text-[10px] font-medium text-green-600" title="GPS-verified check-in">
                            📍 {att.distanceM}m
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
