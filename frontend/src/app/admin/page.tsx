'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { AdminStats } from '@/types/api';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<AdminStats>('/api/v1/admin/stats')
      .then(setStats)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to load stats.'));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Platform Overview</h1>
        <p className="text-sm text-slate-600">
          Live aggregate metrics across active workspaces, reviewers, jobs, and AI usage.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!stats && !error ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-slate-200 animate-pulse" />
          ))}
        </div>
      ) : (
        stats && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Active Workspaces" value={stats.active_organizations} />
            <StatCard label="Active Reviewers" value={stats.total_reviewers} />
            <StatCard label="Total Documents" value={stats.total_documents} />
            <StatCard label="Total Analyses" value={stats.total_analyses} />
            <StatCard
              label="Failed Processing Jobs"
              value={stats.failed_processing_jobs}
              danger={stats.failed_processing_jobs > 0}
            />
            <StatCard label="AI Requests" value={stats.total_ai_requests} />
            <StatCard label="Total AI Tokens" value={stats.total_ai_tokens} />
          </div>
        )
      )}
    </div>
  );
}

function StatCard({ label, value, danger = false }: { label: string; value: number | string; danger?: boolean }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`mt-2 text-2xl font-bold ${danger ? 'text-red-700' : 'text-navy-900'}`}>
        {value}
      </p>
    </div>
  );
}
