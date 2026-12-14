export type OrgRole = 'owner' | 'admin' | 'reviewer' | 'member';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  plan_tier: 'starter' | 'growth' | 'enterprise';
  max_monthly_ai_calls: number;
  max_file_size_bytes: number;
  is_active: number;
  created_at: string;
}

export interface HealthStatus {
  status: string;
  auth_mode: string;
  storage_mode: string;
  services: {
    database: 'configured' | 'error';
    ai_gemini: 'configured' | 'unconfigured';
  };
}

export interface OrgDashboardData {
  organization_id: string;
  metrics: {
    total_documents: number;
    total_analyses: number;
    pending_reviews: number;
    open_conflicts: number;
    failed_jobs: number;
  };
  recent_analyses: Array<{
    id: string;
    title: string;
    status: string;
    total_changes: number;
    affected_docs_count: number;
    conflicts_count: number;
    created_at: string;
  }>;
  recent_jobs: Array<{
    id: string;
    job_type: string;
    status: string;
    error_code?: string | null;
    error_message?: string | null;
    created_at: string;
  }>;
  failed_jobs: Array<{
    id: string;
    job_type: string;
    error_code?: string | null;
    error_message?: string | null;
    created_at: string;
  }>;
}

export interface AdminStats {
  active_organizations: number;
  total_reviewers: number;
  total_documents: number;
  total_analyses: number;
  failed_processing_jobs: number;
  total_ai_requests: number;
  total_ai_tokens: number;
}
