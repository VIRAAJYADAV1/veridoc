'use client';

import React, { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';

interface AuditRow {
  id: string;
  actor_name: string;
  action: string;
  resource_type: string;
  resource_id: string;
  created_at: string;
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);

  useEffect(() => {
    apiRequest<{ audit_logs: AuditRow[] }>('/api/v1/admin/audit-logs')
      .then((res) => setLogs(res.audit_logs))
      .catch(() => setLogs([]));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy-900">System Audit Logs</h1>
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="py-3 px-4">Action</th>
              <th className="py-3 px-4">Actor</th>
              <th className="py-3 px-4">Resource</th>
              <th className="py-3 px-4">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6 text-center text-slate-500">No audit logs recorded yet.</td>
              </tr>
            ) : (
              logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-3 px-4 font-medium">{l.action}</td>
                  <td className="py-3 px-4">{l.actor_name}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    {l.resource_type}: {l.resource_id}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-500">{l.created_at}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
