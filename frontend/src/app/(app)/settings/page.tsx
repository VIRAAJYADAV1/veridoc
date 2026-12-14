'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Building2, CheckCircle2, UserPlus } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useWorkspace } from '@/lib/workspace-context';
import { Organization } from '@/types/api';

interface ReviewerRow {
  id: string;
  display_name: string;
  email: string;
  role: 'admin' | 'reviewer' | 'member';
  status: string;
}

interface OrgDetailResponse {
  organization: Organization;
  usage: { monthly_ai_calls: number };
  reviewers: ReviewerRow[];
}

export default function WorkspaceSettingsPage() {
  const { activeOrgId, setActiveOrgId, refreshWorkspaces } = useWorkspace();
  const [newOrgName, setNewOrgName] = useState('');
  const [renameOrgName, setRenameOrgName] = useState('');
  const [reviewerName, setReviewerName] = useState('');
  const [reviewerEmail, setReviewerEmail] = useState('');
  const [reviewerRole, setReviewerRole] = useState<'member' | 'reviewer' | 'admin'>('reviewer');
  const [orgDetail, setOrgDetail] = useState<OrgDetailResponse | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!activeOrgId) {
      setOrgDetail(null);
      return;
    }
    try {
      const detail = await apiRequest<OrgDetailResponse>(`/api/v1/organizations/${activeOrgId}`);
      setOrgDetail(detail);
      setRenameOrgName(detail.organization.name);
    } catch {
      setOrgDetail(null);
    }
  }, [activeOrgId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleRenameOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrgId) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await apiRequest(`/api/v1/organizations/${activeOrgId}`, {
        method: 'PATCH',
        body: { name: renameOrgName },
      });
      await refreshWorkspaces();
      await loadDetail();
      setStatusMsg('Workspace name updated.');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to rename workspace.');
    }
  };

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await apiRequest<{ organization: Organization }>('/api/v1/organizations', {
        method: 'POST',
        body: { name: newOrgName },
      });
      setNewOrgName('');
      setActiveOrgId(res.organization.id);
      await refreshWorkspaces();
      setStatusMsg(`Workspace "${res.organization.name}" created.`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create workspace.');
    }
  };

  const handleAddReviewer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrgId) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await apiRequest(`/api/v1/organizations/${activeOrgId}/reviewers`, {
        method: 'POST',
        body: { display_name: reviewerName, email: reviewerEmail, role: reviewerRole },
      });
      setReviewerName('');
      setReviewerEmail('');
      await loadDetail();
      setStatusMsg('Reviewer added to workspace.');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to add reviewer.');
    }
  };

  const handleRemoveReviewer = async (reviewerId: string) => {
    if (!activeOrgId) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await apiRequest(`/api/v1/organizations/${activeOrgId}/reviewers/${reviewerId}`, {
        method: 'DELETE',
      });
      await loadDetail();
      setStatusMsg('Reviewer removed.');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to remove reviewer.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Workspace Settings</h1>
        <p className="text-sm text-slate-600">
          Create and rename organization workspaces and manage reviewers for document approvals.
        </p>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {orgDetail && (
          <form onSubmit={handleRenameOrg} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <h2 className="text-base font-semibold text-navy-900">Rename Active Workspace</h2>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Workspace Name</label>
              <input
                type="text"
                required
                minLength={2}
                value={renameOrgName}
                onChange={(e) => setRenameOrgName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700"
            >
              Save Workspace Name
            </button>
          </form>
        )}

        <form onSubmit={handleCreateOrg} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-semibold text-navy-900 flex items-center gap-2">
            <Building2 className="h-4 w-4 text-brand-600" />
            Create New Workspace
          </h2>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Workspace Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={newOrgName}
              onChange={(e) => setNewOrgName(e.target.value)}
              placeholder="Acme HR Compliance"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-navy-900 text-white text-sm font-medium hover:bg-navy-800"
          >
            Create Workspace
          </button>
        </form>
      </div>

      {orgDetail && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-semibold text-navy-900">{orgDetail.organization.name}</h2>
              <p className="text-xs text-slate-500">
                Plan: {orgDetail.organization.plan_tier} · Max upload:{' '}
                {(orgDetail.organization.max_file_size_bytes / (1024 * 1024)).toFixed(0)} MB
              </p>
            </div>
            <div className="text-xs text-slate-600">
              Monthly AI Calls: {orgDetail.usage.monthly_ai_calls} /{' '}
              {orgDetail.organization.max_monthly_ai_calls}
            </div>
          </div>

          <form onSubmit={handleAddReviewer} className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[180px]">
              <label className="block text-xs font-medium text-slate-600 mb-1">Reviewer Name</label>
              <input
                type="text"
                required
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="Priya Sharma"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
              <input
                type="email"
                required
                value={reviewerEmail}
                onChange={(e) => setReviewerEmail(e.target.value)}
                placeholder="priya@company.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Role</label>
              <select
                value={reviewerRole}
                onChange={(e) => setReviewerRole(e.target.value as 'member' | 'reviewer' | 'admin')}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="reviewer">Reviewer</option>
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700"
            >
              <UserPlus className="h-4 w-4" />
              Add Reviewer
            </button>
          </form>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orgDetail.reviewers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-4 text-slate-500">
                      No reviewers added to this workspace yet.
                    </td>
                  </tr>
                ) : (
                  orgDetail.reviewers.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 pr-4 font-medium text-navy-900">{r.display_name}</td>
                      <td className="py-2.5 pr-4 text-slate-600">{r.email}</td>
                      <td className="py-2.5 pr-4">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-medium">
                          {r.role}
                        </span>
                      </td>
                      <td className="py-2.5">
                        <button
                          type="button"
                          onClick={() => handleRemoveReviewer(r.id)}
                          className="text-xs text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
