'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';

interface AdminOrgRow {
  id: string;
  name: string;
  slug: string;
  plan_tier: 'starter' | 'growth' | 'enterprise';
  max_monthly_ai_calls: number;
  max_file_size_bytes: number;
  is_active: number;
}

export default function AdminOrganizationsPage() {
  const [orgs, setOrgs] = useState<AdminOrgRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadOrgs = useCallback(async () => {
    try {
      const res = await apiRequest<{ organizations: AdminOrgRow[] }>('/api/v1/admin/organizations');
      setOrgs(res.organizations);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load workspaces.');
    }
  }, []);

  useEffect(() => {
    void loadOrgs();
  }, [loadOrgs]);

  const bumpAiLimit = async (org: AdminOrgRow) => {
    await apiRequest(`/api/v1/admin/organizations/${org.id}/limits`, {
      method: 'PATCH',
      body: { max_monthly_ai_calls: org.max_monthly_ai_calls + 100 },
    });
    await loadOrgs();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy-900">Workspaces & Usage Limits</h1>
      {error && <div className="p-3 rounded-lg bg-red-50 text-sm text-red-800">{error}</div>}
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="py-3 px-4">Workspace</th>
              <th className="py-3 px-4">Plan</th>
              <th className="py-3 px-4">Max Upload Size</th>
              <th className="py-3 px-4">Monthly AI Limit</th>
              <th className="py-3 px-4">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orgs.map((o) => (
              <tr key={o.id}>
                <td className="py-3 px-4 font-medium text-navy-900">{o.name}</td>
                <td className="py-3 px-4">{o.plan_tier}</td>
                <td className="py-3 px-4">{(o.max_file_size_bytes / (1024 * 1024)).toFixed(0)} MB</td>
                <td className="py-3 px-4">{o.max_monthly_ai_calls}</td>
                <td className="py-3 px-4">
                  <button
                    onClick={() => bumpAiLimit(o)}
                    className="px-3 py-1 rounded border border-slate-300 text-xs font-medium hover:bg-slate-50"
                  >
                    +100 AI Calls
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
