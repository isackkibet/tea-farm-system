import { useEffect, useState } from 'react';
import { Card, CardHeader } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { FarmAiChat } from '../../components/FarmAiChat';
import { ExportButtons } from '../../components/ExportButtons';
import { farmManagerService, farmAnalyticsService } from '../../services/tealink';
import type { Farm } from '../../types';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

export function ManagerAnalyticsPage() {
  const [farms, setFarms] = useState<Array<{ farm: Farm & { _count: { workers: number } } }>>([]);
  const [selectedFarm, setSelectedFarm] = useState<Farm | null>(null);
  const [dash, setDash] = useState<any>(null);
  const [fieldData, setFieldData] = useState<any>(null);
  const [workerData, setWorkerData] = useState<any>(null);
  const [from, setFrom] = useState(() => { const d = new Date(); d.setDate(1); return d.toISOString().slice(0, 10); });
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'overview' | 'fields' | 'workers'>('overview');

  useEffect(() => {
    farmManagerService.myManagedFarms()
      .then((res) => {
        setFarms(res.farms);
        if (res.farms.length > 0) setSelectedFarm(res.farms[0].farm);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedFarm) return;
    setLoading(true);
    Promise.all([
      farmAnalyticsService.dashboard(selectedFarm.id, from, to).then(setDash).catch(() => {}),
      farmAnalyticsService.fieldComparison(selectedFarm.id, from, to).then(setFieldData).catch(() => {}),
      farmAnalyticsService.workerRankings(selectedFarm.id, from, to).then(setWorkerData).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, [selectedFarm, from, to]);

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">📊 Farm Analytics</h1>
          <p className="mt-1 text-sm text-gray-500">Analytics for farms you manage</p>
        </div>
      </div>

      {farms.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {farms.map((f) => (
            <button key={f.farm.id} onClick={() => setSelectedFarm(f.farm)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                selectedFarm?.id === f.farm.id ? 'bg-tea-600 text-white' : 'bg-gray-100 text-gray-600'
              }`}>
              🌿 {f.farm.name}
            </button>
          ))}
        </div>
      )}

      <Card>
        <div className="flex items-center gap-3">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)}
            className="rounded-lg border border-gray-300 px-2 py-1 text-xs" />
          <span className="text-xs text-gray-400">to</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)}
            className="rounded-lg border border-gray-300 px-2 py-1 text-xs" />
        </div>
        {selectedFarm && (
          <div className="mt-3 border-t border-gray-100 pt-3">
            <ExportButtons farmId={selectedFarm.id} from={from} to={to} />
          </div>
        )}
      </Card>

      {dash && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MiniStat label="Tea Harvested" value={`${dash.current.totalKg.toLocaleString()} KG`} />
            <MiniStat label="Worker Payments" value={`KSh ${dash.current.totalPay.toLocaleString()}`} />
            <MiniStat label="Attendance" value={`${dash.current.attendanceRate}%`} />
            <MiniStat label="Expenses" value={`KSh ${dash.current.totalExpenses.toLocaleString()}`} />
          </div>

          <div className="flex gap-1 overflow-x-auto rounded-lg bg-gray-100 p-1">
            {(['overview', 'fields', 'workers'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)}
                className={`rounded-md px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                  tab === t ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}>
                {t === 'overview' ? '📈 Overview' : t === 'fields' ? '🗺️ Fields' : '👷 Workers'}
              </button>
            ))}
          </div>

          {tab === 'overview' && dash.dailyProduction.length > 0 && (
            <Card>
              <CardHeader title="📈 Production Trend" />
              <div className="mt-4" style={{ height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dash.dailyProduction}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v: any) => [`${v} KG`, 'Production']} />
                    <Bar dataKey="kg" fill="#059669" radius={[4, 4, 0, 0]} name="KG" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}

          {tab === 'fields' && fieldData && (
            <Card>
              <CardHeader title="🗺️ Field Performance" />
              {fieldData.fields.length === 0 ? (
                <EmptyState icon="🗺️" title="No field data" />
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-100 text-left text-xs text-gray-500">
                        <th className="pb-2 font-medium">Field</th>
                        <th className="pb-2 font-medium">Area</th>
                        <th className="pb-2 font-medium">This Period</th>
                        <th className="pb-2 font-medium">Previous</th>
                        <th className="pb-2 font-medium">Change</th>
                        <th className="pb-2 font-medium">Avg KG/Day</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fieldData.fields.map((f: any) => (
                        <tr key={f.fieldId ?? 'none'} className="border-b border-gray-50">
                          <td className="py-2.5 font-medium">{f.name}</td>
                          <td className="py-2.5 text-gray-500">{f.areaAcres ? `${f.areaAcres} ac` : '—'}</td>
                          <td className="py-2.5 font-semibold">{f.currentKg.toLocaleString()} KG</td>
                          <td className="py-2.5 text-gray-500">{f.previousKg.toLocaleString()} KG</td>
                          <td className="py-2.5">
                            <span className={`text-xs font-bold ${f.kgChange > 0 ? 'text-green-600' : f.kgChange < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                              {f.kgChange > 0 ? '+' : ''}{f.kgChange}%
                            </span>
                          </td>
                          <td className="py-2.5 text-gray-600">{f.avgKgPerDay}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {tab === 'workers' && workerData && (
            <Card>
              <CardHeader title="👷 Worker Rankings" />
              <div className="mt-4 space-y-3">
                {workerData.rankings.map((w: any, i: number) => (
                  <div key={w.workerId} className="flex items-center gap-3 rounded-lg border border-gray-100 px-4 py-3">
                    <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white ${
                      i === 0 ? 'bg-yellow-500' : i === 1 ? 'bg-gray-400' : i === 2 ? 'bg-amber-700' : 'bg-gray-200 text-gray-600'
                    }`}>{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{w.name}</p>
                      <p className="text-xs text-gray-400">{w.daysWorked} days · {w.attendanceRate}% attendance</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-tea-700">{w.totalKg.toLocaleString()} KG</p>
                      <p className="text-xs text-gray-400">{w.avgKgPerDay} KG/day avg</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}

      {!dash && !loading && (
        <EmptyState icon="📊" title="No data" description="Your managed farms don't have analytics data yet." />
      )}

      {selectedFarm && <FarmAiChat farmId={selectedFarm.id} farmName={selectedFarm.name} />}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white border border-gray-200 p-4 text-center">
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-xs text-gray-400">{label}</p>
    </div>
  );
}
