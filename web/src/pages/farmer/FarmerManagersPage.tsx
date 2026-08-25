import { useEffect, useState } from 'react';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Avatar } from '../../components/ui/Avatar';
import { farmManagerService, farmService } from '../../services/tealink';
import { ApiRequestError } from '../../api/client';
import type { Farm, FarmManager } from '../../types';

export function FarmerManagersPage() {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [managers, setManagers] = useState<FarmManager[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFarm, setSelectedFarm] = useState<string>('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviting, setInviting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([farmService.list(), farmManagerService.list()])
      .then(([farmsRes, managersRes]) => {
        setFarms(farmsRes.farms);
        setManagers(managersRes.managers);
        if (farmsRes.farms.length > 0) setSelectedFarm(farmsRes.farms[0].id);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filteredManagers = selectedFarm
    ? managers.filter((m) => m.farmId === selectedFarm)
    : managers;

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFarm || !inviteEmail) return;
    setInviting(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await farmManagerService.invite({ farmId: selectedFarm, email: inviteEmail });
      setManagers((prev) => [...prev, res.invitation as unknown as FarmManager]);
      setInviteEmail('');
      setSuccess(`Invitation sent to ${inviteEmail}`);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to send invitation');
    } finally {
      setInviting(false);
    }
  };

  const handleRevoke = async (managerId: string) => {
    if (!confirm('Revoke this manager\'s access?')) return;
    try {
      await farmManagerService.revoke(managerId);
      setManagers((prev) => prev.filter((m) => m.id !== managerId));
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to revoke manager');
    }
  };

  const permissionLabel = (key: string, val: boolean) => (
    <span className={`text-xs ${val ? 'text-tea-600 font-medium' : 'text-gray-400'}`}>
      {val ? '✓' : '✗'} {key}
    </span>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Farm Managers</h1>
        <p className="mt-1 text-sm text-gray-500">
          Invite managers to handle day-to-day farm operations while you stay in control.
        </p>
      </div>

      {/* Farm selector */}
      {farms.length > 0 && (
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium text-gray-700">Select farm:</label>
          <select
            value={selectedFarm}
            onChange={(e) => setSelectedFarm(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-tea-500 focus:outline-none focus:ring-1 focus:ring-tea-500"
          >
            {farms.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </div>
      )}

      {/* Invite form */}
      <Card>
        <CardHeader title="✉️ Invite a Manager" subtitle="Managers must already have a TeaLink account" />
        <form onSubmit={handleInvite} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="email"
            required
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="Manager's email address"
            className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-tea-500 focus:outline-none focus:ring-1 focus:ring-tea-500"
          />
          <Button type="submit" disabled={inviting || !selectedFarm}>
            {inviting ? 'Sending...' : 'Send Invitation'}
          </Button>
        </form>
        {error && <div className="mt-3 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{error}</div>}
        {success && <div className="mt-3 rounded-lg bg-tea-50 px-4 py-2 text-sm text-tea-700">{success}</div>}
      </Card>

      {/* Manager permissions info */}
      <Card>
        <CardHeader title="🔑 Permission Levels" />
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-tea-100 bg-tea-50 p-4">
            <h3 className="text-sm font-semibold text-tea-800">Owner (You)</h3>
            <ul className="mt-2 space-y-1 text-xs text-tea-700">
              <li>✓ Everything</li>
              <li>✓ Payments & financial settings</li>
              <li>✓ Invite/revoke managers</li>
              <li>✓ Farm settings</li>
            </ul>
          </div>
          <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-4">
            <h3 className="text-sm font-semibold text-emerald-800">Manager</h3>
            <ul className="mt-2 space-y-1 text-xs text-emerald-700">
              <li>✓ Workers & attendance</li>
              <li>✓ Production recording</li>
              <li>✓ View reports</li>
              <li>✗ Payments & farm settings</li>
            </ul>
          </div>
        </div>
      </Card>

      {/* Active managers */}
      <Card>
        <CardHeader
          title="👥 Active Managers"
          subtitle={filteredManagers.length > 0 ? `${filteredManagers.length} manager(s)` : undefined}
        />
        {filteredManagers.length === 0 && !loading && (
          <EmptyState
            icon="🔑"
            title="No managers yet"
            description="Invite a manager to help run your farm remotely."
          />
        )}
        <ul className="mt-4 divide-y divide-gray-100">
          {filteredManagers.map((m) => (
            <li key={m.id} className="flex items-start justify-between py-4">
              <div className="flex items-start gap-3">
                <Avatar name={m.user?.name ?? 'M'} size="md" />
                <div>
                  <p className="text-sm font-semibold">{m.user?.name}</p>
                  <p className="text-xs text-gray-400">{m.user?.email}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {permissionLabel('Workers', m.canManageWorkers)}
                    {permissionLabel('Attendance', m.canManageAttendance)}
                    {permissionLabel('Production', m.canManageProduction)}
                    {permissionLabel('Reports', m.canViewReports)}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="green">Active</Badge>
                <button
                  onClick={() => handleRevoke(m.id)}
                  className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  Revoke
                </button>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
