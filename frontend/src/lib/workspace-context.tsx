'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import { HealthStatus, Organization } from '@/types/api';

interface WorkspaceContextValue {
  loading: boolean;
  organizations: Organization[];
  activeOrgId: string | null;
  setActiveOrgId: (orgId: string) => void;
  health: HealthStatus | null;
  backendError: string | null;
  refreshWorkspaces: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

const ACTIVE_ORG_KEY = 'rulechange_active_org_id';

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [activeOrgId, setActiveOrgIdState] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [backendError, setBackendError] = useState<string | null>(null);

  const setActiveOrgId = useCallback((orgId: string) => {
    setActiveOrgIdState(orgId);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(ACTIVE_ORG_KEY, orgId);
    }
  }, []);

  const refreshWorkspaces = useCallback(async () => {
    try {
      const [h, orgRes] = await Promise.all([
        apiRequest<HealthStatus>('/api/v1/health'),
        apiRequest<{ organizations: Organization[] }>('/api/v1/organizations'),
      ]);
      setHealth(h);
      const list = orgRes.organizations || [];
      setOrganizations(list);
      setBackendError(null);

      const stored =
        typeof window !== 'undefined' ? window.localStorage.getItem(ACTIVE_ORG_KEY) : null;
      const validStored = list.find((o) => o.id === stored)?.id;
      const fallback = validStored || list[0]?.id || null;
      if (fallback) {
        setActiveOrgId(fallback);
      }
    } catch (err: unknown) {
      setHealth(null);
      setBackendError(err instanceof Error ? err.message : 'Unable to connect to backend.');
    } finally {
      setLoading(false);
    }
  }, [setActiveOrgId]);

  useEffect(() => {
    void refreshWorkspaces();
  }, [refreshWorkspaces]);

  return (
    <WorkspaceContext.Provider
      value={{
        loading,
        organizations,
        activeOrgId,
        setActiveOrgId,
        health,
        backendError,
        refreshWorkspaces,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider');
  }
  return ctx;
}
