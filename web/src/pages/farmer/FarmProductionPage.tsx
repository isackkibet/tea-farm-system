import { useEffect, useState } from 'react';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { farmService, farmWorkerService, productionService } from '../../services/tealink';
import type { Farm, FarmWorker, ProductionRecord, PaymentApproval } from '../../types';

export function FarmProductionPage() {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [selectedFarm, setSelectedFarm] = useState<Farm | null>(null);
  const [workers, setWorkers] = useState<FarmWorker[]>([]);
  const [records, setRecords] = useState<ProductionRecord[]>([]);
  const [totals, setTotals] = useState({ kg: 0, pay: 0, count: 0 });
  const [approvals, setApprovals] = useState<PaymentApproval[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [showRecordForm, setShowRecordForm] = useState(false);
  const [recording, setRecording] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});

  useEffect(() => {
    farmService.list()
      .then((res) => {
        setFarms(res.farms);
        if (res.farms.length > 0) setSelectedFarm(res.farms[0]);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedFarm) return;
    Promise.all([
      farmWorkerService.list(selectedFarm.id).then((r) => setWorkers(r.workers)),
      productionService.list({ farmId: selectedFarm.id, date: selectedDate }).then((r) => {
        setRecords(r.records);
        setTotals(r.totals);
      }),
      productionService.approvals(selectedFarm.id).then((r) => setApprovals(r.approvals)).catch(() => {}),
    ]).catch(() => {});
  }, [selectedFarm, selectedDate]);

  const recordProduction = async (workerId: string) => {
    const kg = Number(form[workerId]);
    if (!kg || kg <= 0) return;
    setRecording(workerId);
    try {
      const res = await productionService.record({
        workerId,
        date: selectedDate,
        weightKg: kg,
      });
      setRecords((prev) => {
        const existing = prev.findIndex((r) => r.workerId === workerId);
        if (existing >= 0) {
          const updated = [...prev];
          updated[existing] = res.record;
          return updated;
        }
        return [...prev, res.record];
      });
      setForm((prev) => ({ ...prev, [workerId]: '' }));
    } catch {
      // silent
    } finally {
      setRecording(null);
    }
  };

  const pendingApprovals = approvals.filter((a) => a.status === 'PENDING');

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">📊 Production & Payments</h1>
          <p className="mt-1 text-sm text-gray-500">Record daily KG and manage worker payments</p>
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

      {/* Daily totals */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className="rounded-xl bg-tea-50 p-4 text-center">
          <p className="text-xl sm:text-2xl font-bold text-tea-700">{totals.kg.toLocaleString()} KG</p>
          <p className="text-xs text-tea-600">Total KG today</p>
        </div>
        <div className="rounded-xl bg-blue-50 p-4 text-center">
          <p className="text-xl sm:text-2xl font-bold text-blue-700">KSh {totals.pay.toLocaleString()}</p>
          <p className="text-xs text-blue-600">Total pay today</p>
        </div>
        <div className="rounded-xl bg-amber-50 p-4 text-center">
          <p className="text-xl sm:text-2xl font-bold text-amber-700">{totals.count}</p>
          <p className="text-xs text-amber-600">Workers recorded</p>
        </div>
      </div>

      {/* Record production */}
      <Card>
        <CardHeader
          title="📝 Record Today's Production"
          action={
            <button
              onClick={() => setShowRecordForm(!showRecordForm)}
              className="text-xs font-medium text-tea-600 hover:text-tea-700"
            >
              {showRecordForm ? 'Collapse' : 'Expand'}
            </button>
          }
        />
        {showRecordForm && (
          <div className="mt-4 space-y-2">
            {workers.filter((w) => w.status === 'ACTIVE').map((w) => {
              const existing = records.find((r) => r.workerId === w.id);
              return (
                <div key={w.id} className="flex items-center gap-3 rounded-lg border border-gray-100 px-4 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{w.name}</p>
                    <p className="text-[10px] text-gray-400">KSh {Number(w.payPerKg).toFixed(0)}/kg</p>
                  </div>
                  {existing ? (
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-tea-700">{Number(existing.weightKg)} KG</span>
                      <Badge variant="green">Recorded</Badge>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={form[w.id] ?? ''}
                        onChange={(e) => setForm((prev) => ({ ...prev, [w.id]: e.target.value }))}
                        placeholder="KG"
                        className="w-20 rounded border border-gray-300 px-2 py-1 text-sm text-right"
                      />
                      <button
                        onClick={() => recordProduction(w.id)}
                        disabled={!form[w.id] || recording === w.id}
                        className="rounded bg-tea-600 px-3 py-1 text-xs font-semibold text-white hover:bg-tea-700 disabled:opacity-50"
                      >
                        {recording === w.id ? '...' : 'Save'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Today's records */}
      <Card>
        <CardHeader title="📋 Today's Records" subtitle={`${records.length} workers`} />
        {records.length === 0 ? (
          <EmptyState icon="📊" title="No records today" description="Record KG for each worker above." />
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs text-gray-500">
                  <th className="pb-2 font-medium">Worker</th>
                  <th className="pb-2 font-medium">KG</th>
                  <th className="pb-2 font-medium">Rate</th>
                  <th className="pb-2 font-medium">Total Pay</th>
                  <th className="pb-2 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id} className="border-b border-gray-50">
                    <td className="py-2.5 font-medium">{r.worker?.name}</td>
                    <td className="py-2.5">{Number(r.weightKg)} KG</td>
                    <td className="py-2.5">KSh {Number(r.payPerKg).toFixed(0)}/kg</td>
                    <td className="py-2.5 font-bold text-tea-700">KSh {Number(r.totalPay).toLocaleString()}</td>
                    <td className="py-2.5 text-gray-400">{r.notes ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-gray-200 font-bold">
                  <td className="py-2.5">Total</td>
                  <td className="py-2.5">{totals.kg.toLocaleString()} KG</td>
                  <td className="py-2.5"></td>
                  <td className="py-2.5 text-tea-700">KSh {totals.pay.toLocaleString()}</td>
                  <td className="py-2.5"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Card>

      {/* Payment approvals */}
      {pendingApprovals.length > 0 && (
        <Card>
          <CardHeader
            title="💳 Pending Payment Approvals"
            subtitle={`${pendingApprovals.length} pending`}
          />
          <div className="mt-4 space-y-2">
            {pendingApprovals.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-lg border border-gray-100 px-4 py-3">
                <div>
                  <p className="text-sm font-medium">{a.worker?.name}</p>
                  <p className="text-xs text-gray-400">
                    KSh {Number(a.amount).toLocaleString()}
                    {a.period && ` · ${a.period}`}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={async () => {
                      await productionService.updateApproval(a.id, 'REJECTED');
                      setApprovals((prev) => prev.filter((x) => x.id !== a.id));
                    }}
                    className="rounded border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    Reject
                  </button>
                  <button
                    onClick={async () => {
                      await productionService.updateApproval(a.id, 'APPROVED');
                      setApprovals((prev) => prev.map((x) => (x.id === a.id ? { ...x, status: 'APPROVED' as const } : x)));
                    }}
                    className="rounded bg-tea-600 px-3 py-1 text-xs font-semibold text-white hover:bg-tea-700"
                  >
                    Approve
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
