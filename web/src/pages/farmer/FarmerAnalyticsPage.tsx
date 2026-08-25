import { useEffect, useState, useMemo } from 'react';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { FarmMap } from '../../components/FarmMap';
import { FarmAiChat } from '../../components/FarmAiChat';
import { ExportButtons } from '../../components/ExportButtons';
import { farmService, farmAnalyticsService, farmFieldService } from '../../services/tealink';
import type { Farm, FarmField } from '../../types';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';

const ACTIVITY_ICONS: Record<string, string> = {
  FERTILIZER: '🧪', SPRAYING: '💧', WEEDING: '🌿', PRUNING: '✂️',
  PLANTING: '🌱', HARVESTING: '🍵', SOIL_TREATMENT: '🪴', MAINTENANCE: '🔧', OTHER: '📋',
};

const PIE_COLORS = ['#059669', '#2563eb', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#64748b', '#14b8a6'];

const PRESETS = [
  { label: 'Today', from: () => new Date().toISOString().slice(0, 10), to: () => new Date().toISOString().slice(0, 10) },
  { label: 'This Week', from: () => { const d = new Date(); d.setDate(d.getDate() - 7); return d.toISOString().slice(0, 10); }, to: () => new Date().toISOString().slice(0, 10) },
  { label: 'This Month', from: () => { const d = new Date(); d.setDate(1); return d.toISOString().slice(0, 10); }, to: () => new Date().toISOString().slice(0, 10) },
  { label: 'This Year', from: () => `${new Date().getFullYear()}-01-01`, to: () => new Date().toISOString().slice(0, 10) },
  { label: 'Last 30 Days', from: () => { const d = new Date(); d.setDate(d.getDate() - 30); return d.toISOString().slice(0, 10); }, to: () => new Date().toISOString().slice(0, 10) },
  { label: 'Last 90 Days', from: () => { const d = new Date(); d.setDate(d.getDate() - 90); return d.toISOString().slice(0, 10); }, to: () => new Date().toISOString().slice(0, 10) },
];

export function FarmerAnalyticsPage() {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [selectedFarm, setSelectedFarm] = useState<Farm | null>(null);
  const [fields, setFields] = useState<FarmField[]>([]);
  const [dash, setDash] = useState<any>(null);
  const [fieldData, setFieldData] = useState<any>(null);
  const [workerData, setWorkerData] = useState<any>(null);
  const [datePreset, setDatePreset] = useState('This Month');
  const [from, setFrom] = useState(() => { const d = new Date(); d.setDate(1); return d.toISOString().slice(0, 10); });
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'overview' | 'fields' | 'workers' | 'activities' | 'expenses'>('overview');

  useEffect(() => {
    farmService.list().then((res) => {
      setFarms(res.farms);
      if (res.farms.length > 0) setSelectedFarm(res.farms[0]);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedFarm) return;
    setLoading(true);
    Promise.all([
      farmAnalyticsService.dashboard(selectedFarm.id, from, to).then(setDash).catch(() => {}),
      farmAnalyticsService.fieldComparison(selectedFarm.id, from, to).then(setFieldData).catch(() => {}),
      farmAnalyticsService.workerRankings(selectedFarm.id, from, to).then(setWorkerData).catch(() => {}),
      farmFieldService.list(selectedFarm.id).then((r) => setFields(r.fields)).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, [selectedFarm, from, to]);

  const applyPreset = (label: string) => {
    const preset = PRESETS.find((p) => p.label === label);
    if (!preset) return;
    setDatePreset(label);
    setFrom(preset.from());
    setTo(preset.to());
  };

  const activityData = useMemo(() => {
    if (!dash?.recentActivities) return [];
    const byType: Record<string, { count: number; cost: number }> = {};
    for (const a of dash.recentActivities) {
      if (!byType[a.activityType]) byType[a.activityType] = { count: 0, cost: 0 };
      byType[a.activityType].count++;
      byType[a.activityType].cost += Number(a.cost ?? 0);
    }
    return Object.entries(byType).map(([type, data]) => ({
      name: type.replace(/_/g, ' ').toLowerCase(),
      type,
      count: data.count,
      cost: Math.round(data.cost),
    }));
  }, [dash]);

  if (loading && !dash) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-sm text-gray-400">Loading analytics...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">📊 Farm Analytics</h1>
          <p className="mt-1 text-sm text-gray-500">Intelligence dashboard for your farm</p>
        </div>
      </div>

      {farms.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {farms.map((f) => (
            <button key={f.id} onClick={() => setSelectedFarm(f)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                selectedFarm?.id === f.id ? 'bg-tea-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}>
              🌿 {f.name}
            </button>
          ))}
        </div>
      )}

      {/* Date range */}
      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button key={p.label} onClick={() => applyPreset(p.label)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  datePreset === p.label ? 'bg-tea-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}>
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setDatePreset(''); }}
              className="rounded-lg border border-gray-300 px-2 py-1 text-xs" />
            <span className="text-xs text-gray-400">to</span>
            <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setDatePreset(''); }}
              className="rounded-lg border border-gray-300 px-2 py-1 text-xs" />
          </div>
        </div>
        {selectedFarm && (
          <div className="mt-3 border-t border-gray-100 pt-3">
            <ExportButtons farmId={selectedFarm.id} from={from} to={to} />
          </div>
        )}
      </Card>

      {dash && (
        <>
          {/* KPI Row */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KPICard
              label="Tea Harvested"
              value={`${dash.current.totalKg.toLocaleString()} KG`}
              change={dash.change.kg}
              icon="🌱"
              color="tea"
            />
            <KPICard
              label="Worker Payments"
              value={`KSh ${dash.current.totalPay.toLocaleString()}`}
              change={dash.change.pay}
              icon="💰"
              color="blue"
            />
            <KPICard
              label="Attendance Rate"
              value={`${dash.current.attendanceRate}%`}
              change={dash.change.attendanceRate}
              icon="📋"
              color="amber"
              isPercent
            />
            <KPICard
              label="Farm Expenses"
              value={`KSh ${dash.current.totalExpenses.toLocaleString()}`}
              change={dash.change.expenses}
              icon="🧾"
              color="red"
              invertChange
            />
          </div>

          {/* Secondary stats */}
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            <MiniStat label="Workers Active" value={String(dash.current.activeWorkers)} />
            <MiniStat label="Fields Active" value={String(dash.current.activeFields)} />
            <MiniStat label="Total Records" value={String(dash.current.totalRecords)} />
            <MiniStat label="Farm Activities" value={String(dash.current.totalActivities)} />
            <MiniStat label="Total Fields" value={String(dash.farm.totalFields)} />
            <MiniStat label="Total Workers" value={String(dash.farm.totalWorkers)} />
          </div>

          {/* Tabs */}
          <div className="flex gap-1 overflow-x-auto rounded-lg bg-gray-100 p-1">
            {(['overview', 'fields', 'workers', 'activities', 'expenses'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)}
                className={`rounded-md px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                  tab === t ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}>
                {t === 'overview' ? '📈 Overview' : t === 'fields' ? '🗺️ Fields' : t === 'workers' ? '👷 Workers' : t === 'activities' ? '🧪 Activities' : '🧾 Expenses'}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          {tab === 'overview' && (
            <div className="space-y-6">
              {/* Map */}
              {selectedFarm && <FarmMap farm={selectedFarm} fields={fields} height="300px" />}

              {/* Production Chart */}
              {dash.dailyProduction.length > 0 && (
                <Card>
                  <CardHeader title="📈 Production Trend" subtitle="Daily KG harvested" />
                  <div className="mt-4" style={{ height: 300 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dash.dailyProduction}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(v: any) => [`${v} KG`, 'Production']} labelFormatter={(l) => String(l)} />
                        <Bar dataKey="kg" fill="#059669" radius={[4, 4, 0, 0]} name="KG" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              )}

              {/* Workers + Attendance side by side */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Card>
                  <CardHeader title="👷 Top Workers" subtitle={`By production (${datePreset})`} />
                  {dash.topWorkers.length === 0 ? (
                    <EmptyState icon="👷" title="No production data" description="Record production to see worker rankings." />
                  ) : (
                    <div className="mt-4 space-y-2">
                      {dash.topWorkers.slice(0, 6).map((w: any, i: number) => (
                        <div key={w.workerId} className="flex items-center gap-3 rounded-lg border border-gray-100 px-3 py-2.5">
                          <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white ${
                            i === 0 ? 'bg-yellow-500' : i === 1 ? 'bg-gray-400' : i === 2 ? 'bg-amber-700' : 'bg-gray-200 text-gray-600'
                          }`}>{i + 1}</span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium truncate">{w.name}</p>
                            <p className="text-[10px] text-gray-400">{w.daysWorked} days · {w.presentDays} present</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold text-tea-700">{w.totalKg.toLocaleString()} KG</p>
                            <p className="text-[10px] text-gray-400">KSh {w.totalPay.toLocaleString()}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>

                <Card>
                  <CardHeader title="📋 Attendance Overview" subtitle={`${dash.current.attendanceRate}% average rate`} />
                  <div className="mt-4 space-y-3">
                    {dash.workers.length === 0 ? (
                      <EmptyState icon="📋" title="No attendance data" />
                    ) : (
                      dash.workers.slice(0, 8).map((w: any) => (
                        <div key={w.workerId} className="flex items-center gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-medium truncate">{w.name}</p>
                              <span className="text-xs font-semibold text-gray-600">{w.attendanceRate}%</span>
                            </div>
                            <div className="mt-1 h-1.5 w-full rounded-full bg-gray-100">
                              <div className={`h-1.5 rounded-full ${
                                w.attendanceRate >= 90 ? 'bg-green-500' : w.attendanceRate >= 70 ? 'bg-yellow-500' : 'bg-red-500'
                              }`} style={{ width: `${w.attendanceRate}%` }} />
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </Card>
              </div>
            </div>
          )}

          {tab === 'fields' && fieldData && (
            <div className="space-y-6">
              <Card>
                <CardHeader title="🗺️ Field Performance" subtitle="Production comparison by field" />
                {fieldData.fields.length === 0 ? (
                  <EmptyState icon="🗺️" title="No fields" description="Add fields to your farm to track per-field production." />
                ) : (
                  <>
                    <div className="mt-4" style={{ height: 300 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={fieldData.fields}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip formatter={(v: any) => [`${Number(v).toLocaleString()} KG`, '']} />
                          <Legend />
                          <Bar dataKey="currentKg" fill="#059669" name="This Period" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="previousKg" fill="#d1d5db" name="Previous" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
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
                            <th className="pb-2 font-medium">KG/Acre</th>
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
                              <td className="py-2.5 text-gray-600">{f.kgPerAcre}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </Card>
            </div>
          )}

          {tab === 'workers' && workerData && (
            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                <MiniStat label="Total Workers" value={String(workerData.summary.totalWorkers)} />
                <MiniStat label="Active" value={String(workerData.summary.activeWorkers)} />
                <MiniStat label="Total KG" value={workerData.summary.totalKg.toLocaleString()} />
                <MiniStat label="Total Pay" value={`KSh ${workerData.summary.totalPay.toLocaleString()}`} />
                <MiniStat label="Avg KG/Worker" value={String(workerData.summary.avgKgPerWorker)} />
              </div>
              <Card>
                <CardHeader title="👷 Worker Productivity" subtitle="Ranked by total production" />
                {workerData.rankings.length === 0 ? (
                  <EmptyState icon="👷" title="No worker data" />
                ) : (
                  <div className="mt-4 space-y-3">
                    {workerData.rankings.map((w: any, i: number) => (
                      <div key={w.workerId} className="rounded-lg border border-gray-100 p-4">
                        <div className="flex items-start gap-3">
                          <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white ${
                            i === 0 ? 'bg-yellow-500' : i === 1 ? 'bg-gray-400' : i === 2 ? 'bg-amber-700' : 'bg-gray-200 text-gray-600'
                          }`}>{i + 1}</span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between">
                              <p className="font-semibold">{w.name}</p>
                              <Badge variant={w.status === 'ACTIVE' ? 'green' : 'gray'}>{w.status}</Badge>
                            </div>
                            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                              <div>
                                <p className="text-lg font-bold text-tea-700">{w.totalKg.toLocaleString()} KG</p>
                                <p className="text-[10px] text-gray-400">Total Production</p>
                              </div>
                              <div>
                                <p className="text-lg font-bold text-blue-700">KSh {w.totalPay.toLocaleString()}</p>
                                <p className="text-[10px] text-gray-400">Total Pay</p>
                              </div>
                              <div>
                                <p className="text-lg font-bold text-amber-700">{w.avgKgPerDay} KG</p>
                                <p className="text-[10px] text-gray-400">Avg/Day</p>
                              </div>
                              <div>
                                <p className="text-lg font-bold text-green-700">{w.attendanceRate}%</p>
                                <p className="text-[10px] text-gray-400">Attendance</p>
                              </div>
                              <div>
                                <p className="text-lg font-bold text-gray-700">{w.daysWorked}/{w.totalDays || '—'}</p>
                                <p className="text-[10px] text-gray-400">Days Worked</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}

          {tab === 'activities' && (
            <div className="space-y-6">
              {activityData.length === 0 ? (
                <EmptyState icon="🧪" title="No activities" description="Record farm activities to see analytics." />
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <Card>
                      <CardHeader title="🧪 Activities by Type" subtitle={`${dash.current.totalActivities} total`} />
                      <div className="mt-4" style={{ height: 300 }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={activityData} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, count }: any) => `${name}: ${count}`}>
                              {activityData.map((_: any, i: number) => (
                                <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip />
                            <Legend />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </Card>
                    <Card>
                      <CardHeader title="💰 Activity Costs" subtitle="By type" />
                      <div className="mt-4 space-y-3">
                        {activityData.map((a) => (
                          <div key={a.type} className="flex items-center justify-between rounded-lg border border-gray-100 px-4 py-3">
                            <div className="flex items-center gap-2">
                              <span className="text-lg">{ACTIVITY_ICONS[a.type] ?? '📋'}</span>
                              <div>
                                <p className="text-sm font-medium capitalize">{a.name}</p>
                                <p className="text-xs text-gray-400">{a.count} activities</p>
                              </div>
                            </div>
                            <p className="text-sm font-bold text-gray-900">KSh {a.cost.toLocaleString()}</p>
                          </div>
                        ))}
                      </div>
                    </Card>
                  </div>
                  <Card>
                    <CardHeader title="📋 Recent Activities" />
                    <div className="mt-4 space-y-2">
                      {dash.recentActivities.slice(0, 10).map((a: any) => (
                        <div key={a.id} className="flex items-center gap-3 rounded-lg border border-gray-100 px-4 py-2.5">
                          <span className="text-lg">{ACTIVITY_ICONS[a.activityType] ?? '📋'}</span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium capitalize">{a.activityType.replace(/_/g, ' ').toLowerCase()}</p>
                            {a.description && <p className="text-xs text-gray-400 truncate">{a.description}</p>}
                          </div>
                          <div className="text-right text-xs text-gray-400">
                            <p>{new Date(a.date).toLocaleDateString()}</p>
                            {a.cost && Number(a.cost) > 0 && <p className="font-semibold text-gray-600">KSh {Number(a.cost).toLocaleString()}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                </>
              )}
            </div>
          )}

          {tab === 'expenses' && (
            <div className="space-y-6">
              <Card>
                <CardHeader title="🧾 Expense Breakdown" subtitle={`KSh ${dash.current.totalExpenses.toLocaleString()} total`} />
                {dash.expenseBreakdown.length === 0 ? (
                  <EmptyState icon="🧾" title="No expenses" description="Expenses will appear here as you record them." />
                ) : (
                  <>
                    <div className="mt-4" style={{ height: 300 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={dash.expenseBreakdown} dataKey="amount" nameKey="category" cx="50%" cy="50%" outerRadius={100}
                            label={({ category, amount }: any) => `${category.replace(/_/g, ' ')}: KSh ${amount.toLocaleString()}`}>
                            {dash.expenseBreakdown.map((_: any, i: number) => (
                              <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(v: any) => `KSh ${Number(v).toLocaleString()}`} />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="mt-4 space-y-2">
                      {dash.expenseBreakdown.map((e: any) => (
                        <div key={e.category} className="flex items-center justify-between rounded-lg border border-gray-100 px-4 py-3">
                          <p className="text-sm font-medium capitalize">{e.category.replace(/_/g, ' ')}</p>
                          <p className="text-sm font-bold">KSh {e.amount.toLocaleString()}</p>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </Card>
            </div>
          )}
        </>
      )}

      {!dash && !loading && (
        <EmptyState icon="📊" title="No data yet" description="Start recording production, attendance, and activities to see analytics." />
      )}

      {selectedFarm && <FarmAiChat farmId={selectedFarm.id} farmName={selectedFarm.name} />}
    </div>
  );
}

function KPICard({ label, value, change, icon, color, invertChange, isPercent }: {
  label: string; value: string; change: number; icon: string;
  color: 'tea' | 'blue' | 'amber' | 'red'; invertChange?: boolean; isPercent?: boolean;
}) {
  const colorMap = {
    tea: 'bg-tea-50 text-tea-700',
    blue: 'bg-blue-50 text-blue-700',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-700',
  };

  const changeIsGood = invertChange ? change < 0 : change > 0;
  const changeDisplay = isPercent ? `${change > 0 ? '+' : ''}${change}pp` : `${change > 0 ? '+' : ''}${change}%`;

  return (
    <div className="rounded-xl bg-white border border-gray-200 p-4">
      <div className="flex items-center gap-2">
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm ${colorMap[color]}`}>{icon}</span>
        <p className="text-xs font-medium text-gray-500">{label}</p>
      </div>
      <p className="mt-2 text-2xl font-bold text-gray-900">{value}</p>
      {change !== 0 && (
        <p className={`mt-1 text-xs font-semibold ${changeIsGood ? 'text-green-600' : 'text-red-600'}`}>
          {changeDisplay} vs prev
        </p>
      )}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-white border border-gray-200 p-3 text-center">
      <p className="text-lg font-bold text-gray-900">{value}</p>
      <p className="text-[10px] text-gray-400">{label}</p>
    </div>
  );
}
