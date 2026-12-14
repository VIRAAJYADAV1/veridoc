-- RuleChange Migration 0002: Row Level Security (RLS) & Authorization Helpers

-- ============================================================================
-- 1. Security Definer Authorization Helpers
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = auth.uid()
          AND p.account_status = 'active'
    );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = auth.uid()
          AND p.platform_role = 'super_admin'
          AND p.account_status = 'active'
    );
$$;

CREATE OR REPLACE FUNCTION public.is_org_member(org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT public.is_active_user() AND EXISTS (
        SELECT 1
        FROM public.organization_members om
        WHERE om.organization_id = org_id
          AND om.user_id = auth.uid()
    );
$$;

CREATE OR REPLACE FUNCTION public.has_org_role(org_id UUID, allowed_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT public.is_active_user() AND EXISTS (
        SELECT 1
        FROM public.organization_members om
        WHERE om.organization_id = org_id
          AND om.user_id = auth.uid()
          AND om.role = ANY(allowed_roles)
    );
$$;

-- ============================================================================
-- 2. Enable RLS on All Tables
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extracted_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.detected_changes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affected_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conflicts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.simulation_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.processing_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.abuse_reports ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 3. Profiles Policies
-- ============================================================================
CREATE POLICY "profiles_select_self_or_admin" ON public.profiles
    FOR SELECT USING (auth.uid() = id OR public.is_super_admin());

CREATE POLICY "profiles_update_self" ON public.profiles
    FOR UPDATE USING (auth.uid() = id AND public.is_active_user())
    WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_admin_update" ON public.profiles
    FOR UPDATE USING (public.is_super_admin())
    WITH CHECK (public.is_super_admin());

-- ============================================================================
-- 4. Organizations & Members Policies
-- ============================================================================
CREATE POLICY "orgs_select_member_or_admin" ON public.organizations
    FOR SELECT USING (public.is_org_member(id) OR public.is_super_admin());

CREATE POLICY "orgs_insert_active_user" ON public.organizations
    FOR INSERT WITH CHECK (public.is_active_user() AND created_by = auth.uid());

CREATE POLICY "orgs_update_org_admin_or_super" ON public.organizations
    FOR UPDATE USING (public.has_org_role(id, ARRAY['owner', 'admin']) OR public.is_super_admin());

CREATE POLICY "org_members_select_member_or_admin" ON public.organization_members
    FOR SELECT USING (public.is_org_member(organization_id) OR public.is_super_admin());

CREATE POLICY "org_members_insert_org_admin" ON public.organization_members
    FOR INSERT WITH CHECK (
        public.has_org_role(organization_id, ARRAY['owner', 'admin'])
        OR (
            user_id = auth.uid()
            AND role = 'owner'
            AND EXISTS (
                SELECT 1 FROM public.organizations o
                WHERE o.id = organization_id AND o.created_by = auth.uid()
            )
        )
    );

CREATE POLICY "org_members_update_org_admin" ON public.organization_members
    FOR UPDATE USING (public.has_org_role(organization_id, ARRAY['owner', 'admin']));

CREATE POLICY "org_members_delete_org_admin_or_self" ON public.organization_members
    FOR DELETE USING (
        public.has_org_role(organization_id, ARRAY['owner', 'admin'])
        OR (public.is_active_user() AND user_id = auth.uid())
    );

-- ============================================================================
-- 5. Tenant-Isolated Document & Analysis Policies
-- (Note: Super Admin is intentionally NOT granted blanket read access to
--  private tenant document text or extracted clauses via client RLS.)
-- ============================================================================
CREATE POLICY "documents_tenant_select" ON public.documents
    FOR SELECT USING (public.is_org_member(organization_id));
CREATE POLICY "documents_tenant_insert" ON public.documents
    FOR INSERT WITH CHECK (public.is_org_member(organization_id) AND created_by = auth.uid());
CREATE POLICY "documents_tenant_update" ON public.documents
    FOR UPDATE USING (public.is_org_member(organization_id));
CREATE POLICY "documents_tenant_delete" ON public.documents
    FOR DELETE USING (
        public.has_org_role(organization_id, ARRAY['owner', 'admin'])
        OR (public.is_org_member(organization_id) AND created_by = auth.uid())
    );

CREATE POLICY "doc_versions_tenant_select" ON public.document_versions
    FOR SELECT USING (public.is_org_member(organization_id));
CREATE POLICY "doc_versions_tenant_insert" ON public.document_versions
    FOR INSERT WITH CHECK (public.is_org_member(organization_id) AND uploaded_by = auth.uid());

CREATE POLICY "sections_tenant_select" ON public.extracted_sections
    FOR SELECT USING (public.is_org_member(organization_id));

CREATE POLICY "analyses_tenant_select" ON public.analyses
    FOR SELECT USING (public.is_org_member(organization_id));
CREATE POLICY "analyses_tenant_insert" ON public.analyses
    FOR INSERT WITH CHECK (public.is_org_member(organization_id) AND created_by = auth.uid());

CREATE POLICY "changes_tenant_select" ON public.detected_changes
    FOR SELECT USING (public.is_org_member(organization_id));

CREATE POLICY "affected_tenant_select" ON public.affected_documents
    FOR SELECT USING (public.is_org_member(organization_id));

CREATE POLICY "conflicts_tenant_select" ON public.conflicts
    FOR SELECT USING (public.is_org_member(organization_id));
CREATE POLICY "conflicts_tenant_update" ON public.conflicts
    FOR UPDATE USING (public.is_org_member(organization_id));

CREATE POLICY "doc_links_tenant_all" ON public.document_links
    FOR ALL USING (public.is_org_member(organization_id))
    WITH CHECK (public.is_org_member(organization_id));

CREATE POLICY "sim_drafts_tenant_all" ON public.simulation_drafts
    FOR ALL USING (public.is_org_member(organization_id))
    WITH CHECK (public.is_org_member(organization_id));

CREATE POLICY "review_tasks_tenant_all" ON public.review_tasks
    FOR ALL USING (public.is_org_member(organization_id))
    WITH CHECK (public.is_org_member(organization_id));

CREATE POLICY "comments_tenant_select" ON public.comments
    FOR SELECT USING (public.is_org_member(organization_id));
CREATE POLICY "comments_tenant_insert" ON public.comments
    FOR INSERT WITH CHECK (public.is_org_member(organization_id) AND author_id = auth.uid());

CREATE POLICY "reports_tenant_select" ON public.reports
    FOR SELECT USING (public.is_org_member(organization_id));

-- ============================================================================
-- 6. Operational & Admin Policies
-- ============================================================================
CREATE POLICY "jobs_select_member_or_admin" ON public.processing_jobs
    FOR SELECT USING (public.is_org_member(organization_id) OR public.is_super_admin());

CREATE POLICY "usage_select_member_or_admin" ON public.usage_records
    FOR SELECT USING (public.is_org_member(organization_id) OR public.is_super_admin());

CREATE POLICY "audit_select_org_admin_or_super" ON public.audit_logs
    FOR SELECT USING (
        (organization_id IS NOT NULL AND public.has_org_role(organization_id, ARRAY['owner', 'admin']))
        OR public.is_super_admin()
    );

CREATE POLICY "abuse_insert_active_user" ON public.abuse_reports
    FOR INSERT WITH CHECK (public.is_active_user() AND reported_by = auth.uid());

CREATE POLICY "abuse_select_reporter_or_super" ON public.abuse_reports
    FOR SELECT USING (reported_by = auth.uid() OR public.is_super_admin());

CREATE POLICY "abuse_update_super_admin" ON public.abuse_reports
    FOR UPDATE USING (public.is_super_admin());
