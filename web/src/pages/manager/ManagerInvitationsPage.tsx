import { useEffect, useState } from 'react';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { farmManagerService } from '../../services/tealink';
import { ApiRequestError } from '../../api/client';
import type { FarmInvitation } from '../../types';

export function ManagerInvitationsPage() {
  const [invitations, setInvitations] = useState<FarmInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    farmManagerService
      .myInvitations()
      .then((res) => setInvitations(res.invitations))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleAccept = async (invitationId: string) => {
    setError(null);
    try {
      await farmManagerService.acceptInvitation(invitationId);
      setInvitations((prev) =>
        prev.map((inv) => (inv.id === invitationId ? { ...inv, status: 'ACCEPTED' as const } : inv))
      );
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to accept invitation');
    }
  };

  const handleReject = async (invitationId: string) => {
    setError(null);
    try {
      await farmManagerService.rejectInvitation(invitationId);
      setInvitations((prev) =>
        prev.map((inv) => (inv.id === invitationId ? { ...inv, status: 'REJECTED' as const } : inv))
      );
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to reject invitation');
    }
  };

  const pending = invitations.filter((inv) => inv.status === 'PENDING');
  const responded = invitations.filter((inv) => inv.status !== 'PENDING');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Farm Invitations</h1>
        <p className="mt-1 text-sm text-gray-500">
          Invitations from farm owners to manage their operations.
        </p>
      </div>

      {error && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {/* Pending invitations */}
      <Card>
        <CardHeader
          title="✉️ Pending Invitations"
          subtitle={pending.length > 0 ? `${pending.length} invitation(s)` : undefined}
        />
        {pending.length === 0 && !loading && (
          <EmptyState
            icon="✉️"
            title="No pending invitations"
            description="When a farm owner invites you, it will appear here."
          />
        )}
        <ul className="mt-4 divide-y divide-gray-100">
          {pending.map((inv) => (
            <li key={inv.id} className="py-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold">{inv.farm?.name ?? 'Farm'}</p>
                  {inv.farm?.location && (
                    <p className="mt-0.5 text-xs text-gray-400">📍 {inv.farm.location}</p>
                  )}
                  <p className="mt-0.5 text-xs text-gray-400">
                    Invited by {inv.sender?.name ?? 'Unknown'} · {new Date(inv.createdAt).toLocaleDateString()}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {inv.canManageWorkers && <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-700">Workers</span>}
                    {inv.canManageAttendance && <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-medium text-blue-700">Attendance</span>}
                    {inv.canManageProduction && <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-700">Production</span>}
                    {inv.canViewReports && <span className="rounded bg-purple-100 px-2 py-0.5 text-[10px] font-medium text-purple-700">Reports</span>}
                  </div>
                  <p className="mt-1 text-[10px] text-gray-400">
                    Expires {new Date(inv.expiresAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" onClick={() => handleAccept(inv.id)}>
                    Accept
                  </Button>
                  <button
                    onClick={() => handleReject(inv.id)}
                    className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
                  >
                    Decline
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      {/* Responded invitations */}
      {responded.length > 0 && (
        <Card>
          <CardHeader title="📋 Past Invitations" />
          <ul className="mt-4 divide-y divide-gray-100">
            {responded.map((inv) => (
              <li key={inv.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium">{inv.farm?.name ?? 'Farm'}</p>
                  <p className="text-xs text-gray-400">From {inv.sender?.name}</p>
                </div>
                <Badge
                  variant={
                    inv.status === 'ACCEPTED'
                      ? 'green'
                      : inv.status === 'REJECTED'
                        ? 'red'
                        : inv.status === 'EXPIRED'
                          ? 'gray'
                          : 'amber'
                  }
                >
                  {inv.status}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
