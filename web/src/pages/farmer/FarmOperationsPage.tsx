import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { StatCard } from '../../components/StatCard';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { useAuth } from '../../context/auth-context';
import { FarmMap } from '../../components/FarmMap';
import { WeatherForecast } from '../../components/WeatherForecast';
import { farmService, farmWorkerService, productionService, attendanceService, farmFieldService } from '../../services/tealink';
import type { Farm, FarmWorker, FarmField } from '../../types';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function FarmOperationsPage() {
  const { user } = useAuth();
  const [farms, setFarms] = useState<Farm[]>([]);
  const [selectedFarm, setSelectedFarm] = useState<Farm | null>(null);
  const [workers, setWorkers] = useState<FarmWorker[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [todayAttendance, setTodayAttendance] = useState<any[]>([]);
  const [fields, setFields] = useState<FarmField[]>([]);
  const [loading, setLoading] = useState(true);

  const firstName = user?.name?.split(' ')[0] ?? 'there';

  useEffect(() => {
    farmService.list()
      .then((res) => {
        setFarms(res.farms);
        if (res.farms.length > 0) {
          setSelectedFarm(res.farms[0]);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedFarm) return;
    const today = new Date().toISOString().slice(0, 10);
    Promise.all([
      farmWorkerService.list(selectedFarm.id).then((r) => setWorkers(r.workers)),
      productionService.summary(selectedFarm.id, today, today).then((s) => setSummary(s)).catch(() => {}),
      attendanceService.list({ farmId: selectedFarm.id, date: today }).then((r) => setTodayAttendance(r.attendance)).catch(() => {}),
      farmFieldService.list(selectedFarm.id).then((r) => setFields(r.fields)).catch(() => {}),
    ]).catch(() => {});
  }, [selectedFarm]);

  const activeWorkers = workers.filter((w) => w.status === 'ACTIVE');
  const presentToday = todayAttendance.filter((a) => a.status === 'PRESENT').length;
  const absentToday = todayAttendance.filter((a) => a.status === 'ABSENT').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {greeting()}, {firstName} 👋
          </h1>
          <p className="mt-1 text-sm text-gray-500">Remote farm operations dashboard</p>
        </div>
        {selectedFarm && (
          <Button href="/farmer/farms" size="md">
            🌿 Manage Farms
          </Button>
        )}
      </div>

      {/* Farm selector */}
      {farms.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {farms.map((f) => (
            <button
              key={f.id}
              onClick={() => setSelectedFarm(f)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                selectedFarm?.id === f.id
                  ? 'bg-tea-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              🌿 {f.name}
            </button>
          ))}
        </div>
      )}

      {!selectedFarm && !loading && (
        <EmptyState
          icon="🌿"
          title="No farms yet"
          description="Create a farm first to start managing operations."
          action={<Button href="/farmer/farms" size="sm">Create farm</Button>}
        />
      )}

      {selectedFarm && (
        <>
          {/* Farm header card */}
          <Card>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">{selectedFarm.name}</h2>
                <p className="text-sm text-gray-500">
                  {selectedFarm.location ?? 'No location set'}
                  {selectedFarm.sizeAcres && ` · ${selectedFarm.sizeAcres} acres`}
                  {selectedFarm.teaVariety && ` · ${selectedFarm.teaVariety}`}
                </p>
              </div>
              <div className="flex gap-2">
                <Link
                  to="/farmer/workers"
                  className="rounded-lg bg-tea-600 px-4 py-2 text-sm font-semibold text-white hover:bg-tea-700"
                >
                  👷 Workers ({activeWorkers.length})
                </Link>
                <Link
                  to="/farmer/fields"
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  🗺️ Fields ({fields.length})
                </Link>
                <Link
                  to="/farmer/attendance"
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  📋 Attendance
                </Link>
                <Link
                  to="/farmer/production"
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  📊 Production
                </Link>
                <Link
                  to="/farmer/activities"
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  🧪 Activities
                </Link>
              </div>
            </div>
          </Card>

          {/* Farm Map */}
          <FarmMap farm={selectedFarm} fields={fields} height="300px" />

          {/* Weather Forecast */}
          {selectedFarm?.latitude && selectedFarm?.longitude && (
            <WeatherForecast lat={selectedFarm.latitude} lon={selectedFarm.longitude} />
          )}

          {/* TODAY Stats */}
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400">Today</h2>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              <StatCard
                label="Tea Collected"
                value={summary?.totalKg ? `${summary.totalKg.toLocaleString()} KG` : '—'}
                sub="Recorded today"
                icon={<span>🌱</span>}
              />
              <StatCard
                label="Workers"
                value={String(activeWorkers.length)}
                sub={`${presentToday} present`}
                accent="amber"
                icon={<span>👷</span>}
              />
              <StatCard
                label="Farmer Purchases"
                value={summary?.totalPay ? `KSh ${summary.totalPay.toLocaleString()}` : '—'}
                sub="Worker earnings today"
                accent="blue"
                icon={<span>💰</span>}
              />
              <StatCard
                label="Present"
                value={String(presentToday)}
                sub={`of ${activeWorkers.length} workers`}
                accent="green"
                icon={<span>✅</span>}
              />
              <StatCard
                label="Absent"
                value={String(absentToday)}
                sub="Workers absent"
                accent="red"
                icon={<span>⚠️</span>}
              />
            </div>
          </div>

          {/* Two-column: Workers + Attendance */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Workers */}
            <Card>
              <CardHeader
                title="👷 Workers"
                subtitle={`${activeWorkers.length} active`}
                action={
                  <Link to="/farmer/workers" className="text-xs font-medium text-tea-600 hover:text-tea-700">
                    Manage →
                  </Link>
                }
              />
              <ul className="mt-4 divide-y divide-gray-100">
                {workers.slice(0, 6).map((w) => (
                  <li key={w.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-medium">{w.name}</p>
                      <p className="text-xs text-gray-400">
                        {w.role} · KSh {Number(w.payPerKg).toFixed(0)}/kg
                      </p>
                    </div>
                    <Badge variant={w.status === 'ACTIVE' ? 'green' : 'gray'}>
                      {w.status}
                    </Badge>
                  </li>
                ))}
              </ul>
              {workers.length === 0 && (
                <EmptyState
                  icon="👷"
                  title="No workers"
                  description="Add workers to start tracking."
                  action={<Link to="/farmer/workers" className="text-sm font-semibold text-tea-600">+ Add worker</Link>}
                />
              )}
            </Card>

            {/* Today's Attendance */}
            <Card>
              <CardHeader
                title="📋 Today's Attendance"
                subtitle={`${presentToday} present, ${absentToday} absent`}
                action={
                  <Link to="/farmer/attendance" className="text-xs font-medium text-tea-600 hover:text-tea-700">
                    View all →
                  </Link>
                }
              />
              <ul className="mt-4 divide-y divide-gray-100">
                {todayAttendance.slice(0, 6).map((a) => (
                  <li key={a.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-medium">{a.worker?.name}</p>
                      <p className="text-xs text-gray-400">
                        {a.checkInTime ? `Checked in ${new Date(a.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Not checked in'}
                      </p>
                    </div>
                    <Badge variant={
                      a.status === 'PRESENT' ? 'green' :
                      a.status === 'ABSENT' ? 'red' :
                      a.status === 'HALF_DAY' ? 'amber' : 'gray'
                    }>
                      {a.status}
                    </Badge>
                  </li>
                ))}
              </ul>
              {todayAttendance.length === 0 && (
                <EmptyState
                  icon="📋"
                  title="No attendance recorded"
                  description="Check in workers to start tracking."
                />
              )}
            </Card>
          </div>

          {/* Production summary */}
          {summary && summary.workerBreakdown?.length > 0 && (
            <Card>
              <CardHeader
                title="📊 Worker Production Today"
                action={
                  <Link to="/farmer/production" className="text-xs font-medium text-tea-600 hover:text-tea-700">
                    View full report →
                  </Link>
                }
              />
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 text-left text-xs text-gray-500">
                      <th className="pb-2 font-medium">Worker</th>
                      <th className="pb-2 font-medium">KG</th>
                      <th className="pb-2 font-medium">Pay</th>
                      <th className="pb-2 font-medium">Avg KG/Day</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.workerBreakdown.map((w: any) => (
                      <tr key={w.workerId} className="border-b border-gray-50">
                        <td className="py-2.5 font-medium">{w.name}</td>
                        <td className="py-2.5">{w.kg.toLocaleString()} KG</td>
                        <td className="py-2.5">KSh {w.pay.toLocaleString()}</td>
                        <td className="py-2.5">{w.avgKgPerDay} KG</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
