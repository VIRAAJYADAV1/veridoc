-- RuleChange Migration 0001: Initial Relational Schema
-- Covers: profiles, organizations, organization_members, documents, document_versions,
-- extracted_sections, analyses, detected_changes, affected_documents, conflicts,
-- document_links, simulation_drafts, review_tasks, comments, reports,
-- processing_jobs, usage_records, audit_logs, abuse_reports.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. Helper Trigger Functions
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- ============================================================================
-- 2. Profiles (1:1 with auth.users)
-- ============================================================================
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    full_name TEXT NOT NULL DEFAULT '',
    platform_role TEXT NOT NULL DEFAULT 'user' CHECK (platform_role IN ('user', 'super_admin')),
    account_status TEXT NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'suspended')),
    default_org_id UUID NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_profiles_email_lower ON public.profiles (LOWER(email));

CREATE TRIGGER trg_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Prevent privilege escalation by non-service-role sessions
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF current_setting('role', true) IS DISTINCT FROM 'service_role' THEN
        IF NEW.platform_role IS DISTINCT FROM OLD.platform_role THEN
            RAISE EXCEPTION 'Cannot modify platform_role directly';
        END IF;
        IF NEW.account_status IS DISTINCT FROM OLD.account_status THEN
            RAISE EXCEPTION 'Cannot modify account_status directly';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_guard_escalation
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_privilege_escalation();

-- Auto-create profile when a user signs up in auth.users
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, platform_role, account_status)
    VALUES (
        NEW.id,
        COALESCE(NEW.email, ''),
        COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
        'user',
        'active'
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- ============================================================================
-- 3. Organizations & Memberships
-- ============================================================================
CREATE TABLE public.organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
    slug TEXT NOT NULL UNIQUE,
    plan_tier TEXT NOT NULL DEFAULT 'starter' CHECK (plan_tier IN ('starter', 'growth', 'enterprise')),
    max_storage_bytes BIGINT NOT NULL DEFAULT 524288000 CHECK (max_storage_bytes > 0), -- 500 MB default
    max_monthly_ai_calls INTEGER NOT NULL DEFAULT 200 CHECK (max_monthly_ai_calls >= 0),
    max_file_size_bytes INTEGER NOT NULL DEFAULT 15728640 CHECK (max_file_size_bytes > 0), -- 15 MB default
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_organizations_updated_at
BEFORE UPDATE ON public.organizations
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.profiles
    ADD CONSTRAINT fk_profiles_default_org
    FOREIGN KEY (default_org_id) REFERENCES public.organizations(id) ON DELETE SET NULL;

CREATE TABLE public.organization_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'reviewer', 'member')),
    invited_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, user_id)
);

CREATE INDEX idx_org_members_user ON public.organization_members (user_id);
CREATE INDEX idx_org_members_org ON public.organization_members (organization_id);

CREATE TRIGGER trg_org_members_updated_at
BEFORE UPDATE ON public.organization_members
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 4. Documents, Immutable Versions & Extracted Sections
-- ============================================================================
CREATE TABLE public.documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK (char_length(trim(title)) >= 1),
    doc_category TEXT NOT NULL DEFAULT 'internal_policy'
        CHECK (doc_category IN ('old_policy', 'new_policy', 'internal_policy', 'sop', 'handbook', 'contract', 'other')),
    current_version_id UUID NULL,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    deleted_at TIMESTAMPTZ NULL,
    created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_documents_org_active ON public.documents (organization_id, is_deleted);
CREATE INDEX idx_documents_category ON public.documents (organization_id, doc_category);

CREATE TRIGGER trg_documents_updated_at
BEFORE UPDATE ON public.documents
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.document_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL CHECK (version_number >= 1),
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL CHECK (file_type IN ('pdf', 'docx', 'txt')),
    mime_type TEXT NOT NULL,
    file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
    storage_path TEXT NOT NULL UNIQUE,
    sha256_hash TEXT NOT NULL,
    processing_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (processing_status IN ('pending', 'extracting', 'completed', 'failed')),
    extraction_error TEXT NULL,
    page_count INTEGER NULL CHECK (page_count IS NULL OR page_count >= 0),
    char_count INTEGER NOT NULL DEFAULT 0 CHECK (char_count >= 0),
    uploaded_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (document_id, version_number)
);

CREATE INDEX idx_doc_versions_org ON public.document_versions (organization_id, document_id);
CREATE INDEX idx_doc_versions_status ON public.document_versions (processing_status);

ALTER TABLE public.documents
    ADD CONSTRAINT fk_documents_current_version
    FOREIGN KEY (current_version_id) REFERENCES public.document_versions(id) ON DELETE SET NULL;

CREATE TABLE public.extracted_sections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_version_id UUID NOT NULL REFERENCES public.document_versions(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    section_index INTEGER NOT NULL CHECK (section_index >= 0),
    section_heading TEXT NOT NULL DEFAULT '',
    clause_ref TEXT NOT NULL DEFAULT '',
    page_number INTEGER NULL CHECK (page_number IS NULL OR page_number >= 1),
    content TEXT NOT NULL,
    normalized_content TEXT NOT NULL,
    token_estimate INTEGER NOT NULL DEFAULT 0,
    search_tsv TSVECTOR GENERATED ALWAYS AS (
        to_tsvector('english', coalesce(section_heading, '') || ' ' || coalesce(normalized_content, ''))
    ) STORED,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (document_version_id, section_index)
);

CREATE INDEX idx_extracted_sections_org_ver ON public.extracted_sections (organization_id, document_version_id);
CREATE INDEX idx_extracted_sections_fts ON public.extracted_sections USING GIN (search_tsv);

-- ============================================================================
-- 5. Analyses, Detected Changes, Affected Documents & Conflicts
-- ============================================================================
CREATE TABLE public.analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK (char_length(trim(title)) >= 1),
    old_document_version_id UUID NOT NULL REFERENCES public.document_versions(id) ON DELETE RESTRICT,
    new_document_version_id UUID NOT NULL REFERENCES public.document_versions(id) ON DELETE RESTRICT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    ai_provider TEXT NOT NULL DEFAULT 'google_gemini',
    ai_model TEXT NOT NULL DEFAULT '',
    summary TEXT NOT NULL DEFAULT '',
    total_changes INTEGER NOT NULL DEFAULT 0,
    added_count INTEGER NOT NULL DEFAULT 0,
    removed_count INTEGER NOT NULL DEFAULT 0,
    modified_count INTEGER NOT NULL DEFAULT 0,
    affected_docs_count INTEGER NOT NULL DEFAULT 0,
    conflicts_count INTEGER NOT NULL DEFAULT 0,
    error_message TEXT NULL,
    disclaimer TEXT NOT NULL DEFAULT 'AI-generated analysis for decision support only. Not verified legal advice; requires qualified human review.',
    created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    completed_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (old_document_version_id <> new_document_version_id)
);

CREATE INDEX idx_analyses_org ON public.analyses (organization_id, created_at DESC);
CREATE INDEX idx_analyses_status ON public.analyses (status);

CREATE TRIGGER trg_analyses_updated_at
BEFORE UPDATE ON public.analyses
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.detected_changes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    analysis_id UUID NOT NULL REFERENCES public.analyses(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    change_code TEXT NOT NULL,
    change_type TEXT NOT NULL CHECK (change_type IN ('added', 'removed', 'modified')),
    old_text TEXT NULL,
    new_text TEXT NULL,
    simple_explanation TEXT NOT NULL,
    importance_level TEXT NOT NULL CHECK (importance_level IN ('critical', 'high', 'medium', 'low')),
    source_document_name TEXT NOT NULL,
    old_page_number INTEGER NULL CHECK (old_page_number IS NULL OR old_page_number >= 1),
    new_page_number INTEGER NULL CHECK (new_page_number IS NULL OR new_page_number >= 1),
    old_section_ref TEXT NULL,
    new_section_ref TEXT NULL,
    confidence_level TEXT NOT NULL CHECK (confidence_level IN ('high', 'medium', 'low', 'uncertain')),
    suggested_review_action TEXT NOT NULL,
    evidence_status TEXT NOT NULL DEFAULT 'verified_in_source'
        CHECK (evidence_status IN ('verified_in_source', 'unverified_or_missing')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_detected_changes_analysis ON public.detected_changes (analysis_id);
CREATE INDEX idx_detected_changes_org ON public.detected_changes (organization_id);

CREATE TABLE public.affected_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    analysis_id UUID NOT NULL REFERENCES public.analyses(id) ON DELETE CASCADE,
    detected_change_id UUID NOT NULL REFERENCES public.detected_changes(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    target_document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    target_document_version_id UUID NOT NULL REFERENCES public.document_versions(id) ON DELETE CASCADE,
    target_section_id UUID NOT NULL REFERENCES public.extracted_sections(id) ON DELETE CASCADE,
    document_name TEXT NOT NULL,
    page_or_section_ref TEXT NOT NULL,
    original_text TEXT NOT NULL,
    related_changed_clause TEXT NOT NULL,
    explanation TEXT NOT NULL,
    confidence_level TEXT NOT NULL CHECK (confidence_level IN ('high', 'medium', 'low', 'uncertain')),
    recommended_review_action TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_affected_docs_analysis ON public.affected_documents (analysis_id);
CREATE INDEX idx_affected_docs_org ON public.affected_documents (organization_id);

CREATE TABLE public.conflicts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    analysis_id UUID NOT NULL REFERENCES public.analyses(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    detected_change_id UUID NULL REFERENCES public.detected_changes(id) ON DELETE SET NULL,
    doc_a_version_id UUID NOT NULL REFERENCES public.document_versions(id) ON DELETE CASCADE,
    doc_a_name TEXT NOT NULL,
    doc_a_ref TEXT NOT NULL,
    doc_a_passage TEXT NOT NULL,
    doc_b_version_id UUID NOT NULL REFERENCES public.document_versions(id) ON DELETE CASCADE,
    doc_b_name TEXT NOT NULL,
    doc_b_ref TEXT NOT NULL,
    doc_b_passage TEXT NOT NULL,
    conflict_description TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('high', 'medium', 'low')),
    resolution_status TEXT NOT NULL DEFAULT 'needs_review'
        CHECK (resolution_status IN ('needs_review', 'confirmed_conflict', 'not_a_conflict')),
    reviewed_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_conflicts_analysis ON public.conflicts (analysis_id);
CREATE INDEX idx_conflicts_org_status ON public.conflicts (organization_id, resolution_status);

-- ============================================================================
-- 6. Dependency Graph & Change Impact Simulator (Drafts Only)
-- ============================================================================
CREATE TABLE public.document_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    source_document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    target_document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    link_type TEXT NOT NULL CHECK (link_type IN ('impact_detected', 'conflict_detected', 'user_confirmed')),
    analysis_id UUID NULL REFERENCES public.analyses(id) ON DELETE SET NULL,
    evidence_reason TEXT NOT NULL,
    is_user_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (source_document_id <> target_document_id)
);

CREATE INDEX idx_doc_links_org ON public.document_links (organization_id);

CREATE TABLE public.simulation_drafts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    analysis_id UUID NOT NULL REFERENCES public.analyses(id) ON DELETE CASCADE,
    source_change_id UUID NULL REFERENCES public.detected_changes(id) ON DELETE SET NULL,
    target_document_version_id UUID NOT NULL REFERENCES public.document_versions(id) ON DELETE CASCADE,
    original_clause TEXT NOT NULL,
    proposed_replacement TEXT NOT NULL,
    predicted_effects JSONB NOT NULL DEFAULT '[]'::jsonb,
    potential_conflicts JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'discarded', 'submitted_for_review')),
    created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sim_drafts_analysis ON public.simulation_drafts (analysis_id);

CREATE TRIGGER trg_sim_drafts_updated_at
BEFORE UPDATE ON public.simulation_drafts
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 7. Review & Approval Workflow + Comments + Reports
-- ============================================================================
CREATE TABLE public.review_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    analysis_id UUID NOT NULL REFERENCES public.analyses(id) ON DELETE CASCADE,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('detected_change', 'affected_document', 'conflict', 'simulation_draft')),
    entity_id UUID NOT NULL,
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'under_review', 'approved', 'rejected', 'resolved')),
    assigned_to UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
    decision_note TEXT NULL,
    decided_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
    decided_at TIMESTAMPTZ NULL,
    created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_review_tasks_org_status ON public.review_tasks (organization_id, status);
CREATE INDEX idx_review_tasks_assigned ON public.review_tasks (assigned_to);

CREATE TRIGGER trg_review_tasks_updated_at
BEFORE UPDATE ON public.review_tasks
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    review_task_id UUID NOT NULL REFERENCES public.review_tasks(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    body TEXT NOT NULL CHECK (char_length(trim(body)) >= 1),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_comments_task ON public.comments (review_task_id, created_at);

CREATE TRIGGER trg_comments_updated_at
BEFORE UPDATE ON public.comments
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    analysis_id UUID NOT NULL REFERENCES public.analyses(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    storage_path TEXT NOT NULL UNIQUE,
    file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
    generated_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reports_org ON public.reports (organization_id, created_at DESC);

-- ============================================================================
-- 8. Operational Tables: Jobs, Usage, Audit Logs, Abuse Reports
-- ============================================================================
CREATE TABLE public.processing_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    job_type TEXT NOT NULL CHECK (job_type IN ('document_extraction', 'ai_analysis', 'report_generation')),
    target_id UUID NOT NULL,
    status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'completed', 'failed')),
    attempts INTEGER NOT NULL DEFAULT 0,
    error_code TEXT NULL,
    error_message TEXT NULL,
    started_at TIMESTAMPTZ NULL,
    completed_at TIMESTAMPTZ NULL,
    created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_processing_jobs_org_status ON public.processing_jobs (organization_id, status);
CREATE INDEX idx_processing_jobs_status_created ON public.processing_jobs (status, created_at DESC);

CREATE TRIGGER trg_processing_jobs_updated_at
BEFORE UPDATE ON public.processing_jobs
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.usage_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    analysis_id UUID NULL REFERENCES public.analyses(id) ON DELETE SET NULL,
    usage_type TEXT NOT NULL CHECK (usage_type IN ('ai_comparison', 'ai_impact', 'ai_conflict', 'storage_upload', 'pdf_report')),
    model_name TEXT NULL,
    input_tokens INTEGER NOT NULL DEFAULT 0 CHECK (input_tokens >= 0),
    output_tokens INTEGER NOT NULL DEFAULT 0 CHECK (output_tokens >= 0),
    estimated_cost_usd NUMERIC(10, 6) NOT NULL DEFAULT 0,
    storage_bytes_delta BIGINT NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'success' CHECK (status IN ('success', 'failed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_usage_records_org_created ON public.usage_records (organization_id, created_at DESC);

CREATE TABLE public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NULL REFERENCES public.organizations(id) ON DELETE SET NULL,
    actor_user_id UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
    actor_role TEXT NOT NULL,
    action TEXT NOT NULL,
    resource_type TEXT NOT NULL,
    resource_id TEXT NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_org_created ON public.audit_logs (organization_id, created_at DESC);
CREATE INDEX idx_audit_logs_created ON public.audit_logs (created_at DESC);

CREATE TABLE public.abuse_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NULL REFERENCES public.organizations(id) ON DELETE SET NULL,
    reported_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    target_user_id UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
    category TEXT NOT NULL CHECK (category IN ('spam', 'unauthorized_content', 'quota_abuse', 'security_concern', 'other')),
    description TEXT NOT NULL CHECK (char_length(trim(description)) >= 5),
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'resolved', 'dismissed')),
    admin_notes TEXT NULL,
    resolved_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
    resolved_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_abuse_reports_status ON public.abuse_reports (status, created_at DESC);

CREATE TRIGGER trg_abuse_reports_updated_at
BEFORE UPDATE ON public.abuse_reports
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
