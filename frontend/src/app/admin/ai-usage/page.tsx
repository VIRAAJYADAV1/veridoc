'use client';

import React, { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';

interface AiUsageResp {
  summary: {
    total_requests: number;
    failed_requests: number;
    total_input_tokens: number;
    total_output_tokens: number;
  };
  records: Array<{
    id: string;
    usage_type: string;
    model_name?: string;
    input_tokens: number;
    output_tokens: number;
    status: string;
    created_at: string;
  }>;
}

export default function AdminAiUsagePage() {
  const [data, setData] = useState<AiUsageResp | null>(null);

  useEffect(() => {
    apiRequest<AiUsageResp>('/api/v1/admin/ai-usage')
      .then(setData)
      .catch(() => setData(null));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy-900">AI Usage Statistics</h1>
      {data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500 uppercase">Total Requests</p>
              <p className="text-2xl font-bold mt-1">{data.summary.total_requests}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500 uppercase">Failed Requests</p>
              <p className="text-2xl font-bold mt-1 text-red-700">{data.summary.failed_requests}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500 uppercase">Input Tokens</p>
              <p className="text-2xl font-bold mt-1">{data.summary.total_input_tokens}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500 uppercase">Output Tokens</p>
              <p className="text-2xl font-bold mt-1">{data.summary.total_output_tokens}</p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Model</th>
                  <th className="py-3 px-4">Tokens (In / Out)</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.records.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-500">No AI usage recorded yet.</td>
                  </tr>
                ) : (
                  data.records.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 px-4">{r.usage_type}</td>
                      <td className="py-3 px-4">{r.model_name || '—'}</td>
                      <td className="py-3 px-4">{r.input_tokens} / {r.output_tokens}</td>
                      <td className="py-3 px-4">{r.status}</td>
                      <td className="py-3 px-4 text-xs text-slate-500">{r.created_at}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
