-- RuleChange Migration 0003: Private Storage Buckets & Storage RLS Policies

-- Create private buckets for uploaded documents and generated PDF reports
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
    (
        'documents',
        'documents',
        FALSE,
        26214400, -- 25 MiB ceiling at bucket level (org limits enforced at app level)
        ARRAY[
            'application/pdf',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'text/plain'
        ]
    ),
    (
        'reports',
        'reports',
        FALSE,
        26214400,
        ARRAY['application/pdf']
    )
ON CONFLICT (id) DO NOTHING;

-- Object path convention: <organization_id>/<document_or_analysis_id>/<filename>
-- Folder prefix (storage.foldername(name))[1] MUST equal an organization_id the user belongs to.

CREATE POLICY "storage_documents_select_org_member"
ON storage.objects FOR SELECT
USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    AND public.is_org_member(((storage.foldername(name))[1])::UUID)
);

CREATE POLICY "storage_documents_insert_org_member"
ON storage.objects FOR INSERT
WITH CHECK (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    AND public.is_org_member(((storage.foldername(name))[1])::UUID)
);

CREATE POLICY "storage_documents_delete_org_admin"
ON storage.objects FOR DELETE
USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    AND public.has_org_role(((storage.foldername(name))[1])::UUID, ARRAY['owner', 'admin'])
);

CREATE POLICY "storage_reports_select_org_member"
ON storage.objects FOR SELECT
USING (
    bucket_id = 'reports'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    AND public.is_org_member(((storage.foldername(name))[1])::UUID)
);
