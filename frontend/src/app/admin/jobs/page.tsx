'use client';

import React, { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';

interface AdminJob {
  id: string;
  organization_id: string;
  job_type: string;
  status: string;
  attempts: number;
  error_code?: string | null;
  error_message?: string | null;
  created_at: string;
}

export default function AdminJobsPage() {
  const [jobs, setJobs] = useState<AdminJob[]>([]);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    const qs = statusFilter ? `?status=${statusFilter}` : '';
    apiRequest<{ jobs: AdminJob[] }>(`/api/v1/admin/jobs${qs}`)
      .then((res) => setJobs(res.jobs))
      .catch(() => setJobs([]));
  }, [statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-navy-900">Processing Jobs Monitor</h1>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">All Statuses</option>
          <option value="failed">Failed Only</option>
          <option value="running">Running</option>
          <option value="completed">Completed</option>
        </select>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Workspace</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Error</th>
              <th className="py-3 px-4">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {jobs.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-6 text-center text-slate-500">No jobs recorded.</td>
              </tr>
            ) : (
              jobs.map((j) => (
                <tr key={j.id}>
                  <td className="py-3 px-4 font-medium">{j.job_type}</td>
                  <td className="py-3 px-4 text-xs text-slate-500">{j.organization_id}</td>
                  <td className="py-3 px-4">{j.status}</td>
                  <td className="py-3 px-4 text-xs text-red-600">{j.error_message || '—'}</td>
                  <td className="py-3 px-4 text-xs text-slate-500">{j.created_at}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
