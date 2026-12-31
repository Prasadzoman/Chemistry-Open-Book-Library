-- =============================================================================
-- Migration 003: Supabase Storage Bucket & Policies ('chemistry-books')
--
-- IMPORTANT SECURITY DESIGN:
-- The bucket is configured as PRIVATE (public = false) so that Supabase enforces
-- RLS SELECT policies on every file request. If a bucket is public = true,
-- anyone with a file URL could bypass RLS and download draft/unpublished PDFs.
--
-- Public visitors access published PDFs and covers via short-lived signed URLs
-- generated through the Supabase client, which strictly honors the SELECT policy
-- below (only files attached to published books are readable by non-admins).
-- =============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'chemistry-books',
  'chemistry-books',
  false,
  52428800, -- 50 MB hard limit enforced server-side
  ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- -----------------------------------------------------------------------------
-- SELECT: Public can read ONLY files linked to published books.
--         Authorized admins can read all files (including drafts & previews).
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public read published chemistry book files" ON storage.objects;
CREATE POLICY "Public read published chemistry book files"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (
    bucket_id = 'chemistry-books'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.books b
        WHERE b.is_published = true
          AND (
            b.pdf_storage_path = storage.objects.name
            OR b.cover_image_path = storage.objects.name
          )
      )
    )
  );

-- -----------------------------------------------------------------------------
-- INSERT: Authorized administrators ONLY.
--         Enforces valid folder prefix and file extension server-side.
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins upload chemistry book files" ON storage.objects;
CREATE POLICY "Admins upload chemistry book files"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'chemistry-books'
    AND public.is_admin()
    AND (
      (
        name LIKE 'pdfs/%'
        AND lower(storage.extension(name)) = 'pdf'
      )
      OR (
        name LIKE 'covers/%'
        AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp')
      )
    )
  );

-- -----------------------------------------------------------------------------
-- UPDATE: Authorized administrators ONLY.
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins update chemistry book files" ON storage.objects;
CREATE POLICY "Admins update chemistry book files"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'chemistry-books'
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id = 'chemistry-books'
    AND public.is_admin()
    AND (
      (
        name LIKE 'pdfs/%'
        AND lower(storage.extension(name)) = 'pdf'
      )
      OR (
        name LIKE 'covers/%'
        AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp')
      )
    )
  );

-- -----------------------------------------------------------------------------
-- DELETE: Authorized administrators ONLY.
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins delete chemistry book files" ON storage.objects;
CREATE POLICY "Admins delete chemistry book files"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'chemistry-books'
    AND public.is_admin()
  );
