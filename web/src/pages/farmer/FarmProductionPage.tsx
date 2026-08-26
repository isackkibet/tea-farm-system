import { useEffect, useState } from 'react';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { farmService, farmWorkerService, productionService, factoryService, vehicleService } from '../../services/tealink';
import type { Farm, FarmWorker, ProductionRecord, Factory, TransportVehicle } from '../../types';

export function FarmProductionPage() {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [selectedFarm, setSelectedFarm] = useState<Farm | null>(null);
  const [workers, setWorkers] = useState<FarmWorker[]>([]);
  const [records, setRecords] = useState<ProductionRecord[]>([]);
  const [totals, setTotals] = useState({ kg: 0, pay: 0, count: 0 });
  const [factories, setFactories] = useState<Factory[]>([]);
  const [lorries, setLorries] = useState<TransportVehicle[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [showRecordForm, setShowRecordForm] = useState(false);
  const [recording, setRecording] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [selectedFactory, setSelectedFactory] = useState<string>('');
  const [selectedLorry, setSelectedLorry] = useState<string>('');

  useEffect(() => {
    farmService.list()
      .then((res) => { setFarms(res.farms); if (res.farms.length > 0) setSelectedFarm(res.farms[0]); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedFarm) return;
    Promise.all([
      farmWorkerService.list(selectedFarm.id).then((r) => setWorkers(r.workers)),
      productionService.list({ farmId: selectedFarm.id, date: selectedDate }).then((r) => { setRecords(r.records); setTotals(r.totals); }),
      factoryService.list(selectedFarm.id).then((r) => setFactories(r.factories)).catch(() => {}),
      vehicleService.list().then((r) => setLorries(r.vehicles)).catch(() => {}),
    ]).catch(() => {});
  }, [selectedFarm, selectedDate]);

  const selectedFactoryObj = factories.find((f) => f.id === selectedFactory);

  const recordProduction = async (workerId: string) => {
    const kg = Number(form[workerId]);
    if (!kg || kg <= 0) return;
    setRecording(workerId);
    try {
      const res = await productionService.record({
        workerId,
        date: selectedDate,
        weightKg: kg,
        factoryId: selectedFactory || undefined,
        lorryId: selectedLorry || undefined,
      });
      setRecords((prev) => [...prev, res.record]);
      setTotals((prev) => ({
        kg: prev.kg + kg,
        pay: prev.pay + Number(res.record.totalPay),
        count: prev.count + 1,
      }));
      setForm((prev) => ({ ...prev, [workerId]: '' }));
    } catch { /* silent */ } finally { setRecording(null); }
  };

  const recordAllWorkers = async () => {
    const toRecord = workers
      .filter((w) => w.status === 'ACTIVE' && form[w.id] && Number(form[w.id]) > 0)
      .map((w) => ({ workerId: w.id, weightKg: Number(form[w.id]) }));
    if (toRecord.length === 0) return;
    setRecording('bulk');
    try {
      const res = await productionService.bulkRecord(toRecord, selectedDate);
      setRecords((prev) => [...prev, ...res.records]);
      setForm({});
    } catch { /* silent */ } finally { setRecording(null); }
  };

  const totalBonus = records.reduce((s, r) => s + Number(r.totalBonus ?? 0), 0);

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Production & Payments</h1>
          <p className="mt-1 text-sm text-gray-500">Record daily KG with factory and lorry tracking</p>
        </div>
        <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm" />
      </div>

      {farms.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {farms.map((f) => (
            <button key={f.id} onClick={() => setSelectedFarm(f)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${selectedFarm?.id === f.id ? 'bg-tea-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
              {f.name}
            </button>
          ))}
        </div>
      )}

      {/* Factory & Lorry selector */}
      <Card>
        <div className="p-4 space-y-3">
          <h3 className="text-sm font-semibold text-gray-700">Destination & Transport</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Factory</label>
              <select className="w-full rounded-lg border px-3 py-2 text-sm" value={selectedFactory} onChange={(e) => setSelectedFactory(e.target.value)}>
                <option value="">Select factory</option>
                {factories.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} — Pluck Sh {Number(f.pluckingPricePerKg).toFixed(0)} / Factory Sh {Number(f.factoryPricePerKg).toFixed(0)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Lorry</label>
              <select className="w-full rounded-lg border px-3 py-2 text-sm" value={selectedLorry} onChange={(e) => setSelectedLorry(e.target.value)}>
                <option value="">Select lorry</option>
                {lorries.map((v) => (
                  <option key={v.id} value={v.id}>{v.registration} — {Number(v.capacityKg).toLocaleString()} KG</option>
                ))}
              </select>
            </div>
            {selectedFactoryObj && (
              <div className="flex items-end rounded-lg bg-green-50 p-3">
                <div>
                  <p className="text-xs text-green-600">Bonus per KG</p>
                  <p className="text-lg font-bold text-green-700">
                    Sh {(Number(selectedFactoryObj.factoryPricePerKg) - Number(selectedFactoryObj.pluckingPricePerKg)).toFixed(2)}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Totals */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-xl bg-tea-50 p-4 text-center">
          <p className="text-xl sm:text-2xl font-bold text-tea-700">{totals.kg.toLocaleString()} KG</p>
          <p className="text-xs text-tea-600">Total KG</p>
        </div>
        <div className="rounded-xl bg-blue-50 p-4 text-center">
          <p className="text-xl sm:text-2xl font-bold text-blue-700">Sh {totals.pay.toLocaleString()}</p>
          <p className="text-xs text-blue-600">Total Pay</p>
        </div>
        <div className="rounded-xl bg-green-50 p-4 text-center">
          <p className="text-xl sm:text-2xl font-bold text-green-700">Sh {totalBonus.toLocaleString()}</p>
          <p className="text-xs text-green-600">Total Bonus</p>
        </div>
        <div className="rounded-xl bg-amber-50 p-4 text-center">
          <p className="text-xl sm:text-2xl font-bold text-amber-700">{totals.count}</p>
          <p className="text-xs text-amber-600">Workers</p>
        </div>
      </div>

      {/* Record production */}
      <Card>
        <CardHeader title="Record Production"
          action={
            <div className="flex gap-2">
              {Object.values(form).some((v) => v && Number(v) > 0) && (
                <button onClick={recordAllWorkers} disabled={!!recording}
                  className="rounded bg-green-600 px-3 py-1 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50">
                  {recording === 'bulk' ? '...' : 'Save All'}
                </button>
              )}
              <button onClick={() => setShowRecordForm(!showRecordForm)} className="text-xs font-medium text-tea-600 hover:text-tea-700">
                {showRecordForm ? 'Collapse' : 'Expand'}
              </button>
            </div>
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
                    <p className="text-[10px] text-gray-400">Sh {Number(w.payPerKg).toFixed(0)}/kg</p>
                  </div>
                  {existing ? (
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-tea-700">{Number(existing.weightKg)} KG</span>
                      {existing.totalBonus && Number(existing.totalBonus) > 0 && (
                        <span className="text-xs text-green-600">+Sh {Number(existing.totalBonus).toLocaleString()}</span>
                      )}
                      <Badge variant="green">Done</Badge>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <input type="number" value={form[w.id] ?? ''} onChange={(e) => setForm((prev) => ({ ...prev, [w.id]: e.target.value }))}
                        placeholder="KG" className="w-20 rounded border border-gray-300 px-2 py-1 text-sm text-right" />
                      <button onClick={() => recordProduction(w.id)} disabled={!form[w.id] || recording === w.id}
                        className="rounded bg-tea-600 px-3 py-1 text-xs font-semibold text-white hover:bg-tea-700 disabled:opacity-50">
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
        <CardHeader title="Today's Records" subtitle={`${records.length} records`} />
        {records.length === 0 ? (
          <EmptyState icon="📊" title="No records today" description="Record KG for each worker above" />
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs text-gray-500">
                  <th className="pb-2 font-medium">Worker</th>
                  <th className="pb-2 font-medium">KG</th>
                  <th className="pb-2 font-medium">Rate</th>
                  <th className="pb-2 font-medium">Pay</th>
                  <th className="pb-2 font-medium">Bonus</th>
                  <th className="pb-2 font-medium">Factory</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id} className="border-b border-gray-50">
                    <td className="py-2.5 font-medium">{r.worker?.name}</td>
                    <td className="py-2.5">{Number(r.weightKg)} KG</td>
                    <td className="py-2.5">Sh {Number(r.payPerKg).toFixed(0)}</td>
                    <td className="py-2.5 font-bold text-tea-700">Sh {Number(r.totalPay).toLocaleString()}</td>
                    <td className="py-2.5 text-green-600">{r.totalBonus ? `Sh ${Number(r.totalBonus).toLocaleString()}` : '—'}</td>
                    <td className="py-2.5 text-xs text-gray-500">{r.factory?.name ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-gray-200 font-bold">
                  <td className="py-2.5">Total</td>
                  <td className="py-2.5">{totals.kg.toLocaleString()} KG</td>
                  <td className="py-2.5"></td>
                  <td className="py-2.5 text-tea-700">Sh {totals.pay.toLocaleString()}</td>
                  <td className="py-2.5 text-green-600">Sh {totalBonus.toLocaleString()}</td>
                  <td className="py-2.5"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
