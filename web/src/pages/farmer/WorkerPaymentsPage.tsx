import { useEffect, useState } from 'react';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { farmService, workerPaymentService } from '../../services/tealink';
import type { Farm, WorkerPaymentSummary, WorkerPayment } from '../../types';

export function WorkerPaymentsPage() {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [selectedFarm, setSelectedFarm] = useState<Farm | null>(null);
  const [workers, setWorkers] = useState<WorkerPaymentSummary[]>([]);
  const [payments, setPayments] = useState<WorkerPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ workerId: '', amount: '', bonus: '', description: '' });
  const [tab, setTab] = useState<'summary' | 'history'>('summary');

  useEffect(() => {
    farmService.list().then((r) => {
      setFarms(r.farms);
      if (r.farms.length > 0) setSelectedFarm(r.farms[0]);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedFarm) return;
    setLoading(true);
    Promise.all([
      workerPaymentService.summary(selectedFarm.id).then((r) => setWorkers(r.workers)),
      workerPaymentService.list({ farmId: selectedFarm.id }).then((r) => setPayments(r.items)),
    ]).catch(() => {}).finally(() => setLoading(false));
  }, [selectedFarm]);

  const handlePay = async () => {
    if (!selectedFarm || !form.workerId || !form.amount) return;
    setSaving(true);
    try {
      const res = await workerPaymentService.create({
        workerId: form.workerId,
        farmId: selectedFarm.id,
        amount: Number(form.amount),
        bonus: Number(form.bonus) || 0,
        description: form.description || undefined,
      });
      setPayments((prev) => [res.payment, ...prev]);
      setForm({ workerId: '', amount: '', bonus: '', description: '' });
      setShowForm(false);
      if (selectedFarm) {
        workerPaymentService.summary(selectedFarm.id).then((r) => setWorkers(r.workers));
      }
    } catch { /* silent */ } finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Worker Payments</h1>
          <p className="text-sm text-gray-500">Track kilos, earnings, bonuses, and payments</p>
        </div>
        <Button onClick={() => setShowForm(true)}>+ Record Payment</Button>
      </div>

      {farms.length > 1 && (
        <div className="flex gap-2">
          {farms.map((f) => (
            <button key={f.id} onClick={() => setSelectedFarm(f)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${selectedFarm?.id === f.id ? 'bg-tea-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
              {f.name}
            </button>
          ))}
        </div>
      )}

      {showForm && (
        <Card>
          <div className="p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-700">Record Payment</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <select className="rounded-lg border px-3 py-2 text-sm" value={form.workerId} onChange={(e) => setForm({ ...form, workerId: e.target.value })}>
                <option value="">Select worker</option>
                {workers.map((w) => (
                  <option key={w.id} value={w.id}>{w.name} — Balance: Sh {w.balance.toLocaleString()}</option>
                ))}
              </select>
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Amount (Sh)" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Bonus (Sh)" type="number" value={form.bonus} onChange={(e) => setForm({ ...form, bonus: e.target.value })} />
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="flex gap-2">
              <Button onClick={handlePay} disabled={saving}>{saving ? 'Saving...' : 'Record Payment'}</Button>
              <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </div>
        </Card>
      )}

      <div className="flex gap-2">
        <button onClick={() => setTab('summary')}
          className={`rounded-full px-3 py-1 text-xs font-medium transition ${tab === 'summary' ? 'bg-tea-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
          Worker Summary
        </button>
        <button onClick={() => setTab('history')}
          className={`rounded-full px-3 py-1 text-xs font-medium transition ${tab === 'history' ? 'bg-tea-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
          Payment History
        </button>
      </div>

      {tab === 'summary' ? (
        <Card>
          <CardHeader title="Worker Summary" />
          {loading ? (
            <div className="p-8 text-center text-sm text-gray-400">Loading...</div>
          ) : workers.length === 0 ? (
            <EmptyState icon="👷" title="No workers" description="Add workers to start tracking" />
          ) : (
            <div className="divide-y">
              {workers.map((w) => (
                <div key={w.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-gray-800">{w.name}</p>
                      <p className="text-xs text-gray-500">{w.daysWorked} days • {w.totalPlucked.toLocaleString()} KG total</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-gray-800">Sh {w.totalEarned.toLocaleString()}</p>
                      <p className="text-xs text-gray-500">earned</p>
                    </div>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                    <div className="rounded-lg bg-gray-50 p-2">
                      <p className="text-gray-500">Paid</p>
                      <p className="font-medium">Sh {w.totalPaid.toLocaleString()}</p>
                    </div>
                    <div className="rounded-lg bg-green-50 p-2">
                      <p className="text-green-600">Bonus earned</p>
                      <p className="font-medium text-green-700">Sh {w.totalBonusEarned.toLocaleString()}</p>
                    </div>
                    <div className={`rounded-lg p-2 ${w.balance > 0 ? 'bg-amber-50' : 'bg-gray-50'}`}>
                      <p className={w.balance > 0 ? 'text-amber-600' : 'text-gray-500'}>Balance owed</p>
                      <p className={`font-medium ${w.balance > 0 ? 'text-amber-700' : ''}`}>Sh {w.balance.toLocaleString()}</p>
                    </div>
                  </div>
                  {w.bonusBalance > 0 && (
                    <p className="mt-1 text-xs text-green-600">Bonus balance: Sh {w.bonusBalance.toLocaleString()}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : (
        <Card>
          <CardHeader title="Payment History" />
          {loading ? (
            <div className="p-8 text-center text-sm text-gray-400">Loading...</div>
          ) : payments.length === 0 ? (
            <EmptyState icon="💰" title="No payments recorded" description="Record your first worker payment" />
          ) : (
            <div className="divide-y">
              {payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between p-4">
                  <div>
                    <p className="font-medium text-gray-800">{p.worker?.name ?? 'Unknown'}</p>
                    <p className="text-xs text-gray-500">{new Date(p.paidAt).toLocaleDateString()} {p.description ? `• ${p.description}` : ''}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">Sh {Number(p.amount).toLocaleString()}</p>
                    {Number(p.bonus) > 0 && <p className="text-xs text-green-600">+ Sh {Number(p.bonus).toLocaleString()} bonus</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
