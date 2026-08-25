import { useEffect, useState } from 'react';
import { api } from '../../api/client';

interface AuditLog {
  id: string;
  userId: string | null;
  action: string;
  entity: string | null;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  user?: { id: string; name: string; email: string } | null;
}

interface AuditResponse {
  logs: AuditLog[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export function AdminAuditLogsPage() {
  const [data, setData] = useState<AuditResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const load = () => {
    setLoading(true);
    api<AuditResponse>(`/audit?page=${page}&limit=30`)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  };

  useEffect(load, [page]);

  const ACTION_STYLE: Record<string, string> = {
    FARMER_VERIFICATION_VERIFIED: 'bg-green-100 text-green-700',
    FARMER_VERIFICATION_REJECTED: 'bg-red-100 text-red-600',
    USER_SUSPENDED: 'bg-red-100 text-red-600',
    USER_ACTIVE: 'bg-green-100 text-green-700',
  };

  return (
    <div className="max-w-5xl">
      <h1 className="text-2xl font-bold">Audit Logs</h1>
      <p className="mt-1 text-sm text-gray-500">Track all administrative actions on the platform.</p>

      {loading ? (
        <p className="mt-8 text-center text-sm text-gray-400">Loading...</p>
      ) : !data || data.logs.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm text-gray-500">No audit logs yet.</p>
        </div>
      ) : (
        <>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Admin</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.logs.map((log) => (
                  <tr key={log.id} className="bg-white">
                    <td className="whitespace-nowrap px-4 py-3 text-gray-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ACTION_STYLE[log.action] ?? 'bg-gray-100 text-gray-600'}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {log.user ? (
                        <div>
                          <p className="font-medium">{log.user.name}</p>
                          <p className="text-xs text-gray-400">{log.user.email}</p>
                        </div>
                      ) : (
                        <span className="text-gray-400">System</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {log.entity && <span className="font-mono text-xs">{log.entity}</span>}
                      {log.entityId && <span className="ml-1 font-mono text-xs text-gray-400">({log.entityId.slice(0, 8)}...)</span>}
                    </td>
                    <td className="px-4 py-3">
                      {log.metadata && (
                        <pre className="max-w-xs overflow-hidden text-xs text-gray-500">
                          {JSON.stringify(log.metadata, null, 0)}
                        </pre>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.pagination.pages > 1 && (
            <div className="mt-4 flex items-center justify-center gap-2">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40">
                Prev
              </button>
              <span className="text-xs text-gray-500">Page {page} of {data.pagination.pages}</span>
              <button onClick={() => setPage((p) => Math.min(data.pagination.pages, p + 1))} disabled={page === data.pagination.pages}
                className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40">
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
