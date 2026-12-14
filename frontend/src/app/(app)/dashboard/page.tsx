'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckSquare,
  FileText,
  GitCompare,
  PlusCircle,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useWorkspace } from '@/lib/workspace-context';
import { OrgDashboardData } from '@/types/api';

export default function DashboardPage() {
  const { activeOrgId } = useWorkspace();
  const [data, setData] = useState<OrgDashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeOrgId) {
      setData(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    apiRequest<OrgDashboardData>(`/api/v1/organizations/${activeOrgId}/dashboard`)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeOrgId]);

  if (!activeOrgId) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
        <Building2 className="h-10 w-10 text-brand-600 mx-auto" />
        <h1 className="mt-3 text-xl font-semibold text-navy-900">Create a Workspace</h1>
        <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
          Create your first organization workspace in Settings to start uploading documents and running impact analyses.
        </p>
        <Link
          href="/settings"
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700"
        >
          Go to Workspace Settings
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Workspace Dashboard</h1>
          <p className="text-sm text-slate-600">
            Live status of documents, change analyses, conflicts, and review tasks.
          </p>
        </div>
        <Link
          href="/analyses/new"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700"
        >
          <PlusCircle className="h-4 w-4" />
          New Analysis
        </Link>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-slate-200 animate-pulse" />
          ))}
        </div>
      ) : (
        data && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <MetricCard label="Documents" value={data.metrics.total_documents} icon={FileText} />
              <MetricCard label="Analyses" value={data.metrics.total_analyses} icon={GitCompare} />
              <MetricCard label="Pending Reviews" value={data.metrics.pending_reviews} icon={CheckSquare} />
              <MetricCard label="Open Conflicts" value={data.metrics.open_conflicts} icon={AlertTriangle} />
              <MetricCard
                label="Failed Jobs"
                value={data.metrics.failed_jobs}
                icon={AlertCircle}
                danger={data.metrics.failed_jobs > 0}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl border border-slate-200 p-5">
                <h2 className="text-base font-semibold text-navy-900 mb-4">Recent Analyses</h2>
                {data.recent_analyses.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No analyses run yet. Upload documents and start your first comparison.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {data.recent_analyses.map((a) => (
                      <li key={a.id} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <Link
                            href={`/analyses/${a.id}/compare`}
                            className="text-sm font-medium text-navy-900 hover:text-brand-600"
                          >
                            {a.title}
                          </Link>
                          <p className="text-xs text-slate-500">
                            {a.total_changes} changes · {a.affected_docs_count} affected docs ·{' '}
                            {a.conflicts_count} conflicts
                          </p>
                        </div>
                        <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">
                          {a.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5">
                <h2 className="text-base font-semibold text-navy-900 mb-4">Processing Jobs</h2>
                {data.recent_jobs.length === 0 ? (
                  <p className="text-sm text-slate-500">No processing jobs recorded yet.</p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {data.recent_jobs.map((job) => (
                      <li key={job.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-navy-900">{job.job_type}</p>
                          {job.error_message && (
                            <p className="text-xs text-red-600 truncate">{job.error_message}</p>
                          )}
                        </div>
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                            job.status === 'failed'
                              ? 'bg-red-100 text-red-700'
                              : job.status === 'completed'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {job.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon: Icon,
  danger = false,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  danger?: boolean;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4">
      <div className="flex items-center justify-between text-slate-500">
        <span className="text-xs font-medium uppercase tracking-wider">{label}</span>
        <Icon className={`h-4 w-4 ${danger ? 'text-red-600' : 'text-brand-600'}`} />
      </div>
      <p className={`mt-2 text-2xl font-bold ${danger ? 'text-red-700' : 'text-navy-900'}`}>
        {value}
      </p>
    </div>
  );
}
